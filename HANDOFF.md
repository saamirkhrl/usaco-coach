# Handoff - continue from previous session (written 2026-12-20, session closed by Samir)

## Where things stand
- ForgeHacks December 2026 entry "USACO Coach": Samir says he SUBMITTED it on Devpost (draft id 1357732). Not verified by Claude.
  Edits are allowed until Sun 2026-12-27 12:00 PM ET. Judging Dec 28 - Jan 2, winners Jan 3.
- Public repo: https://github.com/saamirkhrl/usaco-coach (main is up to date with this folder).
- Demo video: https://youtu.be/u4YZTiBiMc0 (unlisted; a 9 MB re-encode). Full-quality file: ~/Desktop/usaco-coach-demo.mp4 and video/out/.
- No live link, by Samir's choice (needs a Docker host). Judges run it locally: `./dev.sh`, then http://localhost:5173.
- Everything this session started is stopped: dev servers (8787/5173), keep-awake, sandbox containers, agents. Nothing runs on the box.
- The Anthropic key is only in the gitignored `.env` (Haiku only). Repo history was scanned for it twice: 0 hits.

## Unfinished
1. Hint 3 ("Full answer") shows its code as one run-on line with real Haiku. A fix was in progress and was stopped mid-way:
   `git stash list` -> "WIP hint3 code-format fix". It is UNTESTED and incomplete (SPEC section 9 not written, suite not run).
   Spec for the fix: level-3 structured output gets separate `explanation` and `code` fields; the server composes
   explanation + fenced block tagged cpp/java/python; strip model-added fences; empty or 1-line code -> fallback text.
   To resume: `git switch -c fix/hint3-code-format && git stash pop`, finish, `cd server && .venv/bin/python -m pytest -q`, PR.
   The uploaded video still shows the old run-on code in the hint 3 shot.
2. Nobody but Samir has listened to the video's audio (synth score may be plain; voice is brisk).
3. YouTube "altered or synthetic content" setting was left for Samir (the voice is an AI clone of him).
4. Lesson videos not made (lessons are text). Bug-habit label is right 13/16 on held-out and never abstains with real Haiku.
5. The [SAMIR: ...] spots in docs/DEVPOST.md were dropped from the pasted story, not filled in with his own words.

## Rules Samir set (also in SUBMISSION.md and DESIGN.md)
Haiku only. No accounts. No face in the video. Judge-facing text must not sound AI-written and must not claim he did things
by hand. Never submit for him. Ask before publishing anything new. App runs on the Mac; the box only renders video.

## Verify quickly
`cd server && .venv/bin/python -m pytest -q` (111 passed at commit 213ac3d), `python content/check.py`, `python eval/run.py`.
