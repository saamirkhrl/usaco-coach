"""Leak screen: model output is untrusted (SPEC 4.3)."""
from __future__ import annotations

import re

MAX_CODE_LINES = 4
LEVEL_CHAR_CAP = {1: 900, 2: 1600, 3: 8000}
CHAT_CHAR_CAP = 1800
CODE_START = re.compile(r"^(for|while|if|elif|else|def|return|public|private|static|class|import|from|#include|using|int|long|double|string|String|vector|auto|print|System\.out|cout|cin|scanf|printf)\b")
ASSIGN = re.compile(r"^[A-Za-z_]\w*(\[[^\]]*\])*\s*(=|\+=|-=|\*=|/=|%=)\s*\S")


def is_code_line(line):
    s = line.strip()
    if len(s) < 3 or s.startswith("```"):
        return False
    return s.endswith((";", "{", "}")) or bool(CODE_START.match(s)) or bool(ASSIGN.match(s)) \
        or "range(" in s or "for (" in s


def ref_overlap(text, ref_source) -> int:
    flat = re.sub(r"\s+", "", text)
    n = 0
    for line in ref_source.splitlines():
        s = re.sub(r"\s+", "", line)
        if len(s) < 12 or s.startswith(("import", "def", "if__name__", "sys.stdout", "return", "#")):
            continue
        if s in flat:
            n += 1
    return n


def leaks_solution(text, ref_source) -> bool:
    code = sum(1 for l in text.splitlines() if is_code_line(l))
    return code > MAX_CODE_LINES or ref_overlap(text, ref_source) >= 2


def screen(text, *, level, unlocked: bool, ref_source: str) -> bool:
    """True = safe to show. level None means chat."""
    cap = CHAT_CHAR_CAP if level is None else LEVEL_CHAR_CAP[level]
    if not text.strip() or len(text) > cap:
        return False
    if level == 3 or (level is None and unlocked):
        return True
    return not leaks_solution(text, ref_source)
