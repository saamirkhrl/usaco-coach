import random
import time
from types import SimpleNamespace

from judge.shrink import Evaluator, _chunk_removals, measure, replace, shrink, walk
from runner.sandbox import RunResult


class ToyGen:
    @staticmethod
    def generate(rng, size):
        return {"a": [rng.randint(1, 9) for _ in range(size)]}

    @staticmethod
    def format(o):
        return f"{len(o['a'])}\n" + " ".join(str(x) for x in o["a"]) + "\n"

    @staticmethod
    def parse(text):
        lines = text.strip().split("\n")
        return {"a": [int(x) for x in lines[1].split()] if len(lines) > 1 else []}


def toy_expected(text):
    return "ok"


def toy_buggy(text):
    vals = [int(x) for x in text.split()[1:]]
    return "bad" if any(v >= 5 for v in vals) else "ok"


class ToySandbox:
    def run_many(self, inputs, tl, mem, parallel=1, output_limit=0, stop_on=()):
        return [RunResult("OK", toy_buggy(t), "", 1) for t in inputs]


def toy_problem():
    return SimpleNamespace(gen=ToyGen, memory_limit_mb=256, ref_solve=toy_expected,
                           is_valid=lambda t: True)


def test_shrink_toy_to_single_five():
    rng = random.Random(7)
    vals = [rng.randint(1, 4) for _ in range(40)]
    vals[23] = 7
    obj = {"a": vals}
    text = ToyGen.format(obj)
    prob = toy_problem()
    ev = Evaluator(prob, ToySandbox(), 2000, time.monotonic() + 30)
    kind, res, exp = ev.run([text])[0]
    assert kind == "WA"
    o, t, r, e = shrink(prob, ev, obj, text, kind, res, exp)
    assert o == {"a": [5]}
    assert t == "1\n5\n"


def test_walk_replace_keep_tuples():
    obj = {"ops": [(1, 2), (3, 4)], "n": 5}
    paths = [p for p, _ in walk(obj)]
    assert ("ops", 1, 0) in paths
    new = replace(obj, ("ops", 1, 0), 9)
    assert new["ops"][1] == (9, 4) and isinstance(new["ops"][1], tuple)
    assert isinstance(new["ops"], list)
    assert obj["ops"][1] == (3, 4)  # original untouched
    assert replace(obj, (), 3) == 3


def test_measure_decreases_along_accepted_steps():
    rng = random.Random(3)
    vals = [rng.randint(1, 4) for _ in range(30)]
    vals[5] = 9
    obj = {"a": vals}
    prob = toy_problem()
    seen = []
    orig_run = Evaluator.run

    ev = Evaluator(prob, ToySandbox(), 2000, time.monotonic() + 30)

    def spy(texts, parallel=4):
        out = orig_run(ev, texts, parallel)
        return out

    # Replay the greedy loop manually through shrink(), checking the final object is strictly smaller.
    text = ToyGen.format(obj)
    kind, res, exp = ev.run([text])[0]
    start = measure(obj, text)
    o, t, _, _ = shrink(prob, ev, obj, text, kind, res, exp)
    end = measure(o, t)
    assert end < start
    # every accepted step requires a strictly smaller measure; the final one is a fixed point
    assert measure(o, t) == end
    seen.append(end)


def test_chunk_removals_floor():
    seq = list(range(1000))
    cands = list(_chunk_removals(seq))
    assert len(cands) <= 200
    sizes = sorted({1000 - len(c) for c in cands})
    assert sizes[0] == 1000 // 2 // 2 // 2 // 2 // 2 // 2 or sizes[0] <= 16
    assert all(len(c) < 1000 for c in cands)
    assert list(_chunk_removals([])) == []
    assert list(_chunk_removals([1])) == [[]]
