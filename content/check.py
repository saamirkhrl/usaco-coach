"""Prove every problem pack is consistent. Exit 1 on any failure; prints ALL OK when clean."""
import json
import random
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "server"))

from library.loader import load_problems  # noqa: E402

CONTENT = ROOT / "content"
FILES = ["problem.json", "statement.md", "samples.json", "ref.py", "brute.py", "gen.py", "validate.py",
         "coach.json", "starter/Main.java", "starter/main.cpp", "starter/main.py"]
META_KEYS = {"id": str, "title": str, "topic": str, "difficulty": int, "lessonId": str, "order": int,
             "timeLimitMs": int, "memoryLimitMb": int, "inputFormat": str, "outputFormat": str}


def tok(s):
    return s.split()


def check_problem(pid, p, errs):
    d = p.dir
    for f in FILES:
        if not (d / f).is_file():
            errs.append(f"{pid}: missing {f}")
    meta = json.loads((d / "problem.json").read_text())
    for k, t in META_KEYS.items():
        if k not in meta or not isinstance(meta[k], t):
            errs.append(f"{pid}: problem.json key {k} missing or wrong type")
    if not 1 <= meta.get("difficulty", 0) <= 5:
        errs.append(f"{pid}: difficulty out of 1-5")
    c = p.coach
    if not (isinstance(c.get("nudge"), str) and isinstance(c.get("explanation"), str)
            and isinstance(c.get("steps"), list) and len(c["steps"]) == 3
            and all(isinstance(s, str) and s for s in c["steps"])):
        errs.append(f"{pid}: coach.json shape wrong")
    for i, s in enumerate(p.samples):
        if not p.is_valid(s["input"]):
            errs.append(f"{pid}: sample {i} invalid input")
        if tok(p.ref.solve(s["input"])) != tok(s["output"]):
            errs.append(f"{pid}: sample {i} output != ref")
        if not s.get("explanation"):
            errs.append(f"{pid}: sample {i} no explanation")
    tests = p.tests()
    if len(tests) < 8:
        errs.append(f"{pid}: only {len(tests)} tests")
    for t in tests:
        try:
            p.validator.validate(t.input)
        except ValueError as e:
            errs.append(f"{pid}: test {t.name} invalid: {e}")
        if tok(p.ref.solve(t.input)) != tok(t.output):
            errs.append(f"{pid}: test {t.name} output != ref")
        if len(t.input.split()) <= 2000 and tok(p.brute.solve(t.input)) != tok(t.output):
            errs.append(f"{pid}: test {t.name} brute != ref")
    rng = random.Random(f"{pid}-check")
    for i in range(500):
        size = 1 + i % 10
        obj = p.gen.generate(rng, size)
        text = p.gen.format(obj)
        try:
            p.validator.validate(text)
        except ValueError as e:
            errs.append(f"{pid}: generated #{i} invalid: {e}")
            break
        if p.gen.parse(text) != obj:
            errs.append(f"{pid}: generated #{i} parse(format(o)) != o")
            break
        if tok(p.gen.format(p.gen.parse(text))) != tok(text):
            errs.append(f"{pid}: generated #{i} round trip differs")
            break
        if tok(p.ref.solve(text)) != tok(p.brute.solve(text)):
            errs.append(f"{pid}: generated #{i} ref != brute on {text!r}")
            break
    # hidden tests round trip
    for o in p.gen.hidden_tests():
        if p.gen.parse(p.gen.format(o)) != o:
            errs.append(f"{pid}: hidden test parse(format(o)) != o")
            break
    return len(tests)


def check_lessons(problems, errs):
    idx = json.loads((CONTENT / "lessons" / "index.json").read_text())
    ids = {e["id"] for e in idx}
    for p in problems.values():
        if p.lesson_id not in ids:
            errs.append(f"{p.id}: lessonId {p.lesson_id} not in lessons/index.json")
    for e in idx:
        if not (CONTENT / "lessons" / f"{e['id']}.md").is_file():
            errs.append(f"lesson {e['id']}: .md missing")
        if not any(p.lesson_id == e["id"] for p in problems.values()):
            errs.append(f"lesson {e['id']}: no problems")


def main():
    t0 = time.time()
    problems = load_problems(CONTENT)
    errs = []
    for pid, p in problems.items():
        before = len(errs)
        n = check_problem(pid, p, errs)
        if len(errs) == before:
            print(f"OK {pid}: {n} tests, 500 ref==brute, 500 valid")
    check_lessons(problems, errs)
    if errs:
        for e in errs:
            print("FAIL", e)
        sys.exit(1)
    print(f"ALL OK ({time.time() - t0:.1f}s)")


if __name__ == "__main__":
    main()
