import json, math, os, queue, re, signal, subprocess, sys, threading, time, traceback
from concurrent.futures import ThreadPoolExecutor

WORK = "/work"
CMD_FILE = "/hs/cmd.json"
UID_BASE = 2000
MAX_SLOTS = 8
CPU_LANGS = ("cpp", "python")      # judged on CPU time; java stays wall-clock (JIT/GC threads inflate CPU)
WALL_FACTOR = 2.0                  # wall backstop for CPU_LANGS = tl * WALL_FACTOR + WALL_PAD_MS
WALL_PAD_MS = 500
CHILD_ENV = {"PATH": "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
             "HOME": "/tmp", "LANG": "C.UTF-8", "TMPDIR": "/tmp"}
SKIP = {"status": "SKIP", "stdout": "", "stderr": "", "timeMs": 0}

def compile_code(req):
    try:
        return _compile(req)
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": "Compiling took too long."}
    except Exception as e:                          # any compile-phase failure is a CE
        return {"ok": False, "error": f"Could not compile your code ({type(e).__name__})."}

def _compile(req):
    lang, code = req["lang"], req["code"]
    if lang == "python":
        path = WORK + "/main.py"
        open(path, "w").write(code)
        try:
            compile(code, "main.py", "exec")   # syntax check only, never executes
        except Exception as e:                 # null bytes -> ValueError, deep nesting -> RecursionError, ...
            return {"ok": False, "error": "".join(traceback.format_exception_only(type(e), e))[-8000:]}
        cmd = ["python3", path]
    elif lang == "cpp":
        path = WORK + "/main.cpp"
        open(path, "w").write(code)
        p = subprocess.run(["g++", "-std=gnu++17", "-O2", "-pipe", "-o", WORK + "/main", path],
                           capture_output=True, text=True, timeout=60)
        if p.returncode != 0:
            return {"ok": False, "error": p.stderr[-8000:] or "compile failed"}
        cmd = [WORK + "/main"]
    elif lang == "java":
        if re.search(r"^\s*package\s+[\w.]+\s*;", code, re.M):
            return {"ok": False, "error": "Remove the 'package ...;' line at the top of your file."}
        m = re.search(r"\bpublic\s+(?:final\s+|abstract\s+)*class\s+([A-Za-z_]\w*)", code) \
            or re.search(r"\bclass\s+([A-Za-z_]\w*)", code)
        name = m.group(1) if m else "Main"
        path = f"{WORK}/{name}.java"
        open(path, "w").write(code)
        p = subprocess.run(["javac", "-proc:none", "-J-Xmx384m", "-J-XX:TieredStopAtLevel=1", "-encoding", "UTF-8",
                            "-d", WORK, path], capture_output=True, text=True, timeout=90)
        if p.returncode != 0:
            return {"ok": False, "error": p.stderr[-8000:] or "compile failed"}
        cmd = ["java", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-XX:-UsePerfData",
               "-Xss64m", "-Xmx{MEM}m", "-cp", WORK, name]
    else:
        return {"ok": False, "error": f"unknown language {lang}"}
    json.dump({"lang": lang, "cmd": cmd}, open(CMD_FILE, "w"))
    return {"ok": True, "error": ""}

def uid_pids(uid):
    out = []
    for d in os.listdir("/proc"):
        if not d.isdigit():
            continue
        try:
            with open(f"/proc/{d}/status") as f:
                txt = f.read()
        except OSError:
            continue
        state, uids = None, []
        for line in txt.splitlines():
            if line.startswith("State:"):
                state = line.split()[1]
            elif line.startswith("Uid:"):
                uids = [int(x) for x in line.split()[1:5]]
        if uid in uids and state != "Z":
            out.append(int(d))
    return out

def kill_uid(uid):
    """Kill every process owned by uid. kill(-1) as that uid is atomic against fork loops."""
    pid = os.fork()
    if pid == 0:
        try:
            os.setresgid(uid, uid, uid)
            os.setresuid(uid, uid, uid)
            os.kill(-1, signal.SIGKILL)
        except BaseException:
            pass
        os._exit(0)
    os.waitpid(pid, 0)
    for _ in range(20):                      # belt and braces
        left = uid_pids(uid)
        if not left:
            return
        for p in left:
            try: os.kill(p, signal.SIGKILL)
            except OSError: pass
        time.sleep(0.01)

def _drain(stream, limit, out, flag):
    """Read stream into out (bytearray) up to limit bytes; set flag['over'] if exceeded (keeps draining)."""
    while True:
        chunk = stream.read(65536)
        if not chunk:
            break
        room = limit - len(out)
        if room > 0:
            out += chunk[:room]
        if len(chunk) > max(room, 0):
            flag["over"] = True
            if flag.get("kill"):
                flag["kill"]()

def run_one(cmd, lang, inp, tl_ms, mem_mb, out_limit, uid):
    cmd = [c.replace("{MEM}", str(mem_mb)) for c in cmd]
    if lang in CPU_LANGS:
        cpu_s = math.ceil(tl_ms / 1000) + 1
        wall_ms = int(tl_ms * WALL_FACTOR) + WALL_PAD_MS
    else:
        cpu_s = int(tl_ms / 1000 * 2) + 2
        wall_ms = tl_ms
    lim = ["prlimit", f"--cpu={cpu_s}:{cpu_s + 1}", "--fsize=16777216", "--core=0"]
    if lang != "java":
        lim += [f"--as={(mem_mb + 64) * 1024 * 1024}", f"--stack={min(mem_mb, 256) * 1024 * 1024}"]
    drop = ["setpriv", f"--reuid={uid}", f"--regid={uid}", "--clear-groups", "--inh-caps=-all"]
    t0 = time.monotonic()
    p = subprocess.Popen(lim + ["--"] + drop + ["--"] + cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE, cwd=WORK, start_new_session=True, env=CHILD_ENV)
    def kill():
        try: os.killpg(p.pid, signal.SIGKILL)
        except Exception: pass
    out, err = bytearray(), bytearray()
    oflag, eflag = {"kill": kill}, {}
    def feed():
        try:
            p.stdin.write(inp.encode()); p.stdin.close()
        except Exception:
            pass
    ts = [threading.Thread(target=feed, daemon=True),
          threading.Thread(target=_drain, args=(p.stdout, out_limit, out, oflag), daemon=True),
          threading.Thread(target=_drain, args=(p.stderr, 65536, err, eflag), daemon=True)]
    for t in ts: t.start()
    deadline = t0 + wall_ms / 1000
    timed_out = False
    while True:
        wpid, wstatus, ru = os.wait4(p.pid, os.WNOHANG)
        if wpid == p.pid:
            break
        if time.monotonic() >= deadline:
            timed_out = True
            kill()
            wpid, wstatus, ru = os.wait4(p.pid, 0)
            break
        time.sleep(0.005)
    t1 = time.monotonic()
    p.returncode = os.waitstatus_to_exitcode(wstatus)   # we reaped it; tell Popen
    kill()
    kill_uid(uid)
    for t in ts[1:]: t.join(timeout=2)
    stdout = out.decode("utf-8", "replace")
    stderr = err.decode("utf-8", "replace")
    cpu_ms = int((ru.ru_utime + ru.ru_stime) * 1000)
    wall = int((t1 - t0) * 1000)
    rc = p.returncode
    if lang in CPU_LANGS:
        tle = timed_out or rc == -signal.SIGXCPU or cpu_ms > tl_ms \
              or (rc == -signal.SIGKILL and cpu_ms >= cpu_s * 1000)
        time_ms = cpu_ms
    else:
        tle = timed_out
        time_ms = wall
    if tle:
        status = "TLE"
    elif oflag.get("over"):
        status, stderr = "RE", (stderr + "\nOutput limit exceeded").strip()
    elif rc != 0:
        status = "RE"
        if rc < 0:
            try: name = signal.Signals(-rc).name
            except Exception: name = str(-rc)
            stderr = (stderr + f"\nKilled by signal {name}").strip()
        elif rc == 137 or rc == 152:   # SIGKILL / SIGXCPU via shell semantics
            stderr = (stderr + "\nKilled (memory or CPU limit)").strip()
    else:
        status = "OK"
    return {"status": status, "stdout": stdout, "stderr": stderr, "timeMs": time_ms}

def run_batch(req):
    meta = json.load(open(CMD_FILE))
    tl, mem = req["timeLimitMs"], req["memoryLimitMb"]
    lim = req.get("outputLimitBytes", 1 << 20)
    par = min(MAX_SLOTS, max(1, req.get("parallel", 1)))
    stop_on = set(req.get("stopOn", []))
    for i in range(MAX_SLOTS):
        kill_uid(UID_BASE + i)
    slots = queue.Queue()
    for i in range(par):
        slots.put(UID_BASE + i)
    stop = threading.Event()
    def task(s):
        if stop.is_set():
            return dict(SKIP)
        uid = slots.get()
        try:
            r = run_one(meta["cmd"], meta["lang"], s, tl, mem, lim, uid)
        finally:
            kill_uid(uid)
            slots.put(uid)
        if r["status"] in stop_on:
            stop.set()
        return r
    with ThreadPoolExecutor(max_workers=par) as ex:
        return list(ex.map(task, req["inputs"]))

if __name__ == "__main__":
    req = json.loads(sys.stdin.read())
    res = compile_code(req) if sys.argv[1] == "compile" else run_batch(req)
    sys.stdout.write(json.dumps(res))
