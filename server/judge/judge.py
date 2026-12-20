"""Judge a submission and find a small counterexample (SPEC 3.4)."""
from __future__ import annotations

import random
import time
from dataclasses import dataclass

from judge.compare import classify, input_size, truncate
from judge.shrink import Evaluator, measure, shrink
from runner.sandbox import TIME_MULT, Sandbox, effective_time_limit

HIDDEN_PARALLEL = 2
STRESS_BASE_MS = 1000          # stress limit = STRESS_BASE_MS * TIME_MULT[lang]
STRESS_BATCH = 16
STRESS_MAX_BATCHES = 8
STRESS_SEED = 20261220
STRESS_PARALLEL = 4
SHRINK_BATCH = 8
SHRINK_MAX_EVALS = 400
SEARCH_HARD_CAP_S = 90.0       # safety cap only; the search is bounded by counts, not time
SHRINK_HIDDEN_CAP_S = 30.0
MAX_CANDIDATES_PER_ROUND = 3000


@dataclass
class Counterexample:
    input: str
    expected: str
    actual: str
    original_size: int
    shrunk_size: int
    kind: str
    stderr: str


@dataclass
class JudgeResult:
    verdict: str
    compile_error: str | None
    tests: list
    counterexample: Counterexample | None
    first_fail_stderr: str
    search_ms: int
    search_capped: bool = False


def stress_time_limit(language):
    return int(STRESS_BASE_MS * TIME_MULT[language])


def make_cx(text, expected, res, original_size, kind) -> Counterexample:
    return Counterexample(input=truncate(text), expected=truncate(expected.strip()),
                          actual=truncate(res.stdout.strip()), original_size=original_size,
                          shrunk_size=input_size(text), kind=kind, stderr=res.stderr[-4000:])


def judge_submission(problem, language, code, sandbox_cls=Sandbox, budget_s=SEARCH_HARD_CAP_S) -> JudgeResult:
    with sandbox_cls(language) as sb:
        c = sb.compile(code)
        if not c.ok:
            return JudgeResult("CE", c.error[:4000], [], None, "", 0)
        tests = problem.tests()
        tl = effective_time_limit(problem.time_limit_ms, language)
        results = sb.run_many([t.input for t in tests], tl, problem.memory_limit_mb, parallel=HIDDEN_PARALLEL,
                              stop_on=("TLE",))
        rows, first = [], None
        for i, (t, r) in enumerate(zip(tests, results)):
            if r.status == "SKIP":
                rows.append({"n": i + 1, "status": "SKIP", "timeMs": 0})
                continue
            st = classify(r, t.output)
            rows.append({"n": i + 1, "status": st, "timeMs": r.time_ms})
            if st != "AC" and first is None:
                first = i
        if first is None:
            return JudgeResult("AC", None, rows, None, "", 0)
        t0 = time.monotonic()
        kind = rows[first]["status"]
        if kind == "TLE":
            cx = make_cx(tests[first].input, tests[first].output, results[first],
                         input_size(tests[first].input), "TLE")
            capped = False
        else:
            cx, capped = find_counterexample(problem, sb, language, tests[first], kind,
                                             results[first], budget_s)
        return JudgeResult(kind, None, rows, cx, results[first].stderr[-4000:],
                           int((time.monotonic() - t0) * 1000), capped)


def find_counterexample(problem, sb, language, test, kind, result, budget_s):
    """-> (Counterexample, capped)"""
    deadline = time.monotonic() + budget_s
    gen = problem.gen
    # Phase 1: stress on tiny generated inputs
    ev = Evaluator(problem, sb, stress_time_limit(language), deadline)
    rng = random.Random(STRESS_SEED)
    for b in range(STRESS_MAX_BATCHES):
        if ev.out_of_budget():
            break
        max_size = min(10, b + 2)
        pairs = []
        for _ in range(STRESS_BATCH):
            o = gen.generate(rng, rng.randint(1, max_size))
            t = gen.format(o)
            if problem.is_valid(t):
                pairs.append((o, t))
        outs = ev.run([t for _, t in pairs])
        fails = [(measure(o, t), i, o, t, k, r, e)
                 for i, ((o, t), (k, r, e)) in enumerate(zip(pairs, outs)) if k != "AC"]
        if fails:
            _, _, o, t, k, r, e = min(fails, key=lambda f: (f[0], f[1]))
            o2, t2, r2, e2 = shrink(problem, ev, o, t, k, r, e)
            return make_cx(t2, e2, r2, input_size(test.input), k), ev.capped
    capped = ev.capped
    # Phase 2: shrink the failing hidden test (WA/RE only), at the full time limit
    if kind in ("WA", "RE"):
        try:
            o = gen.parse(test.input)
            t = gen.format(o)
        except Exception:
            o = None
        if o is not None and problem.is_valid(t):
            ev2 = Evaluator(problem, sb, effective_time_limit(problem.time_limit_ms, language),
                            time.monotonic() + SHRINK_HIDDEN_CAP_S)
            o2, t2, r2, e2 = shrink(problem, ev2, o, t, kind, result, test.output)
            return make_cx(t2, e2, r2, input_size(test.input), kind), capped or ev2.capped
    # Phase 3: no shrink (e.g. TLE that only shows on big inputs)
    return make_cx(test.input, test.output, result, input_size(test.input), kind), capped
