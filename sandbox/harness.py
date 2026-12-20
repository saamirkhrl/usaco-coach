import json, os, re, signal, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor

WORK = "/work"
CMD_FILE = WORK + "/.cmd.json"

def compile_code(req):
    lang, code = req["lang"], req["code"]
    if lang == "python":
        path = WORK + "/main.py"
        open(path, "w").write(code)
        try:
            compile(code, "main.py", "exec")   # syntax check only, never executes
        except SyntaxError as e:
            import traceback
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
        p = subprocess.run(["javac", "-J-Xmx384m", "-J-XX:TieredStopAtLevel=1", "-encoding", "UTF-8",
                            "-d", WORK, path], capture_output=True, text=True, timeout=90)
        if p.returncode != 0:
            return {"ok": False, "error": p.stderr[-8000:] or "compile failed"}
        cmd = ["java", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-XX:-UsePerfData",
               "-Xss64m", "-Xmx{MEM}m", "-cp", WORK, name]
    else:
        return {"ok": False, "error": f"unknown language {lang}"}
    json.dump({"lang": lang, "cmd": cmd}, open(CMD_FILE, "w"))
    return {"ok": True, "error": ""}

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

def run_one(cmd, lang, inp, tl_ms, mem_mb, out_limit):
    cmd = [c.replace("{MEM}", str(mem_mb)) for c in cmd]
    lim = ["prlimit", f"--cpu={int(tl_ms / 1000 * 2) + 2}", "--fsize=16777216", "--core=0"]
    if lang != "java":
        lim += [f"--as={(mem_mb + 64) * 1024 * 1024}", f"--stack={min(mem_mb, 256) * 1024 * 1024}"]
    t0 = time.monotonic()
    p = subprocess.Popen(lim + ["--"] + cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE, cwd=WORK, start_new_session=True)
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
    timed_out = False
    try:
        p.wait(timeout=tl_ms / 1000)
    except subprocess.TimeoutExpired:
        timed_out = True
        kill(); p.wait()
    t1 = time.monotonic()
    kill()                      # clean up any children left in the group
    for t in ts[1:]: t.join(timeout=2)
    stdout = out.decode("utf-8", "replace")
    stderr = err.decode("utf-8", "replace")
    if timed_out:
        status = "TLE"
    elif oflag.get("over"):
        status, stderr = "RE", (stderr + "\nOutput limit exceeded").strip()
    elif p.returncode != 0:
        status = "RE"
        if p.returncode < 0:
            try: name = signal.Signals(-p.returncode).name
            except Exception: name = str(-p.returncode)
            stderr = (stderr + f"\nKilled by signal {name}").strip()
        elif p.returncode == 137 or p.returncode == 152:   # SIGKILL / SIGXCPU via shell semantics
            stderr = (stderr + "\nKilled (memory or CPU limit)").strip()
    else:
        status = "OK"
    return {"status": status, "stdout": stdout, "stderr": stderr, "timeMs": int((t1 - t0) * 1000)}

def run_batch(req):
    meta = json.load(open(CMD_FILE))
    tl, mem = req["timeLimitMs"], req["memoryLimitMb"]
    lim, par = req.get("outputLimitBytes", 1 << 20), max(1, req.get("parallel", 1))
    with ThreadPoolExecutor(max_workers=par) as ex:
        return list(ex.map(lambda s: run_one(meta["cmd"], meta["lang"], s, tl, mem, lim), req["inputs"]))

if __name__ == "__main__":
    req = json.loads(sys.stdin.read())
    res = compile_code(req) if sys.argv[1] == "compile" else run_batch(req)
    sys.stdout.write(json.dumps(res))
