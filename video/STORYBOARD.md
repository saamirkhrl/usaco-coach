# USACO Coach - storyboard and build spec

Director: manager (Opus). Builders transcribe this; they do not invent new beats, claims or numbers.
If something here is impossible or missing, stop and report instead of improvising.
Pipeline: product-launch-motion (one HTML page, every style computed from time inside `seek(t)`,
Playwright frame render, ffmpeg). Why: full control of springs and camera over real 2x screenshots,
and the render needs only node + Chromium + ffmpeg, which the Windows box has.

## Inputs (all under video/)
- `facts.json` - every number/claim on screen. Read at load; never hard-code a number.
- `capture/*.png` (3840x2160, deviceScaleFactor 2), `capture/type/*.png`, `capture/fix/*.png`
  (editor clips), `capture/layout.json` (element rects in CSS px of the 1920x1080 viewport;
  multiply by 2 for PNG pixels), `capture/data.json` (raw API responses).
- `film/timeline.json` (written by the manager after the voice is made):
  `{duration, segments:[{id, file, srcStart, srcEnd, at}], words:[{w, t0, t1, seg}]}`
  `at` = film time where the segment starts; words already in film time. Scene times below are
  written as `seg.at + offset`; never use the approximate seconds in brackets.

## Look
- Canvas 1920x1080. Background: flat app ink `#121a2b` with one soft radial pool `#1c2742` at 35%/30%
  (static, very low contrast). No other gradients, no glows, no particles.
- Real screenshots sit on the canvas as cards: radius 14px (in CSS px of the card), shadow
  `0 40px 120px rgba(0,0,0,.5)`, slight 3D tilt (perspective 2600px, rotateX 0-6 deg, rotateY -8..8 deg)
  that eases toward 0 when the camera is zoomed past 1.8x so text is flat and readable.
- Colors: bronze `#a0682f` (brand; on dark use `#c58a4e`), fail `#d0393b` (on dark `#ff5a5f`),
  pass `#1e8e4e` (on dark `#3ccf7e`), text on dark `#eef1f6`, muted on dark `#8b96a8`.
- Fonts: Instrument Sans Variable (UI, words, captions) and JetBrains Mono Variable (code, numbers).
  Copy the woff2 files from `web/node_modules/@fontsource-variable/{instrument-sans,jetbrains-mono}/files/`
  (latin, wght, normal) into `video/film/fonts/`. Wait for `document.fonts.ready` before READY.
- Chapter cards: one word + period, Instrument Sans 700, 230px, `#eef1f6`, letter-spacing -0.03em, centered
  on the ink background, in for 0.9-1.1 s: enter blur 14->0 + scale 1.06->1 on a spring (w 18, z 1),
  exit short and early (0.15 s blur out). Words: "Learn." "Practice." "Break." "How." "Tested."
- Logo: bronze square (52px, radius 6px) + "USACO Coach" Instrument Sans 700 64px `#eef1f6`, gap 20px.
  Matches the app's top-left mark (small bronze square + bold "USACO Coach").
- Cursor: macOS-style white arrow with dark outline, 44px tall, only for the 3 clicks marked CLICK.
  Press: scale 1 -> 0.84 -> 1 over 0.12 s plus a ripple ring (bronze, 0 -> 60px, fade 0.4 s).
- Captions: bottom center, baseline y=1000, Instrument Sans 600, 40px, `#eef1f6`, text-shadow
  `0 2px 12px rgba(0,0,0,.6)`, max ~7 words per phrase (break at punctuation first, else every 6-7 words),
  phrase appears with the first word (blur 6->0, 0.12 s), upcoming words in the phrase at 40% opacity,
  spoken words at 100%. No caption box. Captions are hidden during chapter cards, the hook word (a1) and the
  close (b6), and when a scene's own big text says the same thing (marked NOCAP).

## Motion rules (from the skill, binding)
- Pure `seek(t)`: no CSS transitions/animations, no timers, no state between frames. `window.seek(t)` is
  synchronous; `window.READY` true after fonts + images decode; `window.DURATION` from timeline.json.
- Closed-form springs only (`stepR`, `Track` from the skill's technique.md). Damping 1.0 for camera and
  text, 0.8 for UI pops. Camera = x, y and LOG-zoom on springs (w 7-9, z 1). Never `will-change`.
- The camera never fully stops: inside a hold, add a slow drift (zoom +2%/s or pan 6-10 px/s).
- Content swap with short blur (`vis(t, tin, tout)` from technique.md). Old text exits short and early.
- Transitions are camera moves, zooms or blur swaps; hard cuts only where marked CUT (on a beat hit).
- Framing: the subject of each shot fills 55-90% of the frame. An empty or mostly blank frame is a bug.
- Max effective zoom on a 2x screenshot is 3.2x (sharpness). For bigger, overlay vector text (see S1/S2).

## Scenes
Approximate times in brackets assume a ~140 s film; real times come from timeline.json.

S1 Hook [0-5] seg a1. NOCAP.
- t=0.20: "Wrong answer" (Instrument Sans 700, 260px, `#ff5a5f`) slams in: scale 1.12->1 spring (w 20, z 0.8),
  blur 16->0. SFX impact. Camera push 1.00 -> 1.05 over the scene.
- From a1.at+1.0: a row of 11 test squares (64px, radius 10px, gap 14px) under the word pops in left to
  right, 0.07 s apart, colors from `capture/data.json` first WA submit `tests[].status` (AC pass green, WA fail
  red). SFX tick per square, error blip on each red one.

S2 Problem [5-13] seg a2.
- The word shrinks (spring) and moves up to y=260 at 120px; squares duplicate into a wall: 6 rows of 11
  (same statuses, rows 2-6 at 35% opacity, scrolling up slowly) - the feeling of many failed submits.
- At the words "the input": typed mono text center `which input?` at 72px JetBrains Mono `#eef1f6`, typed
  0.05 s/char with a blinking block caret (caret blink = computed from t). Caption hidden while typed text shows.

S3 Title [13-17] seg a3. NOCAP.
- Everything blurs out (0.2 s); logo builds: bronze square springs in from scale 0 (w 16, z 0.75), the
  wordmark blur-ins 0.15 s later. Hold with drift. SFX whoosh into it, soft chime on the square.

S3b Learn [17-38] seg a3b. (round 3: the site teaches before it tests)
- Chapter card "Learn." at a3b.at-1.0 (same chapter-card style). SFX whoosh.
- On "It starts with lessons": learn.png card enters (as S4 used to), camera frames the lesson list (~1.55x);
  the 4 lesson rows get the bronze left bar one by one 0.12 s apart starting on "lessons"; screen-space label
  top-left `{facts.lessons} lessons` (the label style S4 used).
- On "Four": zoom-through from lesson row 3 ("Sort first, think second") into capture/lesson_sorting.png
  (the real lesson page with its embedded video player; layout.json lesson_sorting.video is the player rect),
  same zoom-through mechanics as the Pencil Packs row. Camera frames the title + player (~1.7x), drifting.
- On "basics:": the page gives way to a 2x2 grid of the four real lesson clips (capture/lessons/clips.json;
  each clip 1920x900, shown at 0.5 scale = 960x450 tiles, radius 12px, 1px #2c3a58 border, gap 24px, centered
  on ink). Under each tile a label `{lesson}  {title}`, Instrument Sans 600 26px #eef1f6, the number in bronze.
  Blur swap from the page; camera ~0.95x so the grid fills ~90% of the width. Tiles play their frames
  (frame = floor((t - t_basics) * 30), clamped to the clip; hold the last frame).
- Name hits: "simulation" -> tile 1 (sim) bronze 2px ring pop; "trying" -> tile 2 (cs); "sorting" -> tile 3
  (sort); "edge" -> tile 4 (edge). SFX pop each.
- On "Each": camera pushes into tile 2 (cs) until it fills the frame width (~2.0x on the tile; frames are
  full-res so it stays sharp). On "walks": camera travels to tile 1 (sim). On "common": camera travels to
  tile 4 (edge) and drifts there until the Practice card. No cuts; neighbours show at the edges in transit.
- Captions as usual. Lesson clips are muted; no YouTube embed in the film.

S4 Practice [38-52] seg a4. (round 3: was "Write."; the lessons part moved to S3b)
- Chapter card "Practice." at a4.at-1.0 (1.0 s). SFX whoosh.
- problems.png card (no learn.png here any more); camera frames the problem list.
- On "Eight original": camera frames problems.png;
  label `{facts.problems} original problems`. On "Java": label swaps (blur) to the facts.languages joined
  with "  ·  ".
- On "Pencil Packs": the Pencil Packs row highlights (bronze 2px outline), camera pushes into it, then the
  ws_start.png card takes its place (zoom-through: the row scales up and crossfades into the workspace card).
- On "first try": camera pushes to the editor (zoom ~2.0 on the code area) and plays the type/ flipbook as an
  image sequence in sync with the speech (spread the frames evenly over the rest of a4, at least 0.035 s
  each). Camera follows the line being typed (layout.json "type" line rects). SFX key ticks every 2nd frame,
  quiet. Caption shows.

S5 Submit [35-38] seg a5.
- Camera pulls back to ws_buggy.png at ~1.3x framing editor + Submit. CLICK on Submit (cursor enters from
  lower right 0.6 s before, arrives on a spring, presses on the word "submit"). Swap to submit_pending.png
  (blur swap). Music drops to pad only for one bar (tension).

S6 Break (payoff) [38-58] seg a6. The longest, slowest scene.
- Chapter card "Break." at a6.at-0.9, CUT in on the beat, red text this one time (`#ff5a5f`).
- result_wa.png (or result_wa_top.png) card. Camera first frames the verdict heading + squares at 2.4x
  ("Wrong answer again").
- On "smallest input": camera travels down to the counterexample section, frames heading + the
  "Shrunk from size X to Y" text + input block at 2.6x. Overlay: a bronze 3px underline draws under the
  shrunk text (0.35 s).
- On "Three students": camera pushes to the input block at 3.0x; drift slowly.
- On "three billion": camera pans to the Expected block; on "negative": pans to Your output block, which gets
  a red 3px ring overlay (rounded, springs from 1.15x scale to 1.0) and a low impact SFX (the big hit of the
  film; music full groove re-enters here). NOCAP for the 2 s after "negative" so the real numbers read clean.
- On "overflowed": camera pulls back to 1.6x showing expected vs your output and the "Integer overflow"
  pill; the pill gets a bronze ring pop. Hold.
- Overlay card (only if the shot is still under 2.2x): none. Keep it the real UI.

S7 How [58-85] seg b1. Architecture diagram, pure motion graphics on ink. Chapter card "How." at b1.at-0.9.
- Layout (left to right, centered vertically at y=470, nodes are rounded 18px rects, 1px `#2c3a58` border,
  fill `#18223a`, title Instrument Sans 600 34px `#eef1f6`, sub-label JetBrains Mono 22px `#8b96a8`):
  1. "Inputs" (x 120-420) sub: `small random` / `+ real tests`
  2. "Your code" (x 560-900, y 300) sub: `sandbox: no network,` / `read-only, time limit`, small lock glyph
  3. "Correct solution" (x 560-900, y 640) sub: `checked against a` / `second solution`
  4. "Compare" (x 1040-1300) sub: `answers match?`
  5. "Shrink" (x 1440-1800) sub: `cut it down while it still fails`
  Connectors: 1->2, 1->3, 2->4, 3->4, 4->5, 2px lines `#3a4a6e` that draw on (stroke-dashoffset by t).
- Build order follows the VO: "sandbox" -> node 2 (+ draw 1->2), "correct solution" -> node 3, "small random
  inputs" -> node 1, "compares" -> node 4 and its connectors, "cutting that input down" -> node 5.
- The packet: a mono token row of a real input travels along the connectors (a chip, JetBrains Mono 26px,
  bronze border). At "compares", node 4 flashes red with `≠` and the chip goes red. At "cutting": inside node 5
  (camera zooms 1.6x onto it) the chip shows a longer real input first (use the first stress input in
  data.json if present, else the counterexample with extra numbers greyed out) and drops tokens one at a time
  (0.18 s each, blur-out + width spring) until it reads exactly facts.demo.counterexample.input (newline shown
  as " / "). SFX tick per dropped token.
- On "No AI is involved": camera pulls back to 1.0x; a bracket under nodes 1-5 draws with label
  `verdict = code runs` (Instrument Sans 600 40px). NOCAP while the bracket label is on.

S8 Hints [85-103] seg b2.
- Diagram continues: camera pans right; node 6 "Claude Haiku" (x 2000-2340 in diagram space, i.e. a new area
  to the right) sub: `reads the failing run` / `writes words only`, connector from node 5 labeled
  `failing run`. Node 6 has a dashed bronze border (the only bronze node). Small mono labels under it:
  `JSON schema output`, `leak screen on hints 1-2`. Appear on "Claude Haiku".
- Chapter card "Hints." on "three hints" is NOT used (keeps the flow); instead the camera zooms through
  node 6 into hint1.png: frame the Hints section, show hint1.png on "A nudge", hint2.png on "The first steps",
  hint3.png on "full answer" (blur swaps, camera steps down the ladder so the newest hint text fills ~70%
  of the frame). SFX pop on each reveal.
- On "never decides": camera pulls back to 1.0x on the hint3 card; over it, a centered chip
  (Instrument Sans 600 44px on `#121a2b` 90% panel, radius 16px): `Haiku writes the words. Code runs decide.`
  NOCAP while the chip is up.

S9 Fix [103-110] seg b3.
- fix/ flipbook in the editor at 2.6x on line 8 (`int` -> `long long`), synced to "Int to long long".
- CLICK Submit on "Submit". On "Accepted": blur swap to result_ac.png, camera frames "Accepted" + "All N tests
  passed" + squares at 2.4x; squares turn green one by one 0.05 s apart (overlay over the real squares).
  SFX chime + major chord swell. NOCAP after "Accepted".

S10 Progress [110-115] seg b4.
- progress.png card, camera glides to the bug-habit list; the "Integer overflow" row gets a bronze left bar.

S11 Tested [115-135] seg b5. Chapter card "Tested." at b5.at-0.9.
- Three stat rows appear one after another, centered, each held ~2.2 s before the next joins (stack them,
  don't replace): big number JetBrains Mono 700 150px with odometer roll to the exact value, label under it
  Instrument Sans 500 36px `#8b96a8`:
  1. `{eval.plantedBugsCaught}/{eval.plantedBugsTotal}` - "planted bugs caught, in code it had never seen"
  2. `{eval.correctWronglyFailed}/{eval.correctTotal}` - "correct solutions wrongly failed"
  3. `{eval.medianShrunkTokens} tokens` - "median size of the smallest breaking input"
  Row 1 number `#3ccf7e`, row 2 `#eef1f6`, row 3 `#c58a4e`. First row starts on "Here's how it did".
  Thump SFX as each number lands. NOCAP during the numbers.

S12 Close [135-140] seg b6. NOCAP.
- Everything blurs out; the logo (as in S3) at center. Hold 2.5 s after the VO ends, then fade to ink
  over 0.6 s. Last frame is pure ink. Music resolves on one chord and fades.

## Cues (for the audio worker)
`window.CUES` = list of `{t, kind}` built from the same timeline (kinds: impact, tick, error, whoosh, chime,
key, click, pop, thump, hit, swell). Export with a Playwright script to `film/cues.json`.

## Music (original score, numpy; for the audio worker)
- 96 BPM (beat 0.625 s), A minor / C major. Progression per 2 bars (5 s): Am - F - C - G. Tension: Am pad only.
- Layers: pad (3 detuned saws per chord tone, +-7 cents, one-pole lowpass ~1.2 kHz, attack 1.2 s, release
  1.5 s), sub bass (sine on chord root, octave 2, 8th-note pulse with 0.18 s decay), kick (sine 120->50 Hz
  exponential pitch drop over 0.08 s, amp decay 0.3 s) on beats 1 and 3, hat (white noise first-difference
  highpass, 35 ms decay) on 8ths at -24 dB, pluck arpeggio (sine + 0.3 x 2nd harmonic, 0.35 s decay) 8ths
  through chord tones in octave 5.
- Sections (film time from timeline): S1 hook = impact + low Am drone; S2 = pad + hats only; S3 = riser
  (bundled riser.mp3) into a C major swell; S4 = kick + hats + pad + bass; S5 = pad only one bar; S6 from
  "negative" = full groove + plucks; S7 = groove without plucks; S8 = pad + plucks, no kick; S9 "Accepted" =
  C major swell; S10-S11 = full groove; S12 = one sustained C major chord, 3 s fade. Start the music on a
  downbeat at t=0 and keep the beat grid fixed; section changes snap to the nearest bar line.
- Duck music by 8 dB under the voice (envelope follower, attack 80 ms, release 300 ms).
- Master: voice clear on top; integrated loudness about -16 LUFS, true peak below -1 dBTP.
- SFX: only the bundled Pixabay-licensed files in ~/.claude/skills/media-use/audio/assets/sfx/ (copy the used
  ones into video/audio/sfx/) or synthesized ones. Note them in video/CREDITS.md.
