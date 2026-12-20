"""Leak screen: model output is untrusted (SPEC 4.3)."""
from __future__ import annotations

import re

MAX_CODE_LINES = {1: 1, 2: 2, None: 3}          # None = chat while hint 3 is locked
LEVEL_CHAR_CAP = {1: 900, 2: 1600, 3: 8000}
CHAT_CHAR_CAP = 1800
CODE_TOKEN = re.compile(r"==|!=|<=|>=|&&|\|\||\+\+|\+=|-=|\*=|/=|%=|->|::|<<|>>|;|\{|\}|\b[A-Za-z_]\w*\(")
CODE_START = re.compile(r"^(for|while|if|elif|else|def|return|public|private|static|class|import|from|#include|"
                        r"using|int|long|double|float|char|bool|boolean|string|String|vector|auto|var|let|const|"
                        r"print|println|System\.|cout|cin|scanf|printf|Scanner|BufferedReader|std::|try|except|"
                        r"switch|case|break|continue|lambda)\b")
ASSIGN = re.compile(r"^[A-Za-z_]\w*(\[[^\]]*\])*\s*(=|\+=|-=|\*=|/=|%=)\s*\S")
PY_BLOCK = re.compile(r"^(for|while|if|elif|else|def|with|try|except)\b.*:$")


def code_tokens(s):
    return len(CODE_TOKEN.findall(s))


def is_code_line(line):
    s = line.strip()
    if len(s) < 3 or s.startswith("```"):
        return False
    return s.endswith((";", "{", "}")) or bool(CODE_START.match(s)) or bool(ASSIGN.match(s)) \
        or bool(PY_BLOCK.match(s)) or code_tokens(s) >= 2


def is_dense(line):
    """A one-liner that packs real code."""
    s = line.strip()
    n = code_tokens(s)
    return n >= 4 or (s.count(";") >= 2 and n >= 2)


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


def leaks_solution(text, ref_source, max_lines=3) -> bool:
    in_fence, code = False, 0
    for l in text.splitlines():
        if l.strip().startswith("```"):
            in_fence = not in_fence
            continue
        if is_dense(l):
            return True
        if (in_fence and l.strip()) or is_code_line(l):
            code += 1
    return code > max_lines or ref_overlap(text, ref_source) >= 2


def screen(text, *, level, unlocked: bool, ref_source: str) -> bool:
    """True = safe to show. level None means chat."""
    cap = CHAT_CHAR_CAP if level is None else LEVEL_CHAR_CAP[level]
    if not text.strip() or len(text) > cap:
        return False
    if level == 3 or (level is None and unlocked):
        return True
    return not leaks_solution(text, ref_source, MAX_CODE_LINES[level])
