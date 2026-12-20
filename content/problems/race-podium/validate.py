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
    (n,) = _ints(lines[0], 1, 3, 1000, "line 1")
    if len(lines) != 1 + n:
        raise ValueError(f"expected {1 + n} lines, got {len(lines)}")
    seen = set()
    for i in range(n):
        parts = lines[1 + i].split(" ")
        if len(parts) != 2:
            raise ValueError(f"line {2 + i}: expected 'name time'")
        name, ts = parts
        if not re.fullmatch(r"[a-z]{1,10}", name):
            raise ValueError(f"line {2 + i}: bad name {name!r}")
        if name in seen:
            raise ValueError(f"line {2 + i}: duplicate name {name!r}")
        seen.add(name)
        _ints(ts, 1, 1, 10**6, f"line {2 + i} time")
