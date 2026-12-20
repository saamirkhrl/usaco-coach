# USACO Coach - design (ForgeHacks December 2026, AI + Education track)

Deadline: Sun 2026-12-27 12:00 PM ET. Everything here was started 2026-12-20 after 12:00 PM ET.

## What it is
A mix of Khan Academy and LeetCode for USACO Bronze beginners.
- Short lessons (text now, a video slot per lesson; videos are made later).
- A library of ORIGINAL Bronze-style problems (never copy USACO or other sites' problem text).
- An in-browser code editor (Java, C++, Python). Run against your own input, or Submit.
- On a failed submit the coach shows the SMALLEST input that breaks the code, expected vs actual,
  then a 3-step hint ladder: (1) a small nudge, (2) the first couple of steps, (3) the full answer.
- "Ask the coach" chat while solving (no full solution before hint level 3 is unlocked).
- Progress and "bug habits" (off-by-one, overflow, ties, empty input, too slow...) per user.

## Why it can win (keep these true)
October winners kept the AI away from facts. Same here:
- Verdicts and counterexamples come from REAL code runs, never from the model.
- Each library problem ships a reference solution (cross-checked against a brute force), a brute force, an input generator
  and an input validator. The counterexample is found by stress testing and then shrunk.
- The model only writes words (hints, explanations, bug-habit label), grounded in the failing run.
- Model output is untrusted: schema-validated, hint levels 1-2 are screened so they contain no full solution.
- An offline eval: buggy solutions with known bugs, held-out set, real catch rate reported with misses.

## Stack (Fable's calls)
- backend: Python 3.13, FastAPI, SQLite, pytest. Folder `server/`. Port 8787.
- sandbox: Docker, one image with g++, JDK, python3. No network, read-only fs + tmpfs, CPU/mem/pids/time limits,
  non-root. User code NEVER runs on the host.
- problems and lessons as files: `content/problems/<id>/`, `content/lessons/<id>.md`.
- frontend: Vite + React + TypeScript + Tailwind, Monaco editor. Folder `web/`. Port 5173, proxies /api to 8787.
- LLM: Anthropic API through one small provider interface. Key from `ANTHROPIC_API_KEY` in `.env` (gitignored).
  The key is NOT available yet: there must be a deterministic fake provider so everything runs and tests pass
  without a key. Haiku only: `claude-haiku-5-5` (user rule).
- One command starts both: `./dev.sh`.

## API contract (frontend and backend both build to this; JSON, camelCase)
User identity: header `X-User-Id` (random id the web app keeps in localStorage). No accounts.

- GET  /api/health -> {ok, llm: "anthropic"|"fake", sandbox: bool}
- GET  /api/lessons -> [{id,title,order,summary,videoUrl|null,problemIds[]}]
- GET  /api/lessons/{id} -> {id,title,bodyMd,videoUrl|null,problemIds[]}
- GET  /api/problems -> [{id,title,topic,difficulty(1-5),lessonId|null,solved:bool}]
- GET  /api/problems/{id} -> {id,title,topic,difficulty,statementMd,inputFormat,outputFormat,
                              samples:[{input,output,explanation?}],timeLimitMs,memoryLimitMb,
                              starterCode:{java,cpp,python}}
- POST /api/run {problemId,language,code,stdin} -> {status:"OK"|"CE"|"RE"|"TLE",stdout,stderr,timeMs}
- POST /api/submit {problemId,language,code} ->
    {submissionId,verdict:"AC"|"WA"|"TLE"|"RE"|"CE",compileError|null,
     tests:[{n,status,timeMs}],
     counterexample:{input,expected,actual,originalSize,shrunkSize,kind:"WA"|"TLE"|"RE"}|null,
     bugHabit:{id,label}|null}
- POST /api/coach/hint {submissionId,level:1|2|3} -> {level,text}   (level n needs level n-1 already asked)
- POST /api/coach/ask {problemId,language,code,question,history:[{role,text}]} -> {text}
- GET  /api/progress -> {solved:[problemId],attempts:int,bugHabits:[{id,label,count,lastSeen}]}
Errors: {error:{code,message}} with a 4xx/5xx status.

## Later parts (not in the first build)
Lesson videos (ElevenLabs voice, rendered on the box), paste-your-own-problem mode, public hosting,
README + Devpost write-up + demo video.
