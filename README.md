# USACO Coach

Demo video: https://youtu.be/xrju7Z6JeE4
Live demo: not hosted yet. It runs locally with Docker, see below.

USACO Coach is a practice site for USACO Bronze. When your code gets "wrong answer", it runs your code for real and finds the smallest input that breaks it, then walks you through a three-step hint ladder. The judge decides what is wrong, and an AI model only writes the hint text.

I'm a USACO Bronze student and I kept getting "wrong answer" on hidden tests with no idea why. This is the tool I wanted. I built it from scratch for ForgeHacks December 2026 (AI + Education track), starting 2026-12-20. The code was written by Claude Code agents that I directed, and I reviewed and ran the results.

## Try it (about 30 seconds, after setup)

You need Docker (running), Python 3.13 and Node.

```
cp .env.example .env
./dev.sh
```

Then open http://localhost:5173.

The first run builds the sandbox image (`usaco-coach-sandbox:2`), which downloads a Debian base plus g++ and a JDK, so give it a few minutes. After that it starts fast. Node packages and the Python venv are set up by the scripts.

It works with no API key. With the key left empty you get a built-in fake coach that returns canned hints, and the verdicts and breaking inputs are exactly the same. To get real hints, put an Anthropic key in `.env` as `ANTHROPIC_API_KEY`. Only Haiku models are accepted (default `claude-haiku-5-5`).

Good first thing to try: open Lamp Switches, paste in `eval/bugs/tuned/lamp-switches__r-exclusive.py` (a Python solution with an off-by-one) and hit Submit.

## How one submission works

1. You write code in the browser editor (Java, C++ or Python) and press Submit.
2. The server compiles it and runs it on the hidden tests inside a Docker container. Every problem has a reference solution, cross-checked against a separately written brute force on 500 generated inputs (every input also passes a validator, see `content/check.py`), so the expected output never comes from a model.
3. If a test fails, the judge generates lots of small random inputs with the problem's input generator and runs both your code and the reference on them. The first input where they disagree is the counterexample. The search uses a fixed seed, so the same code gives the same counterexample.
4. A shrinker then cuts that input down (drop numbers, make numbers smaller) as long as your code still fails and the input stays valid for the problem.
5. The page shows that input, the expected output and what your code printed.
6. Hint 1 is a nudge, hint 2 is the first couple of steps, hint 3 is the full answer, an explanation plus a code block. You have to ask for them in order. Haiku writes them from the failing run.

```mermaid
flowchart LR
    B["Browser: React, Monaco editor"] -->|"code + language"| A["FastAPI server"]
    A --> J["Judge"]
    P[("Problem pack: reference solution, brute force, input generator, validator, hidden tests")] --> J
    J -->|"compile, run hidden tests, stress search, shrink"| S["Docker sandbox: no network, read-only, CPU/mem/time limits"]
    S -->|"real outputs"| J
    J -->|"verdict + smallest breaking input"| A
    A -->|"failing run only"| H["Claude Haiku: hint text + bug-habit label"]
    H -->|"checked: JSON schema, leak screen, label needs a quoted line of your code"| A
    A --> D[("SQLite: submissions, hints, progress")]
    A -->|"verdict, input, expected vs actual, hint ladder"| B
```

The same diagram is in `docs/architecture.mmd`.

There are no accounts. The browser makes a random id and keeps it in localStorage, and progress and bug habits hang off that id.

## What the AI does and doesn't do

Claude Haiku (`claude-haiku-5-5`) writes the hint text, answers questions in the coach chat, and picks a "bug habit" label (off-by-one, ties, edge case, wrong starting value, misread the problem, output format, overflow).

It does not decide whether your code is right, and it does not produce the breaking input. Those come from the sandbox runs. Its output is treated as untrusted:

- Replies must match a JSON schema.
- Hints 1 and 2 and the chat (until hint 3 is unlocked) are screened for code, so they can't hand you the solution.
- A model label is only shown if the model says it is highly confident and quotes a line that is really in your code. Otherwise the habit is left blank. Some labels, like "too slow", "crash" and "overflow", come straight from the failing run and don't involve the model.
- If the API call fails, you get a canned hint, and the count of these shows up in `/api/health` as `llmFallbacks`.

## Eval

The offline eval runs planted-bug programs through the real judge. There are 32 buggy solutions across the 8 problems and 8 correct ones as controls. 16 of the bugs were written while building the judge ("tuned"). The other 16 were written afterward and the judge was not tuned against them ("held-out"). "Caught" means the judge found a breaking input and a fresh re-run of your code on that input really fails.

| | bugs | caught | median smallest breaking input |
|---|---|---|---|
| tuned | 16 | 16 | 4 tokens |
| held-out | 16 | 16 | 4 tokens |
| correct solutions flagged as wrong | 8 | 0 | n/a |

Bug-habit label with real Haiku, on the 16 held-out bugs: 13 right, 3 wrong. With the fake coach, only labels the judge can prove from the run are shown: 5 of 16 tuned and 2 of 16 held-out, and the rest stay blank. I did not run the tuned bugs through Haiku.

To reproduce (Docker running, from the repo root):

```
sandbox/build.sh                                      # once, if the sandbox image is not built yet
server/run.sh                                         # once, then Ctrl-C: it creates server/.venv
server/.venv/bin/python eval/run.py                   # judge only, no key, writes eval/results.json
server/.venv/bin/python eval/run.py --llm anthropic --split heldout   # needs a key in .env, writes eval/results-llm.json
```

The `--llm anthropic` run is capped at 40 model calls by default (`--max-calls`). Running `eval/run.py` overwrites those result files. The numbers above are from the two result files that are checked in: `eval/results.json` and `eval/results-llm.json`.

Tests: `cd server && .venv/bin/python -m pytest` (119 tests, many use real Docker). `server/.venv/bin/python content/check.py` checks every problem pack.

## Lesson videos

Each lesson page plays a short video (about 2 minutes, no face, animation built as HTML and rendered to MP4). The voice is an ElevenLabs clone of my own voice, as is the demo video's. Every code snippet shown in them was run and its output checked.

- Lesson 1: https://youtu.be/LXheqKuPA5s
- Lesson 2: https://youtu.be/dxzuG22Y1lg
- Lesson 3: https://youtu.be/9N37E1i-Qqs
- Lesson 4: https://youtu.be/9bVZXPykdKA

## Safety

- Your code only ever runs in a Docker container: no network, read-only root, all Linux capabilities dropped except three, `no-new-privileges`, 1 GB memory, 256 processes, 4 CPUs, small tmpfs for writing. Student code runs as a separate unprivileged user, and leftover processes are killed after each run.
- The API key stays on the server. It is never sent to the browser or into a container, and error logging only records exception class names. A test checks that a fake key never shows up in any response.
- Rate limits: 6 submits and 20 runs per minute per browser, with lower per-IP caps, and a bounded queue so a burst of infinite loops gets "busy" instead of hanging the server. The model is capped at 30 calls per user per hour and 2000 calls a day for the whole server.
- A security review (`REVIEW-2026-12-20.md`) found eight issues, two of them high. All eight are fixed in commit 213ac3d.

## What it doesn't do

- The eval is small: 32 bugs on 8 problems, all written for this project by the Claude agents, not collected from real students.
- The bug-habit label definitions were written after the held-out labels existed, so 13/16 is probably a bit optimistic.
- I have not tested it with other students. There is no user study.
- It only handles Bronze-style problems with one correct answer. No special checkers, no interactive problems, no multiple valid outputs.
- One overflow bug (`clerk-queue__int-time`) only breaks on big input, and its counterexample stays large (43009 tokens, down from 200001). The shrinker can't make it small without losing the bug.
- Time-limit failures use the hidden test as is and are not shrunk.
- The lesson and demo voiceovers are an AI clone of my own voice (ElevenLabs), not me recording them.
- It isn't hosted anywhere public yet. Run it locally.
- The site has 8 problems and 4 lessons, so it is a demo of the idea, not a full course.

## Layout

```
content/problems/<id>/   statement, reference solution, brute force, generator, validator, hidden tests
content/lessons/         4 lessons (markdown, each with a video link)
server/                  FastAPI app, judge, shrinker, Docker runner, coach, tests
sandbox/                 Dockerfile and the harness that runs inside the container
web/                     React + TypeScript + Tailwind frontend, Monaco editor
eval/                    planted-bug programs, run.py, results files
docs/                    Devpost draft and the architecture diagram
DESIGN.md                original design and API contract
```

Problems: Clerk Queue, Lamp Switches, Lonely Cows, Longest Climb, Pair Budget, Palindrome Fix, Pencil Packs, Race Podium. All eight are original, not copied from USACO. Lessons: simulation, complete search, sorting, edge cases.

Built during ForgeHacks December 2026.
