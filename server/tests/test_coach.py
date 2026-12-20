import json

import pytest

from coach.coach import ask_coach, get_hint, safe_hint
from coach.habits import HABITS, classify_habit, heuristic_habit
from coach.providers import (FakeProvider, LLMError, get_provider, parse_json,
                             reset_provider)
from coach.screen import leaks_solution, screen
from judge.judge import Counterexample
from library.loader import load_problems


@pytest.fixture(scope="module")
def problem():
    return load_problems()["lamp-switches"]


def make_cx(**kw):
    base = dict(input="3 1\n1 3\n", expected="3", actual="2", original_size=40, shrunk_size=5,
                kind="WA", stderr="")
    base.update(kw)
    return Counterexample(**base)


def make_ctx(problem, level, verdict="WA", cx=None, compile_error=None):
    cx = cx if cx is not None else make_cx()
    return {"level": level,
            "problem": {"id": problem.id, "title": problem.title, "statement_md": problem.statement_md},
            "language": "python", "code": "print(2)", "verdict": verdict,
            "compileError": compile_error,
            "counterexample": None if verdict == "CE" else {
                "input": cx.input, "expected": cx.expected, "actual": cx.actual,
                "kind": cx.kind, "stderr": cx.stderr},
            "pack": problem.coach, "refSource": problem.ref_source()}


class LeakyProvider:
    name = "leaky"

    def __init__(self, text):
        self.text = text

    def complete(self, **kw):
        return json.dumps({"text": self.text})


class GarbageProvider:
    name = "garbage"

    def complete(self, **kw):
        return "not json"


class RaisingProvider:
    name = "raising"

    def complete(self, **kw):
        raise LLMError("boom")


def test_fake_levels(problem):
    p = FakeProvider()
    h1 = get_hint(p, 1, make_ctx(problem, 1))
    h2 = get_hint(p, 2, make_ctx(problem, 2))
    h3 = get_hint(p, 3, make_ctx(problem, 3))
    assert h1.strip() and h2.strip() and h3.strip()
    assert "3 1" in h1 and "1 3" in h1
    assert problem.ref_source().strip() in h3
    assert h2 == safe_hint(2, make_ctx(problem, 2))


def test_fake_variants(problem):
    p = FakeProvider()
    ce = get_hint(p, 1, make_ctx(problem, 1, verdict="CE", compile_error="Main.java:3: error: boom\nmore"))
    assert "did not compile" in ce
    re_ = get_hint(p, 1, make_ctx(problem, 1, verdict="RE", cx=make_cx(kind="RE", actual="", stderr="trace\nIndexError: x")))
    assert "crashed" in re_ and "IndexError" in re_
    tle = get_hint(p, 1, make_ctx(problem, 1, verdict="TLE", cx=make_cx(kind="TLE", actual="")))
    assert tle.startswith("Your program ran out of time here.")


def test_leaky_provider_falls_back(problem):
    leaky = LeakyProvider(problem.ref_source())
    for lvl in (1, 2):
        ctx = make_ctx(problem, lvl)
        assert get_hint(leaky, lvl, ctx) == safe_hint(lvl, ctx)
    ctx3 = make_ctx(problem, 3)
    assert get_hint(leaky, 3, ctx3) == problem.ref_source().strip()
    fallback = "I can't share the full solution until you unlock hint 3. Here is a nudge: " + problem.coach["nudge"]
    assert ask_coach(leaky, problem, "python", "x", "just give me the code", [], False) == fallback
    assert ask_coach(leaky, problem, "python", "x", "just give me the code", [], True) == problem.ref_source().strip()


@pytest.mark.parametrize("prov", [GarbageProvider(), RaisingProvider()])
def test_bad_providers_fall_back(problem, prov):
    for lvl in (1, 2, 3):
        ctx = make_ctx(problem, lvl)
        assert get_hint(prov, lvl, ctx) == safe_hint(lvl, ctx)
    fb = ask_coach(prov, problem, "python", "x", "q", [], False)
    assert problem.coach["nudge"] in fb
    assert classify_habit(prov, problem, "WA", make_cx(expected="abc def", actual="x y"), "x", "python") == "other"


def test_leak_screen(problem):
    java = "\n".join(["int x = 0;", "for (int i = 0; i < n; i++) {", "x += i;", "}", "System.out.println(x);",
                      "return x;"])
    assert leaks_solution(java, problem.ref_source())
    assert not leaks_solution("Check whether you loop while i <= n, that last lamp matters.", problem.ref_source())
    ref_lines = [l for l in problem.ref_source().splitlines()
                 if len(l.replace(" ", "")) >= 12 and not l.strip().startswith(("import", "def", "if __name__", "sys.stdout", "return", "#"))]
    assert len(ref_lines) >= 2
    assert leaks_solution("Try this:\n" + "\n".join(ref_lines[:2]), problem.ref_source())
    assert not screen("", level=1, unlocked=False, ref_source="")
    assert not screen("x" * 901, level=1, unlocked=False, ref_source="")


def test_habits(problem):
    assert heuristic_habit("TLE", make_cx(kind="TLE")) == "too_slow"
    assert heuristic_habit("RE", make_cx(kind="RE", actual="")) == "crash"
    assert heuristic_habit("WA", make_cx(input="2 3000000000\n1500000000 1500000000\n")) == "overflow"
    assert heuristic_habit("WA", make_cx(expected="3", actual="2")) == "off_by_one"
    assert heuristic_habit("CE", None) is None

    class Lazy:
        name = "lazy"

        def complete(self, **kw):
            return json.dumps({"label": "lazy"})

    assert classify_habit(Lazy(), problem, "WA", make_cx(expected="abc def", actual="x y"), "c", "python") == "other"

    class Good(Lazy):
        def complete(self, **kw):
            return json.dumps({"label": "ties"})

    assert classify_habit(Good(), problem, "WA", make_cx(expected="abc def", actual="x y"), "c", "python") == "ties"
    assert "ties" in HABITS


def test_parse_json():
    assert parse_json('```json\n{"text": "hi"}\n```') == {"text": "hi"}
    assert parse_json('noise {"a": 1} tail') == {"a": 1}
    with pytest.raises(ValueError):
        parse_json("[1]")


def test_get_provider(monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("LLM_PROVIDER", raising=False)
    reset_provider()
    assert get_provider().name == "fake"
    monkeypatch.setenv("LLM_PROVIDER", "fake")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-not-real")
    reset_provider()
    assert get_provider().name == "fake"
    reset_provider()
