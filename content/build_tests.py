"""Write tests/NN.in and NN.out for each problem: samples first, then gen.hidden_tests(), outputs from ref.

Usage: python content/build_tests.py [problem-id ...]
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "server"))

from library.loader import load_problems  # noqa: E402


def main(ids):
    problems = load_problems(ROOT / "content")
    todo = ids or list(problems)
    for pid in todo:
        p = problems[pid]
        tdir = p.dir / "tests"
        tdir.mkdir(exist_ok=True)
        for f in list(tdir.glob("*.in")) + list(tdir.glob("*.out")):
            f.unlink()
        inputs = [s["input"] for s in p.samples] + [p.gen.format(o) for o in p.gen.hidden_tests()]
        for i, text in enumerate(inputs, 1):
            (tdir / f"{i:02d}.in").write_text(text)
            (tdir / f"{i:02d}.out").write_text(p.ref.solve(text).rstrip("\n") + "\n")
        print(f"{pid}: wrote {len(inputs)} tests")


if __name__ == "__main__":
    main(sys.argv[1:])
