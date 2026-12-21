'use strict';
/* Lesson 1: Simulate it step by step. Transcribes simulation/STORYBOARD.md. */
Lesson.run((E) => {
  const { C, vis, put, mk, Track, stepR, clamp, SP_TXT, SP_UI, SP_SNAP } = E;
  const G = E.G, Gend = E.Gend, WS = E.WS, W = E.W;
  const BRONZE = C.bronzeD, RED = C.failD, GREEN = C.passD, MUTED = C.muted;
  const SLOW = { w: 0.6, z: 1 };

  /* ---------- chapters ---------- */
  const CH = [['s2', 'Example.'], ['s5', 'Code.'], ['s7', 'Recipe.'], ['s8', 'Mistakes.']]
    .map(([g, word]) => ({ word, t0: G(g) - 1.05, t1: G(g) - 0.05 }));
  E.chapters(CH);
  const [CH2, CH5, CH7, CH8] = CH;

  /* ---------- title ---------- */
  E.title({ kicker: 'LESSON 1', title: 'Simulate it step by step', t0: 0.2, t1: G('s2') - 1.05 });

  /* ---------- camera ---------- */
  E.cam(0, 960, 540, 1.0);
  // B1
  E.cam(CH2.t0 + 0.05, 960, 540, 0.96, SP_SNAP); E.cam(CH2.t1, 960, 540, 1.0);
  E.cam(G('s2'), 960, 540, 1.04, SLOW);
  // B2 (spec y 470 moved to 500 so the code panel stays above caption line)
  E.cam(CH5.t0 + 0.05, 3020, 500, 0.96, SP_SNAP); E.cam(CH5.t1, 3020, 500, 1.0);
  E.cam(G('s5') + 0.3, 3020, 500, 1.22);
  E.cam(G('s6') - 0.3, 3360, 500, 1.0);
  // B3
  E.cam(CH7.t0 + 0.05, 5760, 520, 0.96, SP_SNAP); E.cam(CH7.t1, 5760, 520, 1.0);
  E.cam(G('s7'), 5760, 520, 1.05, { w: 0.5, z: 1 });
  // B4
  E.cam(CH8.t0 + 0.05, 8160, 520, 0.96, SP_SNAP); E.cam(CH8.t1, 8160, 520, 1.0);
  // B5
  E.cam(G('s9') - 0.6, 10560, 500, 1.0);

  /* ================= B1. Staircase (bx 0), s2-s4 ================= */
  const tB1 = G('s2') - 0.1;
  const blocks = [];
  for (let k = 0; k <= 10; k++) {
    const h = 30 + 50 * k;
    const el = mk('div', '', E.world, { position: 'absolute', left: (100 + 98 * k) + 'px', top: (790 - 50 * k) + 'px', width: '96px', height: h + 'px', background: C.panel, border: '2px solid ' + C.line, borderBottom: 'none', borderRadius: '8px 8px 0 0', transformOrigin: '50% 100%', display: 'none' });
    const lb = mk('div', 'mono', el, { position: 'absolute', left: '0px', top: '12px', width: '92px', textAlign: 'center', fontSize: '24px', lineHeight: '28px', color: MUTED });
    lb.textContent = String(k);
    blocks.push({ el, tin: tB1 + 0.03 * k });
  }
  E.cue(tB1, 'pop');

  // cow token (custom element); x and y are springs on SP_TXT, color mixes on SP_UI
  const stepX = (k) => 100 + 98 * k + 48, stepY = (k) => 790 - 50 * k - 34;
  const cowEl = mk('div', '', E.world, { position: 'absolute', left: '0px', top: '0px', width: '0px', height: '0px', display: 'none' });
  const cowDot = mk('div', '', cowEl, { position: 'absolute', left: '-28px', top: '-28px', width: '56px', height: '56px', borderRadius: '50%', border: '3px solid ' + C.txt, background: BRONZE });
  const cowLbl = mk('div', '', cowEl, { position: 'absolute', left: '-40px', width: '80px', top: '-60px', textAlign: 'center', fontWeight: 600, fontSize: '22px', lineHeight: '26px', color: C.txt });
  cowLbl.textContent = 'cow';
  const cowX = new Track(stepX(0)), cowY = new Track(stepY(0)), cowR = new Track(0);
  const tCow = WS('s2', ['step', 'zero']).t0;
  const tPlus3 = WS('s4', ['plus', 'three']).t0;
  const tMinus5 = WS('s4', ['minus', 'five']).t0;
  const tMinus2 = W('s4', 'minus', 1);
  const tBecomes0 = WS('s4', ['becomes', 'zero']).t0;
  const tPlus4 = WS('s4', ['plus', 'four']).t0;
  const tAnsFour = WS('s4', ['answer', 'is', 'four']).t0;
  cowX.to(tPlus3, stepX(3), SP_TXT); cowY.to(tPlus3, stepY(3), SP_TXT);
  cowX.to(tMinus2, stepX(0), SP_TXT); cowY.to(tMinus2, 790 + 40, SP_TXT); cowR.to(tMinus2, 1, SP_UI);
  cowX.to(tBecomes0, stepX(0), SP_TXT); cowY.to(tBecomes0, stepY(0), SP_TXT); cowR.to(tBecomes0, 0, SP_UI);
  cowX.to(tPlus4, stepX(4), SP_TXT); cowY.to(tPlus4, stepY(4), SP_TXT);
  const bz = [197, 138, 78], rd = [255, 90, 95];

  // right part
  const tPlus3s2 = WS('s2', ['plus', 'three']).t0, tMinus5s2 = WS('s2', ['minus', 'five']).t0, tPlus4s2 = WS('s2', ['plus', 'four']).t0;
  const tCannot = WS('s2', ['she', 'can', 'never']).t0;
  const movesLbl = E.Text({ x: 1260, y: 150, text: 'moves', size: 34, weight: 600, color: MUTED });
  movesLbl.show(tPlus3s2);
  const A = E.Cells({ x: 1260, y: 200, values: ['+3', '-5', '+4'], size: 120, font: 48 });
  A.show(tPlus3s2);
  A.hl(tPlus3s2, 0, BRONZE); A.hl(tMinus5s2, 1, BRONZE); A.hl(tPlus4s2, 2, BRONZE);
  A.hl(tCannot, 0, null); A.hl(tCannot, 1, null); A.hl(tCannot, 2, null);

  E.Tag({ x: 90, y: 630, text: 'floor: 0', color: RED, size: 34 }).show(WS('s2', ['below', 'step', 'zero']).t0);
  E.Tag({ x: 1000, y: 200, text: 'stop at 10', color: GREEN, size: 34 }).show(WS('s2', ['reaches', 'step', 'ten']).t0);

  const tState = W('s3', 'state');
  E.Text({ x: 1260, y: 340, text: 'state', size: 34, weight: 600, color: MUTED }).show(tState);
  const S = E.Text({ x: 1260, y: 400, text: 'step = 0', size: 64, mono: true });
  S.show(tState);
  E.Box({ x: 1240, y: 380, w: 360, h: 100, color: BRONZE }).show(tState, G('s4'));

  const T = E.Table({ x: 1260, y: 510, cols: [{ h: 'move', w: 220 }, { h: 'step', w: 240 }], rowH: 64, font: 40 });
  T.show(G('s4') - 0.2);

  // s4 beats
  A.hl(tPlus3, 0, BRONZE);
  T.row(tPlus3, ['+3', '3']); S.swap(tPlus3, 'step = 3');
  A.hl(tMinus5, 0, null); A.hl(tMinus5, 1, BRONZE);
  T.row(tMinus2, ['-5', '-2'], RED); S.swap(tMinus2, 'step = -2', RED); E.cue(tMinus2, 'error');
  T.cell(tBecomes0, 1, 1, '0'); S.swap(tBecomes0, 'step = 0'); E.cue(tBecomes0, 'tick');
  A.hl(tPlus4, 1, null); A.hl(tPlus4, 2, BRONZE);
  T.row(tPlus4, ['+4', '4']); S.swap(tPlus4, 'step = 4');
  S.swap(tAnsFour, 'step = 4', GREEN);
  E.Tag({ x: 1640, y: 400, text: 'answer: 4', color: GREEN, size: 40 }).show(tAnsFour);
  E.cue(tAnsFour, 'chime');

  /* ================= B2. Code (bx 2400), s5-s6 ================= */
  const K = E.Code({ x: 2520, y: 150, w: 1000, file: 'stairs.py', lang: 'python', size: 34, lines: [
    'moves = [3, -5, 4]',
    'step = 0',
    'for m in moves:',
    '    step = step + m',
    '    if step < 0:',
    '        step = 0',
    '    if step >= 10:',
    '        step = 10',
    '        break',
    'print(step)',
  ] });
  const O = E.Output({ x: 3640, y: 150, w: 560, h: 220 });
  const g5 = G('s5');
  K.show(g5 - 0.1);
  K.lineAt(0, g5 - 0.1); K.lineAt(1, g5 - 0.1 + 0.25);
  const tLoop = W('s5', 'loop');
  K.lineAt(2, tLoop); K.active(tLoop, 2);
  const tAdd = WS('s5', ['add', 'the', 'move']).t0;
  K.lineAt(3, tAdd); K.active(tAdd, 3);
  const tBelow = W('s5', 'below');
  K.lineAt(4, tBelow); K.lineAt(5, tBelow + 0.2); K.active(tBelow, 4);
  const tTen = WS('s5', ['ten', 'or', 'more']).t0;
  K.lineAt(6, tTen); K.lineAt(7, tTen + 0.2); K.lineAt(8, tTen + 0.4); K.active(tTen, 6);
  K.active(WS('s5', ['and', 'stop']).t0, 8);
  const tPrintStep = WS('s5', ['print', 'the', 'step']).t0;
  K.lineAt(9, tPrintStep); K.active(tPrintStep, 9);
  const tRun = W('s6', 'run');
  O.show(tRun); K.active(tRun, -1);
  const tPrints = W('s6', 'prints');
  O.print(tPrints, '4', GREEN); E.cue(tPrints, 'chime');

  /* ================= B3. Recipe (bx 4800), s7 ================= */
  const g7 = G('s7');
  const RECIPE = [
    ['Pick the state', WS('s7', ['pick', 'your', 'state']).t0],
    ['Go through the events in order', WS('s7', ['go', 'through']).t0],
    ['Update the state the way the story says', WS('s7', ['change', 'the', 'state']).t0],
    ['Read the answer off the state', WS('s7', ['read', 'the', 'answer']).t0],
  ];
  const badges = RECIPE.map(([text, tr], k) => {
    const y = 200 + 150 * k;
    const el = mk('div', 'mono', E.world, { position: 'absolute', left: (5120 - 36) + 'px', top: y + 'px', width: '72px', height: '72px', borderRadius: '50%', border: '2px solid ' + BRONZE, color: BRONZE, fontWeight: 600, fontSize: '38px', lineHeight: '68px', textAlign: 'center', display: 'none' });
    el.textContent = String(k + 1);
    E.Text({ x: 5200, y: y + 6, text, size: 56, weight: 600, color: C.txt }).show(tr);
    return { el, tr };
  });
  E.nocap([[RECIPE[0][1], Gend('s7') + 0.2]]);

  /* ================= B4. Mistake (bx 7200), s8 ================= */
  const g8 = G('s8');
  const K2 = E.Code({ x: 7320, y: 150, w: 940, file: 'stairs_wrong.py', lang: 'python', size: 34, lines: [
    'moves = [3, -5, 4]',
    'step = sum(moves)',
    'if step < 0:',
    '    step = 0',
    'if step >= 10:',
    '    step = 10',
    'print(step)',
  ] });
  const O2 = E.Output({ x: 8420, y: 150, w: 560, h: 220 });
  const M = E.Text({ x: 8420, y: 440, text: '3 - 5 + 4 = 2', size: 60, mono: true });
  K2.show(g8 - 0.1); K2.linesFrom(g8 - 0.1, 0.08);
  K2.mark(WS('s8', ['at', 'the', 'end']).t0, 1, RED);
  const tAddUp = WS('s8', ['add', 'everything', 'up']).t0;
  K2.active(tAddUp, 1); M.show(tAddUp + 0.3);
  const tNothing = WS('s8', ['nothing', 'gets', 'fixed']).t0;
  K2.active(tNothing, 2); K2.active(tNothing + 0.6, 4);
  const tYouPrint = WS('s8', ['you', 'print']).t0;
  O2.show(tYouPrint); K2.active(tYouPrint, 6);
  const tTwoInstead = WS('s8', ['two', 'instead']).t0;
  O2.print(tTwoInstead, '2', RED); E.cue(tTwoInstead, 'error');
  E.Tag({ x: 8420, y: 560, text: 'should be 4', color: GREEN, size: 40 }).show(WS('s8', ['instead', 'of', 'four']).t0);

  /* ================= B5. Speed (bx 9600), s9 ================= */
  const g9 = G('s9');
  E.Text({ x: 9800, y: 170, text: 'events x work per event', size: 48, weight: 600, color: MUTED }).show(g9 - 0.65);
  const FS = 64;
  E.Text({ x: 9800, y: 300, text: '1,000 x 1,000', size: FS, mono: true }).show(g9 + 0.4);
  const tMillion = W('s9', 'million');
  E.Text({ x: 10380, y: 300, text: '= 1,000,000', size: FS, mono: true }).show(tMillion);
  const tFine = WS('s9', ['thats', 'fine']).t0;
  E.Tag({ x: 10900, y: 300, text: 'fine', color: GREEN, size: 44 }).show(tFine); E.cue(tFine, 'pop');
  E.Text({ x: 9800, y: 500, text: '100,000 x 100,000', size: FS, mono: true }).show(WS('s9', ['a', 'hundred', 'thousand']).t0);
  E.Text({ x: 10500, y: 500, text: '= 10,000,000,000', size: FS, mono: true }).show(W('s9', 'billion'));
  const tSlow = WS('s9', ['way', 'too', 'slow']).t0;
  E.Tag({ x: 11160, y: 500, text: 'too slow', color: RED, size: 44 }).show(tSlow); E.cue(tSlow, 'thump');

  /* ================= End (s10) ================= */
  E.endCard({ t0: G('s10') - 0.25, problems: ['Lamp Switches', 'Clerk Queue'], at: [W('s10', 'lamp'), W('s10', 'clerk')] });

  return {
    draw(t) {
      blocks.forEach((b) => {
        const v = vis(t, b.tin, null);
        put(b.el, v.o, v.b, 'translateY(' + v.dy.toFixed(2) + 'px) scale(' + (0.85 + 0.15 * stepR(t - b.tin, SP_UI)).toFixed(4) + ')');
      });
      const v = vis(t, tCow, null);
      const u = clamp(cowR.at(t));
      const col = bz.map((a, i) => Math.round(a + (rd[i] - a) * u));
      cowDot.style.background = 'rgb(' + col.join(',') + ')';
      put(cowEl, v.o, v.b, 'translate(' + cowX.at(t).toFixed(2) + 'px,' + (cowY.at(t) + v.dy).toFixed(2) + 'px)');
      badges.forEach((b) => {
        const vv = vis(t, g7 - 0.1, null);
        const base = 0.35 + 0.65 * clamp(stepR(t - b.tr, { w: 22, z: 1 }));
        put(b.el, vv.o * base, vv.b, 'translateY(' + vv.dy.toFixed(2) + 'px)');
      });
    },
  };
});
