"""Habit labels and classification (SPEC 4.1)."""
from __future__ import annotations

import re

HABITS = {
    "off_by_one": "Off-by-one",
    "overflow": "Integer overflow",
    "ties": "Ties and equal values",
    "edge_case": "Smallest-case edge",
    "too_slow": "Too slow",
    "wrong_init": "Wrong starting value",
    "misread": "Misread the problem",
    "crash": "Crash (index out of range and friends)",
    "output_format": "Output format",
    "other": "Other",
}

HABIT_SYSTEM = (
    "You label the one habit behind a student's wrong answer on a USACO Bronze style problem. "
    "You are given the problem, the student's code and one small failing input with the expected and "
    "actual output. Pick exactly one label from the list you are given, the one that best names the "
    "kind of slip the student made. Use 'other' if none fits. Do not invent test results. "
    'Reply only as JSON: {"label": "<one label key>"}.'
)


def heuristic_habit(verdict, cx):
    if verdict == "CE" or cx is None:
        return None
    if verdict == "TLE" or cx.kind == "TLE":
        return "too_slow"
    if cx.kind == "RE":
        return "crash"
    ints_in = [int(t) for t in cx.input.split() if re.fullmatch(r"-?\d+", t)]
    if any(abs(v) >= 2**30 for v in ints_in):
        return "overflow"
    e, a = cx.expected.split(), cx.actual.split()
    if any(re.fullmatch(r"-?\d+", t) and abs(int(t)) > 2**31 - 1 for t in e) and e != a:
        return "overflow"
    if len(e) == len(a) == 1 and all(re.fullmatch(r"-?\d+", t) for t in e + a) \
            and abs(int(e[0]) - int(a[0])) == 1:
        return "off_by_one"
    if len(e) != len(a) and a and abs(len(e) - len(a)) == 1:
        return "off_by_one"
    if not a:
        return "output_format"
    return None


def classify_habit(provider, problem, verdict, cx, code, language):
    from coach.providers import parse_json  # local import: avoid cycles

    h = heuristic_habit(verdict, cx)
    if h or verdict in ("CE", "AC") or cx is None:
        return h
    try:
        prompt = (
            f"Problem: {problem.title}\n{problem.statement_md}\n\n"
            f"Student's {language} code:\n{code}\n\n"
            f"Failing input:\n{cx.input}\nExpected output:\n{cx.expected}\nActual output:\n{cx.actual}\n\n"
            "Labels:\n" + "\n".join(f"- {k}: {v}" for k, v in HABITS.items())
        )
        raw = provider.complete(task="habit", system=HABIT_SYSTEM, prompt=prompt,
                                context={"suggested": "other"}, max_tokens=100)
        label = parse_json(raw)["label"]
        return label if label in HABITS else "other"
    except Exception:
        return "other"
