import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import app.guard as g
from app.main import create_app
from coach.providers import FakeProvider
from runner.sandbox import ensure_image

BUGGY = (Path(__file__).resolve().parents[2] / "eval" / "bugs" / "tuned" / "lamp-switches__r-exclusive.py").read_text()


def H(u):
    return {"X-User-Id": u}


@pytest.fixture()
def client():
    ensure_image()
    app = create_app(Path(tempfile.mkdtemp(prefix="usaco-guard-")) / "g.sqlite")
    app.state.provider = FakeProvider()
    with TestClient(app) as c:
        yield c


def sub(c, u):
    r = c.post("/api/submit", headers=H(u), json={"problemId": "lamp-switches", "language": "python", "code": BUGGY})
    assert r.status_code == 200
    return r.json()["submissionId"]


def ask(c, u):
    return c.post("/api/coach/ask", headers=H(u), json={"problemId": "lamp-switches", "language": "python",
                                                         "code": BUGGY, "question": "help", "history": []})


def test_per_user_limit_and_cached_hint(client, monkeypatch):
    monkeypatch.setattr(g, "PER_USER_LIMIT", 100)
    sid = sub(client, "gu1")
    monkeypatch.setattr(g, "PER_USER_LIMIT", 3)  # submit spends 1 habit call
    h = lambda lvl: client.post("/api/coach/hint", headers=H("gu1"), json={"submissionId": sid, "level": lvl})
    assert h(1).status_code == 200
    assert h(2).status_code == 200
    r = h(3)
    assert r.status_code == 429 and r.json()["error"]["code"] == "RATE_LIMITED"
    assert h(1).status_code == 200  # cached, no count
    assert ask(client, "gu1").status_code == 429


def test_global_limit(client, monkeypatch):
    monkeypatch.setattr(g, "GLOBAL_DAILY_LIMIT", 0)
    r = ask(client, "gu2")
    assert r.status_code == 429 and r.json()["error"]["code"] == "RATE_LIMITED"


def test_submit_never_429(client, monkeypatch):
    monkeypatch.setattr(g, "GLOBAL_DAILY_LIMIT", 0)
    sid = sub(client, "gu3")
    assert sid
