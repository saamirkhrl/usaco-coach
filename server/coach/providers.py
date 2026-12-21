"""LLM providers: a deterministic fake and the Anthropic API (SPEC 4.2)."""
from __future__ import annotations

import collections
import json
import logging
import os
import threading
from typing import Protocol

from pydantic import BaseModel, Field


log = logging.getLogger("usaco-coach")


class LLMError(Exception):
    pass


class _Stats:
    def __init__(self):
        self.lock = threading.Lock()
        self.fallbacks = 0
        self.reasons = collections.Counter()
        self.calls = 0
        self.input_tokens = 0
        self.output_tokens = 0


STATS = _Stats()


def note_fallback(task, reason):
    reason = str(reason)[:64]
    with STATS.lock:
        STATS.fallbacks += 1
        STATS.reasons[f"{task}:{reason}"] += 1
    log.warning("llm fallback task=%s reason=%s", task, reason)  # reason is a class name or a fixed word


def fallback_count():
    with STATS.lock:
        return STATS.fallbacks


class TextOut(BaseModel):
    text: str = Field(min_length=1, max_length=8000)


class Hint3Out(BaseModel):
    explanation: str = Field(min_length=1, max_length=4000)
    code: str = Field(max_length=6000)


HABIT_MODEL_LABELS = ["off_by_one", "ties", "edge_case", "wrong_init", "misread", "output_format",
                      "overflow", "unclear"]


class Provider(Protocol):
    name: str

    def complete(self, *, task: str, system: str, prompt: str, context: dict,
                 history: list | None = None, max_tokens: int = 1500) -> str: ...


def parse_json(raw: str) -> dict:
    s = raw.strip()
    if s.startswith("```"):
        nl = s.find("\n")
        s = s[nl + 1:] if nl != -1 else ""
        s = s.rstrip()
        if s.endswith("```"):
            s = s[:-3]
    i, j = s.find("{"), s.rfind("}")
    if i == -1 or j == -1 or j < i:
        raise ValueError("no JSON object found")
    obj = json.loads(s[i:j + 1])
    if not isinstance(obj, dict):
        raise ValueError("JSON is not an object")
    return obj


def _fake_hint(level: int, ctx: dict) -> str:
    # Local import: coach.coach imports this module.
    from coach.coach import safe_hint

    cx, pack = ctx.get("counterexample"), ctx["pack"]
    if level == 1 and ctx["verdict"] != "CE" and cx:
        if cx["kind"] == "TLE":
            return "Your program ran out of time here. " + pack["nudge"]
        actual = cx["actual"].strip() or "(nothing)"
        text = (f"Look at this small input:\n{cx['input'].strip()}\n"
                f"Your program printed {actual} but the answer is {cx['expected'].strip()}. {pack['nudge']}")
        if cx["kind"] == "RE":
            lines = [l for l in (cx.get("stderr") or "").splitlines() if l.strip()]
            if lines:
                text += f" It crashed with: {lines[-1][:160]}"
        return text
    return safe_hint(level, ctx)


class FakeProvider:
    name = "fake"

    def complete(self, *, task, system, prompt, context, history=None, max_tokens=1500) -> str:
        if task == "hint" and context["level"] == 3:
            return json.dumps({"explanation": context["pack"]["explanation"],
                               "code": context["refSource"].strip()})
        if task == "hint":
            return json.dumps({"text": _fake_hint(context["level"], context)})
        if task == "ask":
            return json.dumps({"text": "Good question. Here is a nudge without the answer: "
                                       + context["pack"]["nudge"]})
        if task == "habit":
            return json.dumps({"label": "unclear", "confidence": "low", "evidence": ""})
        raise LLMError(f"unknown task {task}")


_TEXT_SCHEMA = {"type": "object", "properties": {"text": {"type": "string"}},
                "required": ["text"], "additionalProperties": False}
_HINT3_SCHEMA = {"type": "object",
                 "properties": {"explanation": {"type": "string"}, "code": {"type": "string"}},
                 "required": ["explanation", "code"], "additionalProperties": False}
_HABIT_SCHEMA = {"type": "object",
                 "properties": {"label": {"type": "string", "enum": HABIT_MODEL_LABELS},
                                "confidence": {"type": "string", "enum": ["high", "medium", "low"]},
                                "evidence": {"type": "string"}},
                 "required": ["label", "confidence", "evidence"], "additionalProperties": False}
SCHEMA = {"hint": _TEXT_SCHEMA, "ask": _TEXT_SCHEMA, "habit": _HABIT_SCHEMA}


DEFAULT_MODEL = "claude-haiku-5-5"
ALLOWED_MODEL_PREFIX = "claude-haiku-"


class AnthropicProvider:
    name = "anthropic"

    def __init__(self):
        import anthropic

        self._anthropic = anthropic
        self.client = anthropic.Anthropic(max_retries=1, timeout=30.0)
        model = (os.environ.get("ANTHROPIC_MODEL") or "").strip()
        self.model = model if model.startswith(ALLOWED_MODEL_PREFIX) else DEFAULT_MODEL

    def complete(self, *, task, system, prompt, context, history=None, max_tokens=700) -> str:
        msgs = []
        for turn in history or []:
            role = "assistant" if turn.get("role") in ("assistant", "coach") else "user"
            if not msgs and role == "assistant":
                continue  # the API wants the first message from the user
            msgs.append({"role": role, "content": str(turn.get("text", ""))})
        msgs.append({"role": "user", "content": prompt})
        schema = _HINT3_SCHEMA if task == "hint" and context.get("level") == 3 else SCHEMA[task]
        try:
            resp = self.client.messages.create(
                model=self.model, max_tokens=max_tokens, system=system, messages=msgs,
                thinking={"type": "disabled"},
                output_config={"effort": "low", "format": {"type": "json_schema", "schema": schema}},
            )
        except Exception as e:
            # Never include str(e): it could echo request details.
            raise LLMError(type(e).__name__) from None
        usage = getattr(resp, "usage", None)
        with STATS.lock:
            STATS.calls += 1
            STATS.input_tokens += int(getattr(usage, "input_tokens", 0) or 0)
            STATS.output_tokens += int(getattr(usage, "output_tokens", 0) or 0)
        if getattr(resp, "stop_reason", None) in ("refusal", "max_tokens"):
            raise LLMError(str(resp.stop_reason))
        return "".join(b.text for b in resp.content if getattr(b, "type", None) == "text")


_provider = None


def get_provider():
    global _provider
    if _provider is not None:
        return _provider
    if os.environ.get("LLM_PROVIDER") == "fake":
        _provider = FakeProvider()
    elif os.environ.get("ANTHROPIC_API_KEY", "").strip():
        try:
            import anthropic  # noqa: F401
            _provider = AnthropicProvider()
        except Exception:
            _provider = FakeProvider()
    else:
        _provider = FakeProvider()
    return _provider


def reset_provider():
    global _provider
    _provider = None
