"""Output comparison helpers (SPEC 3.1)."""
from __future__ import annotations


def tokens_equal(a: str, b: str) -> bool:
    return a.split() == b.split()


def input_size(text: str) -> int:
    return len(text.split())


def classify(res, expected: str) -> str:
    """-> "AC" | "WA" | "TLE" | "RE" """
    if res.status == "TLE":
        return "TLE"
    if res.status == "RE":
        return "RE"
    return "AC" if tokens_equal(res.stdout, expected) else "WA"


def truncate(text: str, limit: int = 4000) -> str:
    return text if len(text) <= limit else text[:limit] + f"\n...(truncated, {input_size(text)} tokens total)"
