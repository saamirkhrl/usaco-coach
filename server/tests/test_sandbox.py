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
            'try:\n'
            '    open("/etc/x", "w").write("1")\n'
            '    print("rw")\n'
            'except Exception:\n'
            '    print("ro")\n')
    r = run_prog("python", code)
    assert r.status == "OK"
    assert r.stdout.split() == ["False", "ro"]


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
