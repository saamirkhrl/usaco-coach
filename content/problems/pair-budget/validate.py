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
    if len(lines) != 2:
        raise ValueError(f"expected 2 lines, got {len(lines)}")
    n, b = _ints(lines[0], 2, 1, 3000000000, "line 1")
    if not (2 <= n <= 2000):
        raise ValueError(f"N={n} out of range [2, 2000]")
    _ints(lines[1], n, 1, 1500000000, "line 2")
