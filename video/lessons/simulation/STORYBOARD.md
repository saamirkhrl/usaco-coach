# Lesson 1 storyboard: Simulate it step by step

Read `../STORYBOARD.md` first (engine API, look, layout). Times are word lookups, never seconds:
`G(s4)` = first word of group s4, `Gend(s4)` = its last word end, `WS(s4,"plus three")` = t0 of that word run
(add `,1` for the 2nd occurrence), `W(s4,"zero")` = one word. `bx` = board x origin. All coords are world coords.

## Chapters
`CH(g, word)` means a chapter card from `G(g) - 1.05` to `G(g) - 0.05`.
CH(s2,"Example.") CH(s5,"Code.") CH(s7,"Recipe.") CH(s8,"Mistakes.")
Camera rule for a board that starts after a chapter: `cam(chapter.t0 + 0.05, board center, 0.96, {w:200,z:1})`
then `cam(chapter.t1, board center, 1.0)`. Each board's first content shows at `G(g) - 0.1` or earlier.

## T. Title (s1)
`E.title({kicker:"LESSON 1", title:"Simulate it step by step", t0:0.2, t1: G(s2) - 1.05})`. Captions on.

## B1. Staircase (bx = 0), s2-s4. cam center (960, 540), z 1.0
Staircase, left part of the board: 11 step blocks k = 0..10. Block k: x = 100 + 98k, width 96,
top y = 790 - 50k, bottom y = 820, bg `#18223a`, 2px border `#2c3a58`, radius 8 on top corners.
Step number k inside the block, 12px below its top edge, JetBrains Mono 24px `#8b96a8`, centered.
Cow token: bronze `#c58a4e` circle 56px with 3px `#eef1f6` border, the word "cow" in Instrument Sans 600 22px
`#eef1f6` centered 30px above it. Position: centered on block k's top (x = 100+98k+48, y = top - 34).
x and y are springs (SP_TXT) toward the current step. Built by scenes.js with `E.mk` (custom element).
Right part: `moves` label (Instrument Sans 600 34px `#8b96a8`) at (1260, 150);
Cells A = `E.Cells({x:1260, y:200, values:["+3","-5","+4"], size:120, font:48})`.
State text S = `E.Text({x:1260, y:400, text:"step = 0", size:64, mono:true})` (label "state" 34px muted at (1260, 350)).
Trace table T = `E.Table({x:1260, y:510, cols:[{h:"move",w:220},{h:"step",w:240}], rowH:64, font:40})`.

Beats:
- G(s2) - 0.1: blocks pop in left to right (0.03 s apart), one 'pop' cue; cow appears on step 0 at WS(s2,"step zero").
- WS(s2,"plus three"): `moves` label + A.show. Then A.hl(cell 0, bronze) at WS(s2,"plus three"), cell 1 at
  WS(s2,"minus five"), cell 2 at WS(s2,"plus four"), all back to null at WS(s2,"she can never").
- WS(s2,"below step zero"): Tag "floor: 0" (red `#ff5a5f`, size 34) at (90, 860 - 160) = (90, 700).
- WS(s2,"reaches step ten"): Tag "stop at 10" (green `#3ccf7e`, size 34) at (1000, 200).
- W(s3,"state"): "state" label + S.show; S pulses: hl box (E.Box around S, bronze, x 1240 y 380 w 360 h 100) shows
  at W(s3,"state") and hides at G(s4).
- G(s4) - 0.2: T.show.
- WS(s4,"plus three"): A.hl(0, bronze); T.row(["+3","3"]); S.swap("step = 3"); cow -> step 3. 'tick'.
- WS(s4,"minus five"): A.hl(0,null), A.hl(1, bronze).
- W(s4,"minus") occurrence 1 (the "That's minus two"): T.row(["-5","-2"], red); S.swap("step = -2", red);
  cow drops to (step 0 x, y = 790 + 40) and turns red (`#ff5a5f`). 'error'.
- WS(s4,"becomes zero"): T.cell(1, 1, "0"); S.swap("step = 0"); cow back to step 0 top, bronze. 'tick'.
- WS(s4,"plus four"): A.hl(1,null), A.hl(2,bronze); T.row(["+4","4"]); S.swap("step = 4"); cow -> step 4. 'tick'.
- WS(s4,"answer is four"): S.swap("step = 4", green); Tag "answer: 4" (green, 40px) at (1640, 400). 'chime'.
- Camera: slow push 1.0 -> 1.04 from G(s2) to Gend(s4) (one cam call with a soft spring {w:0.6,z:1}).

## B2. Code (bx = 2400), s5-s6
Code K = `E.Code({x:2520, y:150, w:1000, file:"stairs.py", lang:"python", size:34, lines:` the 10 lines of
`snippets/stairs.py` exactly`})`. Output O = `E.Output({x:3640, y:150, w:560, h:220})`.
Camera: chapter rule to (3020, 500) z 1.0; then at G(s5) + 0.3 to (3020, 470) z 1.22 (code fills the frame);
at G(s6) - 0.3 back to (3360, 500) z 1.0.
- G(s5) - 0.1: K.show; lines 0, 1 in at G(s5) - 0.1 and +0.25.
- W(s5,"loop"): line 2 in; K.active(2).
- WS(s5,"add the move"): line 3 in; active 3.
- W(s5,"below"): lines 4, 5 in (0.2 apart); active 4.
- WS(s5,"ten or more"): lines 6, 7, 8 in (0.2 apart); active 6.
- WS(s5,"and stop"): active 8.
- WS(s5,"print the step"): line 9 in; active 9.
- W(s6,"run"): O.show; K.active(-1).
- W(s6,"prints"): O.print("4", green). 'chime'.

## B3. Recipe (bx = 4800), s7. Chapter rule, center (5760, 520)
Four rows, row k at y = 200 + 150k: number badge (circle 72px, 2px `#c58a4e` border, JetBrains Mono 600 38px
`#c58a4e`, centered at (5120, y + 36)), text Instrument Sans 600 56px `#eef1f6` at (5200, y + 6):
1 "Pick the state", 2 "Go through the events in order", 3 "Update the state the way the story says",
4 "Read the answer off the state".
Row k shows at: WS(s7,"pick your state"), WS(s7,"go through"), WS(s7,"change the state"), WS(s7,"read the answer").
- G(s7) - 0.1: the four badges show dimmed (35% opacity) so the board is not empty; each goes to 100% with its text.
- NOCAP [WS(s7,"pick your state"), Gend(s7) + 0.2]. Camera drift + push 1.0 -> 1.05 over s7.

## B4. Mistake: rules at the end (bx = 7200), s8. Chapter rule, center (8160, 520)
Code K2 = `E.Code({x:7320, y:150, w:940, file:"stairs_wrong.py", lang:"python", size:34, lines:` the 7 lines of
`snippets/stairs_wrong.py``})`. Output O2 = `E.Output({x:8420, y:150, w:560, h:220})`.
Math M = `E.Text({x:8420, y:440, text:"3 - 5 + 4 = 2", size:60, mono:true})`.
- G(s8) - 0.1: K2.show with all lines (linesFrom, dt 0.08).
- WS(s8,"at the end"): K2.mark(1, red) (steady tint until end of board).
- WS(s8,"add everything up"): K2.active(1); M.show at +0.3.
- WS(s8,"nothing gets fixed"): K2.active(2), then active(4) at +0.6.
- WS(s8,"you print"): O2.show; K2.active(6). At WS(s8,"two instead"): O2.print("2", red). 'error'.
- WS(s8,"instead of four"): Tag "should be 4" (green, 40px) at (8420, 560).

## B5. Speed (bx = 9600), s9. Camera pans (SP_CAM) to (10560, 500) z 1.0 at G(s9) - 0.6
Heading H = Text "events x work per event" Instrument Sans 600 48px `#8b96a8` at (9800, 170), shows G(s9) - 0.1.
Row 1 (y 300): A1 = mono 64px "1,000 x 1,000" at (9800, 300); A2 = mono 64px "= 1,000,000" at (10380, 300);
Tag "fine" (green, 44px) at (10900, 300).
Row 2 (y 500): B1 = mono 64px "100,000 x 100,000" at (9800, 500); B2 = mono 64px "= 10,000,000,000" at (10500, 500);
Tag "too slow" (red, 44px) at (11160, 500).
(Check widths in a snap: nothing may pass x 11450; shrink all four to 58px together if it does.)
- WS(s9,"a thousand events"): A1. W(s9,"million"): A2. WS(s9,"thats fine"): Tag fine, 'pop'.
- WS(s9,"a hundred thousand"): B1. W(s9,"billion"): B2. WS(s9,"way too slow"): Tag too slow, 'thump'.

## End (s10)
`E.endCard({t0: G(s10) - 0.25, problems:["Lamp Switches","Clerk Queue"], at:[W(s10,"lamp"), W(s10,"clerk")]})`.
