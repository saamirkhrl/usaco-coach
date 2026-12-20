from library.loader import load_lessons, load_problems

IDS = ["lamp-switches", "longest-climb", "pair-budget", "race-podium",
       "palindrome-fix", "pencil-packs", "lonely-cows", "clerk-queue"]
LESSONS = {
    "simulation": ["lamp-switches", "clerk-queue"],
    "complete-search": ["pair-budget", "lonely-cows"],
    "sorting": ["race-podium"],
    "edge-cases": ["longest-climb", "palindrome-fix", "pencil-packs"],
}


def test_problem_order():
    assert list(load_problems().keys()) == IDS
    assert [p.order for p in load_problems().values()] == list(range(1, 9))


def test_problem_parts():
    for p in load_problems().values():
        assert set(p.starter) == {"java", "cpp", "python"}
        assert all(p.starter[k].strip() for k in p.starter)
        assert len(p.tests()) >= 8
        assert len(p.samples) == 2
        assert len(p.coach["steps"]) == 3


def test_lessons():
    lessons = load_lessons()
    assert [l.id for l in lessons] == ["simulation", "complete-search", "sorting", "edge-cases"]
    for l in lessons:
        assert l.problem_ids == LESSONS[l.id]
        assert l.body_md.strip()


def test_ref_matches_samples_and_validity():
    for p in load_problems().values():
        for s in p.samples:
            assert p.is_valid(s["input"])
            assert p.ref_solve(s["input"]).split() == s["output"].split()
        assert not p.is_valid("garbage")
        assert not p.is_valid("")
        assert p.ref_source().startswith("import sys")
