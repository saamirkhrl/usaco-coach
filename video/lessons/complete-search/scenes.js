'use strict';
/* Lesson 2: Try every possibility. Transcribes complete-search/STORYBOARD.md. */
Lesson.run((E) => {
  const { C, SP_SNAP } = E;
  const G = E.G, Gend = E.Gend, WS = E.WS, W = E.W;
  const BRONZE = C.bronzeD, RED = C.failD, GREEN = C.passD, MUTED = C.muted;

  /* ---------- chapters ---------- */
  const CH = [['c2', 'Example.'], ['c4', 'Code.'], ['c5', 'Count.'], ['c6', 'Mistakes.']]
    .map(([g, word]) => ({ word, t0: G(g) - 1.05, t1: G(g) - 0.05 }));
  E.chapters(CH);
  const [CH2, CH4, CH5, CH6] = CH;

  /* ---------- title ---------- */
  E.title({ kicker: 'LESSON 2', title: 'Try every possibility', t0: 0.2, t1: G('c2') - 1.05 });

  /* ---------- camera ---------- */
  E.cam(0, 960, 500, 1.0);
  E.cam(CH2.t0 + 0.05, 960, 500, 0.96, SP_SNAP); E.cam(CH2.t1, 960, 500, 1.0);
  E.cam(CH4.t0 + 0.05, 3240, 500, 0.96, SP_SNAP); E.cam(CH4.t1, 3240, 500, 1.0);
  E.cam(G('c4') + 0.3, 3050, 500, 1.18);
  E.cam(W('c4', 'run'), 3360, 480, 1.0);
  E.cam(CH5.t0 + 0.05, 5760, 500, 0.96, SP_SNAP); E.cam(CH5.t1, 5760, 500, 1.0);
  E.cam(CH6.t0 + 0.05, 8160, 500, 0.96, SP_SNAP); E.cam(CH6.t1, 8160, 500, 1.0);
  E.cam(G('c7') - 0.6, 10560, 500, 1.0);

  /* ================= B1. Pairs by hand (bx 0), c2-c3 ================= */
  const g2 = G('c2'), g3 = G('c3');
  // spec y 120 collides with the "i" pointer label above the cells; moved up to 80
  const Q = E.Text({ x: 960, y: 80, text: 'how many pairs add up to 11?', size: 52, weight: 600, color: C.txt, align: 'center' });
  const A = E.Cells({ x: 636, y: 220, values: [2, 5, 6, 9], size: 150, font: 64 });
  const pi = A.ptr('i', BRONZE, 'top'), pj = A.ptr('j', C.txt, 'bottom');
  const T = E.Table({ x: 480, y: 470, cols: [{ h: 'pair', w: 260 }, { h: 'sum', w: 160 }, { h: '', w: 160 }], rowH: 56, font: 36 });
  const N = E.Text({ x: 1180, y: 560, text: 'count = 0', size: 60, mono: true });
  A.show(g2 - 0.1); Q.show(g2 + 0.2);
  T.show(g3); N.show(g3);
  pi.at(g3, 0); pi.show(g3);
  const tAfter = WS('c3', ['every', 'number', 'after']).t0;
  pj.at(tAfter, 1); pj.show(tAfter);
  [1, 2, 3].forEach((k) => { A.hl(tAfter, k, BRONZE); A.hl(tAfter + 0.8, k, null); });
  let prev = [];
  function pair(t, i, j, row, match) {
    prev.forEach((k) => A.hl(t, k, null));
    const col = match ? GREEN : BRONZE;
    A.hl(t, i, col); A.hl(t, j, col);
    pi.at(t, i); pj.at(t, j);
    T.row(t, row, match ? GREEN : undefined);
    if (match) E.cue(t, 'pop');
    prev = [i, j];
  }
  pair(WS('c3', ['two', 'plus', 'five']).t0, 0, 1, ['2 + 5', '7', '']);
  pair(WS('c3', ['two', 'plus', 'six']).t0, 0, 2, ['2 + 6', '8', '']);
  pair(WS('c3', ['two', 'plus', 'nine']).t0, 0, 3, ['2 + 9', '11', 'match'], true);
  N.swap(WS('c3', ['thats', 'one']).t0, 'count = 1');
  const tNow5 = WS('c3', ['now', 'five']).t0;
  prev.forEach((k) => A.hl(tNow5, k, null)); prev = [];
  pi.at(tNow5, 1); pj.at(tNow5, 2);
  pair(WS('c3', ['five', 'plus', 'six']).t0, 1, 2, ['5 + 6', '11', 'match'], true);
  N.swap(WS('c3', ['thats', 'two']).t0, 'count = 2');
  pair(WS('c3', ['five', 'plus', 'nine']).t0, 1, 3, ['5 + 9', '14', '']);
  pair(WS('c3', ['six', 'plus', 'nine']).t0, 2, 3, ['6 + 9', '15', '']);
  const tAns2 = WS('c3', ['answer', 'is', 'two']).t0;
  N.swap(tAns2, 'count = 2', GREEN);
  E.Tag({ x: 1180, y: 660, text: 'answer: 2', color: GREEN, size: 40 }).show(tAns2);
  E.cue(tAns2, 'chime');

  /* ================= B2. Code (bx 2400), c4 ================= */
  const g4 = G('c4');
  const K = E.Code({ x: 2520, y: 170, w: 1060, file: 'pairs.py', lang: 'python', size: 36, lines: [
    'a = [2, 5, 6, 9]',
    'count = 0',
    'for i in range(len(a)):',
    '    for j in range(i + 1, len(a)):',
    '        if a[i] + a[j] == 11:',
    '            count += 1',
    'print(count)',
  ] });
  const O = E.Output({ x: 3700, y: 170, w: 520, h: 220 });
  K.show(g4 - 0.1);
  K.lineAt(0, g4 - 0.1); K.lineAt(1, g4 - 0.1 + 0.25);
  const tOuter = W('c4', 'outer'); K.lineAt(2, tOuter); K.active(tOuter, 2);
  const tInner = W('c4', 'inner'); K.lineAt(3, tInner); K.active(tInner, 3);
  const tIp1 = WS('c4', ['i', 'plus', 'one']).t0;
  K.mark(tIp1, 3, BRONZE);
  E.Tag({ x: 2560, y: 690, text: 'starts after i', color: BRONZE, size: 34 }).show(tIp1);
  const tAdds = WS('c4', ['adds', 'up', 'to', 'eleven']).t0;
  K.lineAt(4, tAdds); K.lineAt(5, tAdds + 0.2); K.active(tAdds, 4);
  K.active(WS('c4', ['count', 'it']).t0, 5);
  const tRun = W('c4', 'run');
  K.lineAt(6, tRun); K.active(tRun, 6); O.show(tRun);
  const tPrints = W('c4', 'prints');
  O.print(tPrints, '2', GREEN); K.active(tPrints, -1); E.cue(tPrints, 'chime');

  /* ================= B3. Count first (bx 4800), c5 ================= */
  const g5 = G('c5');
  E.Text({ x: 5000, y: 150, text: 'count the options first', size: 56, weight: 600, color: BRONZE }).show(g5 - 0.1);
  // spec shows this at "hundred million"; moved to G+0.4 so the board is not just a heading for 4.5 s
  E.Text({ x: 5000, y: 240, text: 'a computer: about 100,000,000 steps per second', size: 40, weight: 500, color: MUTED }).show(g5 + 0.4);
  function row(y, label, num, tLabel, tNum, tag, tagColor, tTag, kind) {
    E.Text({ x: 5000, y, text: label, size: 46, weight: 600, color: C.txt }).show(tLabel);
    E.Text({ x: 5640, y, text: num, size: 56, mono: true }).show(tNum);
    E.Tag({ x: 6260, y: y - 6, text: tag, color: tagColor, size: 40 }).show(tTag);
    E.cue(tTag, kind);
  }
  const tEveryPair = WS('c5', ['every', 'pair']).t0;
  row(370, 'every pair of 2,000', '1,999,000', tEveryPair, WS('c5', ['two', 'million']).t0, 'easy', GREEN, W('c5', 'easy'), 'pop');
  const tTriple = WS('c5', ['every', 'group', 'of', 'three']).t0;
  row(530, 'every triple of 2,000', '1,331,334,000', tTriple, tTriple + 0.5, 'too slow', RED, WS('c5', ['too', 'slow']).t0, 'thump');
  const tHundred = WS('c5', ['a', 'hundred', 'numbers']).t0;
  row(690, 'every triple of 100', '161,700', tHundred, tHundred + 0.4, 'fine', GREEN, W('c5', 'fine'), 'pop');

  /* ================= B4. Mistake (bx 7200), c6 ================= */
  const g6 = G('c6');
  const K2 = E.Code({ x: 7320, y: 170, w: 1060, file: 'pairs_wrong.py', lang: 'python', size: 36, lines: [
    'a = [2, 5, 6, 9]',
    'count = 0',
    'for i in range(len(a)):',
    '    for j in range(i + 1, len(a)):',
    '        if a[i] + a[j] == 11:',
    '            count += 1',
    'print(count)',
  ] });
  const O2 = E.Output({ x: 8500, y: 170, w: 520, h: 220 });
  const A2 = E.Cells({ x: 8500, y: 470, values: [2, 5, 6, 9], size: 90, font: 40 });
  K2.show(g6 - 0.1); K2.linesFrom(g6 - 0.1, 0.08);
  const tZero = WS('c6', ['starts', 'at', 'zero']).t0;
  K2.edit(tZero, 3, '    for j in range(0, len(a)):', C.failD);
  K2.mark(tZero, 3, RED);
  const t56 = WS('c6', ['five', 'plus', 'six']).t0, t65 = WS('c6', ['six', 'plus', 'five']).t0;
  A2.show(t56); A2.hl(t56, 1, BRONZE); A2.hl(t56, 2, BRONZE);
  E.Tag({ x: 8500, y: 600, text: '5 + 6', color: BRONZE, size: 40 }).show(t56, t65);
  E.Tag({ x: 8500, y: 600, text: '6 + 5', color: BRONZE, size: 40 }).show(t65);
  E.Tag({ x: 8700, y: 600, text: 'same pair again', color: RED, size: 34 }).show(t65);
  E.cue(t65, 'tick');
  const tPrint4 = WS('c6', ['prints', 'four']).t0;
  O2.show(tPrint4); O2.print(W('c6', 'four'), '4', RED); E.cue(W('c6', 'four'), 'error');
  E.Tag({ x: 8500, y: 720, text: 'real answer: 2', color: GREEN, size: 40 }).show(W('c6', 'double'));

  /* ================= B5. Grid border (bx 9600), c7 ================= */
  const g7 = G('c7');
  const GX = 9900, GY = [300, 452, 604], SZ = 140, GAP = 12;
  const rows = GY.map((y) => E.Cells({ x: GX, y, values: ['', '', ''], size: SZ, gap: GAP }));
  rows.forEach((r, k) => r.show(g7 - 0.65 + 0.1 * k));
  [0, 1, 2].forEach((k) => {
    const cxk = GX + k * (SZ + GAP) + SZ / 2;
    E.Text({ x: cxk, y: 270, text: String(k), size: 26, weight: 500, color: MUTED, mono: true, align: 'center' }).show(g7 - 0.65 + 0.1 * k);
    E.Text({ x: GX - 24, y: GY[k] + 52, text: String(k), size: 26, weight: 500, color: MUTED, mono: true }).show(g7 - 0.65 + 0.1 * k);
  });
  const tNeigh = WS('c7', ['its', 'neighbors']).t0;
  rows[1].hl(tNeigh, 1, BRONZE);
  [[0, 1], [1, 0], [1, 2], [2, 1]].forEach(([r, c]) => { rows[r].hl(tNeigh, c, MUTED); rows[r].hl(tNeigh + 1.2, c, null); });
  const tCorner = WS('c7', ['in', 'the', 'corner']).t0;
  rows[1].hl(tCorner, 1, null);
  rows[0].hl(tCorner, 0, BRONZE);
  const tAbove = WS('c7', ['above', 'you']).t0;
  // boxes moved 20-28 px outward so they do not cover the index labels
  E.Box({ x: GX, y: 124, w: 140, h: 140, color: RED, dash: true }).show(tAbove);
  E.Text({ x: GX + 70, y: 124 + 70 - 17, text: 'row -1', size: 28, weight: 500, color: RED, mono: true, align: 'center' }).show(tAbove);
  E.cue(tAbove, 'error');
  E.Box({ x: 9720, y: 300, w: 140, h: 140, color: RED, dash: true }).show(tAbove + 0.5);
  E.Text({ x: 9720 + 70, y: 300 + 70 - 17, text: 'col -1', size: 28, weight: 500, color: RED, mono: true, align: 'center' }).show(tAbove + 0.5);
  // code panel widened (grid.py line 2 is 49 chars) and moved right/up so it fits on the board and clears the output
  const K3 = E.Code({ x: 10420, y: 200, w: 1080, file: 'grid.py', lang: 'python', size: 32, lines: [
    'n = 3',
    'r, c = 0, 0',
    'for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:',
    '    nr, nc = r + dr, c + dc',
    '    if 0 <= nr < n and 0 <= nc < n:',
    '        print(nr, nc)',
  ] });
  const O3 = E.Output({ x: 10420, y: 650, w: 440, h: 210 });
  const tCheck = W('c7', 'check');
  K3.show(tCheck); K3.linesFrom(tCheck, 0.12);
  K3.active(WS('c7', ['inside', 'the', 'grid']).t0, 4);
  const tRead = WS('c7', ['before', 'you', 'read']).t0;
  O3.show(tRead); O3.print(tRead, '1 0'); O3.print(tRead + 0.35, '0 1');
  rows[1].hl(tRead, 0, GREEN); rows[0].hl(tRead + 0.35, 1, GREEN);
  E.cue(tRead, 'chime');

  /* ================= End (c8) ================= */
  E.endCard({ t0: G('c8') - 0.25, problems: ['Pair Budget', 'Lonely Cows'], at: [W('c8', 'pair'), W('c8', 'lonely')] });

  return {};
});
