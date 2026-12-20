import re

_INT = re.compile(r"[0-9]+")


def _lines(text):
    if not isinstance(text, str):
        raise ValueError("input must be a string")
    if "\r" in text:
        raise ValueError("input must not contain carriage returns")
    if not text.endswith("\n"):
        raise ValueError("input must end with a newline")
    return text[:-1].split("\n")


def _ints(line, count, lo, hi, what):
    parts = line.split(" ")
    if len(parts) != count:
        raise ValueError(f"{what}: expected {count} integers separated by single spaces, got {len(parts)} tokens")
    out = []
    for x in parts:
        if not _INT.fullmatch(x):
            raise ValueError(f"{what}: bad integer {x!r}")
        v = int(x)
        if not (lo <= v <= hi):
            raise ValueError(f"{what}: value {v} out of range [{lo}, {hi}]")
        out.append(v)
    return out


def validate(inp: str) -> None:
    lines = _lines(inp)
    if len(lines) != 1:
        raise ValueError(f"expected 1 line, got {len(lines)}")
    s = lines[0]
    if not (1 <= len(s) <= 100000):
        raise ValueError(f"length {len(s)} out of range [1, 100000]")
    if not re.fullmatch(r"[a-z]+", s):
        raise ValueError("string must contain only lowercase letters a-z")
