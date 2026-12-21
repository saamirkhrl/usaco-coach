'use strict';
/* Lesson 4: Edge cases, overflow and off-by-one. Transcribes edge-cases/STORYBOARD.md. */
Lesson.run((E) => {
  const { C, vis, put, mk, Track, stepR, clamp, norm, SP_TXT, SP_UI, SP_SNAP } = E;
  const G = E.G, Gend = E.Gend, WS = E.WS, W = E.W;
  const BRONZE = C.bronzeD, RED = C.failD, GREEN = C.passD, MUTED = C.muted;

  /* ---------- chapters ---------- */
  const CH = [['e2', 'Example.'], ['e4', 'Edges.'], ['e5', 'Overflow.'], ['e6', 'Off by one.']]
    .map(([g, word]) => ({ word, t0: G(g) - 1.05, t1: G(g) - 0.05 }));
  E.chapters(CH);
  const [CH2, CH4, CH5, CH6] = CH;

  /* ---------- title ---------- */
  E.title({ kicker: 'LESSON 4', title: 'Edge cases, overflow\nand off-by-one', t0: 0.2, t1: G('e2') - 1.05 });

  /* ---------- camera ---------- */
  E.cam(0, 960, 480, 1.0);
  // B1
  E.cam(CH2.t0 + 0.05, 960, 480, 0.96, SP_SNAP); E.cam(CH2.t1, 960, 480, 1.0);
  // B2
  E.cam(G('e3') - 0.6, 3360, 480, 1.0);
  // B3
  E.cam(CH4.t0 + 0.05, 5760, 500, 0.96, SP_SNAP); E.cam(CH4.t1, 5760, 500, 1.0);
  // B4
  E.cam(CH5.t0 + 0.05, 8160, 470, 0.96, SP_SNAP); E.cam(CH5.t1, 8160, 470, 1.0);
  // B5
  E.cam(CH6.t0 + 0.05, 10560, 480, 0.96, SP_SNAP); E.cam(CH6.t1, 10560, 480, 1.0);

  /* ================= B1. Eggs (bx 0), e2 ================= */
  const g2 = G('e2');
  const tHolds = WS('e2', ['holds', 'three']).t0;
  const tOneBox = WS('e2', ['one', 'box', 'holds']).t0;
  const tTwoBoxes = WS('e2', ['two', 'boxes']).t0;
  const tOneLeft = WS('e2', ['one', 'egg', 'left']).t0;
  const tThird = WS('e2', ['third', 'box']).t0;
  const tAnsThree = WS('e2', ['answer', 'is', 'three']).t0;

  E.Text({ x: 960, y: 110, text: '7 eggs, 3 per box', size: 50, weight: 600, align: 'center' }).show(tHolds);

  const BOX_X = [270, 690, 1110];
  const boxEls = BOX_X.map((bx, b) => {
    const el = mk('div', '', E.world, { position: 'absolute', left: bx + 'px', top: '430px', width: '330px', height: '130px', border: '3px solid ' + BRONZE, borderRadius: '14px', background: C.panel, display: 'none' });
    return { el, tin: [tHolds, tTwoBoxes, tThird][b] };
  });
  // box labels share the box's show time
  [tHolds, tTwoBoxes, tThird].forEach((t, b) => {
    E.Text({ x: BOX_X[b] + 165, y: 575, text: 'box ' + (b + 1), size: 30, weight: 600, color: MUTED, align: 'center', w: 330 }).show(t);
  });

  const eggs = [];
  const slot = (b, j) => [BOX_X[b] + 65 + 100 * j, 495];
  for (let k = 0; k < 7; k++) {
    const el = mk('div', '', E.world, { position: 'absolute', left: '0px', top: '0px', width: '64px', height: '82px', boxSizing: 'border-box', borderRadius: '50%', background: '#f1e6cf', border: '2px solid #d8c7a3', display: 'none' });
    const x0 = 420 + 120 * k, y0 = 230;
    eggs.push({ el, tin: g2 - 0.1 + 0.06 * k, x: new Track(x0), y: new Track(y0), s: new Track(1), r: new Track(0) });
  }
  E.cue(g2 - 0.1, 'pop');
  const moveEgg = (k, t, b, j) => { const [sx, sy] = slot(b, j); eggs[k].x.to(t, sx, SP_TXT); eggs[k].y.to(t, sy, SP_TXT); };
  [0, 1, 2].forEach((j) => moveEgg(j, tOneBox + 0.12 * j, 0, j)); E.cue(tOneBox, 'tick');
  [0, 1, 2].forEach((j) => moveEgg(3 + j, tTwoBoxes + 0.12 * j, 1, j)); E.cue(tTwoBoxes, 'tick');
  eggs[6].r.to(tOneLeft, 1, SP_UI); eggs[6].s.to(tOneLeft, 1.12, SP_UI); eggs[6].s.to(tOneLeft + 0.25, 1, SP_UI);
  E.cue(tOneLeft, 'error');
  moveEgg(6, tThird, 2, 0); eggs[6].r.to(tThird, 0, SP_UI); E.cue(tThird, 'tick');
  E.Tag({ x: 1520, y: 465, text: '3 boxes', color: GREEN, size: 44 }).show(tAnsThree);
  E.cue(tAnsThree, 'chime');

  /* ================= B2. Integer division (bx 2400), e3 ================= */
  const g3 = G('e3');
  const K = E.Code({ x: 2520, y: 150, w: 1120, file: 'eggs.cpp', lang: 'cpp', size: 34, lines: [
    '#include <iostream>',
    'using namespace std;',
    'int main() {',
    '    int eggs = 7, box = 3;',
    '    cout << eggs / box << "\\n";',
    '    cout << (eggs + box - 1) / box << "\\n";',
    '}',
  ] });
  const O = E.Output({ x: 3760, y: 150, w: 440, h: 260 });
  const M = E.Text({ x: 2520, y: 690, text: '(7 + 3 - 1) / 3 = 9 / 3 = 3', size: 44, mono: true });
  K.show(g3 - 0.65);
  [0, 1, 2, 3].forEach((i) => K.lineAt(i, g3 - 0.65 + 0.1 * i));
  const tDivThree = WS('e3', ['divided', 'by', 'three']).t0;
  K.lineAt(4, tDivThree); K.active(tDivThree, 4); O.show(tDivThree);
  const tTwo = W('e3', 'two');
  O.print(tTwo, '2', RED); E.cue(tTwo, 'error');
  E.Tag({ x: 3760, y: 440, text: 'remainder dropped', color: RED, size: 34 }).show(WS('e3', ['throws', 'away']).t0);
  const tAdd = WS('e3', ['add', 'three', 'minus', 'one']).t0;
  K.lineAt(5, tAdd); K.lineAt(6, tAdd + 0.15); K.active(tAdd, 5);
  M.show(WS('e3', ['seven', 'plus', 'two']).t0);
  const tNineDiv = WS('e3', ['nine', 'divided', 'by', 'three']).t0;
  const nThree = E.tl.words.filter((w) => w.seg.split('.')[0] === 'e3' && norm(w.w) === 'three').length;
  const tLastThree = W('e3', 'three', nThree - 1);
  O.print(tLastThree, '3', GREEN); E.cue(tLastThree, 'chime'); K.active(tNineDiv, -1);
  if (tLastThree < tNineDiv) throw new Error('last three before nine divided by three');

  /* ================= B3. Edge checklist (bx 4800), e4 ================= */
  const g4 = G('e4');
  const ROWS = [
    ['only one item?', WS('e4', ['only', 'one', 'item']).t0],
    ['all items equal?', WS('e4', ['all', 'the', 'items', 'are', 'equal']).t0],
    ['the answer is zero?', WS('e4', ['answer', 'is', 'zero']).t0],
    ['input as big as the limits allow?', WS('e4', ['as', 'big', 'as']).t0],
  ];
  const checks = ROWS.map(([text, tr], k) => {
    const y = 220 + 140 * k;
    const el = mk('div', '', E.world, { position: 'absolute', left: '5160px', top: (y + 12) + 'px', width: '44px', height: '44px', boxSizing: 'border-box', border: '3px solid ' + BRONZE, borderRadius: '8px', display: 'none' });
    E.Text({ x: 5240, y, text, size: 56, weight: 600, color: C.txt }).show(tr);
    E.cue(tr, 'tick');
    return { el, tin: g4 - 0.1 + 0.08 * k, tr };
  });
  E.nocap([[ROWS[0][1], Gend('e4') + 0.2]]);

  /* ================= B4. Overflow (bx 7200), e5 ================= */
  const g5 = G('e5');
  const L = E.Text({ x: 7320, y: 140, text: 'int holds up to 2,147,483,647', size: 46, mono: true, color: MUTED });
  const K2 = E.Code({ x: 7320, y: 230, w: 1000, file: 'overflow.cpp', lang: 'cpp', size: 34, lines: [
    '#include <iostream>',
    'using namespace std;',
    'int main() {',
    '    int a = 1000000000;',
    '    int total = a + a + a;',
    '    cout << total << "\\n";',
    '}',
  ] });
  const O2 = E.Output({ x: 8440, y: 230, w: 640, h: 220 });
  K2.show(g5 - 0.1); K2.linesFrom(g5 - 0.1, 0.08);
  L.show(WS('e5', ['a', 'normal', 'int']).t0);
  K2.active(WS('e5', ['three', 'numbers']).t0, 4);
  const tPrints = W('e5', 'prints');
  O2.show(tPrints); O2.print(tPrints, '-1294967296', RED); E.cue(tPrints, 'error');
  const tLongLong = WS('e5', ['long', 'long']).t0;
  E.Tag({ x: 8440, y: 480, text: 'should be 3000000000', color: GREEN, size: 36 }).show(W('e5', 'wrong'), tLongLong);
  K2.edit(tLongLong, 3, '    long long a = 1000000000;', GREEN);
  K2.edit(tLongLong + 0.25, 4, '    long long total = a + a + a;', GREEN);
  O2.clear(tLongLong);
  const tNowPrints = WS('e5', ['now', 'it', 'prints']).t0;
  O2.print(tNowPrints, '3000000000', GREEN); E.cue(tNowPrints, 'chime'); K2.active(tNowPrints, -1);
  E.Tag({ x: 8440, y: 480, text: 'Python: no overflow', color: MUTED, size: 34 }).show(W('e5', 'python'));

  /* ================= B5. Off by one (bx 9600), e6 ================= */
  const g6 = G('e6');
  const A = E.Cells({ x: 9900, y: 440, values: [4, 7, 2], size: 150, index: true, font: 64 });
  const tArray = W('e6', 'array');
  const tLast = WS('e6', ['last', 'pass']).t0;
  const tPast = WS('e6', ['past', 'the', 'end']).t0;
  const tLessN = WS('e6', ['less', 'than', 'n']).t0;
  const tThirteen = W('e6', 'thirteen');
  A.show(g6 - 0.1);
  // out-of-range box: dashed (empty) until the pointer gets there, then solid red
  const Xd = E.Box({ x: 10398, y: 440, w: 150, h: 150, color: RED, dash: true });
  const Xs = E.Box({ x: 10398, y: 440, w: 150, h: 150, color: RED });
  Xd.show(tArray, tPast); Xs.show(tPast, tLessN);
  E.Text({ x: 10473, y: 477, text: '?', size: 64, mono: true, color: RED, align: 'center', w: 150 }).show(tArray, tLessN);
  E.Text({ x: 10473, y: 440 + 150 + 8, text: '3', size: 26, mono: true, color: RED, align: 'center', w: 150 }).show(tArray, tLessN);
  const K3 = E.Code({ x: 10600, y: 160, w: 860, file: 'loop.cpp (inside main)', lang: 'cpp', size: 32, lines: [
    'int a[3] = {4, 7, 2};',
    'int n = 3, sum = 0;',
    'for (int i = 0; i <= n; i++)',
    '    sum += a[i];',
    'cout << sum << "\\n";',
  ] });
  const O3 = E.Output({ x: 10600, y: 560, w: 420, h: 180 });
  K3.show(g6 - 0.1); K3.linesFrom(g6 - 0.1, 0.08);
  K3.active(WS('e6', ['less', 'than', 'or', 'equal']).t0, 2);
  const p = A.ptr('i', BRONZE, 'top');
  p.show(tLast, tLessN);
  [0, 1, 2, 3].forEach((i) => p.at(tLast + 0.28 * i, i));
  E.Tag({ x: 10300, y: 290, text: 'out of range', color: RED, size: 34 }).show(tPast, tLessN); E.cue(tPast, 'error');
  K3.edit(tLessN, 2, 'for (int i = 0; i < n; i++)', GREEN);
  O3.show(tThirteen); O3.print(tThirteen, '13', GREEN); E.cue(tThirteen, 'chime'); K3.active(tThirteen, -1);
  E.Text({ x: 9900, y: 760, text: 'try n = 1, 2, 3 by hand', size: 46, weight: 600, color: BRONZE }).show(WS('e6', ['by', 'hand']).t0);

  /* ================= End (e7) ================= */
  E.endCard({ t0: G('e7') - 0.25, problems: ['Longest Climb', 'Palindrome Fix', 'Pencil Packs'], at: [W('e7', 'longest'), W('e7', 'palindrome'), W('e7', 'pencil')] });

  const RD = [255, 90, 95], EGGB = [216, 199, 163];
  return {
    draw(t) {
      boxEls.forEach((b) => {
        const v = vis(t, b.tin, null);
        put(b.el, v.o, v.b, 'translateY(' + v.dy.toFixed(2) + 'px) scale(' + (0.92 + 0.08 * stepR(t - b.tin, SP_UI)).toFixed(4) + ')');
      });
      eggs.forEach((e) => {
        const v = vis(t, e.tin, null);
        const sc = e.s.at(t) * (0.8 + 0.2 * stepR(t - e.tin, SP_UI));
        const u = clamp(e.r.at(t));
        e.el.style.borderColor = 'rgb(' + EGGB.map((a, i) => Math.round(a + (RD[i] - a) * u)).join(',') + ')';
        put(e.el, v.o, v.b, 'translate(' + (e.x.at(t) - 32).toFixed(2) + 'px,' + (e.y.at(t) - 41 + v.dy).toFixed(2) + 'px) scale(' + sc.toFixed(4) + ')');
      });
      checks.forEach((c) => {
        const v = vis(t, c.tin, null);
        const f = 0.3 * clamp(stepR(t - c.tr, { w: 22, z: 1 }));
        c.el.style.background = 'rgba(197,138,78,' + f.toFixed(3) + ')';
        put(c.el, v.o, v.b, 'translateY(' + v.dy.toFixed(2) + 'px)');
      });
    },
  };
});
