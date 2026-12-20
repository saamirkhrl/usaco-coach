"""Counterexample shrinker (SPEC 3.3)."""
from __future__ import annotations

import time

from judge.compare import classify

STRESS_PARALLEL = 4
SHRINK_BATCH = 8
SHRINK_MAX_EVALS = 400
MAX_CANDIDATES_PER_ROUND = 3000


def walk(obj, path=()):
    yield path, obj
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from walk(v, path + (k,))
    elif isinstance(obj, (list, tuple)):
        for i, v in enumerate(obj):
            yield from walk(v, path + (i,))


def replace(obj, path, value):
    if not path:
        return value
    k, rest = path[0], path[1:]
    if isinstance(obj, dict):
        new = dict(obj)
        new[k] = replace(obj[k], rest, value)
        return new
    items = list(obj)
    items[k] = replace(obj[k], rest, value)
    return tuple(items) if isinstance(obj, tuple) else items


def measure(obj, text):
    ints = strs = 0
    for _, v in walk(obj):
        if isinstance(v, bool):
            continue
        if isinstance(v, int):
            ints += abs(v)
        elif isinstance(v, str):
            strs += sum(ord(c) for c in v)
    return (len(text.split()), len(text), ints, strs)


def _chunk_removals(seq):
    n = len(seq)
    if n == 0:
        return
    chunk = max(1, n // 2)
    floor = max(1, n // 64)
    while True:
        for start in range(0, n, chunk):
            yield seq[:start] + seq[start + chunk:]
        if chunk <= floor:
            break
        chunk = max(floor, chunk // 2)


def _int_candidates(x):
    if x > 0:
        cands = [0, 1, x // 2, x - 1]
    elif x < 0:
        cands = [0, -1, -((-x) // 2), x + 1]
    else:
        cands = []
    out = []
    for y in cands:
        if abs(y) < abs(x) and y not in out:
            out.append(y)
    return out


def candidates(obj, gen):
    if hasattr(gen, "shrink_extra"):
        yield from gen.shrink_extra(obj)
    nodes = list(walk(obj))
    lists = sorted([(p, v) for p, v in nodes if isinstance(v, list)], key=lambda pv: -len(pv[1]))
    for p, v in lists:
        for s in _chunk_removals(v):
            yield replace(obj, p, s)
    strs = [(p, v) for p, v in nodes if isinstance(v, str)]
    for p, v in sorted(strs, key=lambda pv: -len(pv[1])):
        for s in _chunk_removals(v):
            yield replace(obj, p, s)
    for p, v in nodes:
        if isinstance(v, int) and not isinstance(v, bool):
            for y in _int_candidates(v):
                yield replace(obj, p, y)
    alphabet = sorted({c for _, v in strs for c in v})
    for p, v in strs:
        for i, ch in enumerate(v):
            smaller = [c for c in alphabet if c < ch][:2]
            for c in smaller:
                yield replace(obj, p, v[:i] + c + v[i + 1:])


class Evaluator:
    """Runs user code (in the open sandbox) and the reference (host) and classifies."""

    def __init__(self, problem, sb, time_limit_ms, deadline, max_evals=SHRINK_MAX_EVALS):
        self.problem = problem
        self.sb = sb
        self.time_limit_ms = time_limit_ms
        self.deadline = deadline
        self.max_evals = max_evals
        self.evals = 0

    @property
    def capped(self):
        return time.monotonic() > self.deadline

    def out_of_budget(self):
        return time.monotonic() > self.deadline or self.evals >= self.max_evals

    def run(self, texts, parallel=STRESS_PARALLEL):
        """-> list of (kind, RunResult, expected) in input order"""
        results = self.sb.run_many(texts, self.time_limit_ms, self.problem.memory_limit_mb, parallel=parallel)
        self.evals += len(texts)
        out = []
        for t, r in zip(texts, results):
            exp = self.problem.ref_solve(t)
            out.append((classify(r, exp), r, exp))
        return out


def shrink(problem, ev, obj, text, kind, res, exp):
    """Greedy: repeatedly take the FIRST candidate (in candidates() order, tested in batches)
    that is smaller by measure, valid, and fails with the same kind. Returns (obj, text, res, exp)."""
    gen = problem.gen
    cur = (obj, text, res, exp)
    cur_m = measure(obj, text)
    while not ev.out_of_budget():
        improved = False
        seen, batch, considered = set(), [], 0

        def flush():
            outs = ev.run([t for _, t in batch])
            for (o, t), (k, r, e) in zip(batch, outs):
                if k == kind:
                    return (o, t, r, e)
            return None

        for cand in candidates(cur[0], gen):
            considered += 1
            if considered > MAX_CANDIDATES_PER_ROUND:
                break
            try:
                t = gen.format(cand)
            except Exception:
                continue  # candidate is not even formattable (e.g. an emptied grid): skip it
            if t in seen:
                continue
            seen.add(t)
            if not measure(cand, t) < cur_m:
                continue
            if not problem.is_valid(t):
                continue
            batch.append((cand, t))
            if len(batch) == SHRINK_BATCH:
                hit = flush()
                batch = []
                if hit:
                    cur, improved = hit, True
                    break
                if ev.out_of_budget():
                    break
        if not improved and batch and not ev.out_of_budget():
            hit = flush()
            if hit:
                cur, improved = hit, True
        if not improved:
            break
        cur_m = measure(cur[0], cur[1])
    return cur
