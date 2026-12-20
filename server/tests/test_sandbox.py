import subprocess
import time

import pytest

from runner.sandbox import Sandbox, ensure_image

TL, MEM = 2000, 256

JAVA_HELLO = 'public class Main { public static void main(String[] a) { System.out.println("hello"); } }'
CPP_HELLO = '#include <cstdio>\nint main(){ puts("hello"); return 0; }'
PY_HELLO = 'print("hello")'


@pytest.fixture(scope="module", autouse=True)
def image():
    ensure_image()


def run_prog(lang, code, stdin="", tl=TL, mem=MEM):
    with Sandbox(lang) as sb:
        c = sb.compile(code)
        assert c.ok, c.error
        return sb.run(stdin, tl, mem)


@pytest.mark.parametrize("lang,code", [("java", JAVA_HELLO), ("cpp", CPP_HELLO), ("python", PY_HELLO)])
def test_hello(lang, code):
    r = run_prog(lang, code)
    assert r.status == "OK", r
    assert r.stdout.strip() == "hello"


def test_echo_sum():
    r = run_prog("python", "a, b = map(int, input().split())\nprint(a + b)\n", "2 3\n")
    assert r.status == "OK"
    assert r.stdout.strip() == "5"


def test_java_class_not_main():
    code = 'public class Solution { public static void main(String[] a) { System.out.println("hello"); } }'
    r = run_prog("java", code)
    assert r.status == "OK", r
    assert r.stdout.strip() == "hello"


@pytest.mark.parametrize("lang,code", [("python", "while True: pass\n"),
                                       ("cpp", "int main(){ for(;;); }\n")])
def test_infinite_loop_tle(lang, code):
    r = run_prog(lang, code, tl=1000)
    assert r.status == "TLE"
    assert 1000 <= r.time_ms < 4000


def test_compile_errors():
    with Sandbox("cpp") as sb:
        c = sb.compile("int main(){ int x = 1 return 0; }")
        assert not c.ok and c.error.strip()
    with Sandbox("python") as sb:
        c = sb.compile("def f(:\n  pass\n")
        assert not c.ok and c.error.strip()
    with Sandbox("java") as sb:
        c = sb.compile("package foo;\npublic class Main { public static void main(String[] a) {} }")
        assert not c.ok and c.error.strip()


def test_runtime_errors():
    r = run_prog("python", 'raise ValueError("boom")\n')
    assert r.status == "RE"
    assert "ValueError" in r.stderr
    r = run_prog("cpp", "int main(){ int *p = nullptr; *p = 1; return 0; }")
    assert r.status == "RE"


def test_fork_bomb():
    t0 = time.monotonic()
    r = run_prog("python", "import os\nwhile True: os.fork()\n", tl=2000)
    assert r.status in {"TLE", "RE"}
    assert time.monotonic() - t0 < 30


def test_network_blocked():
    code = ('import socket\n'
            'try:\n'
            '    socket.create_connection(("1.1.1.1", 53), timeout=2)\n'
            '    print("open")\n'
            'except Exception:\n'
            '    print("blocked")\n')
    r = run_prog("python", code)
    assert r.status == "OK"
    assert r.stdout.strip() == "blocked"


def test_fs_isolation():
    code = ('import os\n'
            'print(os.path.exists("/Users"))\n'
            'for p in ("/etc/x", "/work/x"):\n'
            '    try:\n'
            '        open(p, "w").write("1")\n'
            '        print("rw")\n'
            '    except Exception:\n'
            '        print("ro")\n'
            'open("/tmp/ok", "w").write("1")\n'
            'print("tmp")\n')
    r = run_prog("python", code)
    assert r.status == "OK"
    assert r.stdout.split() == ["False", "ro", "ro", "tmp"]


def test_output_cap():
    with Sandbox("python") as sb:
        assert sb.compile('while True: print("x" * 100)\n').ok
        r = sb.run_many([""], TL, MEM, output_limit=10000)[0]
    assert r.status == "RE"
    assert "Output limit" in r.stderr
    assert len(r.stdout) <= 10000


def test_memory_limit():
    code = ('#include <vector>\n#include <cstring>\n'
            'int main(){ std::vector<char> v(600u*1024*1024); memset(v.data(), 1, v.size()); return v[12345] == 1 ? 0 : 1; }')
    r = run_prog("cpp", code, mem=256)
    assert r.status == "RE", r


def test_run_many_order_parallel():
    with Sandbox("python") as sb:
        assert sb.compile("print(input())\n").ok
        res = sb.run_many([str(i) + "\n" for i in range(12)], TL, MEM, parallel=4)
    assert [r.stdout.strip() for r in res] == [str(i) for i in range(12)]
    assert all(r.status == "OK" for r in res)


def test_close_removes_container():
    sb = Sandbox("python")
    sb.start()
    cid = sb.cid
    sb.close()
    sb.close()  # idempotent
    out = subprocess.run(["docker", "ps", "-q", "--filter", f"id={cid}"], capture_output=True, text=True)
    assert out.stdout.strip() == ""


def test_cleanup_stale_keeps_live_owner():
    import subprocess
    from runner.sandbox import Sandbox, cleanup_stale
    with Sandbox("python") as sb:
        cleanup_stale()
        p = subprocess.run(["docker", "ps", "-q", "--filter", f"id={sb.cid}"], capture_output=True, text=True)
        assert p.stdout.strip()


SETSID_CODE = """import os, sys, time
s = sys.stdin.read().strip()
if s == "spawn":
    if os.fork() == 0:
        os.setsid()
        if os.fork() == 0:
            open("/tmp/d.pid", "w").write(str(os.getpid()))
            time.sleep(60)
        os._exit(0)
    time.sleep(0.3)
    print("spawned")
else:
    time.sleep(0.3)
    pid = int(open("/tmp/d.pid").read())
    print("alive" if os.path.exists("/proc/%d" % pid) else "dead")
"""


def test_setsid_survivor_killed():
    with Sandbox("python") as sb:
        assert sb.compile(SETSID_CODE).ok
        res = sb.run_many(["spawn", "check"], 2000, 256, parallel=1)
        assert [r.stdout.strip() for r in res] == ["spawned", "dead"], res
        res = sb.run_many(["check"], 2000, 256, parallel=1)
        assert [r.stdout.strip() for r in res] == ["dead"], res


HARNESS_PROBE = """import os
bad = []
def attempt(label, fn):
    try:
        fn()
        bad.append(label)
    except Exception:
        pass
for d in os.listdir("/proc"):
    if not d.isdigit():
        continue
    try:
        cmd = open("/proc/%s/cmdline" % d, "rb").read()
    except Exception:
        continue
    if b"harness.py" not in cmd:
        continue
    pid = int(d)
    attempt("fd1", lambda: open("/proc/%d/fd/1" % pid, "w"))
    attempt("mem", lambda: open("/proc/%d/mem" % pid, "rb"))
    attempt("kill", lambda: os.kill(pid, 9))
attempt("hs", lambda: open("/hs/cmd.json", "w"))
attempt("work", lambda: open("/work/x", "w"))
print("ok" if not bad else "leak:" + ",".join(bad))
"""


def test_cannot_touch_harness():
    with Sandbox("python") as sb:
        assert sb.compile(HARNESS_PROBE).ok
        r = sb.run("", TL, MEM)
        assert r.status == "OK", r
        assert r.stdout.strip() == "ok", r
        assert sb.compile(PY_HELLO).ok
        r2 = sb.run("", TL, MEM)
        assert r2.status == "OK" and r2.stdout.strip() == "hello"


def test_python_null_byte_is_ce():
    with Sandbox("python") as sb:
        c = sb.compile("print(1)\x00\n")
        assert not c.ok and c.error.strip()
        c = sb.compile("(" * 200 + "1" + ")" * 200 + "\n")   # either outcome is fine, never an exception
        assert c.ok in (True, False)


def test_cpu_time_not_wall():
    with Sandbox("python") as sb:
        assert sb.compile("import time; time.sleep(1.5); print(1)\n").ok
        assert sb.run("", 1000, MEM).status == "OK"
    with Sandbox("python") as sb:
        assert sb.compile("import time; time.sleep(5); print(1)\n").ok
        assert sb.run("", 1000, MEM).status == "TLE"
    with Sandbox("python") as sb:
        assert sb.compile("while True: pass\n").ok
        assert sb.run("", 1000, MEM).status == "TLE"


def test_stop_on_tle():
    # Spec used parallel=2, but then the idle second slot finishes the cheap inputs while "loop" spins
    # (~2s of CPU before SIGXCPU), so nothing is left to skip. parallel=1 makes the order deterministic.
    code = 'import sys\ns = sys.stdin.read().strip()\nwhile s == "loop": pass\nprint(s)\n'
    with Sandbox("python") as sb:
        assert sb.compile(code).ok
        res = sb.run_many(["a", "b", "loop", "c", "d", "e"], 1000, MEM, parallel=1, stop_on=("TLE",))
    st = [r.status for r in res]
    assert st[:3] == ["OK", "OK", "TLE"], st
    assert st[-2:] == ["SKIP", "SKIP"], st
    assert "TLE" not in st[3:], st
    assert all(r.stdout == "" and r.time_ms == 0 for r in res[3:])
