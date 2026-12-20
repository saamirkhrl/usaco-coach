import json
import sqlite3

import pytest

from coach.coach import ask_coach, get_hint, get_hint_src, safe_hint
from coach.habits import HABITS, classify_habit, evidence_habit, model_habit
from coach.providers import (FakeProvider, LLMError, fallback_count, get_provider, parse_json,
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
    assert get_hint(leaky, 3, ctx3) == safe_hint(3, ctx3)  # level 3 needs explanation + code fields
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
    assert classify_habit(prov, problem, "WA", make_cx(expected="abc def", actual="x y"), "x", "python") is None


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


def test_evidence_habit():
    assert evidence_habit("TLE", make_cx(kind="TLE"), "python") == "too_slow"
    assert evidence_habit("RE", make_cx(kind="RE", actual=""), "python") == "crash"
    big = make_cx(input="2 3000000000\n1500000000 1500000000\n")
    assert evidence_habit("WA", big, "java") == "overflow"
    assert evidence_habit("WA", big, "python") is None
    assert evidence_habit("WA", make_cx(expected="3", actual="2"), "python") is None
    assert evidence_habit("CE", None, "python") is None
    assert evidence_habit("AC", None, "java") is None
    assert "ties" in HABITS


CODE = "n = int(input())\nfor i in range(n + 1):\n    pass\nprint(n)\n"


class StubProvider:
    name = "stub"

    def __init__(self, label="off_by_one", conf="high", evidence="for i in range(n + 1):"):
        self.d = {"label": label, "confidence": conf, "evidence": evidence}

    def complete(self, **kw):
        return json.dumps(self.d)


def test_model_habit(problem):
    cx = make_cx()
    assert model_habit(StubProvider(), problem, cx, CODE, "python") == "off_by_one"
    assert model_habit(StubProvider(evidence="2| for i in range(n + 1):"), problem, cx, CODE, "python") == "off_by_one"
    assert model_habit(StubProvider(evidence="for j in range(n - 7):"), problem, cx, CODE, "python") is None
    assert model_habit(StubProvider(conf="medium"), problem, cx, CODE, "python") is None
    assert model_habit(StubProvider(label="unclear"), problem, cx, CODE, "python") is None
    assert model_habit(StubProvider(label="banana"), problem, cx, CODE, "python") is None
    assert model_habit(FakeProvider(), problem, cx, CODE, "python") is None
    before = fallback_count()
    assert model_habit(RaisingProvider(), problem, cx, CODE, "python") == None  # noqa: E711
    assert fallback_count() == before + 1


def test_classify_habit(problem):
    assert classify_habit(StubProvider(), problem, "WA", make_cx(), CODE, "python") == "off_by_one"
    assert classify_habit(StubProvider(), problem, "RE", make_cx(kind="RE", actual=""), CODE, "python") == "crash"


def test_hint_fallback_counted(problem):
    ctx = make_ctx(problem, 1)
    before = fallback_count()
    text, src = get_hint_src(RaisingProvider(), 1, ctx)
    assert text == safe_hint(1, ctx) and src == "fallback" and fallback_count() == before + 1
    text, src = get_hint_src(FakeProvider(), 1, ctx)
    assert src == "model" and fallback_count() == before + 1
    _, src = get_hint_src(LeakyProvider(problem.ref_source()), 1, ctx)
    assert src == "fallback" and fallback_count() == before + 2


def test_db_adds_source_column(tmp_path):
    from app.db import Database
    path = tmp_path / "old.sqlite"
    c = sqlite3.connect(path)
    c.execute("CREATE TABLE hints(submission_id TEXT, level INTEGER, text TEXT, created_at REAL, "
              "PRIMARY KEY(submission_id, level))")
    c.commit()
    c.close()
    db = Database(path)
    assert "source" in [r["name"] for r in db.query("PRAGMA table_info(hints)")]
    db.close()
    Database(path).close()  # second open must not fail


@pytest.mark.parametrize("text,level,ok", [
    ("n=int(input());a=list(map(int,input().split()));print(sum(1 for x in a if x>0))", 1, False),
    ("while (l < r) { if (s[l] != s[r]) cnt++; l++; r--; }", 2, False),
    ("print(sum(1 for x in map(int, input().split()) if x > 0))", 2, False),
    ("Look at your loop bound `i <= n` - should it stop one earlier?", 1, True),
    ("Try this input:\n3\n1 2 2\nYour program printed 1 but the answer is 2.", 1, True),
    ("1. Read n and the list a.\n2. For each i from 0 to n-1, compare a[i] with a[i+1].", 2, True),
])
def test_screen_levels(text, level, ok):
    assert screen(text, level=level, unlocked=False, ref_source="") is ok


def test_screen_chat_fence():
    four = "Try:\n```\na = 1\nb = 2\nc = 3\nd = 4\n```"
    two = "Try:\n```\na = 1\nb = 2\n```"
    assert not screen(four, level=None, unlocked=False, ref_source="")
    assert screen(two, level=None, unlocked=False, ref_source="")
    assert screen(four, level=None, unlocked=True, ref_source="")
    assert screen(four, level=3, unlocked=False, ref_source="")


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


class Hint3Provider:
    name = "hint3"

    def __init__(self, explanation, code):
        self.out = json.dumps({"explanation": explanation, "code": code})

    def complete(self, **kw):
        return self.out


CODE3 = "#include <iostream>\nint main() {\n    std::cout << 1;\n}"


@pytest.mark.parametrize("lang", ["cpp", "java", "python"])
def test_level3_single_fenced_block(problem, lang):
    ctx = make_ctx(problem, 3)
    ctx["language"] = lang
    text, src = get_hint_src(FakeProvider(), 3, ctx)
    assert src == "model"
    assert text.count("```") == 2
    assert text.startswith(problem.coach["explanation"].strip() + "\n\n```" + lang + "\n")
    body = text.split("```" + lang + "\n", 1)[1].rsplit("\n```", 1)[0]
    assert len(body.splitlines()) >= 2
    assert body == problem.ref_source().strip()


def test_level3_provider_fence_not_doubled(problem):
    ctx = make_ctx(problem, 3)
    ctx["language"] = "cpp"
    text, src = get_hint_src(Hint3Provider("Fix the loop bound.", "```cpp\n" + CODE3 + "\n```"), 3, ctx)
    assert src == "model"
    assert text == "Fix the loop bound.\n\n```cpp\n" + CODE3 + "\n```"
    assert text.count("```") == 2


@pytest.mark.parametrize("code", ["", "   ", "int main() { return 0; }", "```cpp\nint x;\n```"])
def test_level3_bad_code_falls_back(problem, code):
    ctx = make_ctx(problem, 3)
    ctx["language"] = "cpp"
    before = fallback_count()
    text, src = get_hint_src(Hint3Provider("Explain.", code), 3, ctx)
    assert (text, src) == (safe_hint(3, ctx), "fallback")
    assert fallback_count() == before + 1
