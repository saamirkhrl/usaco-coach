# Lesson videos - shared build spec (engine, look, pipeline)

Director: manager (Opus). Builders transcribe this and the per-lesson `<id>/STORYBOARD.md`; they do not
invent beats, claims, numbers or code. If something is impossible or missing, stop and report.
Same pipeline and look as the demo film (`video/film/`, `video/STORYBOARD.md` "Look" and "Motion rules",
which are binding here too). Read `video/film/film.js` first: copy its helpers, captions, chapter cards and camera
approach; do not reinvent them.

## Files
```
video/lessons/
  build_timeline.py        (done, manager) take -> <id>/timeline.json
  engine.js                shared runtime (this spec)
  mix_lesson.py            <id> -> <id>/audio/mix.wav (VO + SFX + quiet pad)
  <id>/index.html          copy of the template below, title changed
  <id>/scenes.js           the lesson's scenes (its STORYBOARD.md)
  <id>/segments.txt        "segid|spoken text" (voice source of truth; do not edit)
  <id>/timeline.json       {duration, fps:60, segments:[{id, group, at, srcStart, srcEnd, text}], words:[{w,t0,t1,seg}]}
  <id>/snippets/*          the real code shown on screen (already run; outputs are in the lesson STORYBOARD)
  <id>/cues.json           written by snap.mjs --cues
  <id>/out/                render chunks + film_noaudio.mp4 (git-ignored by size; do not commit)
```
Word times: `seg` is like `s4.2`; its group is the part before the dot (`s4`). Words keep punctuation
(`"three,"`); match with `norm()` (lowercase, a-z0-9 only, so `don't` -> `dont`).

## Pipeline changes (video/film/*.mjs, backward compatible)
`render.mjs`, `render_all.mjs`, `snap.mjs` get an optional `--film <dir>` (path relative to `video/`,
default `film`). The page is `/<dir>/index.html`, the timeline `<dir>/timeline.json`, outputs `<dir>/out/`,
cues `<dir>/cues.json`. With no `--film`, behavior and output paths are byte-for-byte what they are today
(the demo must still build: `node snap.mjs /tmp/x 10` and `node snap.mjs /tmp/x --cues` must still work).
`render_all.mjs` passes `--film` through to `render.mjs`.

## index.html template
Same `<head>` CSS as `video/film/index.html` (copy the @font-face blocks, pointing at `../../film/fonts/`, plus
`*`, `html,body`, `#stage`, `#bg`, `.abs`, `.mono`, `.cap`, `.pill`), then
`<div id="stage"></div><script src="../engine.js"></script><script src="scenes.js"></script>`.

## engine.js API
`window.Lesson.run(build)`: loads `timeline.json` (relative to the page), waits for fonts, builds the DOM,
calls `build(E)` which returns `{ draw(t) }`, sets `window.seek`, `window.DURATION`, `window.CUES`,
`window.READY` (or `window.READY_ERROR`). Pure seek(t): no CSS transitions, timers or state between frames.

`E` gives:
- consts/helpers copied from film.js: `C` (colors), `clamp, lerp, easeOut, easeIO, stepR, Track, vis, put, mk, norm`,
  `SP_CAM {w:8,z:1}`, `SP_UI {w:22,z:0.8}`, `SP_TXT {w:18,z:1}`.
- `tl, DUR`, `G(g)` first word t0 of group g, `Gend(g)` last word t1 of g, `WS(g, ['word','seq'], occ=0)` ->
  `{t0, t1}` (throws if missing, like film.js), `W(g, 'word', occ)` shorthand for one word's t0.
- layers: `E.world` (camera-transformed, world coords), `E.hud` (screen coords, above world), captions and
  chapter/title/end cards above both.
- `E.cam(t, x, y, z, sp=SP_CAM)`: from time t, the camera centers world point (x, y) at zoom z (1 = a 1920x1080
  board fills the screen). x, y and log(z) are springs (film.js approach). Always-on drift added on top so it never
  fully stops: zoom * (1 + 0.012*sin(2*pi*t/13)), x + 7*sin(2*pi*t/17), y + 4*sin(2*pi*t/11).
  First call sets the start pose (use t=0).
- `E.chapters([{word, t0, t1, color?}])`: full-screen ink chapter cards exactly like film.js `drawChapter`
  (230px, blur 14->0 + scale 1.06->1, exit 0.15 s). A cue 'whoosh' at each t0 is added automatically.
- `E.title({kicker, title, t0, t1})`: HUD title card over the ink background. Small logo at top-left
  (x 72, y 64: bronze square 40px radius 5 + "USACO Coach" Instrument Sans 700 34px), kicker (e.g. "LESSON 1")
  Instrument Sans 600 30px `#8b96a8` letter-spacing 0.14em centered at y 430, title Instrument Sans 700 104px
  `#eef1f6` letter-spacing -0.02em centered at y 540 (wrap to two lines if wider than 1500px). Enter at t0
  (vis + scale 1.04->1 on SP_TXT, kicker 0.15 s after title), exit with vis tout=t1. The world is hidden under it
  (ink background) until t1 - 0.1.
- `E.endCard({t0, problems:[names]})`: "Now try" Instrument Sans 700 120px centered at y 380; problem names as
  pills (Instrument Sans 600 54px `#eef1f6`, 2px border `#c58a4e`, radius 16, padding 18px 34px, gap 28px, one row
  centered at y 600, wrap to two rows if > 1700px). Pills enter 0.35 s apart, starting when the spoken name starts
  (pass `at:[t...]`, one per pill), each with a 'pop' cue. Small logo centered at y 900. Holds to the end;
  final fade to ink over the last 0.6 s.
- `E.cue(t, kind)`: kinds `whoosh, pop, tick, click, key, chime, error, thump`.
- `E.nocap([[t0, t1], ...])`: caption-off windows (chapters are added automatically, and the end card from t0).
- Captions: copy film.js exactly (phrase split, pill, baseline y 1000, 40px, words dim -> bright as spoken),
  except the `HIDE_G` list is empty. Keep all scene content above screen y 900 so captions never cover it.

Components (all created in world coords inside `E.world` unless `{hud:true}`; each has its own `draw(t)` that
`E` calls automatically after the scene's `draw(t)`; schedule everything up front, never mutate in draw):
- `E.Text({x, y, text, size=48, weight=600, color=C.txt, mono=false, align='left'|'center', w?})`
  `.show(tin, tout?)` blur-in/out with vis; `.swap(t, newText, color?)` blur swap (old out 0.12 s, new in).
- `E.Code({x, y, w, file, lang:'python'|'cpp', lines:[...], size=34})`: panel bg `#18223a`, 1px border `#2c3a58`,
  radius 18, shadow `0 30px 90px rgba(0,0,0,.45)`. Header row: `file` in JetBrains Mono 22px `#8b96a8`
  (height 56, 1px bottom border `#2c3a58`). Body padding 26px 34px, JetBrains Mono, line height 1.55, line numbers
  right-aligned in a 2.2ch gutter `#56627a`. Syntax colors: keywords `#c58a4e`, numbers `#e6c07b`,
  strings `#3ccf7e`, comments `#8b96a8`, operators/punctuation `#b4bccb`, other `#eef1f6`.
  Keywords python: `for in range if elif else while print def return and or not break len sum True False lambda`;
  cpp: `int long for if else while return include using namespace std cout cin main`.
  Methods: `.show(tin, tout?)` panel in (vis); `.lineAt(i, t)` line i blurs in at t (vis; a 'key' cue);
  `.linesFrom(t0, dt)` lines in order every dt s; `.active(t, i)` the bronze line band
  (`rgba(197,138,78,.16)` full width + 4px `#c58a4e` left bar, y on SP_TXT spring, fades in on first use,
  `.active(t, -1)` fades it out); `.edit(t, i, newText, color)` old line text blurs out (0.12 s), new text in, and
  a 0.6 s flash of `color` at 22% opacity behind the line; `.mark(t, i, color, t1?)` a steady tint behind line i.
- `E.Output({x, y, w, h})`: panel like Code (header "output"), JetBrains Mono 40px. `.print(t, text, color=C.txt)`
  appends a line (blur in); `.clear(t)` removes all lines (blur out); `.show(tin, tout?)`.
- `E.Cells({x, y, values, size=120, gap=16, index=false, font=52})`: a row of boxes (bg `#18223a`, 2px border
  `#2c3a58`, radius 16, value JetBrains Mono 600 `#eef1f6`); `index:true` adds index labels under each box
  (JetBrains Mono 26px `#8b96a8`). `.show(tin, tout?, stagger=0.07)` pop in (scale 0.8->1 on SP_UI, 'pop' cue
  only for the first box); `.set(t, i, value, color?)` blur swap of box i's value;
  `.hl(t, i, color|null)` border + 14% fill of `color`, eased over 0.15 s (null = back to normal);
  `.ptr(label, color, side='top'|'bottom')` -> pointer `{at(t, i), show(tin, tout?)}`: a label (JetBrains Mono
  600 34px in `color`) and a 14px triangle pointing at the box, x on SP_TXT spring between boxes;
  `.cx(i)`, `.top`, `.bottom` give box geometry for placing other things.
- `E.Table({x, y, cols:[{h, w}], rowH=68, font=38})`: header row (Instrument Sans 600 30px `#8b96a8`, 2px bottom
  border `#2c3a58`), body JetBrains Mono. `.show(tin, tout?)`; `.row(t, cells, color?)` appends a row
  (blur in, 'tick' cue); `.hl(t, r)` bronze band on row r (r = -1 off); `.cell(t, r, c, text, color?)` blur swap.
- `E.Tag({x, y, text, color, size=40})`: pill with 2px `color` border, text `color`, bg `#121a2b`,
  radius 14, padding 10px 22px. `.show(tin, tout?)` with a small scale pop (0.9 -> 1, SP_UI).
- `E.Box({x, y, w, h, color, radius=16, fill?, dash?})`: outline rectangle, `.show(tin, tout?)`.
- `E.Arrow({x1, y1, x2, y2, color, width=4, head=16})`: straight SVG arrow that draws on (dashoffset 0.4 s),
  `.show(tin, tout?)`.
- `E.Group(children)`: `.show(tin, tout?)` applied to all; for removing a whole board at once.

Layout convention: each scene lives on a "board" of 1920x1080 world units; boards are laid out left to right at
x = 0, 2400, 4800, ... (y = 0). A board's center is (bx + 960, 540). Design every board so its content sits in
board y 100..880 (captions own the bottom). The camera zooms are given per beat in the lesson storyboard.
The first frame after the title must never be empty: the next board's content has to be visible when the title
leaves.

## Look and sound
- Colors, fonts, background, chapter cards, captions, springs: same as the demo (`video/STORYBOARD.md` Look).
- Accent use: bronze `#c58a4e` = "where we are" (active line, pointer, current row); green `#3ccf7e` = right
  answer / match; red `#ff5a5f` = wrong answer / out of range.
- Code text must be legible at 1080p: never render code below 30px on screen (size * zoom >= 30).
- SFX (cues): sparse. Lines appearing get 'key' at most once per line; a value change in a trace gets 'tick';
  a correct output 'chime'; a wrong output 'error'; chapters 'whoosh'; end-card pills 'pop'.
  The mixer maps kinds to files in `video/audio/sfx/` only: whoosh=whoosh-short, pop=pop, tick=click-soft,
  click=click, key=key-press, chime=chime, error=error, thump=impact-bass-2 (same gains/trims as
  `video/audio/mix.py` MAP).
- Music (mix_lesson.py): a quiet pad bed made the same way as `video/audio/score.py`'s pads (saw stack, detune
  -7/0/+7 cents, two one-pole lowpasses at 1.2 kHz), chords Am F C G, each held 5 s (two 2.5 s bars), cycling.
  Fade in over 2 s from t=0, fade out over the last 2.5 s. Level: music-only parts at -27 LUFS of the final master,
  ducked 8 dB under the voice (copy mix.py's envelope follower), no drums, no bass, no riser.
  Master like mix.py: -16 LUFS integrated, true peak <= -1.5 dBTP, 48 kHz stereo 16-bit, length = timeline
  duration exactly. Output `<id>/audio/mix.wav`; print the same report mix.py prints.

## Render (manager runs it on the PC)
`node render_all.mjs --film lessons/<id> --workers 6` -> `video/lessons/<id>/out/film_noaudio.mp4`, then mux with
`<id>/audio/mix.wav` (AAC 192k) -> `video/out/lessons/<id>.mp4`; upload copy: 1080p30, two-pass x264 + AAC, < 9.5 MB.
