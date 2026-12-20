"""Habit labels and classification (SPEC 4.1)."""
from __future__ import annotations

import re

from coach.providers import HABIT_MODEL_LABELS as MODEL_LABELS  # noqa: F401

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

HABIT_SYSTEM = """You find the one slip behind a student's wrong answer on a USACO Bronze problem. You get the problem, the
student's code with line numbers, and one small input where the code prints the wrong answer.
Pick one label only if you can point to the exact line of the student's code that causes this wrong output on
this input, and the label clearly names that mistake. Otherwise answer "unclear". Staying silent is better
than guessing.
Labels:
- off_by_one: a loop bound, array index or count is off by one (one step too many or too few, 0-based vs
  1-based). A comparison between two data values is not off_by_one.
- ties: equal data values are handled wrong (a comparison between values uses > where >= is needed or the
  reverse, or equal values are ordered or counted wrong).
- edge_case: a smallest or boundary case is not handled (n = 1, an empty part, the last item or run never counted).
- wrong_init: a variable starts at the wrong value (a max starting at 0, a sum or counter not reset).
- misread: the code follows a different rule than the statement asks for (wrong condition, wrong quantity,
  wrong order of steps).
- output_format: the answer is right but printed in the wrong form (spacing, case, extra text, missing lines).
- overflow: a number gets too big for its type or loses precision (int instead of long, floating point).
- unclear: none of these clearly fits, or you are not sure.
confidence: "high" only if you are sure and the evidence line shows the mistake; otherwise "medium" or "low".
evidence: the one line of the student's code with the mistake, copied exactly, without the line number;
empty if unclear.
Reply only as JSON: {"label": "...", "confidence": "...", "evidence": "..."}"""

INT = re.compile(r"-?\d+")


def evidence_habit(verdict, cx, language):
    """(A) Hard evidence from the failing run. None = no evidence."""
    if verdict in ("AC", "CE") or cx is None:
        return None
    if verdict == "TLE" or cx.kind == "TLE":
        return "too_slow"
    if cx.kind == "RE":
        return "crash"
    if language in ("java", "cpp"):
        if any(abs(int(t)) >= 2**30 for t in cx.input.split() if INT.fullmatch(t)):
            return "overflow"
        e, a = cx.expected.split(), cx.actual.split()
        if e != a and any(INT.fullmatch(t) and abs(int(t)) > 2**31 - 1 for t in e):
            return "overflow"
    return None


def _norm(s):
    return re.sub(r"\s+", "", s)


def grounded(evidence, code):
    if not isinstance(evidence, str):
        return False
    ev = re.sub(r"^\s*\d+\s*[|:]\s*", "", evidence)  # drop a copied line number
    ev = _norm(ev)
    return len(ev) >= 4 and ev in _norm(code)


def model_habit(provider, problem, cx, code, language):
    """(B) Haiku classification; None = unclear."""
    from coach.providers import LLMError, note_fallback, parse_json  # local import: avoid cycles

    numbered = "\n".join(f"{i + 1:3d}| {l}" for i, l in enumerate(code.splitlines()))
    prompt = (f"Problem: {problem.title}\n{problem.statement_md}\n\n"
              f"Student's {language} code (line numbers added):\n{numbered}\n\n"
              f"Failing input:\n{cx.input}\nExpected output:\n{cx.expected}\nStudent's output:\n{cx.actual}\n")
    try:
        raw = provider.complete(task="habit", system=HABIT_SYSTEM, prompt=prompt, context={}, max_tokens=200)
        d = parse_json(raw)
    except LLMError as e:
        note_fallback("habit", str(e))
        return None
    except Exception:
        note_fallback("habit", "parse")
        return None
    label, conf, ev = d.get("label"), d.get("confidence"), d.get("evidence", "")
    if label not in MODEL_LABELS or label == "unclear" or conf != "high" or not grounded(ev, code):
        return None
    return label


def classify_habit(provider, problem, verdict, cx, code, language):
    h = evidence_habit(verdict, cx, language)
    if h or cx is None or cx.kind != "WA":
        return h
    return model_habit(provider, problem, cx, code, language)
