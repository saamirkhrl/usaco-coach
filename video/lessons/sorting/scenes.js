'use strict';
/* Lesson 3: Sort first, think second. Transcribes sorting/STORYBOARD.md. */
Lesson.run((E) => {
  const { C, SP_SNAP } = E;
  const G = E.G, Gend = E.Gend, WS = E.WS, W = E.W;
  const BRONZE = C.bronzeD, RED = C.failD, GREEN = C.passD, MUTED = C.muted;
  const SLOW = { w: 0.6, z: 1 };

  /* ---------- chapters ---------- */
  const CH = [['o2', 'Example.'], ['o5', 'Code.'], ['o6', 'Rule.'], ['o7', 'Mistakes.']]
    .map(([g, word]) => ({ word, t0: G(g) - 1.05, t1: G(g) - 0.05 }));
  E.chapters(CH);
  const [CH2, CH5, CH6, CH7] = CH;

  /* ---------- title ---------- */
  E.title({ kicker: 'LESSON 3', title: 'Sort first, think second', t0: 0.2, t1: G('o2') - 1.05 });

  /* ---------- camera ---------- */
  E.cam(0, 960, 500, 1.0);
  E.cam(CH2.t0 + 0.05, 960, 500, 0.96, SP_SNAP); E.cam(CH2.t1, 960, 500, 1.0);
  E.cam(G('o2'), 960, 500, 1.04, SLOW);
  E.cam(CH5.t0 + 0.05, 3280, 480, 0.96, SP_SNAP); E.cam(CH5.t1, 3280, 480, 1.0);
  E.cam(CH6.t0 + 0.05, 5760, 500, 0.96, SP_SNAP); E.cam(CH6.t1, 5760, 500, 1.0);
  E.cam(CH7.t0 + 0.05, 8160, 480, 0.96, SP_SNAP); E.cam(CH7.t1, 8160, 480, 1.0);
  E.cam(G('o8') - 0.5, 10560, 500, 1.0);

  // Tag centered over x (measured; the engine Tag is left-anchored)
  function ctag(cx, y, text, color, size, tin, tout) {
    const t = E.Tag({ x: 0, y, text, color, size });
    t.el.style.display = 'block'; t.el.style.visibility = 'hidden';
    const w = t.el.offsetWidth;
    t.el.style.display = 'none'; t.el.style.visibility = 'visible';
    t.el.style.left = (cx - w / 2) + 'px';
    t.show(tin, tout);
    return t;
  }

  /* ================= B1. Cows (bx 0), o2-o4 ================= */
  const g2 = G('o2'), g3 = G('o3'), g4 = G('o4');
  const G1 = E.Text({ x: 960, y: 110, text: 'the two cows with the most milk', size: 50, weight: 600, color: C.txt, align: 'center' });
  const G2 = E.Text({ x: 960, y: 180, text: 'ties: name first in the alphabet wins', size: 40, weight: 500, color: MUTED, align: 'center' });
  const U = E.Table({ x: 140, y: 280, cols: [{ h: 'cow', w: 300 }, { h: 'milk', w: 200 }], rowH: 80, font: 46 });
  const V = E.Table({ x: 1240, y: 280, cols: [{ h: 'cow', w: 300 }, { h: 'milk', w: 200 }], rowH: 80, font: 46 });
  const rowTop = (r) => 280 + 56 + 80 * r;
  U.show(g2 - 0.1);
  E.Text({ x: 140, y: 240, text: 'input', size: 32, weight: 600, color: MUTED }).show(g2 - 0.1);
  // spec shows the goal at "the two cows" (~13 s in); moved to G+0.4 so the board is not just a table header
  G1.show(g2 + 0.4);
  [['daisy', 'Daisy', '8'], ['abby', 'Abby', '8'], ['moo', 'Moo', '5'], ['zip', 'Zip', '9']].forEach(([w, n, m]) => U.row(W('o2', w), [n, m]));
  G2.show(WS('o2', ['if', 'two', 'cows', 'tie']).t0);
  const tPair = WS('o3', ['a', 'pair']).t0;
  [0, 1, 2, 3].forEach((r) => E.Box({ x: 130, y: rowTop(r) + 4, w: 520, h: 72, color: BRONZE, radius: 10 }).show(tPair + 0.08 * r, g4 - 0.1));
  E.Tag({ x: 700, y: 400, text: 'most milk first', color: BRONZE, size: 34 }).show(WS('o3', ['first', 'most', 'milk']).t0);
  E.Tag({ x: 700, y: 480, text: 'then name A to Z', color: BRONZE, size: 34 }).show(WS('o3', ['for', 'ties']).t0);
  E.Arrow({ x1: 700, y1: 600, x2: 1180, y2: 600, color: BRONZE }).show(Gend('o3'));
  V.show(g4 - 0.1);
  E.Text({ x: 1240, y: 240, text: 'sorted', size: 32, weight: 600, color: MUTED }).show(g4 - 0.1);
  const tZip = WS('o4', ['zip', 'goes', 'first']).t0;
  V.row(tZip, ['Zip', '9']); U.hl(tZip, 3);
  const tTie = WS('o4', ['tie', 'at', 'eight']).t0;
  U.hl(tTie, -1);
  const tieBox = E.Box({ x: 126, y: rowTop(0) - 2, w: 528, h: 164, color: BRONZE });
  const tMoo = WS('o4', ['moo', 'goes', 'last']).t0;
  tieBox.show(tTie, tMoo);
  const tAbby = WS('o4', ['abby', 'comes', 'first']).t0;
  V.row(tAbby, ['Abby', '8']); V.row(tAbby + 0.45, ['Daisy', '8']);
  V.row(tMoo, ['Moo', '5']);
  const tTop2 = WS('o4', ['the', 'top', 'two']).t0;
  const gBox = E.Box({ x: 1230, y: rowTop(0) - 2, w: 520, h: 164, color: GREEN });
  gBox.el.style.borderWidth = '3px';
  gBox.show(tTop2);
  E.Tag({ x: 1240, y: 760, text: 'answer: Zip, Abby', color: GREEN, size: 40 }).show(tTop2);
  E.cue(tTop2, 'chime');

  /* ================= B2. Code (bx 2400), o5 ================= */
  const g5 = G('o5');
  const K = E.Code({ x: 2520, y: 160, w: 1520, file: 'cows.py', lang: 'python', size: 34, lines: [
    'cows = [("Daisy", 8), ("Abby", 8), ("Moo", 5), ("Zip", 9)]',
    'cows.sort(key=lambda c: (-c[1], c[0]))',
    'for name, milk in cows[:2]:',
    '    print(name)',
  ] });
  const O = E.Output({ x: 2520, y: 560, w: 560, h: 240 });
  K.show(g5 - 0.1); K.lineAt(0, g5 - 0.1);
  const tKey = W('o5', 'key'); K.lineAt(1, tKey); K.active(tKey, 1);
  E.Tag({ x: 3240, y: 590, text: '-milk: biggest first', color: BRONZE, size: 36 }).show(WS('o5', ['minus', 'the', 'milk']).t0);
  E.Tag({ x: 3240, y: 680, text: 'then name', color: BRONZE, size: 36 }).show(WS('o5', ['then', 'the', 'name']).t0);
  const tFirst2 = WS('o5', ['first', 'two', 'names']).t0;
  K.lineAt(2, tFirst2); K.lineAt(3, tFirst2 + 0.2); K.active(tFirst2, 2);
  const tPrints = W('o5', 'prints');
  O.show(tPrints); K.active(tPrints, -1);
  O.print(W('o5', 'zip'), 'Zip', GREEN);
  const tAb = W('o5', 'abby');
  O.print(tAb, 'Abby', GREEN); E.cue(tAb, 'chime');

  /* ================= B3. Rule (bx 4800), o6 ================= */
  const g6 = G('o6');
  const R = E.Cells({ x: 5400, y: 330, values: [9, 8, 8, 5], size: 150, font: 64 });
  const p = R.ptr('walk', BRONZE, 'bottom');
  R.show(g6 - 0.1);
  const tLtr = WS('o6', ['left', 'to', 'right']).t0;
  p.show(tLtr, tLtr + 1.6);
  [0, 1, 2, 3].forEach((i) => p.at(tLtr + 0.3 * i, i));
  const tEq = WS('o6', ['equal', 'items']).t0;
  R.hl(tEq, 1, BRONZE); R.hl(tEq, 2, BRONZE);
  const tBS = WS('o6', ['biggest', 'and', 'smallest']).t0;
  R.hl(tBS, 0, GREEN); R.hl(tBS, 3, GREEN);
  ctag(R.cx(0), 230, 'biggest', GREEN, 34, tBS);
  ctag(R.cx(3), 230, 'smallest', GREEN, 34, tBS);
  const tOne = WS('o6', ['in', 'one', 'pair']).t0;
  E.Text({ x: 5560, y: 668, text: '("Zip", 9)', size: 56, mono: true }).show(tOne);
  E.Box({ x: 5530, y: 640, w: 420, h: 96, color: BRONZE }).show(tOne);

  /* ================= B4. Mistake (bx 7200), o7 ================= */
  const g7 = G('o7');
  const K2 = E.Code({ x: 7320, y: 160, w: 1520, file: 'cows_wrong.py', lang: 'python', size: 34, lines: [
    'cows = [("Daisy", 8), ("Abby", 8), ("Moo", 5), ("Zip", 9)]',
    'cows.sort(key=lambda c: c[1], reverse=True)',
    'for name, milk in cows[:2]:',
    '    print(name)',
  ] });
  const O2 = E.Output({ x: 7320, y: 560, w: 560, h: 240 });
  K2.show(g7 - 0.1); K2.linesFrom(g7 - 0.1, 0.08);
  const tMilkOnly = WS('o7', ['milk', 'only']).t0;
  K2.active(tMilkOnly, 1); K2.mark(tMilkOnly, 1, RED);
  E.Tag({ x: 8040, y: 590, text: 'ties keep input order: Daisy, Abby', color: BRONZE, size: 34 }).show(WS('o7', ['order', 'they', 'came', 'in']).t0);
  O2.show(WS('o7', ['you', 'print']).t0);
  O2.print(W('o7', 'zip'), 'Zip');
  const tDaisy = W('o7', 'daisy', 1);
  O2.print(tDaisy, 'Daisy', RED); E.cue(tDaisy, 'error');
  E.Tag({ x: 8040, y: 690, text: 'should be Abby', color: GREEN, size: 40 }).show(W('o7', 'wrong'));

  /* ================= B5. Milk numbers alone (bx 9600), o8 ================= */
  const g8 = G('o8');
  // label moved from y 250 to 170 so it does not collide with the "whose 9?" tag over cell 0
  E.Text({ x: 10236, y: 170, text: 'milk only', size: 44, weight: 600, color: MUTED }).show(g8 - 0.55);
  const M = E.Cells({ x: 10236, y: 330, values: [8, 8, 5, 9], size: 150, font: 64 });
  M.show(g8 - 0.55);
  const tBy = WS('o8', ['by', 'themselves']).t0;
  [9, 8, 8, 5].forEach((v, i) => M.set(tBy + 0.06 * i, i, v));
  E.cue(tBy, 'tick');
  M.hl(W('o8', 'nine'), 0, BRONZE);
  const tWhich = WS('o8', ['which', 'cow']).t0;
  ctag(M.cx(0), 230, 'whose 9?', RED, 44, tWhich);
  E.cue(tWhich, 'thump');

  /* ================= End (o9) ================= */
  E.endCard({ t0: G('o9') - 0.25, problems: ['Race Podium'], at: [W('o9', 'race')] });

  return {};
});
