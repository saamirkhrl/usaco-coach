"""Run/submit rate limits and bounded judge queue (SPEC 8.4).

Local dev note: through the Vite proxy every browser is 127.0.0.1, so the "ip" rules act as one
shared bucket for the whole machine; that is why ip limits are ~3x the user limits. On a public
host put a reverse proxy in front and set TRUSTED_PROXY to its address.
"""
from __future__ import annotations

import collections
import threading
import time

RULES = {   # kind -> [(scope, limit, window_s)]; scope "user" keys on X-User-Id, "ip" on client_ip
    "run":    [("user", 20, 60), ("ip", 60, 60), ("user", 600, 86400), ("ip", 3000, 86400)],
    "submit": [("user", 6, 60),  ("ip", 20, 60), ("user", 300, 86400), ("ip", 1000, 86400)],
}
JUDGE_RUNNING, JUDGE_WAITING, JUDGE_WAIT_S = 2, 4, 60.0
RUN_RUNNING, RUN_WAITING, RUN_WAIT_S = 4, 8, 30.0
MAX_SUBMISSIONS_PER_USER = 500
MAX_CODE_BYTES_PER_USER = 8_000_000
MAX_CHAT_TURNS_PER_USER = 2000      # used by W3 (8.8)
BUSY_MSG = "The judge is busy right now. Try again in a few seconds."
FAST_MSG = "You're sending code too fast. Wait a minute and try again."
FULL_MSG = "This browser has hit the practice limit for saved submissions."


class RateLimiter:            # in-memory sliding windows; one lock => check+record is atomic
    def __init__(self):
        self.lock = threading.Lock()
        self.events = {}
        self.calls = 0

    def try_acquire(self, kind, user, ip, now=None) -> bool:
        now = time.time() if now is None else now
        with self.lock:
            self.calls += 1
            if self.calls % 1000 == 0:
                self._prune(now)
            keys = []
            for scope, limit, window in RULES.get(kind, []):
                k = (kind, scope, window, user if scope == "user" else ip)
                dq = self.events.setdefault(k, collections.deque())
                while dq and dq[0] <= now - window:
                    dq.popleft()
                if len(dq) >= limit:
                    return False
                keys.append(k)
            for k in keys:
                self.events[k].append(now)
            return True

    def _prune(self, now):   # drop keys whose deque is empty after expiring old events
        for k in list(self.events):
            dq = self.events[k]
            while dq and dq[0] <= now - k[2]:
                dq.popleft()
            if not dq:
                del self.events[k]


class Gate:                   # bounded queue: at most running+waiting requests inside, the rest get BUSY at once
    def __init__(self, running, waiting, wait_s):
        self.sem = threading.BoundedSemaphore(running)
        self.cap = running + waiting
        self.wait_s = wait_s
        self.n = 0
        self.lock = threading.Lock()

    def reserve(self) -> bool:
        with self.lock:
            if self.n >= self.cap:
                return False
            self.n += 1
            return True

    def cancel(self):
        with self.lock:
            self.n -= 1

    def acquire(self) -> bool:            # call only after reserve() == True
        if self.sem.acquire(timeout=self.wait_s):
            return True
        self.cancel()
        return False

    def release(self):
        self.sem.release()
        self.cancel()
