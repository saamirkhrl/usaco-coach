"""Loads problem packs and lessons from content/ (see server/SPEC.md section 2)."""
from __future__ import annotations

import importlib.util
import json
import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

REPO = Path(__file__).resolve().parents[2]
MEMO_MAX = 5000


def default_content_dir() -> Path:
    env = os.environ.get("CONTENT_DIR")
    return Path(env) if env else REPO / "content"


@dataclass
class Test:
    name: str
    input: str
    output: str


def _import(path: Path, module_name: str):
    spec = importlib.util.spec_from_file_location(module_name, path)
    if spec is None or spec.loader is None:
        raise ImportError(f"cannot load {path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


@dataclass
class Problem:
    id: str
    title: str
    topic: str
    difficulty: int
    lesson_id: str
    order: int
    time_limit_ms: int
    memory_limit_mb: int
    input_format: str
    output_format: str
    statement_md: str
    samples: list
    starter: dict
    coach: dict
    dir: Path
    ref: Any = None
    brute: Any = None
    gen: Any = None
    validator: Any = None
    _memo: dict = field(default_factory=dict, repr=False)
    _tests: Any = field(default=None, repr=False)

    def tests(self) -> list:
        if self._tests is None:
            tdir = self.dir / "tests"
            out = []
            if tdir.is_dir():
                for inp in sorted(tdir.glob("*.in")):
                    outp = inp.with_suffix(".out")
                    if outp.exists():
                        out.append(Test(inp.stem, inp.read_text(), outp.read_text()))
            self._tests = sorted(out, key=lambda t: t.name)
        return self._tests

    def ref_solve(self, text: str) -> str:
        hit = self._memo.get(text)
        if hit is not None:
            return hit
        res = self.ref.solve(text)
        if len(self._memo) >= MEMO_MAX:
            self._memo.pop(next(iter(self._memo)))
        self._memo[text] = res
        return res

    def is_valid(self, text: str) -> bool:
        try:
            self.validator.validate(text)
        except Exception:
            return False
        return True

    def ref_source(self) -> str:
        return (self.dir / "ref.py").read_text()


@dataclass
class Lesson:
    id: str
    title: str
    order: int
    summary: str
    video_url: Any
    body_md: str
    problem_ids: list


_problem_cache: dict = {}


def _dir(content_dir) -> Path:
    return Path(content_dir) if content_dir else default_content_dir()


def load_problems(content_dir=None) -> dict:
    cdir = _dir(content_dir).resolve()
    key = str(cdir)
    if key in _problem_cache:
        return _problem_cache[key]
    items = []
    pdir = cdir / "problems"
    for d in sorted(p for p in pdir.iterdir() if p.is_dir()):
        meta = json.loads((d / "problem.json").read_text())
        pid = meta["id"]
        stem = pid.replace("-", "_")
        prob = Problem(
            id=pid,
            title=meta["title"],
            topic=meta["topic"],
            difficulty=meta["difficulty"],
            lesson_id=meta["lessonId"],
            order=meta["order"],
            time_limit_ms=meta.get("timeLimitMs", 2000),
            memory_limit_mb=meta.get("memoryLimitMb", 256),
            input_format=meta["inputFormat"],
            output_format=meta["outputFormat"],
            statement_md=(d / "statement.md").read_text(),
            samples=json.loads((d / "samples.json").read_text()),
            starter={
                "java": (d / "starter" / "Main.java").read_text(),
                "cpp": (d / "starter" / "main.cpp").read_text(),
                "python": (d / "starter" / "main.py").read_text(),
            },
            coach=json.loads((d / "coach.json").read_text()),
            dir=d,
        )
        prob.ref = _import(d / "ref.py", f"pack_{stem}_ref")
        prob.brute = _import(d / "brute.py", f"pack_{stem}_brute")
        prob.gen = _import(d / "gen.py", f"pack_{stem}_gen")
        prob.validator = _import(d / "validate.py", f"pack_{stem}_validate")
        items.append(prob)
    items.sort(key=lambda p: p.order)
    result = {p.id: p for p in items}
    _problem_cache[key] = result
    return result


def load_lessons(content_dir=None) -> list:
    cdir = _dir(content_dir).resolve()
    problems = load_problems(cdir)
    index = json.loads((cdir / "lessons" / "index.json").read_text())
    lessons = []
    for e in index:
        pids = [p.id for p in sorted(problems.values(), key=lambda p: p.order) if p.lesson_id == e["id"]]
        lessons.append(Lesson(
            id=e["id"], title=e["title"], order=e["order"], summary=e["summary"],
            video_url=e.get("videoUrl"),
            body_md=(cdir / "lessons" / f"{e['id']}.md").read_text(),
            problem_ids=pids,
        ))
    lessons.sort(key=lambda l: l.order)
    return lessons
