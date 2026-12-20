"""Host side of the sandbox: a thin wrapper around the docker CLI.

User code only ever runs inside the container (see sandbox/harness.py).
"""
import json
import math
import os
import subprocess
import time
from dataclasses import dataclass
from pathlib import Path

IMAGE = "usaco-coach-sandbox:2"
LANGUAGES = ("java", "cpp", "python")
TIME_MULT = {"cpp": 1.0, "java": 2.0, "python": 2.0}   # USACO style: Java/Python get 2x
OUTPUT_LIMIT = 1 << 20
WALL_FACTOR = 2.0   # mirror of the harness wall backstop for CPU-timed languages

BUILD_SCRIPT = Path(__file__).resolve().parents[2] / "sandbox" / "build.sh"


class SandboxError(Exception):
    """docker missing / container died / bad harness JSON."""


@dataclass
class RunResult:
    status: str      # OK | RE | TLE | SKIP
    stdout: str
    stderr: str
    time_ms: int


@dataclass
class CompileResult:
    ok: bool
    error: str


def effective_time_limit(problem_tl_ms: int, language: str) -> int:
    return int(problem_tl_ms * TIME_MULT[language])


_avail_cache = {"t": 0.0, "v": False}


def sandbox_available() -> bool:
    now = time.monotonic()
    if _avail_cache["t"] and now - _avail_cache["t"] < 30:
        return _avail_cache["v"]
    try:
        p = subprocess.run(["docker", "image", "inspect", IMAGE], capture_output=True, timeout=5)
        ok = p.returncode == 0
    except (OSError, subprocess.SubprocessError):
        ok = False
    _avail_cache["t"], _avail_cache["v"] = now, ok
    return ok


def ensure_image() -> None:
    if sandbox_available():
        return
    try:
        p = subprocess.run([str(BUILD_SCRIPT)], capture_output=True, text=True, timeout=900)
    except (OSError, subprocess.SubprocessError) as e:
        raise SandboxError(f"could not build sandbox image: {e}")
    if p.returncode != 0:
        raise SandboxError("sandbox image build failed: " + (p.stderr or p.stdout)[-2000:])
    _avail_cache["t"] = 0.0
    if not sandbox_available():
        raise SandboxError("sandbox image missing after build")


def _pid_alive(pid: int) -> bool:
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    except OSError:
        return False
    return True


def cleanup_stale() -> int:
    """Remove containers whose owning process is gone. Containers of live processes are kept."""
    try:
        p = subprocess.run(["docker", "ps", "-a", "--filter", "label=usaco-coach=1",
                            "--format", '{{.ID}} {{.Label "usaco-coach.owner"}}'],
                           capture_output=True, text=True, timeout=30)
    except (OSError, subprocess.SubprocessError):
        return 0
    n = 0
    for line in p.stdout.splitlines():
        parts = line.split()
        if not parts:
            continue
        cid = parts[0]
        owner = parts[1] if len(parts) > 1 else ""
        try:
            pid = int(owner)
        except ValueError:
            pid = None
        if pid is not None and pid > 0 and _pid_alive(pid):
            continue
        try:
            subprocess.run(["docker", "rm", "-f", cid], capture_output=True, timeout=30)
            n += 1
        except (OSError, subprocess.SubprocessError):
            pass
    return n


class Sandbox:
    def __init__(self, language: str):
        if language not in LANGUAGES:
            raise ValueError(f"unknown language {language}")
        self.language = language
        self.cid = None

    def __enter__(self):
        self.start()
        return self

    def __exit__(self, *a):
        self.close()

    def start(self):
        cmd = ["docker", "run", "-d", "--rm", "--init", "--label", "usaco-coach=1",
               "--label", f"usaco-coach.owner={os.getpid()}",
               "--network", "none", "--read-only",
               "--user", "0:0", "--cap-drop", "ALL", "--cap-add", "SETUID", "--cap-add", "SETGID",
               "--cap-add", "KILL", "--security-opt", "no-new-privileges",
               "--tmpfs", "/work:rw,exec,nosuid,size=64m,mode=755",
               "--tmpfs", "/tmp:rw,exec,nosuid,size=64m,mode=1777",
               "--tmpfs", "/hs:rw,noexec,nosuid,size=1m,mode=700",
               "--pids-limit", "256", "--memory", "1024m", "--memory-swap", "1024m", "--cpus", "4",
               "--ulimit", "nofile=256:256", "-e", "HOME=/tmp",
               IMAGE, "sleep", "infinity"]
        try:
            p = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        except (OSError, subprocess.SubprocessError) as e:
            raise SandboxError(f"docker run failed: {e}")
        if p.returncode != 0:
            raise SandboxError("docker run failed: " + p.stderr[-2000:])
        self.cid = p.stdout.strip()

    def _exec(self, sub: str, payload: dict, timeout_s: float):
        if not self.cid:
            raise SandboxError("sandbox not started")
        try:
            p = subprocess.run(["docker", "exec", "-i", self.cid, "python3", "/opt/harness/harness.py", sub],
                               input=json.dumps(payload), capture_output=True, text=True, timeout=timeout_s)
        except subprocess.TimeoutExpired:
            raise SandboxError(f"sandbox {sub} timed out")
        except OSError as e:
            raise SandboxError(f"docker exec failed: {e}")
        if p.returncode != 0:
            raise SandboxError(f"harness {sub} exited {p.returncode}: {p.stderr[-2000:]}")
        try:
            return json.loads(p.stdout)
        except ValueError:
            raise SandboxError("bad harness output: " + (p.stderr or p.stdout)[-2000:])

    def compile(self, code: str) -> CompileResult:
        r = self._exec("compile", {"lang": self.language, "code": code}, 120)
        return CompileResult(ok=bool(r["ok"]), error=r.get("error", ""))

    def run_many(self, inputs: list[str], time_limit_ms: int, memory_limit_mb: int,
                 parallel: int = 1, output_limit: int = OUTPUT_LIMIT,
                 stop_on=()) -> list[RunResult]:
        if not inputs:
            return []
        parallel = max(1, parallel)
        timeout = math.ceil(len(inputs) / parallel) * (time_limit_ms / 1000 * WALL_FACTOR + 2.0) + 20
        res = self._exec("run", {"inputs": inputs, "timeLimitMs": time_limit_ms,
                                 "memoryLimitMb": memory_limit_mb, "parallel": parallel,
                                 "outputLimitBytes": output_limit,
                                 "stopOn": list(stop_on)}, timeout)
        return [RunResult(status=r["status"], stdout=r["stdout"], stderr=r["stderr"], time_ms=r["timeMs"])
                for r in res]

    def run(self, stdin: str, time_limit_ms: int, memory_limit_mb: int) -> RunResult:
        return self.run_many([stdin], time_limit_ms, memory_limit_mb)[0]

    def close(self):
        cid, self.cid = self.cid, None
        if not cid:
            return
        try:
            subprocess.run(["docker", "rm", "-f", cid], capture_output=True, timeout=30)
        except Exception:
            pass
