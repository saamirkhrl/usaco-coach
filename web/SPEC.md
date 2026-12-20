# web/ spec - USACO Coach frontend

Source of truth for the API: `../DESIGN.md` ("API contract"). This file is the UI/state spec. Build exactly this. If something here is wrong or missing, stop and report it; do not invent endpoints or fields.

## 1. Stack and setup (pin these)
- Scaffold: `npm create vite@latest web -- --template react-ts` (run from project root; `web/` may already hold this SPEC.md, keep it).
- Add: `react-router-dom@7`, `@monaco-editor/react@4.7`, `monaco-editor@0.58`, `react-markdown@10`, `remark-gfm@4`, `@fontsource-variable/instrument-sans`, `@fontsource-variable/jetbrains-mono`, `tailwindcss@4`, `@tailwindcss/vite@4`. Dev: `playwright` (for screenshots only).
- Tailwind v4 only: plugin `tailwindcss()` from `@tailwindcss/vite` in `vite.config.ts`; `src/index.css` starts with `@import "tailwindcss";` and declares tokens in `@theme {}`. No `tailwind.config.js`, no postcss config, no `@tailwind base` directives.
- `vite.config.ts`: port 5173, `strictPort: true`, `server.proxy['/api'] = { target: 'http://localhost:8787', changeOrigin: true }`.
- Monaco must NOT load from a CDN. In `src/lib/monaco.ts`:
  ```ts
  import * as monaco from 'monaco-editor';
  import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
  import { loader } from '@monaco-editor/react';
  self.MonacoEnvironment = { getWorker: () => new EditorWorker() };
  loader.config({ monaco });
  ```
  Import it once in `main.tsx`. Define theme `uc-light` there (`monaco.editor.defineTheme`, base `vs`, background `#FFFFFF`, line numbers `#9AA4B2`, active line `#F4F6F8`, selection `#DCE4F2`).
- Scripts: `dev`, `build` (`tsc -b && vite build`), `lint` (eslint from template), `preview`. Add `"dev:mock": "VITE_MOCK=1 vite"`.
- No analytics, no external network calls at runtime (fonts come from @fontsource, bundled).

## 2. Files
```
web/src/
  main.tsx, App.tsx (router + layout), index.css
  lib/types.ts        contract types, 1:1 with DESIGN.md
  lib/api.ts          real client + mode switch
  lib/mock.ts         mock implementation (same function signatures)
  lib/fixtures.ts     mock data
  lib/storage.ts      localStorage helpers (userId, code, stdin, lang)
  lib/useApi.ts       tiny data hook
  lib/monaco.ts
  components/         TopBar, Markdown, ErrorState, Loading, Difficulty, SolvedTick, Verdict bits, etc.
  pages/Learn.tsx, Lesson.tsx, Problems.tsx, Workspace.tsx, Progress.tsx, NotFound.tsx
  workspace/          ProblemPane, EditorPane, ResultPanel, CounterexampleCard, HintLadder, CoachChat, RunConsole
```

## 3. Types (`lib/types.ts`)
Exactly the contract shapes. Extra notes:
- `Language = 'java' | 'cpp' | 'python'`.
- `TestResult = { n: number; status: string; timeMs: number }` (status is expected to be AC/WA/TLE/RE or something like SKIP; render unknown values as grey).
- `ChatTurn = { role: 'user' | 'assistant'; text: string }`.
- `ApiErrorBody = { error: { code: string; message: string } }`.

## 4. API client (`lib/api.ts`)
- `const MOCK = import.meta.env.VITE_MOCK === '1'`. Export one object `api` with functions: `health, lessons, lesson(id), problems, problem(id), run(body), submit(body), hint(body), ask(body), progress`. When MOCK, each delegates to `mock.ts`; else real fetch.
- `request<T>(method, path, body?)`: base `/api`; headers `Content-Type: application/json`, `X-User-Id: getUserId()`. On non-2xx: parse JSON `{error:{code,message}}` if possible, throw `ApiError(status, code, message)`; if body unparseable use code `HTTP_<status>` and message `Server error (<status>).`. On fetch rejection (server down): throw `ApiError(0, 'NETWORK', "Can't reach the server.")`.
- `class ApiError extends Error { status; code }`.
- `storage.getUserId()`: key `uc.userId`; if missing, `crypto.randomUUID()` and save.

## 5. Mock (`lib/mock.ts`, `lib/fixtures.ts`)
- Every mock call waits a random 250-700 ms (run 400-900, submit 900-1600) so loading states are visible.
- State (solved ids, attempts, bug habit counts, submissions with hint levels asked) persists in localStorage `uc.mock.state`.
- Fixtures: 4 lessons, 7 problems, all ORIGINAL text (do not copy USACO or any site). Lesson bodies are 150-300 words of plain markdown with one fenced code example. Give lesson 1 a `videoUrl` of null and all others null too (videos come later); the Lesson page must still handle a non-null url (test by temporarily editing).
  | lesson (order) | problems (topic, difficulty) |
  |---|---|
  | 1 Simulation: do what the statement says | `lamp-row` Lamp Row (simulation, 1), `snack-totals` Snack Totals (simulation, 1) |
  | 2 Complete search: try every option | `best-two-days` Best Two Days (complete search, 2), `three-posts` Three Posts (complete search, 3) |
  | 3 Rectangles on a grid | `two-gardens` Two Gardens (rectangles, 3) |
  | 4 Sorting first | `tallest-stack` Tallest Stack (sorting, 2), `shelf-gaps` Shelf Gaps (sorting, 4) |
  Each problem: short story statement (3-6 sentences), input/output format, 2 samples (one with an explanation), timeLimitMs 2000, memoryLimitMb 256, starter code for all 3 languages that reads input and has a `// your code here` (or `#`) line. Each problem also has a mock-only `mockFail` record: `{counterexample, bugHabit, failingTest}`. For `snack-totals` (sum of N numbers each up to 10^9): counterexample input `3\n1000000000 1000000000 1000000000\n`, expected `3000000000`, actual `-1294967296`, originalSize 2000, shrunkSize 3, kind `WA`, bugHabit `{id:'overflow', label:'Integer overflow'}`. Others get sensible small cases (off-by-one, ties, empty/edge, too slow with kind `TLE` and actual `""`).
- `run`: if code contains `mock:ce` -> `{status:'CE', stdout:'', stderr:<a realistic javac/g++ error, 3 lines>, timeMs:0}`; if stdin equals a sample input (trim compare) -> OK with that sample output; else OK with stdout `0\n`. timeMs random 20-80.
- `submit`: attempts += 1. If code contains `mock:ac` -> AC, all 10 tests AC, mark solved. If `mock:ce` -> verdict CE, compileError string, tests `[]`. If `mock:tle` -> TLE using a TLE counterexample. Else -> the problem's `mockFail`: 10 tests, tests before `failingTest` AC, the failing one WA (or TLE/RE per kind), the rest `SKIP`. Increment that bug habit count, set lastSeen ISO now. Return new `submissionId` (`sub_<random>`).
- `hint({submissionId, level})`: unknown submission -> 404 `{code:'NOT_FOUND'}`; level n when n-1 not asked -> 409 `{code:'HINT_LOCKED', message:'Open hint <n-1> first.'}`. Texts per level, grounded in the counterexample (for snack-totals: 1 "Look at how big the total can get with three numbers near 10^9. What is the largest value an int can hold?"; 2 two short steps naming `long`; 3 full fix with a code block). Generic texts for other problems are fine.
- `ask`: returns a 2-3 sentence reply that mentions the question; if the question asks for the full solution and level 3 not unlocked for any submission of this problem, reply that it will give the full answer once hint 3 is open, and offer a nudge.
- `health`: `{ok:true, llm:'fake', sandbox:true}`.

## 6. Data hook (`lib/useApi.ts`)
`useApi<T>(fn: () => Promise<T>, deps: unknown[]) -> { data?: T; error?: ApiError; loading: boolean; reload(): void }`. Ignore results of stale calls (request counter). No react-query.

## 7. Visual system
Direction: a clean, cool, light workspace that reads well in a 1080p screen recording. Bronze is the one warm color and it means "progress" (it is the user's division). Everything else is ink on cool paper. No gradients, no shadows except the focus ring, no card soup: use 1px borders and spacing for structure.
- Colors (`@theme`): `--color-paper:#F4F6F8` (app background), `--color-card:#FFFFFF`, `--color-ink:#172033` (text, primary buttons), `--color-muted:#5B6678` (secondary text), `--color-faint:#9AA4B2`, `--color-line:#DCE1E8`, `--color-bronze:#A0682F`, `--color-bronze-soft:#F3E7DA`, verdicts `--color-pass:#1E8E4E`, `--color-fail:#D0393B`, `--color-slow:#C7860E`, `--color-crash:#7A4FD0`, plus soft tints `pass-soft:#E3F3EA`, `fail-soft:#FBE7E7`, `slow-soft:#FBF0DC`.
- Type: `Instrument Sans Variable` for all UI; `JetBrains Mono Variable` only for code, inputs, outputs, compile errors. Base 15px/1.6. h1 30px/1.2 weight 600 letter-spacing -0.015em; h2 20px/1.3 600; small 13px. Sentence case everywhere. No all-caps labels, no eyebrow labels, no middle-dot meta strings, no arrows appended to buttons.
- Radius: panels 10px, buttons/inputs 7px, test dots 3px. Borders 1px `line`.
- Focus: `outline: 2px solid var(--color-bronze); outline-offset: 2px` on `:focus-visible`. Respect `prefers-reduced-motion` (disable transitions).
- Motion: only (a) the result panel verdict row fades in 150ms when a new submit result arrives, (b) hint step expands with a 150ms height/opacity transition. Nothing else animates.
- Buttons: primary = ink bg, white text, 34px tall, 14px text, weight 600. Secondary = white bg, 1px line border, ink text. Disabled = 45% opacity, `cursor-not-allowed`.
- Max content width for reading pages 920px, left-aligned in a centered container with 24px side padding. Prose max 68ch.

## 8. Layout and pages
### TopBar (all pages), 52px, white, bottom border
Left: wordmark = 10px bronze square + "USACO Coach" (600, 16px), links to `/`. Nav: `Learn` (/), `Problems` (/problems), `Progress` (/progress); active = ink with 2px bronze underline; inactive = muted. Right side: nothing unless health fails: then a small red dot + "Server offline" in 13px muted. Health is fetched once at app start (and refetched every 15 s while failing).

### Learn `/`
```
Bronze path                                     3 of 7 solved  [bronze bar 160px]
1  Simulation: do what the statement says
   <summary, muted, 1 line>
   [tick] Lamp Row   [ ] Snack Totals
2  Complete search ...
```
- h1 "Bronze path". Right of it: "`<solved>` of `<total>` solved" + a 6px bronze progress bar (track `bronze-soft`).
- Lessons sorted by `order`. Each lesson is a row (not a card): big step number in `faint` 600 28px (this is a real sequence, so numbers are fine), title (h2, link to `/lessons/:id`), summary, then its problems as inline links with a SolvedTick (bronze filled circle with white check when solved, hollow `line` circle when not). Rows separated by 1px `line`, 20px vertical padding.
- Needs `lessons` + `problems` (for titles and solved). Loading: 4 grey skeleton rows. Error: ErrorState. Empty lessons: "No lessons yet."

### Lesson `/lessons/:id`
- Back link "Bronze path" (muted, 13px). h1 title.
- If `videoUrl`: `<video controls preload="metadata" src={videoUrl}>` full width of the 920px column, radius 10, black bg, 16:9. If null: render nothing (no placeholder).
- Markdown body (component `Markdown`, prose styles from section 9).
- "Practice" h2, then the lesson's problems as rows: SolvedTick, title (link), topic, Difficulty. 404 -> NotFound view "That lesson doesn't exist." with link back.

### Problems `/problems`
- h1 "Problems". Filter row: topic chips ("All" + distinct topics from data, single select) and difficulty chips ("Any", 1..5, single select). Selected chip = ink bg/white text; others secondary style. Filters kept in URL query (`?topic=&d=`).
- Table (no card wrapper, rows separated by line): columns SolvedTick | Title (link) | Topic (muted) | Difficulty. Difficulty = 5 small 6x6 squares, first `d` filled ink, rest `line`; `aria-label="Difficulty d of 5"`.
- Empty after filtering: "No problems match these filters." + secondary button "Clear filters".

### Workspace `/problems/:id` (main screen)
Full height under the TopBar (`h-[calc(100vh-52px)]`), no page scroll; each pane scrolls itself. Two columns: left 44% (min 380px), right rest, 1px divider. Below 1024px: stack (left above, editor 60vh), page scrolls.

**Left pane**: tab bar (40px, bottom border): `Problem` | `Result` | `Coach`. Active tab ink with 2px bronze underline. `Result` shows a small colored dot after a submit (pass/fail color). Tab state local; after Submit returns, auto-switch to `Result`.
- Problem tab: title h1 (24px), meta line: topic, Difficulty, "2 s", "256 MB" as separate muted items spaced 16px (no dots). Statement markdown. "Input" h3 + inputFormat (markdown). "Output" h3 + outputFormat. Samples: for each, a 2-column block "Sample input k" / "Sample output k" mono `<pre>` on `paper` bg, radius 7, with a small "Copy" text button on the input; explanation (if any) below as muted text.
- Result tab: see ResultPanel. Before any submit: muted "Submit your code to see results here."
- Coach tab: CoachChat.

**Right pane** (column):
1. Toolbar 44px: language segmented control `Java | C++ | Python`; right side: secondary "Reset" (confirm via `window.confirm('Reset your code to the starter code?')`), secondary "Run", primary "Submit". While running/submitting the button shows "Running..." / "Submitting..." and both buttons are disabled.
2. Monaco editor (flex 1): theme `uc-light`, language map java->`java`, cpp->`cpp`, python->`python`; options `fontFamily:'JetBrains Mono Variable'`, `fontSize:14`, `minimap:{enabled:false}`, `scrollBeyondLastLine:false`, `automaticLayout:true`, `tabSize:4`, `padding:{top:12}`. Keybindings: Cmd/Ctrl+Enter = Run, Cmd/Ctrl+Shift+Enter = Submit (register via `editor.addCommand`, and keep handlers current through refs).
3. RunConsole (height 34% of the right pane, top border): left half "Input" mono textarea (no resize, fills height); right half "Output" showing run status: idle muted "Run your code to see output."; running: "Running..."; OK: stdout in mono `<pre>` + muted "`timeMs` ms"; CE: red label "Compile error" + stderr mono; RE: red "Runtime error" + stdout + stderr; TLE: amber "Time limit exceeded".
- If `health.sandbox === false`: Run and Submit disabled, and the output area shows "The code runner is off right now." Nothing else.

**State and persistence** (`lib/storage.ts`):
- Language: `uc.lang` (global last choice, default `cpp`).
- Code: `uc.code.<problemId>.<lang>`; if absent use `starterCode[lang]`. Save on change debounced 400 ms. Switching language loads that language's saved code or starter.
- Custom input: `uc.stdin.<problemId>`, default first sample input.

**Run**: `POST /api/run {problemId, language, code, stdin}`. Errors (ApiError) show in the output area in fail color: its message.

**Submit**: `POST /api/submit {problemId, language, code}`. Keep the latest `SubmitResponse` in Workspace state; also reset hint ladder state for the new submissionId. On AC, mark problem solved locally (refetch not required).

### ResultPanel
- Verdict header (fades in): big verdict text 22px 600 in its color with plain words: AC "Accepted", WA "Wrong answer", TLE "Too slow", RE "Runtime error", CE "Compile error". Next to it, muted: for non-AC with tests: "on test `n`" (first non-AC test). For AC: "All `count` tests passed".
- Test strip: one 14x14 square per test (3px radius, 4px gap), color by status (AC pass, WA fail, TLE slow, RE crash, other `line`), `title="Test n: STATUS, t ms"`.
- CE: compileError in a mono `<pre>` with `fail-soft` bg, scrollable, max 280px.
- CounterexampleCard (when `counterexample` non-null), the hero of the app:
  - Heading row: "Smallest input that breaks it" (16px 600) and on the right muted "Shrunk from size `originalSize` to `shrunkSize`".
  - Input block: mono `<pre>` with a line-number gutter, `paper` bg.
  - Two columns: "Expected" and "Your output" (for TLE kind: "Your output" replaced by "Ran past the time limit"; for RE: "Crashed" + actual if non-empty). Each a mono `<pre>`. Lines that differ between expected and actual (compare line by line after trimming trailing whitespace) get `fail-soft` bg in "Your output" and `pass-soft` in "Expected".
  - Buttons row: secondary "Copy input" (changes to "Copied" for 1.5 s), secondary "Load into custom input" (sets the stdin textarea + storage, and focuses the textarea).
  - `bugHabit` (if present): small chip under the buttons: bronze-soft bg, bronze text: `label`.
- HintLadder (shown for any non-AC verdict with a submissionId, below the card):
  - Heading "Hints". Three steps, a real sequence: 1 "A nudge", 2 "First steps", 3 "Full answer". Each step row: step number circle, name, and either a secondary button ("Show" for the next locked-in-order step), the fetched text (Markdown), a spinner text "Loading...", or for steps beyond the next one, muted "Opens after hint `n-1`" with no button.
  - Clicking "Show" calls `POST /api/coach/hint {submissionId, level}`; only one in flight. Error -> inline fail-color message under that step + "Try again" text button.
  - Hint texts are kept in Workspace state keyed by submissionId (lost on reload is fine).
- AC: verdict + strip + muted "Solved. Next up: <next problem title in the same lesson or the next lesson's first problem>" as a link, if one exists.

### CoachChat (Coach tab)
- Message list (scrolls, sticks to bottom). User turns right-aligned on `paper` bg bubble radius 10; coach turns left-aligned, no bubble, rendered with Markdown. Empty state: muted "Ask about your code. The coach sees what's in the editor." 
- Composer at bottom: textarea (2 rows, grows to 6), Enter sends, Shift+Enter newline; primary "Send" button. While waiting show a coach turn with muted "Thinking..." and disable Send.
- Sends `{problemId, language, code (current editor code), question, history}` where history = prior turns (not including the new question), roles `user`/`assistant`. Error -> coach turn in fail color with the error message and the user's text restored into the composer.
- Chat history kept in Workspace state per problem (not persisted).

### Progress `/progress`
- h1 "Progress". Stat row (no cards, just large numbers with small muted labels, 48px gap): `solved.length` "solved" (number in bronze), `attempts` "submissions", `bugHabits.length` "bug patterns".
- "Bug habits" h2: rows sorted by count desc: label, a horizontal bar (bronze, width proportional to max count, max 240px), count, muted "last seen <relative time>" (e.g. "2 hours ago", via `Intl.RelativeTimeFormat`). Empty: "No bugs caught yet. Submit something."
- "Solved" h2: list of solved problem titles (needs `problems`) as links. Empty: "Nothing solved yet." + link "Start with the first lesson" to `/`.

### Shared states
- `Loading`: skeleton blocks (`line` color, subtle pulse disabled under reduced motion) shaped like the content; workspace shows a centered muted "Loading problem...".
- `ErrorState({error, onRetry})`: 14px fail-color title (NETWORK -> "Can't reach the server."; other -> error.message), muted second line with `error.code`, secondary "Try again" button calling reload. 404 on problem/lesson -> NotFound view instead.
- Unknown route -> NotFound: "Page not found." + link "Back to the Bronze path".

## 9. Markdown (`components/Markdown.tsx`)
`react-markdown` + `remark-gfm`, NO `rehype-raw` (raw HTML from the API is never rendered). Links: `target="_blank" rel="noopener noreferrer"` for absolute http(s) URLs only; drop `javascript:` URLs (react-markdown's default urlTransform already does; keep it). Styles: paragraphs 15px/1.65 margin 12px; inline code mono 13px on `paper` with 4px radius; fenced code mono 13px `paper` bg radius 7 padding 12 overflow-x auto; lists with markers; h2/h3 per type scale; tables with 1px line borders.

## 10. Copy rules
Short, plain, specific, sentence case. Use the strings in this spec as written. No exclamation marks, no emoji, no "Let's", no "Great job", no "Unlock your potential".

## 11. Acceptance
- `cd web && npm run build` exits 0 with zero TS errors; `npm run lint` exits 0.
- `npm run dev:mock` serves every page with no console errors; real mode (`npm run dev`) with no backend shows ErrorState and "Server offline", not a blank page or crash.
