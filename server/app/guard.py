"""Spend guard: caps LLM calls per user, per IP and for the whole server (SPEC 7.4)."""
from __future__ import annotations

import time

PER_USER_LIMIT = 30
PER_IP_LIMIT = 90
GLOBAL_DAILY_LIMIT = 2000
WINDOW_USER_S = 3600
WINDOW_GLOBAL_S = 86400


class SpendGuard:
    def __init__(self, db):
        self.db = db

    def _count(self, col: str | None, val, window: float) -> int:
        since = time.time() - window
        if col is None:
            r = self.db.one("SELECT COUNT(*) AS n FROM llm_calls WHERE created_at>=?", (since,))
        else:
            r = self.db.one(f"SELECT COUNT(*) AS n FROM llm_calls WHERE {col}=? AND created_at>=?",
                            (val, since))
        return r["n"]

    def allow(self, user: str, ip: str) -> bool:
        return (self._count("user_id", user, WINDOW_USER_S) < PER_USER_LIMIT
                and self._count("ip", ip, WINDOW_USER_S) < PER_IP_LIMIT
                and self._count(None, None, WINDOW_GLOBAL_S) < GLOBAL_DAILY_LIMIT)

    def record(self, user: str, ip: str, kind: str) -> None:
        self.db.write("INSERT INTO llm_calls(user_id,ip,kind,created_at) VALUES(?,?,?,?)",
                      (user, ip, kind, time.time()))

    def try_acquire(self, user: str, ip: str, kind: str) -> bool:
        now = time.time()
        since_u, since_g = now - WINDOW_USER_S, now - WINDOW_GLOBAL_S
        with self.db.tx() as c:
            nu = c.execute("SELECT COUNT(*) AS n FROM llm_calls WHERE user_id=? AND created_at>=?",
                           (user, since_u)).fetchone()["n"]
            ni = c.execute("SELECT COUNT(*) AS n FROM llm_calls WHERE ip=? AND created_at>=?",
                           (ip, since_u)).fetchone()["n"]
            ng = c.execute("SELECT COUNT(*) AS n FROM llm_calls WHERE created_at>=?",
                           (since_g,)).fetchone()["n"]
            if nu >= PER_USER_LIMIT or ni >= PER_IP_LIMIT or ng >= GLOBAL_DAILY_LIMIT:
                return False
            c.execute("INSERT INTO llm_calls(user_id,ip,kind,created_at) VALUES(?,?,?,?)",
                      (user, ip, kind, now))
            return True
