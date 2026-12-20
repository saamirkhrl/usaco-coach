import os
import tempfile
from pathlib import Path

_TMP = tempfile.mkdtemp(prefix="usaco-coach-test-")
os.environ["DB_PATH"] = os.path.join(_TMP, "api.sqlite")
os.environ["LLM_PROVIDER"] = "fake"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import create_app  # noqa: E402
from coach.providers import FakeProvider  # noqa: E402
from runner.sandbox import ensure_image  # noqa: E402

BUGS = Path(__file__).resolve().parents[2] / "eval" / "bugs"
CORRECT_LAMP = (Path(__file__).resolve().parents[2] / "content" / "problems" / "lamp-switches" / "ref.py").read_text()
BUGGY_LAMP = (BUGS / "tuned" / "lamp-switches__r-exclusive.py").read_text()
SAMPLE_IN = "5 3\n1 3\n2 4\n3 5\n"


@pytest.fixture(scope="module")
def client(tmp_path_factory):
    ensure_image()
    app = create_app(tmp_path_factory.mktemp("db") / "t.sqlite")
    app.state.provider = FakeProvider()
    with TestClient(app) as c:
        yield c


def H(user):
    return {"X-User-Id": user}


def submit(client, user, code, pid="lamp-switches", language="python"):
    r = client.post("/api/submit", headers=H(user), json={"problemId": pid, "language": language, "code": code})
    assert r.status_code == 200, r.text
    return r.json()


def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"ok": True, "llm": "fake", "sandbox": True}


def test_lessons(client):
    r = client.get("/api/lessons")
    assert r.status_code == 200
    ls = r.json()
    assert len(ls) >= 4 and {"id", "title", "order", "summary", "videoUrl", "problemIds"} <= set(ls[0])
    r = client.get(f"/api/lessons/{ls[0]['id']}")
    assert r.status_code == 200
    assert r.json()["bodyMd"] and set(r.json()) == {"id", "title", "bodyMd", "videoUrl", "problemIds"}
    assert client.get("/api/lessons/nope").status_code == 404


def test_problems(client):
    r = client.get("/api/problems")
    ps = r.json()
    assert len(ps) == 8 and all(p["solved"] is False for p in ps)
    assert set(ps[0]) == {"id", "title", "topic", "difficulty", "lessonId", "solved"}
    r = client.get("/api/problems/lamp-switches")
    d = r.json()
    assert r.status_code == 200
    assert set(d["starterCode"]) == {"java", "cpp", "python"} and d["samples"][0]["input"]
    assert {"statementMd", "inputFormat", "outputFormat", "timeLimitMs", "memoryLimitMb"} <= set(d)
    r = client.get("/api/problems/nope")
    assert r.status_code == 404 and r.json()["error"]["code"] == "NOT_FOUND"


def test_run_ok_and_ce(client):
    r = client.post("/api/run", headers=H("u-run"), json={
        "problemId": "lamp-switches", "language": "python", "code": CORRECT_LAMP, "stdin": SAMPLE_IN})
    assert r.status_code == 200
    j = r.json()
    assert j["status"] == "OK" and j["stdout"].strip() == "3"
    r = client.post("/api/run", headers=H("u-run"), json={
        "problemId": "lamp-switches", "language": "cpp", "code": "int main() { return 0 }\n", "stdin": ""})
    j = r.json()
    assert r.status_code == 200 and j["status"] == "CE" and j["stderr"] and j["timeMs"] == 0


def test_submit_ac_and_progress(client):
    u = "u-ac"
    j = submit(client, u, CORRECT_LAMP)
    assert j["verdict"] == "AC" and j["counterexample"] is None and j["bugHabit"] is None
    assert j["compileError"] is None and j["tests"] and all(t["status"] == "AC" for t in j["tests"])
    p = client.get("/api/progress", headers=H(u)).json()
    assert p["solved"] == ["lamp-switches"] and p["attempts"] == 1 and p["bugHabits"] == []
    ps = client.get("/api/problems", headers=H(u)).json()
    assert next(x for x in ps if x["id"] == "lamp-switches")["solved"] is True


def test_submit_wa_has_counterexample_and_habit(client):
    j = submit(client, "u-wa", BUGGY_LAMP)
    assert j["verdict"] == "WA"
    cx = j["counterexample"]
    assert cx["kind"] == "WA" and cx["input"] and cx["expected"] != cx["actual"]
    assert cx["shrunkSize"] <= cx["originalSize"]
    assert j["bugHabit"]["id"] and j["bugHabit"]["label"]


def test_hint_ladder(client):
    u = "u-hint"
    sid = submit(client, u, BUGGY_LAMP)["submissionId"]
    r = client.post("/api/coach/hint", headers=H(u), json={"submissionId": sid, "level": 2})
    assert r.status_code == 409 and r.json()["error"]["code"] == "HINT_LOCKED"
    for lvl in (1, 2, 3):
        r = client.post("/api/coach/hint", headers=H(u), json={"submissionId": sid, "level": lvl})
        assert r.status_code == 200, r.text
        assert r.json()["level"] == lvl and r.json()["text"].strip()
    again = client.post("/api/coach/hint", headers=H(u), json={"submissionId": sid, "level": 1}).json()
    assert again["text"] == client.post("/api/coach/hint", headers=H(u),
                                        json={"submissionId": sid, "level": 1}).json()["text"]


def test_hint_on_ac_is_400(client):
    u = "u-hac"
    sid = submit(client, u, CORRECT_LAMP)["submissionId"]
    r = client.post("/api/coach/hint", headers=H(u), json={"submissionId": sid, "level": 1})
    assert r.status_code == 400 and r.json()["error"]["code"] == "NOTHING_TO_FIX"


def test_other_users_submission_404(client):
    sid = submit(client, "u-owner", BUGGY_LAMP)["submissionId"]
    r = client.post("/api/coach/hint", headers=H("u-thief"), json={"submissionId": sid, "level": 1})
    assert r.status_code == 404 and r.json()["error"]["code"] == "NOT_FOUND"


def test_ask_before_unlock(client):
    r = client.post("/api/coach/ask", headers=H("u-ask"), json={
        "problemId": "lamp-switches", "language": "python", "code": "print(1)",
        "question": "How do I start?", "history": [{"role": "user", "text": "hi"},
                                                   {"role": "assistant", "text": "hello"}]})
    assert r.status_code == 200 and r.json()["text"].strip()
    r = client.post("/api/coach/ask", headers=H("u-ask"), json={
        "problemId": "lamp-switches", "language": "python", "code": "", "question": "x",
        "history": [{"role": "coach", "text": "bad role"}]})
    assert r.status_code == 400 and r.json()["error"]["code"] == "BAD_REQUEST"


def test_missing_user_header(client):
    r = client.post("/api/submit", json={"problemId": "lamp-switches", "language": "python", "code": "x"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "NO_USER"
    r = client.post("/api/submit", headers=H("bad user!"),
                    json={"problemId": "lamp-switches", "language": "python", "code": "x"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "NO_USER"
    assert client.get("/api/progress").status_code == 400


def test_bad_language(client):
    r = client.post("/api/submit", headers=H("u-bad"),
                    json={"problemId": "lamp-switches", "language": "ruby", "code": "x"})
    assert r.status_code == 400 and r.json()["error"]["code"] == "BAD_REQUEST"
    r = client.post("/api/coach/hint", headers=H("u-bad"), json={"submissionId": "x", "level": 4})
    assert r.status_code == 400 and r.json()["error"]["code"] == "BAD_REQUEST"


def test_progress_counts_attempts_and_habits(client):
    u = "u-prog"
    submit(client, u, BUGGY_LAMP)
    submit(client, u, BUGGY_LAMP)
    submit(client, u, CORRECT_LAMP)
    p = client.get("/api/progress", headers=H(u)).json()
    assert p["attempts"] == 3 and p["solved"] == ["lamp-switches"]
    assert len(p["bugHabits"]) == 1
    h = p["bugHabits"][0]
    assert h["count"] == 2 and h["id"] and h["label"] and h["lastSeen"].endswith("Z")
