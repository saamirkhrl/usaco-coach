"""Real Docker + real uvicorn on a free port: 40 simultaneous infinite-loop submits must not starve /api/health."""
import os
import socket
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

import httpx
import pytest

from runner.sandbox import ensure_image

SERVER_DIR = Path(__file__).resolve().parents[1]
LOOP = "while True:\n    pass\n"


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture()
def server():
    ensure_image()
    port = free_port()
    assert port not in (8787, 8788, 5173, 5174)
    env = dict(os.environ, DB_PATH=str(Path(tempfile.mkdtemp(prefix="usaco-load-")) / "load.sqlite"),
               LLM_PROVIDER="fake")
    env.pop("TRUSTED_PROXY", None)
    proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1",
                             "--port", str(port), "--no-proxy-headers"],
                            cwd=str(SERVER_DIR), env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f"http://127.0.0.1:{port}"
    try:
        deadline = time.time() + 30
        while True:
            try:
                if httpx.get(base + "/api/health", timeout=5).status_code == 200:
                    break
            except httpx.HTTPError:
                pass
            if time.time() > deadline or proc.poll() is not None:
                raise RuntimeError("server did not start")
            time.sleep(0.3)
        httpx.get(base + "/api/health", timeout=30)  # warm the sandbox-availability cache
        yield base
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


def test_burst_of_tle_submits(server):
    results = [None] * 40

    def go(i):
        try:
            r = httpx.post(server + "/api/submit", headers={"X-User-Id": f"load-{i}"}, timeout=180,
                           json={"problemId": "lamp-switches", "language": "python", "code": LOOP})
            results[i] = (r.status_code, r.json())
        except Exception as e:  # noqa: BLE001
            results[i] = (-1, str(e))

    ts = [threading.Thread(target=go, args=(i,)) for i in range(40)]
    [t.start() for t in ts]
    time.sleep(1.0)
    t0 = time.time()
    h = httpx.get(server + "/api/health", timeout=10)
    health_s = time.time() - t0
    print(f"\nhealth during burst: {h.status_code} in {health_s:.3f}s")
    [t.join() for t in ts]
    ok = [r for r in results if r[0] == 200]
    busy = [r for r in results if r[0] == 429 and r[1]["error"]["code"] == "BUSY"]
    print(f"200s={len(ok)} BUSY={len(busy)}")
    assert h.status_code == 200 and health_s < 1.0
    assert 2 <= len(ok) <= 6
    assert all(r[1]["verdict"] == "TLE" for r in ok)
    assert len(ok) + len(busy) == 40
    assert len(busy) >= 34
