"""Hints and chat with the coach (SPEC 4.4). Model output is screened; safe texts are author-written."""
from __future__ import annotations

from coach.providers import Hint3Out, LLMError, TextOut, note_fallback, parse_json
from coach.screen import screen

HINT_SYSTEM = """You are a warm, patient coach for a beginner who is practicing USACO Bronze problems.
The student wrote code, submitted it, and it did not pass. Your job is to help them find and fix the
problem themselves, one small step at a time.

How to coach:
- Ground every hint in the failing run you are given: the small counterexample, what the program
  printed versus what was expected, and any crash text. Talk about that exact input.
- Never invent test results, outputs, or compiler messages. If something is not in the data you were
  given, do not claim it.
- Use plain, friendly words. Be short. No lecturing, no jargon without a quick explanation.
- If the student's idea is mostly right, say so first, then point at the one thing to look at.

The three hint levels (the level is given to you):
- Level 1: one small nudge, at most 3 sentences, no code. Point at where to look, not at the fix.
- Level 2: the first couple of steps of the approach, as a short numbered list, no code. Never the
  whole algorithm.
- Level 3: a full explanation of the idea plus a complete, correct solution in the student's
  language, with a few plain comments.

For levels 1 and 2, reply only as JSON in exactly this shape: {"text": "..."}
For level 3, reply only as JSON in exactly this shape: {"explanation": "...", "code": "..."}
- "explanation": plain prose only (what was wrong and the idea of the fix). No code and no backticks in it.
- "code": the complete corrected program only, in the student's language, with real newlines and
  indentation (one statement per line, never the whole program on one line), no backticks and no
  markdown fence, no prose outside code comments."""

ASK_SYSTEM = """You are a warm, patient coach for a beginner who is practicing USACO Bronze problems.
The student is asking you a question about the problem they are working on and the code they have
written. Answer that question directly, in plain friendly words, and keep it short.

Rules:
- Use the problem statement and the student's code as your ground truth. Never invent test results.
- Help them understand and get unstuck; ask a small question back when it would help them think.
- Until hint 3 is unlocked, never write the full solution and never write more than 3 lines of code
  in one answer. Explain ideas in words instead.
- If they paste an error, explain what it means and where to look.

Reply only as JSON in exactly this shape: {"text": "..."}"""


def safe_hint(level, ctx) -> str:
    """Trusted fallback, author-written."""
    pack, cx = ctx["pack"], ctx["counterexample"]
    if level == 1:
        if ctx["verdict"] == "CE":
            first = (ctx["compileError"] or "").strip().splitlines()[:1]
            return "Your code did not compile. Start with the first error the compiler reported" + \
                   (f": {first[0][:200]}" if first else ".") + " Fix that one line, then submit again."
        if cx:
            return f"Run your code by hand on this small input:\n{cx['input'].strip()}\n" \
                   f"The right answer is {cx['expected'].strip() or '(empty)'}. {pack['nudge']}"
        return pack["nudge"]
    if level == 2:
        return "Here is how to start:\n" + "\n".join(f"{i + 1}. {s}" for i, s in enumerate(pack["steps"]))
    return pack["explanation"] + "\n\nReference solution (Python):\n```python\n" + \
        ctx["refSource"].strip() + "\n```"


def render_hint_prompt(ctx) -> str:
    cx, pack = ctx["counterexample"], ctx["pack"]
    p = ctx["problem"]
    parts = [
        f"Hint level: {ctx['level']}",
        f"Problem: {p['title']}\n{p['statement_md']}",
        f"Student's language: {ctx['language']}",
        f"Student's code:\n{ctx['code']}",
        f"Verdict: {ctx['verdict']}",
    ]
    if ctx["verdict"] == "CE":
        parts.append(f"Compile error:\n{ctx['compileError']}")
    elif cx:
        stderr_tail = "\n".join((cx.get("stderr") or "").splitlines()[-5:])
        parts.append(
            "Smallest failing run found:\n"
            f"Input:\n{cx['input']}\nExpected output:\n{cx['expected']}\nActual output:\n{cx['actual']}\n"
            f"Failure kind: {cx['kind']}\nCrash text (tail):\n{stderr_tail or '(none)'}")
    parts.append(
        "Coach notes (author-written):\n"
        f"Nudge: {pack['nudge']}\nFirst steps: " + " | ".join(pack["steps"]) +
        f"\nFull idea: {pack['explanation']}")
    if ctx["level"] == 3:
        parts.append(f"Reference Python solution (for you; adapt it to the student's language):\n{ctx['refSource']}")
    return "\n\n".join(parts)


def render_ask_prompt(problem, language, code, question, history, unlocked) -> str:
    hist = ""
    for t in history[-10:]:
        who = "Coach" if t.get("role") == "coach" else "Student"
        hist += f"{who}: {str(t.get('text', ''))[:2000]}\n"
    return (
        f"Problem: {problem.title}\n{problem.statement_md}\n\n"
        f"Student's language: {language}\nStudent's code:\n{code}\n\n"
        f"Hint 3 unlocked: {'yes' if unlocked else 'no'}\n\n"
        + (f"Conversation so far:\n{hist}\n" if hist else "")
        + f"Student's question:\n{question}"
    )


FENCE_TAGS = {"cpp": "cpp", "java": "java", "python": "python"}


def _strip_fence(code: str) -> str:
    lines = code.strip().splitlines()
    if lines and lines[0].strip().startswith("```"):
        lines = lines[1:]
    if lines and lines[-1].strip().startswith("```"):
        lines = lines[:-1]
    return "\n".join(lines).strip("\n")


def compose_level3(explanation: str, code: str, language: str):
    """Explanation, blank line, one fenced block. None if the code is empty or under 2 lines."""
    code = _strip_fence(code)
    if len([l for l in code.splitlines() if l.strip()]) < 2:
        return None
    tag = FENCE_TAGS.get(language, "")
    return f"{explanation.strip()}\n\n```{tag}\n{code}\n```"


def get_hint_src(provider, level, ctx):
    """Returns (text, source); source is "model" or "fallback"."""
    try:
        raw = provider.complete(task="hint", system=HINT_SYSTEM, prompt=render_hint_prompt(ctx),
                                context=ctx, max_tokens=2500 if level == 3 else 700)
        if level == 3:
            out = Hint3Out(**parse_json(raw))
            text = compose_level3(out.explanation, out.code, ctx["language"])
            if text is None:
                note_fallback("hint", "code")
                return safe_hint(level, ctx), "fallback"
        else:
            text = TextOut(**parse_json(raw)).text.strip()
    except LLMError as e:
        note_fallback("hint", str(e))
        return safe_hint(level, ctx), "fallback"
    except Exception:
        note_fallback("hint", "parse")
        return safe_hint(level, ctx), "fallback"
    if not screen(text, level=level, unlocked=False, ref_source=ctx["refSource"]):
        note_fallback("hint", "screen")
        return safe_hint(level, ctx), "fallback"
    return text, "model"


def get_hint(provider, level, ctx) -> str:
    return get_hint_src(provider, level, ctx)[0]


def ask_coach_src(provider, problem, language, code, question, history, unlocked):
    """Returns (text, source); source is "model" or "fallback". history is the server-side transcript."""
    pack = problem.coach
    ctx = {"problem": {"id": problem.id, "title": problem.title, "statement_md": problem.statement_md},
           "language": language, "code": code, "question": question, "pack": pack,
           "unlocked": unlocked}
    prompt = render_ask_prompt(problem, language, code, question, history, unlocked)
    fallback = "I can't share the full solution until you unlock hint 3. Here is a nudge: " + pack["nudge"]
    try:
        raw = provider.complete(task="ask", system=ASK_SYSTEM, prompt=prompt, context=ctx,
                                history=None, max_tokens=700)
        text = TextOut(**parse_json(raw)).text.strip()
    except LLMError as e:
        note_fallback("ask", str(e))
        return fallback, "fallback"
    except Exception:
        note_fallback("ask", "parse")
        return fallback, "fallback"
    if not screen(text, level=None, unlocked=unlocked, ref_source=problem.ref_source()):
        note_fallback("ask", "screen")
        return fallback, "fallback"
    return text, "model"


def ask_coach(provider, problem, language, code, question, history, unlocked) -> str:
    return ask_coach_src(provider, problem, language, code, question, history, unlocked)[0]
