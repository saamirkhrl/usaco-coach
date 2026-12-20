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
    (n,) = _ints(lines[0], 1, 1, 100000, "line 1")
    if len(lines) != 1 + n:
        raise ValueError(f"expected {1 + n} lines, got {len(lines)}")
    for i in range(n):
        parts = lines[1 + i].split(" ")
        if len(parts) != 2:
            raise ValueError(f"line {2 + i}: expected 'a d'")
        _ints(parts[0], 1, 0, 10**9, f"line {2 + i} a")
        _ints(parts[1], 1, 1, 100000, f"line {2 + i} d")
