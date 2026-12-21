# Lesson 3 storyboard: Sort first, think second

Read `../STORYBOARD.md` and `../simulation/STORYBOARD.md` (notation, chapter and camera rules are the same).

## Chapters
CH(o2,"Example.") CH(o5,"Code.") CH(o6,"Rule.") CH(o7,"Mistakes.")

## T. Title (o1)
`E.title({kicker:"LESSON 3", title:"Sort first, think second", t0:0.2, t1: G(o2) - 1.05})`.

## B1. Cows (bx = 0), o2-o4. Center (960, 500), z 1.0
Goal G1 = Text "the two cows with the most milk" Instrument Sans 600 50px, centered x 960, y 110.
G2 = Text "ties: name first in the alphabet wins" Instrument Sans 500 40px `#8b96a8`, centered x 960, y 180.
Input table U = `E.Table({x:140, y:280, cols:[{h:"cow",w:300},{h:"milk",w:200}], rowH:80, font:46})`,
label "input" (Instrument Sans 600 32px muted) at (140, 240).
Sorted table V = `E.Table({x:1240, y:280, cols:[{h:"cow",w:300},{h:"milk",w:200}], rowH:80, font:46})`,
label "sorted" at (1240, 240).
Middle: Tag K1 "most milk first" (bronze, 34px) at (700, 400); Tag K2 "then name A to Z" (bronze, 34px)
at (700, 480); Arrow from (700, 600) to (1180, 600), bronze.
Row boxes: four `E.Box` (bronze, radius 10) around U's rows (x 130, w 520, h 72, y = row top + 4).
- G(o2) - 0.1: U.show (header only) + "input" label.
- Rows on the spoken names: W(o2,"daisy") ["Daisy","8"], W(o2,"abby") ["Abby","8"], W(o2,"moo") ["Moo","5"],
  W(o2,"zip") ["Zip","9"]; 'tick' each.
- WS(o2,"the two cows"): G1. WS(o2,"if two cows tie"): G2.
- WS(o3,"a pair"): the four row boxes show (0.08 s apart), hide at G(o4) - 0.1.
- WS(o3,"first most milk"): K1. WS(o3,"for ties"): K2. Arrow at Gend(o3).
- V.show (header + "sorted" label) at G(o4) - 0.1.
- WS(o4,"zip goes first"): V.row(["Zip","9"]); U.hl(3).
- WS(o4,"tie at eight"): U.hl(-1); Box (bronze) around U rows 0-1 (Daisy and Abby, x 130 y 280+68+4 w 520 h 156).
- WS(o4,"abby comes first"): V.row(["Abby","8"]); V.row(["Daisy","8"]) at +0.45.
- WS(o4,"moo goes last"): V.row(["Moo","5"]); the U tie box hides.
- WS(o4,"the top two"): Box (green, 3px) around V rows 0-1; Tag "answer: Zip, Abby" (green, 40px) at (1240, 760). 'chime'.
- Camera: push 1.0 -> 1.04 over o2-o4 (soft spring).

## B2. Code (bx = 2400), o5. Chapter rule, center (3280, 480)
Code K = `E.Code({x:2520, y:160, w:1520, file:"cows.py", lang:"python", size:34, lines:` the 4 lines of
`snippets/cows.py``})` (line 0 is long; w 1520 must fit it at 34px; check in a snap).
Output O = `E.Output({x:2520, y:560, w:560, h:240})`.
Tags: T1 "-milk: biggest first" (bronze, 36px) at (3240, 590); T2 "then name" (bronze, 36px) at (3240, 680).
- G(o5) - 0.1: K.show; line 0 in.
- W(o5,"key"): line 1 in; active 1.
- WS(o5,"minus the milk"): T1. WS(o5,"then the name"): T2.
- WS(o5,"first two names"): lines 2, 3 in; active 2.
- W(o5,"prints"): O.show; active -1. O.print("Zip", green) at W(o5,"zip"); O.print("Abby", green) at W(o5,"abby"). 'chime' on Abby.

## B3. Rule (bx = 4800), o6. Chapter rule, center (5760, 500)
Cells R = `E.Cells({x:5400, y:330, values:[9,8,8,5], size:150, font:64})` (648 wide: 5400-6048).
Pointer p = R.ptr("walk", C.bronzeD, "bottom").
Tags above: "biggest" (green, 34px) centered over cell 0 at y 230; "smallest" (green, 34px) over cell 3.
Pair line PR = Text `("Zip", 9)` JetBrains Mono 56px at (5560, 660) with an `E.Box` (bronze) around it
(x 5530, y 640, w 420, h 96).
- G(o6) - 0.1: R.show.
- WS(o6,"left to right"): p.show; p.at 0,1,2,3 every 0.3 s from that time; p hides at +1.6.
- WS(o6,"equal items"): R.hl(1, bronze), R.hl(2, bronze).
- WS(o6,"biggest and smallest"): R.hl(0, green), R.hl(3, green); both Tags.
- WS(o6,"in one pair"): PR + its box.

## B4. Mistake: no tie rule (bx = 7200), o7. Chapter rule, center (8160, 480)
Code K2 = `E.Code({x:7320, y:160, w:1520, file:"cows_wrong.py", lang:"python", size:34, lines:` the 4 lines of
`snippets/cows_wrong.py``})`. Output O2 = `E.Output({x:7320, y:560, w:560, h:240})`.
- G(o7) - 0.1: K2.show, all lines (dt 0.08).
- WS(o7,"milk only"): K2.active(1); K2.mark(1, red) until end of board.
- WS(o7,"order they came in"): Tag "ties keep input order: Daisy, Abby" (bronze, 34px) at (8040, 590).
- WS(o7,"you print"): O2.show. O2.print("Zip") at W(o7,"zip"); O2.print("Daisy", red) at W(o7,"daisy",1). 'error'.
- W(o7,"wrong"): Tag "should be Abby" (green, 40px) at (8040, 690).

## B5. Milk numbers alone (bx = 9600), o8. Camera pans (SP_CAM) to (10560, 500) z 1.0 at G(o8) - 0.5
Label Text "milk only" Instrument Sans 600 44px `#8b96a8` at (10200, 250).
Cells M = `E.Cells({x:10236, y:330, values:[8,8,5,9], size:150, font:64})`.
- G(o8) - 0.1: label + M.show.
- WS(o8,"by themselves"): M.set all four to [9,8,8,5] (0.06 s apart, blur swap). 'tick'.
- W(o8,"nine"): M.hl(0, bronze).
- WS(o8,"which cow"): Tag "whose 9?" (red, 44px) centered over cell 0 at y 230. 'thump'.

## End (o9)
`E.endCard({t0: G(o9) - 0.25, problems:["Race Podium"], at:[W(o9,"race")]})`.
