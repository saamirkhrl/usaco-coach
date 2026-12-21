# Lesson 4 storyboard: Edge cases, overflow and off-by-one

Read `../STORYBOARD.md` and `../simulation/STORYBOARD.md` (notation, chapter and camera rules are the same).

## Chapters
CH(e2,"Example.") CH(e4,"Edges.") CH(e5,"Overflow.") CH(e6,"Off by one.")

## T. Title (e1)
`E.title({kicker:"LESSON 4", title:"Edge cases, overflow and off-by-one", t0:0.2, t1: G(e2) - 1.05})`.

## B1. Eggs (bx = 0), e2. Center (960, 480), z 1.0
Custom elements built in scenes.js with `E.mk`:
- 7 eggs: ellipses 64x82, fill `#f1e6cf`, 2px border `#d8c7a3`. Start row: egg k centered at (420 + 120k, 230).
- 3 boxes: outline rectangles 330x130, 3px border `#c58a4e`, radius 14, bg `#18223a`, at x 270, 690, 1110, y 430;
  under each a label "box 1/2/3" (Instrument Sans 600 30px `#8b96a8`) at y 575.
- Egg slot j (0..2) inside box b: center (b.x + 65 + 100j, 495).
- Eggs move to a slot on SP_TXT springs (x and y), 0.12 s apart within one beat.
- Heading Text "7 eggs, 3 per box" Instrument Sans 600 50px centered x 960, y 110.
Beats:
- G(e2) - 0.1: eggs pop in (0.06 s apart, one 'pop'); heading at WS(e2,"holds three").
- WS(e2,"holds three"): box 1 shows (empty).
- WS(e2,"one box holds"): eggs 0-2 move into box 1. 'tick'.
- WS(e2,"two boxes"): box 2 shows; eggs 3-5 move into box 2. 'tick'.
- WS(e2,"one egg left"): egg 6 border turns red `#ff5a5f` and scales 1 -> 1.12 -> 1 (SP_UI). 'error'.
- WS(e2,"third box"): box 3 shows; egg 6 moves to box 3 slot 0, border back to normal. 'tick'.
- WS(e2,"answer is three"): Tag "3 boxes" (green, 44px) at (1520, 465). 'chime'.

## B2. Integer division (bx = 2400), e3. Camera pans (SP_CAM) to (3360, 480) z 1.0 at G(e3) - 0.6
Code K = `E.Code({x:2520, y:150, w:1120, file:"eggs.cpp", lang:"cpp", size:34, lines:` the 7 lines of
`snippets/eggs.cpp``})`. Output O = `E.Output({x:3760, y:150, w:440, h:260})`.
Math line M = Text JetBrains Mono 44px at (2520, 690).
- G(e3) - 0.1: K.show with lines 0-3 (dt 0.1).
- WS(e3,"divided by three"): line 4 in; active 4; O.show.
- W(e3,"two") (first "two" in e3, "is two."): O.print("2", red). 'error'.
- WS(e3,"throws away"): Tag "remainder dropped" (red, 34px) at (3760, 440).
- WS(e3,"add three minus one"): line 5 in; active 5.
- WS(e3,"seven plus two"): M "(7 + 3 - 1) / 3 = 9 / 3 = 3".
- WS(e3,"nine divided by three"): O.print("3", green) at W(e3,"three",N) where N is the LAST "three" of e3. 'chime'; active -1.

## B3. Edge checklist (bx = 4800), e4. Chapter rule, center (5760, 500)
Four rows at y = 220 + 140k: checkbox (44px square, 3px `#c58a4e` border, radius 8) at x 5160,
text Instrument Sans 600 56px at x 5240: "only one item?", "all items equal?", "the answer is zero?",
"input as big as the limits allow?".
- G(e4) - 0.1: the four checkboxes show (stagger 0.08).
- Text k shows at: WS(e4,"only one item"), WS(e4,"all the items are equal"), WS(e4,"answer is zero"),
  WS(e4,"as big as"); each checkbox fills bronze 30% at the same time. 'tick' each.
- NOCAP [WS(e4,"only one item"), Gend(e4) + 0.2].

## B4. Overflow (bx = 7200), e5. Chapter rule, center (8160, 470)
Limit text L = Text "int holds up to 2,147,483,647" JetBrains Mono 46px `#8b96a8` at (7320, 140).
Code K2 = `E.Code({x:7320, y:230, w:1000, file:"overflow.cpp", lang:"cpp", size:34, lines:` the 7 lines of
`snippets/overflow_wrong.cpp``})`. Output O2 = `E.Output({x:8440, y:230, w:640, h:220})`.
- G(e5) - 0.1: K2.show with all lines (dt 0.08).
- WS(e5,"a normal int"): L.
- WS(e5,"three numbers"): K2.active(4).
- W(e5,"prints") (first): O2.show; O2.print("-1294967296", red). 'error'.
- W(e5,"wrong"): Tag "should be 3000000000" (green, 36px) at (8440, 480).
- WS(e5,"long long"): K2.edit(3, "    long long a = 1000000000;", green); K2.edit(4, "    long long total = a + a + a;", green)
  at +0.25; O2.clear; the "should be" Tag hides.
- WS(e5,"now it prints"): O2.print("3000000000", green). 'chime'. active -1.
- W(e5,"python"): Tag "Python: no overflow" (muted `#8b96a8`, 34px) at (8440, 480).
(overflow_wrong.cpp really prints -1294967296; overflow.cpp prints 3000000000. After the edits the panel shows
exactly overflow.cpp.)

## B5. Off by one (bx = 9600), e6. Chapter rule, center (10560, 480)
Cells A = `E.Cells({x:9900, y:440, values:[4,7,2], size:150, index:true, font:64})` (spans 9900-10382).
Out-of-range box X = `E.Box({x:10398, y:440, w:150, h:150, color:red, dash:true})` with "?" (mono 64px red,
centered) and index label "3" (mono 26px red) under it like A's index labels. Hidden at first.
Pointer p = A.ptr("i", C.bronzeD, "top"); for i = 3 it points at X's center (x 10473): implement `p.at(t, 3)`
by allowing index = values.length (one past the end).
Code K3 = `E.Code({x:10600, y:160, w:860, file:"loop.cpp (inside main)", lang:"cpp", size:32, lines:[`
`"int a[3] = {4, 7, 2};", "int n = 3, sum = 0;", "for (int i = 0; i <= n; i++)", "    sum += a[i];", "cout << sum << \"\\n\";"`
`]})`. Output O3 = `E.Output({x:10600, y:560, w:420, h:180})`.
Note T = Text "try n = 1, 2, 3 by hand" Instrument Sans 600 46px `#c58a4e` at (9900, 760).
- G(e6) - 0.1: A.show; K3.show with all lines (dt 0.08).
- WS(e6,"less than or equal"): K3.active(2).
- W(e6,"array"): X.show (dashed, empty "?").
- WS(e6,"last pass"): p.show; p.at 0, 1, 2, 3 every 0.28 s from that time.
- WS(e6,"past the end"): X turns solid red border; Tag "out of range" (red, 34px) at (10360, 340). 'error'.
- WS(e6,"less than n"): K3.edit(2, "for (int i = 0; i < n; i++)", green); p, X and the Tag hide.
- W(e6,"thirteen"): O3.show; O3.print("13", green). 'chime'. active -1.
- WS(e6,"by hand"): T.
(loop.cpp with `i < n` really prints 13. The `<=` version is never run on screen: it reads a[3], which is
undefined behavior, so the video only shows the pointer leaving the array.)

## End (e7)
`E.endCard({t0: G(e7) - 0.25, problems:["Longest Climb","Palindrome Fix","Pencil Packs"],
at:[W(e7,"longest"), W(e7,"palindrome"), W(e7,"pencil")]})`.
