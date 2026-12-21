# Handoff - continue from previous session (written 2026-12-20, session closed by Samir)

## Where things stand
- ForgeHacks December 2026 entry "USACO Coach": Samir says he SUBMITTED it on Devpost (draft id 1357732). Not verified by Claude.
  Edits are allowed until Sun 2026-12-27 12:00 PM ET. Judging Dec 28 - Jan 2, winners Jan 3.
- Public repo: https://github.com/saamirkhrl/usaco-coach (main is up to date with this folder).
- Demo video: https://youtu.be/xrju7Z6JeE4 (unlisted; a 9 MB re-encode). Full-quality file: ~/Desktop/usaco-coach-demo.mp4 and video/out/.
- No live link, by Samir's choice (needs a Docker host). Judges run it locally: `./dev.sh`, then http://localhost:5173.
- Everything this session started is stopped: dev servers (8787/5173), keep-awake, sandbox containers, agents. Nothing runs on the box.
- The Anthropic key is only in the gitignored `.env` (Haiku only). Repo history was scanned for it twice: 0 hits.

## Round 2 (2026-12-20 night), done and merged in PR #2
- Hint 3 fix is in (explanation + fenced code block). 119 tests pass.
- Four lesson videos made, uploaded unlisted and linked in content/lessons/index.json:
  L1 https://youtu.be/LXheqKuPA5s  L2 https://youtu.be/dxzuG22Y1lg  L3 https://youtu.be/9N37E1i-Qqs  L4 https://youtu.be/9bVZXPykdKA
  Full-quality files: ~/Desktop/usaco-lesson-videos/ and video/out/lessons/.
- Demo, third cut (2:44): adds a Learn chapter that shows the lessons teaching, plus the fixed hint 3 shot: https://youtu.be/xrju7Z6JeE4. Older cuts yMTWfgG86tE and u4YZTiBiMc0 are still on the channel, unlisted, unused. ElevenLabs total for the demo: 3,290 characters.
- Devpost entry edited by Claude with Samir's OK (story, new demo link, AI answer); it still shows SUBMITTED, 5/5 steps.
  Public page: https://devpost.com/software/usaco-coach

## Round 3 (same night)
Samir pointed out the demo never showed the teaching side; the Learn chapter fixed that. The Devpost page also got a
"Lesson videos" section, the four lesson links under Try it out, and three more screenshots. Entry still SUBMITTED.

## Unfinished
1. Nobody has listened to any of the videos' audio except possibly Samir (synth score may be plain; voice is brisk).
2. YouTube "altered or synthetic content" setting left for Samir on all six uploads (the voice is an AI clone of him).
3. No public hosting (Samir chose to skip the live link).
4. Bug-habit label is right 13/16 on held-out and never abstains with real Haiku. Small eval, no user study.
5. Samir's own words were never added to the story (the [SAMIR: ...] spots were dropped).
6. web/src/lib/fixtures.ts (mock mode only) still has videoUrl: null for lessons.

## Rules Samir set (also in SUBMISSION.md and DESIGN.md)
Haiku only. No accounts. No face in the video. Judge-facing text must not sound AI-written and must not claim he did things
by hand. Never submit for him. Ask before publishing anything new. App runs on the Mac; the box only renders video.

## Verify quickly
`cd server && .venv/bin/python -m pytest -q` (119 passed after PR #2), `python content/check.py`, `python eval/run.py`.
