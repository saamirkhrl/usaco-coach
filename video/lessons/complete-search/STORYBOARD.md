# Lesson 2 storyboard: Try every possibility

Read `../STORYBOARD.md` and `../simulation/STORYBOARD.md` (notation, chapter and camera rules are the same).
`WS(g,"a b")` = t0 of that word run (`,1` = 2nd occurrence), `W(g,"x")` one word, `G/Gend` group start/end.

## Chapters
CH(c2,"Example.") CH(c4,"Code.") CH(c5,"Count.") CH(c6,"Mistakes.")

## T. Title (c1)
`E.title({kicker:"LESSON 2", title:"Try every possibility", t0:0.2, t1: G(c2) - 1.05})`.

## B1. Pairs by hand (bx = 0), c2-c3. Center (960, 500), z 1.0
Heading Q = Text "how many pairs add up to 11?" Instrument Sans 600 52px `#eef1f6`, centered at x 960, y 120.
Cells A = `E.Cells({x:636, y:220, values:[2,5,6,9], size:150, font:64})` (x so the row is centered).
Pointers: `pi = A.ptr("i", C.bronzeD, "top")`, `pj = A.ptr("j", C.txt, "bottom")`.
Table T = `E.Table({x:480, y:470, cols:[{h:"pair",w:260},{h:"sum",w:160},{h:"",w:160}], rowH:56, font:36})`
(third column holds "match" in green or stays empty). 6 rows end at y = 470 + 56 + 6*56 = 862: OK.
Count N = `E.Text({x:1180, y:560, text:"count = 0", size:60, mono:true})`.
- G(c2) - 0.1: A.show; Q.show at G(c2) + 0.2.
- G(c3): T.show, N.show, pi.at(0) + pi.show.
- WS(c3,"every number after"): pj.at(1) + pj.show; A.hl(1..3, bronze faint) for 0.8 s then null (shows "after it").
For each pair beat below: pi/pj move, the two cells hl (bronze, or green when it matches), previous pair's hl cleared,
a T.row, 'tick' (or 'pop' on a match).
- WS(c3,"two plus five"): i0 j1, row ["2 + 5","7",""].
- WS(c3,"two plus six"): i0 j2, row ["2 + 6","8",""].
- WS(c3,"two plus nine"): i0 j3, row ["2 + 9","11","match"] green, cells green.
- WS(c3,"thats one"): N.swap("count = 1").
- WS(c3,"now five"): pi.at(1), pj.at(2); clear hl.
- WS(c3,"five plus six"): i1 j2, row ["5 + 6","11","match"] green, cells green.
- WS(c3,"thats two"): N.swap("count = 2").
- WS(c3,"five plus nine"): i1 j3, row ["5 + 9","14",""].
- WS(c3,"six plus nine"): i2 j3, row ["6 + 9","15",""].
- WS(c3,"answer is two"): N.swap("count = 2", green); Tag "answer: 2" (green, 40px) at (1180, 660). 'chime'.

## B2. Code (bx = 2400), c4. Chapter rule, center (3240, 500)
Code K = `E.Code({x:2520, y:170, w:1060, file:"pairs.py", lang:"python", size:36, lines:` the 7 lines of
`snippets/pairs.py``})`. Output O = `E.Output({x:3700, y:170, w:520, h:220})`.
Camera: after the chapter, at G(c4) + 0.3 to (3050, 440) z 1.18; at W(c4,"run") to (3360, 480) z 1.0.
- G(c4) - 0.1: K.show; lines 0, 1 in.
- W(c4,"outer"): line 2 in; active 2.
- W(c4,"inner"): line 3 in; active 3.
- WS(c4,"i plus one"): K.mark(3, bronze) until end of board; Tag "starts after i" (bronze, 34px) at (2560, 620).
- WS(c4,"adds up to eleven"): lines 4, 5 in; active 4.
- WS(c4,"count it"): active 5.
- W(c4,"run"): line 6 in; active 6; O.show.
- W(c4,"prints"): O.print("2", green); active -1. 'chime'.

## B3. Count first (bx = 4800), c5. Chapter rule, center (5760, 500)
Heading H1 = Text "count the options first" Instrument Sans 600 56px `#c58a4e` at (5000, 150), shows G(c5) - 0.1.
H2 = Text "a computer: about 100,000,000 steps per second" Instrument Sans 500 40px `#8b96a8` at (5000, 240).
Three rows at y 370, 530, 690. Each row: label (Instrument Sans 600 46px) at x 5000, number (JetBrains Mono 56px)
at x 5640, Tag at x 6260.
- row 1: "every pair of 2,000", "1,999,000", Tag "easy" green.
- row 2: "every triple of 2,000", "1,331,334,000", Tag "too slow" red.
- row 3: "every triple of 100", "161,700", Tag "fine" green.
(These are the exact counts C(2000,2), C(2000,3), C(100,3).) Check no text passes x 6650 in a snap; shrink the
row fonts together if needed.
- WS(c5,"hundred million"): H2.
- WS(c5,"every pair"): row 1 label; number at WS(c5,"two million"); Tag at W(c5,"easy"), 'pop'.
- WS(c5,"every group of three"): row 2 label, number +0.5; Tag at WS(c5,"too slow"), 'thump'.
- WS(c5,"a hundred numbers"): row 3 label, number +0.4; Tag at W(c5,"fine"), 'pop'.

## B4. Mistake: double counting (bx = 7200), c6. Chapter rule, center (8160, 500)
Code K2 = `E.Code({x:7320, y:170, w:1060, file:"pairs_wrong.py", lang:"python", size:36, lines:` the 7 lines of
`snippets/pairs.py` (the correct one) `})`. Line 3 is edited to the `pairs_wrong.py` line during the beat.
Output O2 = `E.Output({x:8500, y:170, w:520, h:220})`.
Mini cells A2 = `E.Cells({x:8500, y:470, values:[2,5,6,9], size:90, font:40})`, Tag P at (8500, 600).
- G(c6) - 0.1: K2.show, all lines (dt 0.08).
- WS(c6,"starts at zero"): K2.edit(3, "    for j in range(0, len(a)):", red); K2.mark(3, red) until end of board.
- WS(c6,"five plus six"): A2.show; A2.hl(1, bronze), A2.hl(2, bronze); Tag P "5 + 6" (bronze, 40px) shows.
- WS(c6,"six plus five"): P swaps to "6 + 5"; Tag "same pair again" (red, 34px) at (8700, 600). 'tick'.
- WS(c6,"prints four"): O2.show; O2.print("4", red) at W(c6,"four"). 'error'.
- W(c6,"double"): Tag "real answer: 2" (green, 40px) at (8500, 720).

## B5. Grid border (bx = 9600), c7. Camera pans (SP_CAM) to (10560, 500) z 1.0 at G(c7) - 0.6
3x3 grid: three `E.Cells` rows, values ["","",""], size 140, gap 12, x 9900, y 300 / 452 / 604 (grid spans
x 9900-10344, y 300-744). Column index labels 0 1 2 above (mono 26px muted, y 270) and row labels at x 9870.
Outside boxes (dashed red `#ff5a5f`, 140x140, `E.Box({dash:true})`): above the corner at (9900, 148) with text
"row -1" (mono 28px red, centered inside), left of the corner at (9748, 300) with "col -1". Both hidden at first.
Code K3 = `E.Code({x:10560, y:300, w:860, file:"grid.py", lang:"python", size:32, lines:` the 6 lines of
`snippets/grid.py``})`; Output O3 = `E.Output({x:10560, y:640, w:440, h:200})`.
- G(c7) - 0.1: grid rows show (stagger), labels.
- WS(c7,"its neighbors"): center cell (1,1) hl bronze; its 4 neighbors hl muted `#8b96a8` (outline only) for 1.2 s.
- WS(c7,"in the corner"): clear; cell (0,0) hl bronze.
- WS(c7,"above you"): "row -1" box shows (red), 'error'; "col -1" box shows at +0.5.
- W(c7,"check"): K3.show with all lines (dt 0.12); active 4 (the `if 0 <= nr < n ...` line) at WS(c7,"inside the grid").
- WS(c7,"before you read"): O3.show; O3.print("1 0"), then "0 1" at +0.35; cells (1,0) and (0,1) hl green. 'chime'.
(grid.py really prints "1 0" then "0 1" from the corner (0,0) of a 3x3 grid.)

## End (c8)
`E.endCard({t0: G(c8) - 0.25, problems:["Pair Budget","Lonely Cows"], at:[W(c8,"pair"), W(c8,"lonely")]})`.
