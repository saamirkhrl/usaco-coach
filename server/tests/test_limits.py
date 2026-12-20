import tempfile
import threading
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import app.guard as g
import app.limits as limits
import app.main as main
from app.db import Database
from app.guard import SpendGuard
from app.main import create_app, resolve_client_ip
from coach.providers import FakeProvider
from judge.judge import JudgeResult

CODE = "print(1)\n"


def H(u, **extra):
    return {"X-User-Id": u, **extra}


def stub_judge(monkeypatch):
    monkeypatch.setattr(main, "judge_submission",
                        lambda p, lang, code: JudgeResult("AC", None, [{"n": 1, "status": "AC", "timeMs": 1}],
                                                          None, "", 0))


@pytest.fixture()
def client(monkeypatch):
    stub_judge(monkeypatch)
    app = create_app(Path(tempfile.mkdtemp(prefix="usaco-lim-")) / "l.sqlite")
    app.state.provider = FakeProvider()
    with TestClient(app) as c:
        yield c


def submit(c, u, code=CODE, **hdr):
    return c.post("/api/submit", headers=H(u, **hdr),
                  json={"problemId": "lamp-switches", "language": "python", "code": code})


def test_rate_limit_per_user(client, monkeypatch):
    monkeypatch.setitem(limits.RULES, "submit", [("user", 2, 60), ("ip", 100, 60)])
    assert submit(client, "rl1").status_code == 200
    assert submit(client, "rl1").status_code == 200
    r = submit(client, "rl1")
    assert r.status_code == 429 and r.json()["error"]["code"] == "RATE_LIMITED"
    assert submit(client, "rl2").status_code == 200


def test_xff_ignored_without_trusted_proxy(client, monkeypatch):
    monkeypatch.delenv("TRUSTED_PROXY", raising=False)
    monkeypatch.setitem(limits.RULES, "submit", [("ip", 2, 60)])
    codes = [submit(client, f"sp{i}", **{"X-Forwarded-For": f"9.9.9.{i}"}).status_code for i in range(3)]
    assert codes == [200, 200, 429]


def test_xff_used_with_trusted_proxy(client, monkeypatch):
    monkeypatch.setenv("TRUSTED_PROXY", "testclient")
    monkeypatch.setitem(limits.RULES, "submit", [("ip", 2, 60)])
    codes = [submit(client, f"tp{i}", **{"X-Forwarded-For": f"9.9.9.{i}"}).status_code for i in range(3)]
    assert codes == [200, 200, 200]


def test_resolve_client_ip():
    assert resolve_client_ip("5.5.5.5", {"x-forwarded-for": "1.1.1.1"}, set()) == "5.5.5.5"
    assert resolve_client_ip("5.5.5.5", {"x-forwarded-for": "1.1.1.1, 2.2.2.2"}, {"5.5.5.5"}) == "2.2.2.2"
    assert resolve_client_ip("6.6.6.6", {"x-forwarded-for": "1.1.1.1"}, {"5.5.5.5"}) == "6.6.6.6"
    assert resolve_client_ip("5.5.5.5", {}, {"5.5.5.5"}) == "5.5.5.5"
    assert resolve_client_ip(None, {}, set()) == "unknown"


def test_storage_cap_count(client, monkeypatch):
    monkeypatch.setitem(limits.RULES, "submit", [("user", 100, 60)])
    monkeypatch.setattr(limits, "MAX_SUBMISSIONS_PER_USER", 3)
    for _ in range(3):
        assert submit(client, "sc1").status_code == 200
    r = submit(client, "sc1")
    assert r.status_code == 429 and r.json()["error"]["code"] == "RATE_LIMITED"


def test_storage_cap_bytes(client, monkeypatch):
    monkeypatch.setitem(limits.RULES, "submit", [("user", 100, 60)])
    monkeypatch.setattr(limits, "MAX_CODE_BYTES_PER_USER", 100)
    code = "x" * 60
    assert submit(client, "sc2", code).status_code == 200
    r = submit(client, "sc2", code)
    assert r.status_code == 429 and r.json()["error"]["code"] == "RATE_LIMITED"


def test_gate_unit():
    gate = limits.Gate(1, 1, 0.2)
    assert gate.reserve() is True
    assert gate.reserve() is True
    assert gate.reserve() is False
    assert gate.acquire() is True
    out = []
    t = threading.Thread(target=lambda: out.append(gate.acquire()))
    t.start()
    t.join()
    assert out == [False]
    assert gate.n == 1  # the timed-out waiter freed its reservation
    gate.release()
    assert gate.n == 0


def test_limiter_concurrency(monkeypatch):
    monkeypatch.setitem(limits.RULES, "submit", [("user", 10, 60)])
    lim = limits.RateLimiter()
    res = []
    ts = [threading.Thread(target=lambda: res.append(lim.try_acquire("submit", "u", "ip"))) for _ in range(50)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    assert sum(res) == 10


def test_spendguard_concurrency(monkeypatch):
    monkeypatch.setattr(g, "PER_USER_LIMIT", 10)
    db = Database(Path(tempfile.mkdtemp(prefix="usaco-sg-")) / "s.sqlite")
    sg = SpendGuard(db)
    res = []
    ts = [threading.Thread(target=lambda: res.append(sg.try_acquire("u", "ip", "hint"))) for _ in range(50)]
    [t.start() for t in ts]
    [t.join() for t in ts]
    assert sum(res) == 10
    assert db.one("SELECT COUNT(*) n FROM llm_calls")["n"] == 10
