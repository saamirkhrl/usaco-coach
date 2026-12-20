"""FastAPI app (SPEC 5). Endpoints follow DESIGN.md exactly."""
from __future__ import annotations

import json
import logging
import re
import time
import uuid
from contextlib import asynccontextmanager, contextmanager
from dataclasses import asdict
from datetime import datetime, timezone

from fastapi import Depends, FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app import config, limits

config.load_env()

from app.db import Database  # noqa: E402
from app.guard import SpendGuard  # noqa: E402
from app.schemas import AskIn, HintIn, RunIn, SubmitIn  # noqa: E402
from coach.coach import ask_coach_src, get_hint_src  # noqa: E402
from coach.habits import HABITS, evidence_habit, model_habit  # noqa: E402
from coach.providers import fallback_count, get_provider  # noqa: E402
from judge.compare import classify  # noqa: E402,F401
from judge.judge import judge_submission  # noqa: E402
from library.loader import load_lessons, load_problems  # noqa: E402
from runner.sandbox import (Sandbox, SandboxError, cleanup_stale, effective_time_limit,  # noqa: E402
                            sandbox_available)

USER_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
STDOUT_CAP = 65536
STDERR_CAP = 16384
CHAT_HISTORY_TURNS = 10
log = logging.getLogger("usaco-coach")


def resolve_client_ip(peer, headers, trusted) -> str:
    peer = peer or "unknown"
    if peer in trusted:
        parts = [p.strip() for p in headers.get("x-forwarded-for", "").split(",") if p.strip()]
        if parts:
            return parts[-1][:64]      # the hop our trusted proxy appended
    return peer


RATE_MSG = "The coach needs a short break. Try again in a few minutes."


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str):
        self.status, self.code, self.message = status, code, message


def _err(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message}})


def create_app(db_path=None) -> FastAPI:
    problems = load_problems()
    lessons = load_lessons()
    db = Database(db_path or config.db_path())
    guard = SpendGuard(db)
    limiter = limits.RateLimiter()
    judge_gate = limits.Gate(limits.JUDGE_RUNNING, limits.JUDGE_WAITING, limits.JUDGE_WAIT_S)
    run_gate = limits.Gate(limits.RUN_RUNNING, limits.RUN_WAITING, limits.RUN_WAIT_S)

    @contextmanager
    def admitted(gate, kind, user, ip):
        if not gate.reserve():
            raise ApiError(429, "BUSY", limits.BUSY_MSG)
        if not limiter.try_acquire(kind, user, ip):
            gate.cancel()
            raise ApiError(429, "RATE_LIMITED", limits.FAST_MSG)
        if not gate.acquire():
            raise ApiError(429, "BUSY", limits.BUSY_MSG)
        try:
            yield
        finally:
            gate.release()

    @asynccontextmanager
    async def lifespan(_app):
        try:
            cleanup_stale()
        except Exception:
            pass
        yield

    app = FastAPI(title="USACO Coach", lifespan=lifespan)
    app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["*"],
                       allow_headers=["*"])
    app.state.provider = get_provider()
    app.state.db = db

    # ---------- errors ----------
    @app.exception_handler(ApiError)
    async def _api_error(_r, e: ApiError):
        return _err(e.status, e.code, e.message)

    @app.exception_handler(RequestValidationError)
    async def _validation(_r, e: RequestValidationError):
        first = e.errors()[0] if e.errors() else {}
        loc = ".".join(str(x) for x in first.get("loc", []) if x != "body")
        return _err(400, "BAD_REQUEST", f"{loc}: {first.get('msg', 'invalid request')}".strip(": "))

    @app.exception_handler(StarletteHTTPException)
    async def _http(_r, e: StarletteHTTPException):
        code = "NOT_FOUND" if e.status_code == 404 else "BAD_REQUEST" if e.status_code < 500 else "INTERNAL"
        return _err(e.status_code, code, str(e.detail))

    @app.exception_handler(SandboxError)
    async def _sandbox(_r, e: SandboxError):
        return _err(503, "SANDBOX_UNAVAILABLE", "The code runner is not available right now. Try again soon.")

    @app.exception_handler(Exception)
    async def _any(_r, e: Exception):
        log.error("unhandled %s", type(e).__name__)  # class only, never the message
        return _err(500, "INTERNAL", "Something went wrong.")

    # ---------- helpers ----------
    def client_ip(request: Request) -> str:
        return resolve_client_ip(request.client.host if request.client else None, request.headers,
                                 config.trusted_proxies())

    def need_user(x_user_id: str | None = Header(default=None)) -> str:
        if not x_user_id or not USER_RE.match(x_user_id):
            raise ApiError(400, "NO_USER", "Send a valid X-User-Id header (letters, digits, - and _, up to 64).")
        return x_user_id

    def get_problem(pid: str):
        p = problems.get(pid)
        if p is None:
            raise ApiError(404, "NOT_FOUND", f"No problem with id {pid}.")
        return p

    def solved_ids(user: str) -> set:
        rows = db.query("SELECT DISTINCT problem_id FROM submissions WHERE user_id=? AND verdict='AC'", (user,))
        return {r["problem_id"] for r in rows}

    # ---------- read-only content ----------
    @app.get("/api/health")
    def health():
        return {"ok": True, "llm": app.state.provider.name, "sandbox": sandbox_available(),
                "llmFallbacks": fallback_count()}

    @app.get("/api/lessons")
    def list_lessons():
        return [{"id": l.id, "title": l.title, "order": l.order, "summary": l.summary,
                 "videoUrl": l.video_url, "problemIds": l.problem_ids} for l in lessons]

    @app.get("/api/lessons/{lesson_id}")
    def get_lesson(lesson_id: str):
        for l in lessons:
            if l.id == lesson_id:
                return {"id": l.id, "title": l.title, "bodyMd": l.body_md, "videoUrl": l.video_url,
                        "problemIds": l.problem_ids}
        raise ApiError(404, "NOT_FOUND", f"No lesson with id {lesson_id}.")

    @app.get("/api/problems")
    def list_problems(x_user_id: str | None = Header(default=None)):
        solved = solved_ids(x_user_id) if x_user_id and USER_RE.match(x_user_id) else set()
        return [{"id": p.id, "title": p.title, "topic": p.topic, "difficulty": p.difficulty,
                 "lessonId": p.lesson_id or None, "solved": p.id in solved}
                for p in sorted(problems.values(), key=lambda p: p.order)]

    @app.get("/api/problems/{pid}")
    def get_problem_detail(pid: str):
        p = get_problem(pid)
        return {"id": p.id, "title": p.title, "topic": p.topic, "difficulty": p.difficulty,
                "statementMd": p.statement_md, "inputFormat": p.input_format,
                "outputFormat": p.output_format,
                "samples": [{k: v for k, v in s.items() if k in ("input", "output", "explanation")}
                            for s in p.samples],
                "timeLimitMs": p.time_limit_ms, "memoryLimitMb": p.memory_limit_mb,
                "starterCode": {"java": p.starter["java"], "cpp": p.starter["cpp"],
                                "python": p.starter["python"]}}

    # ---------- run / submit ----------
    @app.post("/api/run")
    def run_code(body: RunIn, request: Request, user: str = Depends(need_user)):
        p = get_problem(body.problemId)
        with admitted(run_gate, "run", user, client_ip(request)):
            with Sandbox(body.language) as sb:
                c = sb.compile(body.code)
                if not c.ok:
                    return {"status": "CE", "stdout": "", "stderr": c.error[:STDERR_CAP], "timeMs": 0}
                r = sb.run(body.stdin, effective_time_limit(p.time_limit_ms, body.language),
                           p.memory_limit_mb)
        return {"status": r.status, "stdout": r.stdout[:STDOUT_CAP], "stderr": r.stderr[:STDERR_CAP],
                "timeMs": r.time_ms}

    @app.post("/api/submit")
    def submit(body: SubmitIn, request: Request, user: str = Depends(need_user)):
        p = get_problem(body.problemId)
        ip = client_ip(request)
        used = db.one("SELECT COUNT(*) n, COALESCE(SUM(LENGTH(code)),0) b FROM submissions WHERE user_id=?",
                      (user,))
        if (used["n"] >= limits.MAX_SUBMISSIONS_PER_USER
                or used["b"] + len(body.code) > limits.MAX_CODE_BYTES_PER_USER):
            raise ApiError(429, "RATE_LIMITED", limits.FULL_MSG)
        with admitted(judge_gate, "submit", user, ip):
            res = judge_submission(p, body.language, body.code)
        cx = res.counterexample
        habit_id = evidence_habit(res.verdict, cx, body.language)
        if habit_id is None and cx is not None and cx.kind == "WA" and guard.try_acquire(user, ip, "habit"):
            habit_id = model_habit(app.state.provider, p, cx, body.code, body.language)
        sid = uuid.uuid4().hex
        db.write("INSERT INTO submissions(id,user_id,problem_id,language,code,verdict,result_json,"
                 "habit_id,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
                 (sid, user, p.id, body.language, body.code, res.verdict,
                  json.dumps(asdict(res)), habit_id, time.time()))
        return {
            "submissionId": sid, "verdict": res.verdict, "compileError": res.compile_error,
            "tests": [{"n": t["n"], "status": t["status"], "timeMs": t["timeMs"]} for t in res.tests],
            "counterexample": None if cx is None else {
                "input": cx.input, "expected": cx.expected, "actual": cx.actual,
                "originalSize": cx.original_size, "shrunkSize": cx.shrunk_size, "kind": cx.kind},
            "bugHabit": {"id": habit_id, "label": HABITS[habit_id]} if habit_id else None,
        }

    # ---------- coach ----------
    @app.post("/api/coach/hint")
    def coach_hint(body: HintIn, request: Request, user: str = Depends(need_user)):
        sub = db.one("SELECT * FROM submissions WHERE id=? AND user_id=?", (body.submissionId, user))
        if sub is None:
            raise ApiError(404, "NOT_FOUND", "No such submission.")
        if sub["verdict"] == "AC":
            raise ApiError(400, "NOTHING_TO_FIX", "That submission was accepted, there is nothing to fix.")
        got = db.one("SELECT text FROM hints WHERE submission_id=? AND level=?", (sub["id"], body.level))
        if got is not None:
            return {"level": body.level, "text": got["text"]}
        if body.level > 1 and db.one("SELECT 1 FROM hints WHERE submission_id=? AND level=?",
                                     (sub["id"], body.level - 1)) is None:
            raise ApiError(409, "HINT_LOCKED", f"Ask for hint {body.level - 1} first.")
        ip = client_ip(request)
        if not guard.try_acquire(user, ip, "hint"):
            raise ApiError(429, "RATE_LIMITED", RATE_MSG)
        p = get_problem(sub["problem_id"])
        res = json.loads(sub["result_json"])
        cx = res.get("counterexample")
        ctx = {
            "level": body.level,
            "problem": {"id": p.id, "title": p.title, "statement_md": p.statement_md},
            "language": sub["language"], "code": sub["code"], "verdict": sub["verdict"],
            "compileError": res.get("compile_error"),
            "counterexample": None if not cx else {
                "input": cx["input"], "expected": cx["expected"], "actual": cx["actual"],
                "kind": cx["kind"], "stderr": cx.get("stderr") or res.get("first_fail_stderr") or ""},
            "pack": p.coach, "refSource": p.ref_source(),
        }
        text, source = get_hint_src(app.state.provider, body.level, ctx)
        db.write("INSERT OR IGNORE INTO hints(submission_id,level,text,created_at,source) VALUES(?,?,?,?,?)",
                 (sub["id"], body.level, text, time.time(), source))
        stored = db.one("SELECT text FROM hints WHERE submission_id=? AND level=?", (sub["id"], body.level))
        return {"level": body.level, "text": stored["text"]}

    @app.post("/api/coach/ask")
    def coach_ask(body: AskIn, request: Request, user: str = Depends(need_user)):
        p = get_problem(body.problemId)
        ip = client_ip(request)
        if not guard.try_acquire(user, ip, "ask"):
            raise ApiError(429, "RATE_LIMITED", RATE_MSG)
        unlocked = db.one(
            "SELECT 1 FROM hints h JOIN submissions s ON s.id=h.submission_id "
            "WHERE s.user_id=? AND s.problem_id=? AND h.level=3 LIMIT 1", (user, p.id)) is not None
        rows = db.query("SELECT role, text FROM chat_turns WHERE user_id=? AND problem_id=? "
                        "ORDER BY id DESC LIMIT ?", (user, p.id, CHAT_HISTORY_TURNS))
        history = [{"role": r["role"], "text": r["text"]} for r in reversed(rows)]  # body.history is ignored
        text, _src = ask_coach_src(app.state.provider, p, body.language, body.code, body.question,
                                   history, unlocked)
        if db.one("SELECT COUNT(*) n FROM chat_turns WHERE user_id=?", (user,))["n"] < limits.MAX_CHAT_TURNS_PER_USER:
            now = time.time()
            with db.tx() as conn:
                conn.execute("INSERT INTO chat_turns(user_id,problem_id,role,text,created_at) VALUES(?,?,?,?,?)",
                             (user, p.id, "user", body.question[:2000], now))
                conn.execute("INSERT INTO chat_turns(user_id,problem_id,role,text,created_at) VALUES(?,?,?,?,?)",
                             (user, p.id, "coach", text[:4000], now))
        return {"text": text}

    # ---------- progress ----------
    @app.get("/api/progress")
    def progress(user: str = Depends(need_user)):
        solved = solved_ids(user)
        order = [p.id for p in sorted(problems.values(), key=lambda p: p.order) if p.id in solved]
        attempts = db.one("SELECT COUNT(*) AS n FROM submissions WHERE user_id=?", (user,))["n"]
        rows = db.query("SELECT habit_id, COUNT(*) AS n, MAX(created_at) AS last FROM submissions "
                        "WHERE user_id=? AND habit_id IS NOT NULL GROUP BY habit_id ORDER BY n DESC, last DESC",
                        (user,))
        habits = [{"id": r["habit_id"], "label": HABITS.get(r["habit_id"], r["habit_id"]), "count": r["n"],
                   "lastSeen": datetime.fromtimestamp(r["last"], timezone.utc).isoformat().replace("+00:00", "Z")}
                  for r in rows]
        return {"solved": order, "attempts": attempts, "bugHabits": habits}

    return app


app = create_app()
