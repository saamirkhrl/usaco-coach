import json
import re
import time
from pathlib import Path

import pytest

from judge.compare import classify, input_size, tokens_equal
from judge.judge import judge_submission
from library.loader import load_problems
from runner.sandbox import Sandbox, effective_time_limit, ensure_image

BUGS = Path(__file__).resolve().parents[2] / "eval" / "bugs"
MANIFEST = json.loads((BUGS / "manifest.json").read_text())
TUNED = [m for m in MANIFEST if m["split"] == "tuned"]
CORRECT = [m for m in MANIFEST if m["split"] == "correct"]

# expected kind per tuned bug (SPEC 6.1)
KIND = {"clerk-queue__quadratic": "TLE", "lonely-cows__no-bounds": "RE", "lamp-switches__zero-index": "RE"}

ROWS = []


@pytest.fixture(scope="module", autouse=True)
def _image():
    ensure_image()


@pytest.fixture(scope="module")
def problems():
    return load_problems()


def _id(m):
    return Path(m["file"]).stem


@pytest.mark.parametrize("m", TUNED, ids=_id)
def test_tuned_bug(m, problems):
    problem = problems[m["problem"]]
    code = (BUGS / m["file"]).read_text()
    t0 = time.monotonic()
    res = judge_submission(problem, m["language"], code)
    expected_kind = KIND.get(_id(m), "WA")
    assert res.verdict != "AC"
    assert res.verdict == expected_kind
    cx = res.counterexample
    assert cx is not None
    assert cx.kind == expected_kind
    if "...(truncated" in cx.input:
        # TLE on a big hidden test: the stored input is cut at 4000 chars (SPEC 3.1 truncate), so it cannot
        # be re-run. Re-run the full failing hidden test in a fresh sandbox instead.
        assert cx.kind == "TLE"
        test = next(t for t, row in zip(problem.tests(), res.tests) if row["status"] not in ("AC", "SKIP"))
        check_input, check_expected = test.input, test.output
    else:
        assert tokens_equal(problem.ref_solve(cx.input), cx.expected)
        check_input, check_expected = cx.input, cx.expected
    # fresh sandbox reproduces the failure kind
    with Sandbox(m["language"]) as sb:
        assert sb.compile(code).ok
        r = sb.run(check_input, effective_time_limit(problem.time_limit_ms, m["language"]),
                   problem.memory_limit_mb)
    assert classify(r, check_expected) == cx.kind
    if cx.kind in ("WA", "RE"):
        assert cx.shrunk_size <= 12, cx
    line = (f"{problem.id:15s} {res.verdict:3s} {cx.kind:3s} {cx.original_size}->{cx.shrunk_size} "
            f"{res.search_ms}ms {m['language']} :: {cx.input.strip().replace(chr(10), '|')[:120]}")
    print("TABLE", _id(m), line)
    ROWS.append(line)


@pytest.mark.parametrize("m", CORRECT, ids=_id)
def test_correct_is_ac(m, problems):
    problem = problems[m["problem"]]
    res = judge_submission(problem, m["language"], (BUGS / m["file"]).read_text())
    assert res.verdict == "AC", (res.verdict, res.counterexample)
    assert res.counterexample is None
    assert all(t["status"] == "AC" for t in res.tests)


def test_compile_error(problems):
    problem = problems["lamp-switches"]
    res = judge_submission(problem, "cpp", "int main() { return 0 }\n")
    assert res.verdict == "CE"
    assert res.compile_error
    assert res.counterexample is None


def test_infinite_loop_is_fast_tle(problems):
    t0 = time.monotonic()
    res = judge_submission(problems["lamp-switches"], "python", "while True:\n    pass\n")
    elapsed = time.monotonic() - t0
    print("INFINITE_LOOP_SECONDS", round(elapsed, 2))
    assert res.verdict == "TLE"
    assert res.counterexample is not None and res.counterexample.kind == "TLE"
    assert any(row["status"] == "SKIP" for row in res.tests)
    assert elapsed < 20, elapsed


def test_null_byte_submit_is_ce(problems):
    res = judge_submission(problems["lamp-switches"], "python", "print(1)\x00")
    assert res.verdict == "CE"


@pytest.mark.parametrize("name", ["lamp-switches__r-exclusive.py", "pair-budget__strict-less.py"])
def test_same_submit_same_counterexample(name, problems):
    m = next(x for x in TUNED if Path(x["file"]).name == name)
    problem = problems[m["problem"]]
    code = (BUGS / m["file"]).read_text()
    a = judge_submission(problem, m["language"], code)
    b = judge_submission(problem, m["language"], code)
    assert a.counterexample is not None and b.counterexample is not None
    assert (a.counterexample.input, a.counterexample.expected, a.counterexample.actual) == \
           (b.counterexample.input, b.counterexample.expected, b.counterexample.actual)
    assert a.search_capped is False and b.search_capped is False
