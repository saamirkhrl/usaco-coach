#!/usr/bin/env python3
"""Offline eval: run every planted-bug program through the real judge (SPEC 6.5)."""
from __future__ import annotations

import argparse
import json
import statistics
import sys
import time
from collections import OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "server"))

from app import config  # noqa: E402
from coach.habits import classify_habit, evidence_habit  # noqa: E402
from coach.providers import (STATS, FakeProvider, LLMError, fallback_count, get_provider,  # noqa: E402
                             reset_provider)
from judge.compare import classify, tokens_equal  # noqa: E402
from judge.judge import judge_submission  # noqa: E402
from library.loader import load_problems  # noqa: E402
from runner.sandbox import Sandbox, effective_time_limit, ensure_image  # noqa: E402

BUGS = ROOT / "eval" / "bugs"
SPLIT_ORDER = ["tuned", "heldout", "correct"]


class CappedProvider:
    """Wraps a provider; raises LLMError("cap") after max_calls calls."""

    def __init__(self, inner, max_calls):
        self.inner, self.max_calls, self.n = inner, max_calls, 0
        self.name = inner.name

    def complete(self, **kw):
        if self.n >= self.max_calls:
            raise LLMError("cap")
        self.n += 1
        return self.inner.complete(**kw)


def verify(problem, language, code, res):
    """Returns (ok, reason). Re-runs in a fresh Sandbox."""
    cx = res.counterexample
    tl = effective_time_limit(problem.time_limit_ms, language)
    if "...(truncated" in cx.input:
        test = next((t for t, row in zip(problem.tests(), res.tests) if row["status"] != "AC"), None)
        if test is None:
            return False, "truncated input and no failing hidden test"
        inp, expected = test.input, test.output
    else:
        inp = cx.input
        expected = problem.ref_solve(inp)
        if not tokens_equal(expected, cx.expected):
            return False, "reference answer disagrees with the stored expected output"
    with Sandbox(language) as sb:
        if not sb.compile(code).ok:
            return False, "re-run compile failed"
        r = sb.run(inp, tl, problem.memory_limit_mb)
    kind = classify(r, expected)
    if kind == "AC":
        return False, "re-run on the counterexample passed"
    if cx.kind == "TLE" and kind != "TLE":
        return False, f"TLE counterexample re-ran as {kind}"
    return True, ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--split")
    ap.add_argument("--problem")
    ap.add_argument("--llm", choices=["fake", "anthropic"], default="fake")
    ap.add_argument("--out")
    ap.add_argument("--max-calls", type=int, default=40)
    args = ap.parse_args()
    out_path = Path(args.out) if args.out else \
        ROOT / "eval" / ("results.json" if args.llm == "fake" else "results-llm.json")
    manifest = json.loads((BUGS / "manifest.json").read_text())
    entries = [m for m in manifest
               if (not args.split or m["split"] == args.split)
               and (not args.problem or m["problem"] == args.problem)]
    entries.sort(key=lambda m: SPLIT_ORDER.index(m["split"]))
    ensure_image()
    problems = load_problems()
    if args.llm == "anthropic":
        config.load_env()
        reset_provider()
        real = get_provider()
        if real.name != "anthropic":
            print("no API key configured", file=sys.stderr)
            sys.exit(2)
        provider = CappedProvider(real, args.max_calls)
    else:
        provider = FakeProvider()
    rows = []
    for m in entries:
        problem = problems[m["problem"]]
        code = (BUGS / m["file"]).read_text()
        slug = Path(m["file"]).stem.split("__", 1)[-1]
        t0 = time.monotonic()
        res = judge_submission(problem, m["language"], code)
        cx = res.counterexample
        habit = classify_habit(provider, problem, res.verdict, cx, code, m["language"])
        habit_src = "none" if habit is None else \
            ("evidence" if evidence_habit(res.verdict, cx, m["language"]) else "model")
        row = {"split": m["split"], "problem": m["problem"], "slug": slug, "language": m["language"],
               "label": m["label"], "verdict": res.verdict, "kind": cx.kind if cx else "-",
               "original": cx.original_size if cx else None, "shrunk": cx.shrunk_size if cx else None,
               "src": None, "habit": habit or "-", "habit_src": habit_src, "caught": False, "ok": None, "reason": ""}
        if m["split"] == "correct":
            row["ok"] = res.verdict == "AC"
            if not row["ok"]:
                row["reason"] = f"false positive: verdict {res.verdict}"
        elif res.verdict == "AC":
            row["reason"] = "judge returned AC (bug not caught)"
        elif res.verdict == "CE":
            row["reason"] = "compile error in planted bug file"
        elif cx is None:
            row["reason"] = "no counterexample produced"
        else:
            row["src"] = "hidden" if cx.kind == "TLE" and cx.shrunk_size == cx.original_size else "search"
            try:
                ok, why = verify(problem, m["language"], code, res)
            except Exception as e:  # report, do not crash the run
                ok, why = False, f"verification error: {e}"
            row["caught"], row["reason"] = ok, why
        row["secs"] = round(time.monotonic() - t0, 1)
        rows.append(row)
        print(f"  done {m['file']} -> {row['verdict']} {row['kind']} {row['secs']}s", file=sys.stderr, flush=True)

    # table
    hdr = f"{'split':8s} {'problem':15s} {'slug':18s} {'lang':6s} {'label':10s} {'verdict':7s} {'kind':4s} " \
          f"{'orig->shrunk':>13s} {'src':6s} {'habit':10s} {'caught':6s} {'secs':>6s}"
    print(hdr)
    print("-" * len(hdr))
    for r in rows:
        size = f"{r['original']}->{r['shrunk']}" if r["original"] is not None else "-"
        flag = ("ok" if r["ok"] else "FAIL") if r["split"] == "correct" else ("yes" if r["caught"] else "NO")
        print(f"{r['split']:8s} {r['problem']:15s} {r['slug']:18s} {r['language']:6s} {r['label']:10s} "
              f"{r['verdict']:7s} {r['kind']:4s} {size:>13s} {(r['src'] or '-'):6s} {r['habit']:10s} "
              f"{flag:6s} {r['secs']:>6.1f}")

    # summary
    summary = OrderedDict()
    print()
    for split in SPLIT_ORDER:
        rs = [r for r in rows if r["split"] == split]
        if not rs:
            continue
        if split == "correct":
            fp = [r for r in rs if not r["ok"]]
            s = {"total": len(rs), "false_positives": len(fp)}
            print(f"[{split}] controls={len(rs)} false positives={len(fp)}")
            summary[split] = s
            continue
        caught = [r for r in rs if r["caught"]]
        nontle = [r for r in caught if r["kind"] != "TLE"]
        ratios = [r["shrunk"] / r["original"] for r in nontle if r["original"]]
        sizes = [r["shrunk"] for r in nontle]
        habit_ok = [r for r in caught if r["habit"] == r["label"]]
        labeled = [r for r in caught if r["habit"] != "-"]
        abstain = 1 - len(labeled) / len(caught) if caught else None
        s = {"total": len(rs), "caught": len(caught),
             "catch_rate": round(len(caught) / len(rs), 3),
             "avg_shrink_ratio": round(statistics.mean(ratios), 4) if ratios else None,
             "median_shrunk_size": statistics.median(sizes) if sizes else None,
             "habit_accuracy": round(len(habit_ok) / len(caught), 3) if caught else None,
             "habit_correct": len(habit_ok),
             "labeled": len(labeled), "label_correct": len(habit_ok),
             "label_precision": round(len(habit_ok) / len(labeled), 3) if labeled else None,
             "abstain_rate": round(abstain, 3) if abstain is not None else None}
        summary[split] = s
        print(f"[{split}] catch rate = {len(caught)}/{len(rs)} ({s['catch_rate']:.0%}); "
              f"avg shrink ratio = {s['avg_shrink_ratio']}; median shrunk size = {s['median_shrunk_size']}; "
              f"habit accuracy = {len(habit_ok)}/{len(caught)}")
        ab = f"{abstain:.0%}" if abstain is not None else "n/a"
        print(f"[{split}] labels: shown {len(labeled)}/{len(caught)} (abstain {ab}), "
              f"precision {len(habit_ok)}/{len(labeled)}")
    misses = [r for r in rows if (r["split"] != "correct" and not r["caught"])
              or (r["split"] == "correct" and not r["ok"])]
    print("Misses:" + (" none" if not misses else ""))
    for r in misses:
        print(f"  - {r['split']}/{r['problem']}__{r['slug']}: {r['reason']}")
    wrong_habit = [r for r in rows if r["caught"] and r["habit"] != r["label"]]
    print("Habit mismatches:" + (" none" if not wrong_habit else ""))
    for r in wrong_habit:
        print(f"  - {r['split']}/{r['problem']}__{r['slug']}: predicted {r['habit']}, labeled {r['label']}")

    with STATS.lock:
        calls, tin, tout = STATS.calls, STATS.input_tokens, STATS.output_tokens
    fb = fallback_count()
    print(f"LLM calls: {calls} input tokens: {tin} output tokens: {tout} fallbacks: {fb}")

    out = {"generated": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "llm": args.llm, "rows": rows, "summary": summary,
           "llm_calls": calls, "input_tokens": tin, "output_tokens": tout, "fallbacks": fb,
           "misses": [{"split": r["split"], "file": f"{r['problem']}__{r['slug']}", "reason": r["reason"]}
                      for r in misses]}
    out_path.write_text(json.dumps(out, indent=2) + "\n")


if __name__ == "__main__":
    main()
