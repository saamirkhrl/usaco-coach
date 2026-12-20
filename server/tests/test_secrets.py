import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import config
from app.main import create_app
from coach import providers
from coach.providers import AnthropicProvider, LLMError
from runner.sandbox import ensure_image

config.load_env()
REAL_KEY = (os.environ.get("ANTHROPIC_API_KEY") or "").strip()  # never printed
SENTINEL = "sk-ant-test-SENTINEL-0001"
BUGS = Path(__file__).resolve().parents[2] / "eval" / "bugs"
CORRECT = (Path(__file__).resolve().parents[2] / "content" / "problems" / "lamp-switches" / "ref.py").read_text()
BUGGY = (BUGS / "tuned" / "lamp-switches__r-exclusive.py").read_text()


class LeakyProvider:
    name = "fake"

    def complete(self, **kw):
        raise LLMError("boom " + SENTINEL + " " + REAL_KEY)


def H(u):
    return {"X-User-Id": u}


def test_secrets_never_in_responses(monkeypatch):
    ensure_image()
    monkeypatch.setenv("ANTHROPIC_API_KEY", SENTINEL)
    dbfile = Path(tempfile.mkdtemp(prefix="usaco-secret-")) / "s.sqlite"
    app = create_app(dbfile)
    app.state.provider = LeakyProvider()
    bodies = []

    def grab(r):
        bodies.append(r)
        return r

    with TestClient(app) as c:
        u = "secretuser"
        grab(c.get("/api/health"))
        ls = grab(c.get("/api/lessons")).json()
        grab(c.get(f"/api/lessons/{ls[0]['id']}"))
        grab(c.get("/api/lessons/nope"))
        grab(c.get("/api/problems"))
        grab(c.get("/api/problems/lamp-switches"))
        grab(c.get("/api/problems/nope"))
        run_body = {"problemId": "lamp-switches", "language": "python", "code": CORRECT,
                    "stdin": "5 3\n1 3\n2 4\n3 5\n"}
        grab(c.post("/api/run", headers=H(u), json=run_body))
        grab(c.post("/api/run", headers=H(u), json={**run_body, "code": "def (:\n"}))
        wa = grab(c.post("/api/submit", headers=H(u),
                         json={"problemId": "lamp-switches", "language": "python", "code": BUGGY})).json()
        sid = wa["submissionId"]
        ac = grab(c.post("/api/submit", headers=H(u),
                         json={"problemId": "lamp-switches", "language": "python", "code": CORRECT})).json()
        grab(c.post("/api/coach/hint", headers=H(u), json={"submissionId": sid, "level": 2}))  # 409
        grab(c.post("/api/coach/hint", headers=H(u), json={"submissionId": sid, "level": 1}))
        grab(c.post("/api/coach/hint", headers=H(u), json={"submissionId": sid, "level": 2}))
        grab(c.post("/api/coach/hint", headers=H(u), json={"submissionId": sid, "level": 3}))
        grab(c.post("/api/coach/hint", headers=H(u), json={"submissionId": "nope", "level": 1}))
        grab(c.post("/api/coach/hint", headers=H(u), json={"submissionId": ac["submissionId"], "level": 1}))
        grab(c.post("/api/coach/ask", headers=H(u),
                    json={"problemId": "lamp-switches", "language": "python", "code": BUGGY,
                          "question": "why wrong?", "history": []}))
        grab(c.get("/api/progress", headers=H(u)))
        grab(c.get("/api/progress"))
        grab(c.post("/api/coach/hint", headers=H(u), json={"bad": 1}))
        import app.guard as g
        monkeypatch.setattr(g, "PER_USER_LIMIT", 0)
        grab(c.post("/api/coach/ask", headers=H(u),
                    json={"problemId": "lamp-switches", "language": "python", "code": BUGGY,
                          "question": "why wrong?", "history": []}))

    assert len(bodies) >= 20
    assert any(r.status_code == 429 for r in bodies)
    secrets = [SENTINEL, "sk-ant"] + ([REAL_KEY] if REAL_KEY else [])
    for r in bodies:
        blob = r.text + " ".join(f"{k}: {v}" for k, v in r.headers.items())
        for sec in secrets:
            assert sec not in blob, "secret found in a response"
    raw = dbfile.read_bytes()
    default_db = config.SERVER_DIR / "data" / "coach.sqlite"
    if default_db.exists():
        raw += default_db.read_bytes()
    for sec in secrets:
        assert sec.encode() not in raw, "secret found in sqlite file"


def test_non_haiku_model_ignored(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "dummy-key")
    monkeypatch.setenv("ANTHROPIC_MODEL", "claude-opus-5-5")
    assert AnthropicProvider().model == "claude-haiku-5-5"
    monkeypatch.setenv("ANTHROPIC_MODEL", "claude-haiku-4-5")
    assert AnthropicProvider().model == "claude-haiku-4-5"


def test_provider_error_becomes_llmerror_without_message(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "dummy-key")
    prov = AnthropicProvider()

    class Boom(Exception):
        pass

    def create(**kw):
        assert kw["model"] == "claude-haiku-5-5"
        assert kw["thinking"] == {"type": "disabled"}
        raise Boom(SENTINEL)

    prov.client.messages.create = create
    with pytest.raises(LLMError) as ei:
        prov.complete(task="hint", system="s", prompt="p", context={})
    assert SENTINEL not in str(ei.value)


def test_hint_falls_back_when_provider_raises():
    from coach.coach import get_hint, safe_hint
    from library.loader import load_problems
    p = load_problems()["lamp-switches"]
    ctx = {"level": 1, "problem": {"id": p.id, "title": p.title, "statement_md": p.statement_md},
           "language": "python", "code": "", "verdict": "WA", "compileError": None,
           "counterexample": None, "pack": p.coach, "refSource": p.ref_source()}
    assert get_hint(LeakyProvider(), 1, ctx) == safe_hint(1, ctx)
