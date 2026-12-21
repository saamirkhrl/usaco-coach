'use strict';
/* USACO Coach demo film. One page, every style computed from t inside seek(t).
   No CSS transitions, no timers, no wall clock. Scene times come from timeline.json. */
(function () {
window.READY = false;
window.DURATION = 0;
window.CUES = [];
window.seek = function () {};

const C = {
  ink: '#121a2b', bronze: '#a0682f', bronzeD: '#c58a4e', fail: '#d0393b', failD: '#ff5a5f',
  pass: '#1e8e4e', passD: '#3ccf7e', txt: '#eef1f6', muted: '#8b96a8',
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
const easeIO = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };

function stepR(tau, { w, z }) {
  if (tau <= 0) return 0;
  if (z >= 1) { const x = w * tau; return 1 - Math.exp(-x) * (1 + x); }
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * tau) * (Math.cos(wd * tau) + (z * w / wd) * Math.sin(wd * tau));
}
class Track {
  constructor(v0) { this.v0 = v0; this.cur = v0; this.ev = []; }
  to(t, v, sp) { if (v !== this.cur) { this.ev.push([t, v - this.cur, sp]); this.cur = v; } return this; }
  at(t) { let v = this.v0; for (const [ti, d, sp] of this.ev) v += d * stepR(t - ti, sp); return v; }
}
function vis(t, tin, tout, dOut = 0.12) {
  const e = stepR(t - tin, { w: 26, z: 1 });
  const x = tout == null ? 0 : clamp((t - tout) / dOut), xo = x * x;
  return { o: e * (1 - xo), b: (1 - e) * 10 + xo * 10, dy: (1 - e) * 16 - xo * 10, e };
}
const SP_CAM = { w: 8, z: 1 }, SP_SNAP = { w: 200, z: 1 }, SP_UI = { w: 22, z: 0.8 };

const stage = document.getElementById('stage');
function mk(tag, cls, parent, css) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (css) Object.assign(e.style, css);
  if (parent) parent.appendChild(e);
  return e;
}
// show/hide + opacity + blur + transform for any element
function put(el, o, b, tf, disp) {
  if (!(o > 0.002)) { el.style.display = 'none'; return false; }
  el.style.display = disp || el._d || 'block';
  el.style.opacity = o >= 0.999 ? '1' : o.toFixed(4);
  el.style.filter = b > 0.05 ? 'blur(' + b.toFixed(2) + 'px)' : 'none';
  el.style.transform = tf || 'none';
  return true;
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

async function main() {
  const [facts, tl, layout, data, typeLines, clipsJ] = await Promise.all([
    fetch('../facts.json').then((r) => r.json()),
    fetch('timeline.json').then((r) => r.json()),
    fetch('../capture/layout.json').then((r) => r.json()),
    fetch('../capture/data.json').then((r) => r.json()),
    fetch('typeLines.json').then((r) => r.json()),
    fetch('../capture/lessons/clips.json').then((r) => r.json()),
  ]);
  const DUR = tl.duration, FPS = tl.fps;
  window.DURATION = DUR;
  const L = layout;

  /* ---------- timeline helpers ---------- */
  const segs = tl.segments, words = tl.words.map((w) => Object.assign({ n: norm(w.w), g: w.seg.split('.')[0] }, w));
  const G = (g) => segs.find((s) => s.group === g).at;
  const Gend = (g) => Math.max(...words.filter((w) => w.g === g).map((w) => w.t1));
  function WS(g, seq, occ = 0) {
    const ws = words.filter((w) => w.g === g);
    let found = 0;
    for (let i = 0; i + seq.length <= ws.length; i++) {
      let ok = true;
      for (let j = 0; j < seq.length; j++) if (ws[i + j].n !== norm(seq[j])) { ok = false; break; }
      if (ok) { if (found === occ) return { t0: ws[i].t0, t1: ws[i + seq.length - 1].t1, w: ws[i] }; found++; }
    }
    throw new Error('word not found: ' + g + ' ' + seq.join(' '));
  }
  const T = {};
  ['a1', 'a2', 'a3', 'a3b', 'a4', 'a5', 'a6', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'].forEach((g) => { T[g] = G(g); T[g + 'e'] = Gend(g); });

  /* ---------- scene times ---------- */
  const tSlam = 0.20;
  const tSq0 = T.a1 + 1.0;
  const tType = WS('a2', ['the', 'input']).t0;
  // chapters
  const CH = [
    { word: 'Learn.', t0: T.a3b - 1.0, t1: T.a3b, color: C.txt },
    { word: 'Practice.', t0: T.a4 - 1.0, t1: T.a4, color: C.txt },
    { word: 'Break.', t0: T.a6 - 0.9, t1: T.a6 + 0.1, color: C.failD },
    { word: 'How.', t0: T.b1 - 0.9, t1: T.b1 + 0.1, color: C.txt },
    { word: 'Tested.', t0: T.b5 - 0.9, t1: T.b5 + 0.1, color: C.txt },
  ];
  // S3b Learn
  const tCardL = T.a3b - 0.1;
  const tLessons = WS('a3b', ['lessons']).t0;
  const tFour = WS('a3b', ['four']).t0;
  const tBasics = WS('a3b', ['basics']).t0;
  const tRing = [WS('a3b', ['simulation']).t0, WS('a3b', ['trying']).t0, WS('a3b', ['sorting']).t0, WS('a3b', ['edge']).t0];
  const tEach = WS('a3b', ['each']).t0, tWalks = WS('a3b', ['walks']).t0, tCommon = WS('a3b', ['common']).t0;
  // S4
  const tCard = T.a4 - 0.1;
  const tEight = WS('a4', ['eight', 'original']).t0;
  const tJava = WS('a4', ['java']).t0;
  const pencil = WS('a4', ['pencil', 'packs']);
  const tFirst = WS('a4', ['first', 'try']).t0;
  const tTypeEnd = T.a4e;
  const tZT = pencil.t1;                 // zoom-through starts when "Packs" ends
  // S5
  const tPress5 = WS('a5', ['submit']).t0;
  // S6
  const tSmall = WS('a6', ['smallest', 'input']).t0;
  const tThree = WS('a6', ['three', 'students']).t0;
  const t3B = WS('a6', ['three', 'billion']).t0;
  const tNeg = WS('a6', ['negative']).t0;
  const tOver = WS('a6', ['overflowed']).t0;
  // S7
  const tNode2 = T.b1 + 0.15;       // title of node 2 (see notes)
  const tSand = WS('b1', ['sandbox']).t0;
  const tCorr = WS('b1', ['correct', 'solution']).t0;
  const tSR = WS('b1', ['small', 'random']).t0;
  const tCmp = WS('b1', ['compares']).t0;
  const tCut = WS('b1', ['cutting']).t0;
  const tNoAI = WS('b1', ['no', 'ai']).t0;
  // S8
  const tClaude = WS('b2', ['claude', 'haiku']).t0;
  const tNudge = WS('b2', ['a', 'nudge']).t0;
  const tFSteps = WS('b2', ['the', 'first', 'steps']).t0;
  const tFull = WS('b2', ['full', 'answer']).t0;
  const tNever = WS('b2', ['never', 'decides']).t0;
  // S9
  const tInt = WS('b3', ['int', 'to', 'long', 'long']).t0;
  const tIntEnd = WS('b3', ['int', 'to', 'long', 'long']).t1;
  const tPress9 = WS('b3', ['submit']).t0;
  const tAcc = WS('b3', ['accepted']).t0;
  // S10
  const tMist = WS('b4', ['mistakes']).t0;
  // S11
  const tR1 = WS('b5', ['planted']).t0;
  const tR2 = WS('b5', ['correct']).t0, tR3 = WS('b5', ['how']).t0;
  // S12
  const tClose = T.b6;

  /* ---------- DOM ---------- */
  const IM = [];
  function img(src, parent, cls) {
    const im = new Image();
    im.decoding = 'sync';
    im.src = src;
    if (cls) im.className = cls;
    parent.appendChild(im);
    IM.push(im);
    return im;
  }
  mk('div', '', stage).id = 'bg';
  const flat = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px' });
  const world = mk('div', 'abs', stage, { left: 0, top: 0, width: '0px', height: '0px', transformOrigin: '0 0' });
  const hud = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px' });
  const chapEl = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px', background: C.ink, display: 'none' });
  const chapTxt = mk('div', 'abs', chapEl, { left: 0, top: '0px', width: '1920px', height: '1080px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '230px', letterSpacing: '-0.03em', whiteSpace: 'nowrap', paddingBottom: '20px' });
  const fadeEl = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px', background: C.ink, display: 'none' });

  /* ---- cards ---- */
  function Card(x, y, rx, ry, origin) {
    const el = mk('div', 'card', world, { left: x + 'px', top: y + 'px', transformOrigin: origin || '960px 540px' });
    const face = mk('div', 'face', el);
    return { el, face, x, y, rx, ry };
  }
  function ov(parent, r, css, pad = 0) {
    return mk('div', '', parent, Object.assign({ position: 'absolute', left: (r.x - pad) + 'px', top: (r.y - pad) + 'px', width: (r.w + 2 * pad) + 'px', height: (r.h + 2 * pad) + 'px' }, css));
  }
  let TILT = 1;
  function cardTF(card, s = 1, dx = 0, dy = 0, extraRx = 0) {
    const rx = (card.rx * TILT + extraRx), ry = card.ry * TILT;
    let tf = '';
    if (Math.abs(rx) > 0.01 || Math.abs(ry) > 0.01) tf += 'perspective(2600px) rotateX(' + rx.toFixed(3) + 'deg) rotateY(' + ry.toFixed(3) + 'deg) ';
    tf += 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px) scale(' + s.toFixed(5) + ')';
    return tf;
  }

  // region A: learn + problems/workspace
  const cLearn = Card(0, 0, 3, 5, '960px 456px');
  img('../capture/learn.png', cLearn.face, 'shot');
  const lessonBars = L.learn.lessonRows.map((r) => ov(cLearn.face, { x: r.x - 16, y: r.y + 16, w: 4, h: r.h - 32 }, { background: C.bronze, borderRadius: '2px', transformOrigin: '50% 50%' }));
  const cLPage = Card(0, 0, 3, 5, '960px 456px');
  img('../capture/lesson_sorting.png', cLPage.face, 'shot');
  // lesson clip grid (2x2), world space, centered on (960,450) of the learn card area
  const TW = 960, TH = 450, TGAP = 24, LBLH = 34, ROWP = TH + 10 + LBLH + 28;
  const GW = 2 * TW + TGAP, GH = ROWP + TH + 10 + LBLH;
  const GX = 960 - GW / 2, GY = 450 - GH / 2;
  const gridEl = mk('div', 'abs', world, { left: GX + 'px', top: GY + 'px', width: GW + 'px', height: GH + 'px', display: 'none' });
  const pending = [];
  const tiles = clipsJ.clips.map((c, i) => {
    const tx = (i % 2) * (TW + TGAP), ty = Math.floor(i / 2) * ROWP;
    const wrap = mk('div', '', gridEl, { position: 'absolute', left: tx + 'px', top: ty + 'px', width: TW + 'px', height: TH + 'px' });
    const box = mk('div', '', wrap, { position: 'absolute', left: 0, top: 0, width: TW + 'px', height: TH + 'px', borderRadius: '12px', border: '1px solid #2c3a58', overflow: 'hidden', background: '#0b0f1a' });
    const im = mk('img', '', box, { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', display: 'block' });
    im.decoding = 'async';
    const ring = mk('div', '', wrap, { position: 'absolute', left: '-5px', top: '-5px', width: (TW + 10) + 'px', height: (TH + 10) + 'px', border: '2px solid ' + C.bronzeD, borderRadius: '16px', display: 'none' });
    const lb = mk('div', '', wrap, { position: 'absolute', left: 0, top: (TH + 10) + 'px', width: TW + 'px', height: LBLH + 'px', fontWeight: 600, fontSize: '26px', lineHeight: LBLH + 'px', color: '#eef1f6', whiteSpace: 'pre' });
    const num = mk('span', '', lb, { color: C.bronzeD }); num.textContent = String(c.lesson);
    const ttl = mk('span', '', lb); ttl.textContent = '  ' + c.title;
    return { c, im, ring, cur: -1, cx: GX + tx + TW / 2, cy: GY + ty + TH / 2 };
  });
  window.settle = () => Promise.all(pending).then(() => { pending.length = 0; });
  const cProb = Card(2100, 0, 3, 5, '960px 497px');
  img('../capture/problems.png', cProb.face, 'shot');
  const pencilOutline = ov(cProb.face, L.problems.pencilPacksRow, { border: '2px solid ' + C.bronze, borderRadius: '8px' }, 3);
  const cWS = Card(2100, 0, 3, 5, '960px 497px');
  const imWStart = img('../capture/ws_start.png', cWS.face, 'shot');
  const edR = L.type.editorClip;
  const fbType = mk('div', 'fb', cWS.face, { left: edR.x + 'px', top: edR.y + 'px', width: edR.w + 'px', height: edR.h + 'px' });
  const typeFrames = [];
  for (let i = 0; i < L.type.frames; i++) typeFrames.push(img('../capture/type/' + String(i).padStart(4, '0') + '.png', fbType));
  const imWBug = img('../capture/ws_buggy.png', cWS.face, 'shot');
  const imWPend = img('../capture/submit_pending.png', cWS.face, 'shot');
  // cursor machinery lives inside a card so it stays aligned with the UI
  function Cursor(card) {
    const wrap = mk('div', '', card.el, { position: 'absolute', left: 0, top: 0, width: '0px', height: '0px', display: 'none' });
    const ring = mk('div', '', wrap, { position: 'absolute', left: 0, top: 0, borderRadius: '50%', border: '3px solid ' + C.bronzeD, width: '10px', height: '10px', display: 'none' });
    const arrow = mk('div', '', wrap, { position: 'absolute', left: '-3px', top: '-3px', width: '30px', height: '44px', transformOrigin: '3px 3px' });
    arrow.innerHTML = '<svg width="30" height="44" viewBox="0 0 30 44" xmlns="http://www.w3.org/2000/svg"><path d="M3 3 L3 34 L11 27 L17 41 L23 38.5 L17 25 L28 25 Z" fill="#fff" stroke="#0b0f1a" stroke-width="2.2" stroke-linejoin="round"/></svg>';
    return { wrap, ring, arrow };
  }
  const curWS = Cursor(cWS);
  // result_wa card
  const cWA = Card(0, 1300, 0, 0);
  img('../capture/result_wa.png', cWA.face, 'shot');
  const ulShrunk = ov(cWA.face, { x: L.result_wa.shrunkText.x, y: L.result_wa.shrunkText.y + L.result_wa.shrunkText.h + 1, w: L.result_wa.shrunkText.w, h: 3 }, { background: C.bronze, borderRadius: '2px', transformOrigin: '0 50%' });
  const ringOut = ov(cWA.face, L.result_wa.yourOutputBlock, { border: '3px solid ' + C.fail, borderRadius: '10px' }, 6);
  const ringPill = ov(cWA.face, L.result_wa.bugHabitPill, { border: '3px solid ' + C.bronze, borderRadius: '999px' }, 5);
  // diagram
  const DY = 2600;
  const diag = mk('div', 'abs', world, { left: 0, top: DY + 'px', width: '1920px', height: '1080px' });
  // hint/accepted card (zoom-through target at node 6)
  const NODE6 = { x: 2170, y: DY + 470 };
  const HX = NODE6.x - 422, HY = NODE6.y - 560;
  const cHint = Card(HX, HY, 0, 0, '422px 560px');
  const imH = [1, 2, 3].map((k) => img('../capture/hint' + k + '.png', cHint.face, 'shot'));
  const imAC = img('../capture/result_ac.png', cHint.face, 'shot');
  const fxR = L.fix.editorClip;
  const fbFix = mk('div', 'fb', cHint.face, { left: fxR.x + 'px', top: fxR.y + 'px', width: fxR.w + 'px', height: fxR.h + 'px' });
  const fixFrames = [];
  for (let i = 0; i < L.fix.frames; i++) fixFrames.push(img('../capture/fix/' + String(i).padStart(4, '0') + '.png', fbFix));
  const acSq = [];
  for (let i = 0; i < 11; i++) acSq.push(ov(cHint.face, { x: 22.5 + 18 * i, y: 150.5, w: 14, h: 14 }, { background: '#d3d8e0', borderRadius: '3px' }));
  const curHint = Cursor(cHint);
  // progress card
  const PY = 5200;
  const cProg = Card(0, PY, 0, 0);
  img('../capture/progress.png', cProg.face, 'shot');
  const barProg = ov(cProg.face, { x: L.progress.integerOverflowRow.x - 16, y: L.progress.integerOverflowRow.y + 6, w: 4, h: L.progress.integerOverflowRow.h - 12 }, { background: C.bronze, borderRadius: '2px', transformOrigin: '50% 50%' });

  /* ---- diagram nodes ---- */
  const NODES = {
    n1: { x: 120, y: 470, w: 300, h: 170, t: 'Inputs', s: 'small random\n+ real tests' },
    n2: { x: 560, y: 300, w: 340, h: 170, t: 'Your code', s: 'sandbox: no network,\nread-only, time limit' },
    n3: { x: 560, y: 640, w: 340, h: 170, t: 'Correct solution', s: 'checked against a\nsecond solution' },
    n4: { x: 1040, y: 470, w: 260, h: 170, t: 'Compare', s: 'answers match?' },
    n5: { x: 1420, y: 470, w: 440, h: 250, t: 'Shrink', s: 'cut it down while\nit still fails' },
    n6: { x: 2000, y: 470, w: 340, h: 170, t: 'Claude Haiku', s: 'reads the failing run\nwrites words only' },
  };
  const nodeEl = {};
  for (const k in NODES) {
    const n = NODES[k];
    const el = mk('div', 'node', diag, { left: n.x + 'px', top: (n.y - n.h / 2) + 'px', width: n.w + 'px', height: n.h + 'px', display: 'none' });
    mk('div', 't', el).textContent = n.t;
    nodeEl[k] = { el, t: el.querySelector('.t'), s: mk('div', 's', el) };
    nodeEl[k].s.textContent = n.s;
  }
  nodeEl.n2.t.style.display = 'block';
  nodeEl.n5.el.style.justifyContent = 'flex-start'; nodeEl.n5.el.style.paddingTop = '26px';
  // lock glyph on node 2
  const lock = mk('div', '', nodeEl.n2.el, { position: 'absolute', right: '22px', top: '18px', width: '28px', height: '32px' });
  lock.innerHTML = '<svg width="28" height="32" viewBox="0 0 28 32"><rect x="3" y="13" width="22" height="16" rx="3.5" fill="none" stroke="#8b96a8" stroke-width="2.4"/><path d="M8 13 V9.5 a6 6 0 0 1 12 0 V13" fill="none" stroke="#8b96a8" stroke-width="2.4"/><circle cx="14" cy="21" r="2" fill="#8b96a8"/></svg>';
  nodeEl.n6.el.style.border = '2px dashed ' + C.bronzeD;
  // node 4 flash overlay
  const n4flash = mk('div', '', nodeEl.n4.el, { position: 'absolute', left: '-1px', top: '-1px', right: '-1px', bottom: '-1px', borderRadius: '18px', border: '2px solid ' + C.failD, background: 'rgba(255,90,95,.14)', display: 'none', alignItems: 'center', justifyContent: 'center', fontFamily: '"JetBrains Mono Variable",monospace', fontWeight: 700, fontSize: '92px', color: C.failD });
  n4flash.textContent = '\u2260';
  // connectors
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '3000'); svg.setAttribute('height', '1080');
  svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible';
  diag.appendChild(svg);
  const PATHS = {
    c12: 'M420,470 C490,470 490,300 560,300',
    c13: 'M420,470 C490,470 490,640 560,640',
    c24: 'M900,300 C970,300 970,470 1040,470',
    c34: 'M900,640 C970,640 970,470 1040,470',
    c45: 'M1300,470 L1420,470',
    c56: 'M1860,470 L2000,470',
  };
  const pathEl = {};
  for (const k in PATHS) {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', PATHS[k]); p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#3a4a6e'); p.setAttribute('stroke-width', '2');
    p.setAttribute('pathLength', '1'); p.setAttribute('stroke-dasharray', '1'); p.setAttribute('stroke-dashoffset', '1');
    p.setAttribute('stroke-linecap', 'round');
    svg.appendChild(p); pathEl[k] = p;
  }
  const brk = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  brk.setAttribute('d', 'M120,760 V790 H1860 V760 M990,790 V812');
  brk.setAttribute('fill', 'none'); brk.setAttribute('stroke', C.bronzeD); brk.setAttribute('stroke-width', '3');
  brk.setAttribute('pathLength', '1'); brk.setAttribute('stroke-dasharray', '1'); brk.setAttribute('stroke-dashoffset', '1'); brk.setAttribute('stroke-linecap', 'round'); brk.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(brk);
  const monoLbl = (txt, x, y, extra) => mk('div', 'mono', diag, Object.assign({ position: 'absolute', left: x + 'px', top: y + 'px', fontSize: '20px', color: C.muted, whiteSpace: 'pre', display: 'none' }, extra || {}));
  const lblFail = monoLbl('failing run', 1930 - 80, 470 - 44, { width: '160px', textAlign: 'center' }); lblFail.textContent = 'failing run';
  const lblJson = monoLbl('', 2000, 470 + 85 + 22); lblJson.textContent = 'JSON schema output';
  const lblLeak = monoLbl('', 2000, 470 + 85 + 56); lblLeak.textContent = 'leak screen on hints 1-2';
  const brkLbl = mk('div', '', diag, { position: 'absolute', left: '0px', width: '1980px', top: '826px', textAlign: 'center', fontWeight: 600, fontSize: '40px', display: 'none', whiteSpace: 'pre' });
  brkLbl.textContent = 'verdict = code runs';
  brkLbl.style.left = '0px';
  // chip (packet)
  const CE = facts.demo.counterexample;
  const NBARS = CE.originalSize, NKEEP = CE.shrunkSize;
  const CHIPTXT = CE.input.trim().split('\n').join(' / ');
  const chipW = mk('div', '', diag, { position: 'absolute', left: '0px', top: '0px', width: '0px', height: '0px', display: 'none', zIndex: 5 });
  const chip = mk('div', 'chip', chipW, { left: '0px', top: '0px', transform: 'translate(-50%,-50%)' });
  const barsEl = mk('div', '', chip, { display: 'flex', alignItems: 'center', marginRight: '-8px' });
  const barEl = Array.from({ length: NBARS }, () => mk('span', '', barsEl, { display: 'block', width: '18px', height: '26px', marginRight: '8px', borderRadius: '6px', background: '#6f7b90', flex: 'none' }));
  const txtEl = mk('span', '', chip, { display: 'none' }); txtEl.textContent = CHIPTXT;
  const chipLbl = mk('div', 'mono', chipW, { position: 'absolute', left: '0px', top: '38px', transform: 'translateX(-50%)', fontSize: '22px', color: C.muted, whiteSpace: 'pre' });
  chipLbl.textContent = 'size ' + NBARS + ' \u2192 ' + NKEEP;

  /* ---- flat layer: S1, S2 (hook, wall, typed text), logo, stats ---- */
  const grp = mk('div', 'abs', flat, { left: 0, top: 0, width: '1920px', height: '1080px', transformOrigin: '960px 540px' });
  const hook = mk('div', 'abs', grp, { left: '0px', top: '0px', width: '1920px', textAlign: 'center', fontWeight: 700, fontSize: '260px', lineHeight: '300px', color: C.failD, whiteSpace: 'nowrap', transformOrigin: '960px 150px', display: 'none' });
  hook.textContent = 'Wrong answer';
  const st = data.responses.find((r) => r.json && r.json.verdict === 'WA').json.tests.map((x) => x.status);
  const NS = st.length, SQ = 64, GAP = 14, ROW_W = NS * SQ + (NS - 1) * GAP;
  const wallClip = mk('div', 'abs', grp, { left: '0px', top: '428px', width: '1920px', height: '400px', overflow: 'hidden' });
  const rows = [];
  for (let k = 0; k < 7; k++) {
    const parent = k === 0 ? grp : wallClip;
    const rowEl = mk('div', 'abs', parent, { left: (960 - ROW_W / 2) + 'px', top: '0px', width: ROW_W + 'px', height: SQ + 'px', display: 'none' });
    const sqs = st.map((s, i) => mk('div', '', rowEl, { position: 'absolute', left: (i * (SQ + GAP)) + 'px', top: 0, width: SQ + 'px', height: SQ + 'px', borderRadius: '10px', background: s === 'AC' ? C.passD : C.failD }));
    rows.push({ el: rowEl, sqs });
  }
  const typed = mk('div', 'abs mono', grp, { left: '0px', top: '552px', width: '1920px', textAlign: 'center', fontSize: '72px', lineHeight: '90px', fontWeight: 500, whiteSpace: 'pre', display: 'none' });
  const typedTxt = mk('span', '', typed); const caret = mk('span', '', typed, { display: 'inline-block', width: '0.6em', height: '0.9em', background: C.txt, verticalAlign: '-0.1em', marginLeft: '2px' });
  const TYPED = 'which input?';
  // logo (S3 + S12)
  function Logo() {
    const wrap = mk('div', 'abs', flat, { left: 0, top: 0, width: '1920px', height: '1080px', display: 'none' });
    const row = mk('div', '', wrap, { position: 'absolute', left: 0, top: '0px', width: '1920px', height: '1080px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '28px' });
    const sq = mk('div', '', row, { width: '80px', height: '80px', borderRadius: '9px', background: C.bronzeD, flex: 'none' });
    const wm = mk('div', '', row, { fontWeight: 700, fontSize: '100px', whiteSpace: 'nowrap', lineHeight: '1' });
    wm.textContent = 'USACO Coach';
    return { wrap, row, sq, wm };
  }
  const logo3 = Logo(), logo12 = Logo();
  // stats
  const statsWrap = mk('div', 'abs', flat, { left: 0, top: 0, width: '1920px', height: '1080px', display: 'none' });
  const LH = 1.12;
  function Odo(val, fs, color) {
    const el = mk('span', 'mono', null, { display: 'inline-flex', fontSize: fs + 'px', lineHeight: LH, fontWeight: 700, color });
    const digs = String(val).split('');
    const slots = digs.map((ch, i) => {
      const p = digs.length - 1 - i;
      const slot = mk('span', '', el, { display: 'inline-block', width: '0.6em', height: LH + 'em', clipPath: 'inset(0 -80px)' });
      const strip = mk('span', '', slot, { display: 'block', willChange: 'auto' });
      for (let d = 0; d <= 10; d++) { const dd = mk('span', '', strip, { display: 'block', height: LH + 'em', textAlign: 'center' }); dd.textContent = String(d % 10); }
      return { p, strip, slot };
    });
    return { el, set(v) { slots.forEach(({ p, strip, slot }) => { const pw = Math.pow(10, p); const d = Math.floor(v / pw) % 10 + Math.max(0, (v % pw) - (pw - 1)); strip.style.transform = 'translateY(' + (-d * LH).toFixed(4) + 'em)'; slot.style.opacity = p === 0 ? 1 : clamp(v / pw).toFixed(3); }); } };
  }
  const E = facts.eval;
  const statDefs = [
    { tIn: tR1, color: C.passD, a: E.plantedBugsCaught, sep: '/', b: E.plantedBugsTotal, suffix: '', label: 'planted bugs caught, in code it had never seen' },
    { tIn: tR2, color: C.txt, a: E.correctWronglyFailed, sep: '/', b: E.correctTotal, suffix: '', label: 'correct solutions wrongly failed' },
    { tIn: tR3, color: C.bronzeD, a: E.medianShrunkTokens, sep: null, b: null, suffix: ' tokens', label: 'median size of the smallest breaking input' },
  ];
  statDefs.forEach((d) => {
    d.el = mk('div', 'abs', statsWrap, { left: 0, top: 0, width: '1920px', textAlign: 'center', display: 'none' });
    const num = mk('div', '', d.el, { display: 'flex', justifyContent: 'center', alignItems: 'center', height: (150 * LH) + 'px', color: d.color, fontFamily: '"JetBrains Mono Variable",monospace', fontWeight: 700, fontSize: '150px', lineHeight: LH });
    d.oa = Odo(d.a, 150, d.color); num.appendChild(d.oa.el);
    if (d.sep) { const s = mk('span', '', num); s.textContent = d.sep; d.ob = Odo(d.b, 150, d.color); num.appendChild(d.ob.el); }
    if (d.suffix) { const s = mk('span', '', num, { whiteSpace: 'pre' }); s.textContent = d.suffix; }
    const lb = mk('div', '', d.el, { fontWeight: 500, fontSize: '36px', color: C.muted, marginTop: '4px' });
    lb.textContent = d.label;
  });
  const nTrack = new Track(1).to(tR2, 2, { w: 10, z: 1 }).to(tR3, 3, { w: 10, z: 1 });
  const ROLL = 1.2;

  /* ---- HUD: labels, chip panel, captions ---- */
  const lbl = [0, 1, 2].map(() => mk('div', 'lbl', hud, { display: 'none' }));
  lbl[0].textContent = facts.problems + ' original problems';
  lbl[1].textContent = facts.lessons + ' lessons';
  lbl[2].textContent = facts.languages.join('  \u00b7  ');
  const tLbl = [tEight, tJava, pencil.t0];
  const panel = mk('div', '', hud, { position: 'absolute', left: '0px', top: '0px', width: '1920px', height: '1080px', display: 'none', alignItems: 'center', justifyContent: 'center' });
  const panelIn = mk('div', '', panel, { background: 'rgba(18,26,43,.9)', borderRadius: '16px', padding: '26px 48px', fontWeight: 600, fontSize: '44px', whiteSpace: 'nowrap' });
  panelIn.textContent = 'Haiku writes the words. Code runs decide.';

  /* captions */
  function splitPhrases(ws) {
    const clauses = []; let cur = [];
    for (const w of ws) { cur.push(w); if (/[,.?!;:]$/.test(w.w)) { clauses.push(cur); cur = []; } }
    if (cur.length) clauses.push(cur);
    const out = [];
    for (const c of clauses) {
      if (c.length <= 7) out.push(c);
      else { const k = Math.ceil(c.length / 7), sz = Math.ceil(c.length / k); for (let i = 0; i < c.length; i += sz) out.push(c.slice(i, i + sz)); }
    }
    return out;
  }
  const phrases = [];
  const segIds = [...new Set(words.map((w) => w.seg))];
  segIds.forEach((sid) => {
    const ps = splitPhrases(words.filter((w) => w.seg === sid));
    ps.forEach((p, i) => {
      const nxt = ps[i + 1];
      let end = p[p.length - 1].t1 + 0.3;
      if (nxt) end = Math.min(end, nxt[0].t0);
      phrases.push({ ws: p, t0: p[0].t0, t1: end, g: p[0].g });
    });
  });
  phrases.sort((a, b) => a.t0 - b.t0);
  phrases.forEach((p, i) => { const n = phrases[i + 1]; p.fd = 0.1; if (n && n.t0 < p.t1 + 0.1) { p.t1 = Math.min(p.t1, n.t0); p.fd = 0.001; } });
  const capProbe = mk('div', 'cap', hud, { top: '0px', visibility: 'hidden' });
  const probePill = mk('span', 'pill', capProbe); const probeSpan = mk('span', '', probePill); probeSpan.textContent = 'Hg';
  const probeBase = mk('span', '', probePill, { display: 'inline-block', width: '0px', height: '0px' });
  const baseOff = probeBase.offsetTop;
  capProbe.remove();
  phrases.forEach((p) => {
    p.el = mk('div', 'cap', hud, { top: (1000 - baseOff) + 'px', display: 'none' });
    const pill = mk('span', 'pill', p.el);
    p.spans = p.ws.map((w, i) => { const s = mk('span', '', pill); s.textContent = w.w; if (i < p.ws.length - 1) pill.appendChild(document.createTextNode(' ')); return s; });
  });
  const HIDE_G = { a1: 1, a3: 1, b6: 1 };
  const NOCAP = [
    ...CH.map((c) => [c.t0, c.t1]),
    [tType, T.a3 - 0.2],
    [tNeg, tNeg + 2.0],
    [tNoAI, T.b2 - 0.05],
    [tNever, T.b3 - 0.25],
    [tAcc, T.b4 - 0.05],
    [tR1, T.b6 - 0.2],
  ];
  const capWinOn = (t) => { let m = 0; for (const [a, b] of NOCAP) { m = Math.max(m, clamp((t - a) / 0.1) * clamp((b - t) / 0.1)); } return m; };

  /* ---------- camera ---------- */
  const cx = new Track(960), cy = new Track(340), cz = new Track(Math.log(1.55));
  const CAMEV = [];
  const camTo = (t, x, y, z, sp) => CAMEV.push([t, x, y, z, sp || SP_CAM]);
  // S3b
  camTo(tCardL - 0.3, 960, 380, 1.45);
  camTo(tFour - 0.55, 960, 456, 1.9);
  camTo(tFour, 960, 450, 1.3, { w: 7, z: 1 });
  camTo(tFour + 0.7, 960, 410, 1.7);
  const gcy = GY + GH / 2 + 45;
  camTo(tBasics - 0.08, 960, gcy, 0.9, SP_SNAP);
  camTo(tEach - 0.15, tiles[1].cx, tiles[1].cy + 62, 2.0);
  camTo(tWalks - 0.15, tiles[0].cx, tiles[0].cy + 62, 2.0);
  camTo(tCommon - 0.15, tiles[3].cx, tiles[3].cy + 62, 2.0);
  // S4
  camTo(CH[1].t0 + 0.05, 2100 + 960, 330, 1.55, SP_SNAP);
  camTo(pencil.t0 - 0.5, 2100 + 960, 497, 1.9);
  camTo(tZT, 2100 + 960, 540, 1.15, { w: 7, z: 1 });
  const LINEC = (n) => 265.5 + 21 * (n - 8) + 30;
  const dtType = (tTypeEnd - tFirst) / L.type.frames;
  camTo(tFirst - 0.1, 2100 + 1330, LINEC(typeLines[0]), 2.0);
  for (let i = 1; i < typeLines.length; i++) if (typeLines[i] !== typeLines[i - 1]) camTo(tFirst + i * dtType - 0.05, 2100 + 1330, LINEC(typeLines[i]), 2.0, { w: 9, z: 1 });
  // S5
  camTo(T.a5 - 0.45, 2100 + 1450, 385, 1.55);
  // S6
  camTo(CH[2].t0, 430, 1300 + 235, 2.3, SP_SNAP);
  camTo(tSmall - 0.1, 430, 1300 + 231, 2.3);
  camTo(tThree - 0.1, 430, 1300 + 250, 2.3);
  camTo(t3B - 0.1, 430, 1300 + 300, 2.3);
  camTo(tNeg - 0.15, 440, 1300 + 318.7, 2.2);
  camTo(tOver - 0.2, 610, 1300 + 340, 1.6);
  // S7
  camTo(CH[3].t0, 730, DY + 300, 2.2, SP_SNAP);
  camTo(tCorr - 0.15, 730, DY + 470, 1.55);
  camTo(tSR - 0.15, 535.5, DY + 425.5, 1.4);
  camTo(tCmp - 0.15, 710, DY + 425.5, 1.3);
  camTo(tCut - 0.2, 1450, DY + 438, 1.87);
  camTo(tNoAI - 0.2, 990, DY + 538, 1.0);
  // S8
  camTo(T.b2 - 0.1, 1880, DY + 520, 1.35);
  const tZ0 = tNudge - 1.3;
  camTo(tZ0, NODE6.x, NODE6.y, 2.0, { w: 6, z: 1 });
  camTo(tFSteps - 0.15, HX + 480, HY + 720, 2.0);
  camTo(tFull - 0.15, HX + 460, HY + 808, 2.1);   // hint 3: text + code block (layout hint3 codeBlocks y 677-1050)
  camTo(tNever - 0.15, HX + 960, HY + 540, 1.0);
  // S9
  camTo(T.b3 - 0.45, HX + 1330, HY + 275, 2.0);
  camTo(Math.max(tIntEnd + 0.15, tPress9 - 1.1), HX + 1450, HY + 385, 1.55);
  camTo(tAcc, HX + 300, HY + 150, 3.2, SP_SNAP);   // cut on the Accepted swap, tight on heading + squares
  // S10
  const tProg = T.b4 - 0.05;
  camTo(tProg - 0.05, 960, PY + 540, 1.0, SP_SNAP);
  camTo(tProg + 0.35, 960, PY + 330, 1.9);
  CAMEV.sort((a, b) => a[0] - b[0]).forEach(([t, x, y, z, sp]) => { cx.to(t, x, sp); cy.to(t, y, sp); cz.to(t, Math.log(z), sp); });
  function cam(t) {
    const z = Math.exp(cz.at(t));
    return { x: cx.at(t) + 17.8 * Math.sin(2 * Math.PI * t / 14) / z, y: cy.at(t) + 8 * Math.sin(2 * Math.PI * t / 17 + 1) / z, z };
  }

  /* ---------- cues ---------- */
  const CUES = [];
  const cue = (t, kind) => CUES.push({ t: +t.toFixed(3), kind });
  cue(tSlam, 'impact');
  st.forEach((s, i) => { cue(tSq0 + 0.07 * i, 'tick'); if (s !== 'AC') cue(tSq0 + 0.07 * i, 'error'); });
  cue(T.a3 - 0.3, 'whoosh'); cue(T.a3, 'chime');
  cue(CH[0].t0, 'whoosh');
  tRing.forEach((t) => cue(t, 'pop'));
  cue(CH[1].t0, 'whoosh');
  for (let i = 0; i < L.type.frames; i += 2) cue(tFirst + i * dtType, 'key');
  const tClick5 = tPress5; cue(tClick5, 'click');
  cue(tNeg, 'hit');
  cue(tOver + 0.25, 'pop');
  const dropT0 = tCut + 0.9, DSTEP = 0.22;
  const swapT = dropT0 + DSTEP * (NBARS - NKEEP) + 0.35;
  for (let i = 0; i < NBARS - NKEEP; i++) cue(dropT0 + DSTEP * i, 'tick');
  cue(tNudge + 0.15, 'pop'); cue(tFSteps + 0.15, 'pop'); cue(tFull + 0.15, 'pop');
  cue(tPress9, 'click');
  cue(tAcc, 'chime'); cue(tAcc, 'swell');
  [tR1, tR2, tR3].forEach((t) => cue(t + ROLL - 0.1, 'thump'));
  CUES.sort((a, b) => a.t - b.t);
  window.CUES = CUES;

  /* ---------- helpers for scene drawing ---------- */
  const outAmt = (t, t0, d) => clamp((t - t0) / d);
  const popAt = (t, tin) => { const e = stepR(t - tin, { w: 26, z: 0.8 }); return { o: clamp((t - tin) / 0.05), s: 0.4 + 0.6 * e }; };

  function drawHookAndWall(t) {
    const u = stepR(t - T.a2, { w: 12, z: 1 });
    const outX = outAmt(t, T.a3 - 0.2, 0.2);
    const gs = 1 + 0.05 * clamp(t / T.a2) + 0.012 * clamp((t - T.a2) / (T.a3 - T.a2));
    grp.style.transform = 'scale(' + gs.toFixed(5) + ')';
    // hook word
    const e = stepR(t - tSlam, { w: 20, z: 0.8 });
    const s = lerp(1.12 - 0.12 * e, 120 / 260, u) ;
    const sc = t < T.a2 ? 1.12 - 0.12 * e : lerp(1, 120 / 260, u);
    const y = lerp(430, 260, u);
    const hvis = t >= tSlam && t < T.a3;
    put(hook, hvis ? clamp((t - tSlam) / 0.07) * (1 - outX) : 0, 16 * (1 - e) + 14 * outX, 'translateY(' + (y - 150).toFixed(2) + 'px) scale(' + sc.toFixed(5) + ')');
    // typed text dims wall
    const dim = 1 - 0.82 * stepR(t - tType, { w: 14, z: 1 });
    // row 0
    const row0y = lerp(650, 390, u);
    const scroll = 6 * Math.max(0, t - T.a2);
    rows.forEach((r, k) => {
      if (t >= T.a3) { put(r.el, 0); return; }
      let o = 0, b = 0, tf = '', yy;
      if (k === 0) {
        yy = row0y - 32;
        r.el.style.top = yy.toFixed(2) + 'px';
        r.sqs.forEach((q, i) => {
          const p = popAt(t, tSq0 + 0.07 * i);
          q.style.opacity = p.o.toFixed(3);
          q.style.transform = 'scale(' + p.s.toFixed(4) + ')';
        });
        o = t >= tSq0 ? 1 : 0;
        r.el.style.display = o ? 'block' : 'none';
        r.el.style.opacity = (dim * (1 - outX)).toFixed(4);
        r.el.style.filter = (14 * outX + (1 - dim) * 2.5) > 0.05 ? 'blur(' + (14 * outX + (1 - dim) * 2.5).toFixed(2) + 'px)' : 'none';
      } else {
        const tin = T.a2 + 0.35 + 0.12 * (k - 1);
        const v = vis(t, tin);
        yy = 390 + 78 * k - scroll - 32 - 428;
        r.el.style.top = (yy + v.dy).toFixed(2) + 'px';
        r.sqs.forEach((q) => { q.style.opacity = '1'; q.style.transform = 'none'; });
        const bb = v.b + 14 * outX + (1 - dim) * 2.5;
        put(r.el, 0.35 * v.o * dim * (1 - outX), bb);
      }
    });
    // typed text
    const n = clamp(Math.floor((t - tType) / 0.05) + 1, 0, TYPED.length);
    const tv = t >= tType && t < T.a3;
    typedTxt.textContent = TYPED.slice(0, n);
    const typing = n < TYPED.length;
    const blink = typing || (Math.floor((t - tType) / 0.55) % 2 === 0);
    caret.style.opacity = blink ? '1' : '0';
    put(typed, tv ? vis(t, tType).o * (1 - outX) : 0, 14 * outX, 'none');
  }

  function drawLogo(L_, t, t0, tOutStart) {
    const x = tOutStart == null ? 0 : clamp((t - tOutStart) / 0.2);
    const on = t >= t0 - 0.01 && x < 1;
    if (!put(L_.wrap, on ? 1 - x : 0, 14 * x, 'scale(' + (1 + 0.02 * Math.min(4, Math.max(0, t - t0))).toFixed(5) + ')')) return;
    const e = stepR(t - t0, { w: 16, z: 0.75 });
    L_.sq.style.transform = 'scale(' + Math.max(0, e).toFixed(4) + ')';
    L_.sq.style.opacity = t >= t0 ? '1' : '0';
    const v = vis(t, t0 + 0.15);
    L_.wm.style.opacity = v.o.toFixed(3);
    L_.wm.style.filter = v.b > 0.05 ? 'blur(' + v.b.toFixed(2) + 'px)' : 'none';
    L_.wm.style.transform = 'translateY(' + v.dy.toFixed(2) + 'px)';
  }

  function drawStats(t) {
    const tOut = T.b6 - 0.2;
    const x = clamp((t - tOut) / 0.2);
    const on = t >= tR1 && x < 1;
    if (!put(statsWrap, on ? 1 - x : 0, 14 * x, 'none')) return;
    const n = nTrack.at(t);
    statDefs.forEach((d, i) => {
      const v = vis(t, d.tIn);
      const yc = 540 + (i - (n - 1) / 2) * 300;
      d.el.style.top = (yc - 110).toFixed(2) + 'px';
      if (!put(d.el, v.o, v.b, 'translateY(' + v.dy.toFixed(2) + 'px)')) return;
      const r = easeOut((t - d.tIn) / ROLL);
      const r2 = 1 - Math.pow(1 - clamp((t - d.tIn) / ROLL), 4);
      d.oa.set(d.a * r2);
      if (d.ob) d.ob.set(d.b);
    });
  }

  function cursorDraw(cur, card, t, tPress, camZ, off, tgt, tHide) {
    const t0 = tPress - 0.6;
    const o = t >= t0 && t < tHide ? clamp((t - t0) / 0.1) * (1 - clamp((t - (tHide - 0.15)) / 0.15)) : 0;
    if (o <= 0.002) { cur.wrap.style.display = 'none'; return; }
    const k = 1 - stepR(t - t0, { w: 9, z: 1 });
    const x = tgt.x + off.x * k, y = tgt.y + off.y * k;
    const tp = (t - tPress) / 0.12;
    const bump = tp >= 0 && tp <= 1 ? 1 - Math.abs(2 * tp - 1) : 0;
    const s = (1 - 0.16 * bump) / camZ;
    cur.wrap.style.display = 'block';
    cur.wrap.style.opacity = o.toFixed(3);
    cur.wrap.style.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
    cur.arrow.style.transform = 'scale(' + s.toFixed(4) + ')';
    const rp = (t - tPress) / 0.4;
    if (rp >= 0 && rp <= 1) {
      const rad = 60 * easeOut(rp) / camZ;
      cur.ring.style.display = 'block';
      cur.ring.style.width = (rad * 2) + 'px'; cur.ring.style.height = (rad * 2) + 'px';
      cur.ring.style.left = (-rad) + 'px'; cur.ring.style.top = (-rad) + 'px';
      cur.ring.style.opacity = (1 - rp).toFixed(3);
      cur.ring.style.borderWidth = (3 / camZ) + 'px';
    } else cur.ring.style.display = 'none';
  }

  /* ---- chip route (S7) ---- */
  const tA = tSR + 0.4;
  const P1 = [270, 300], P2 = [730, 150], P3 = [1170, 300], P4 = [1640, 515];
  const legs = [
    { t0: tA + 0.2, t1: tA + 1.1, from: P1, to: P2 },
    { t0: tCmp + 0.1, t1: tCmp + 1.0, from: P2, to: P3 },
  ];
  const tFlash = tCmp + 1.0;
  function chipPos(t) {
    if (t >= tCut + 0.3) return P4;
    let p = P1;
    for (const lg of legs) if (t >= lg.t0) { const u = easeIO((t - lg.t0) / (lg.t1 - lg.t0)); p = [lerp(lg.from[0], lg.to[0], u), lerp(lg.from[1], lg.to[1], u)]; }
    return p;
  }

  /* ---------- fonts / images ready ---------- */
  await Promise.all([
    document.fonts.load('700 100px "Instrument Sans Variable"'), document.fonts.load('400 100px "Instrument Sans Variable"'),
    document.fonts.load('600 100px "Instrument Sans Variable"'), document.fonts.load('500 100px "Instrument Sans Variable"'),
    document.fonts.load('700 100px "JetBrains Mono Variable"'), document.fonts.load('500 100px "JetBrains Mono Variable"'),
  ]);
  await document.fonts.ready;
  await Promise.all(IM.map((im) => im.decode().catch(() => {})));
  /* ---------- seek ---------- */
  let lastType = -1, lastFix = -1;
  function seek(t) {
    const c = cam(t);
    world.style.transform = 'translate(960px,540px) scale(' + c.z.toFixed(5) + ') translate(' + (-c.x).toFixed(3) + 'px,' + (-c.y).toFixed(3) + 'px)';
    const tf0 = clamp((1.8 - c.z) / 0.8);
    TILT = tf0 * tf0 * (3 - 2 * tf0);

    drawHookAndWall(t);
    drawLogo(logo3, t, T.a3, CH[0].t0 - 0.2);
    drawLogo(logo12, t, tClose, null);
    drawStats(t);

    /* ----- S4 / S5 : region A ----- */
    const eCardL = stepR(t - tCardL, { w: 9, z: 1 });
    const lOn = t >= tCardL && t < CH[1].t0 + 0.02;
    const ztL = clamp((t - tFour) / 0.6);
    const lrOn = lOn && t < tFour + 0.7;
    put(cLearn.el, lrOn ? (1 - ztL) * clamp((t - tCardL) / 0.12) : 0, (1 - eCardL) * 8, cardTF(cLearn, 1 + 0.6 * easeIO(ztL), 0, 420 * (1 - eCardL), 14 * (1 - eCardL)));
    lessonBars.forEach((b, i) => { const e = stepR(t - (tLessons + 0.12 * i), { w: 22, z: 0.8 }); put(b, clamp((t - (tLessons + 0.12 * i)) / 0.06), 0, 'scaleY(' + Math.max(0.01, e).toFixed(4) + ')'); });
    // lesson page (zoom-through target), then the clip grid
    const xP = clamp((t - (tBasics - 0.08)) / 0.14);
    const lpOn = lOn && t >= tFour && t < tBasics + 0.1;
    const sPg = Math.exp(lerp(Math.log(0.35), 0, stepR(t - tFour, { w: 8, z: 1 })));
    put(cLPage.el, lpOn ? clamp((t - tFour) / 0.25) * (1 - xP) : 0, 10 * xP, cardTF(cLPage, sPg));
    const vg = vis(t, tBasics - 0.04);
    const gOn = lOn && t >= tBasics - 0.04;
    put(gridEl, gOn ? vg.o : 0, vg.b, 'translateY(' + vg.dy.toFixed(2) + 'px)');
    if (t >= tBasics - 0.3 && lOn) {
      tiles.forEach((tl_, i) => {
        const fr = clamp(Math.floor((t - tBasics) * clipsJ.fps), 0, tl_.c.frames - 1);
        if (fr !== tl_.cur) {
          tl_.cur = fr;
          tl_.im.src = '../' + tl_.c.dir + '/' + String(fr).padStart(4, '0') + '.jpg';
          pending.push(tl_.im.decode().catch(() => {}));
        }
        const rr = stepR(t - tRing[i], { w: 18, z: 0.8 });
        const ro = clamp((t - tRing[i]) / 0.05) * (1 - clamp((t - tRing[i] - 1.6) / 0.4));
        put(tl_.ring, ro, 0, 'scale(' + (1.15 - 0.15 * rr).toFixed(4) + ')');
      });
    }
    // S4 problems card
    const eCard = stepR(t - tCard, { w: 9, z: 1 });
    const aOn = t >= tCard && t < CH[2].t0 + 0.02;
    // problems card / zoom-through
    const zt = clamp((t - tZT) / 0.6);
    const pOn = aOn && t < tZT + 0.7;
    const pScale = 1 + 0.6 * easeIO(zt);
    put(cProb.el, pOn ? (1 - zt) * clamp((t - tCard) / 0.12) : 0, 0, cardTF(cProb, pScale, 0, 420 * (1 - eCard), 14 * (1 - eCard)));
    const vp = vis(t, pencil.t0);
    put(pencilOutline, vp.o, 0, 'none');
    // labels
    const vL = vis(t, tLessons, tFour + 0.1);
    put(lbl[1], lOn && t < tFour + 0.3 ? vL.o : 0, vL.b, 'translateY(' + vL.dy.toFixed(2) + 'px)');
    for (let i = 0; i < 3; i += 2) {
      const k = i / 2;
      const v = vis(t, tLbl[k], tLbl[k + 1] - 0.04);
      put(lbl[i], aOn && t >= tCard && t < pencil.t0 + 0.2 ? v.o : 0, v.b, 'translateY(' + v.dy.toFixed(2) + 'px)');
    }
    // workspace card
    const wsOn = aOn && t >= tZT;
    const wsS = Math.exp(lerp(Math.log(0.35), 0, stepR(t - tZT, { w: 8, z: 1 })));
    put(cWS.el, wsOn ? clamp((t - tZT) / 0.25) : 0, 0, cardTF(cWS, wsS));
    if (wsOn) {
      // start image until typing ends, then buggy
      imWStart.style.display = 'block'; imWStart.style.opacity = '1';
      const tpOn = t >= tFirst && t < tTypeEnd;
      fbType.style.display = tpOn ? 'block' : 'none';
      if (tpOn) {
        const fi = clamp(Math.floor((t - tFirst) / dtType), 0, typeFrames.length - 1);
        if (fi !== lastType) { if (lastType >= 0) typeFrames[lastType].style.display = 'none'; typeFrames[fi].style.display = 'block'; lastType = fi; }
      } else if (lastType >= 0) { typeFrames[lastType].style.display = 'none'; lastType = -1; }
      imWBug.style.display = t >= tTypeEnd ? 'block' : 'none';
      const vpend = vis(t, tPress5 + 0.1);
      put(imWPend, vpend.o, vpend.b, 'none');
    }
    // cursor S5 (inside ws card)
    const sb = L.ws_buggy.submitButton;
    cursorDraw(curWS, cWS, t, tPress5, 1.55, { x: 300, y: 240 }, { x: sb.x + sb.w / 2, y: sb.y + sb.h / 2 }, tPress5 + 0.9);

    /* ----- S6 : result_wa ----- */
    const wOn = t >= CH[2].t0 && t < CH[3].t0 + 0.02;
    put(cWA.el, wOn ? 1 : 0, 0, cardTF(cWA));
    const uu = easeOut((t - (tSmall + 0.3)) / 0.35);
    put(ulShrunk, t >= tSmall + 0.3 ? 1 : 0, 0, 'scaleX(' + Math.max(0.001, uu).toFixed(4) + ')');
    const rr = stepR(t - tNeg, { w: 18, z: 0.8 });
    put(ringOut, clamp((t - tNeg) / 0.05), 0, 'scale(' + (1.15 - 0.15 * rr).toFixed(4) + ')');
    const rp = stepR(t - (tOver + 0.2), { w: 18, z: 0.8 });
    put(ringPill, clamp((t - (tOver + 0.2)) / 0.05), 0, 'scale(' + (1.15 - 0.15 * rp).toFixed(4) + ')');

    /* ----- S7 / S8 diagram ----- */
    const zOut = clamp((t - (tZ0 + 0.15)) / 0.5);
    const dOn = t >= CH[3].t0 && t < tZ0 + 0.7;
    put(diag, dOn ? 1 - zOut : 0, 0, 'none');
    if (dOn) drawDiagram(t);

    /* ----- S8 hints / S9 fix / accepted ----- */
    drawHints(t, c);

    /* ----- S10 progress ----- */
    const vprog = vis(t, tProg);
    put(cProg.el, t >= tProg && t < CH[4].t0 ? vprog.o : 0, vprog.b, cardTF(cProg));
    put(barProg, t >= tMist ? 1 : 0, 0, 'scaleY(' + Math.max(0.01, stepR(t - tMist, { w: 22, z: 0.8 })).toFixed(4) + ')');

    /* ----- HUD: panel chip, captions, chapters ----- */
    const vpan = vis(t, tNever, T.b3 - 0.3);
    put(panel, t >= tNever ? vpan.o : 0, vpan.b, 'translateY(' + vpan.dy.toFixed(2) + 'px)', 'flex');
    drawCaptions(t);
    drawChapter(t);
    // final fade to ink
    const endV = Math.max(...words.filter((w) => w.g === 'b6').map((w) => w.t1));
    const fs0 = Math.min(endV + 2.5, DUR - 0.65);
    const fo = clamp((t - fs0) / 0.6);
    put(fadeEl, fo, 0, 'none');
  }

  function drawDiagram(t) {
    // nodes
    const ND = { n2: tNode2, n3: tCorr, n1: tSR, n4: tCmp, n5: tCut, n6: tClaude };
    for (const k in ND) {
      const v = vis(t, ND[k]);
      const e = stepR(t - ND[k], SP_UI);
      put(nodeEl[k].el, v.o, v.b, 'translateY(' + v.dy.toFixed(2) + 'px) scale(' + (0.94 + 0.06 * e).toFixed(4) + ')', 'flex');
    }
    // node 2 sub + lock appear on "sandbox"
    const vs = vis(t, tSand);
    nodeEl.n2.s.style.opacity = vs.o.toFixed(3); nodeEl.n2.s.style.filter = vs.b > 0.05 ? 'blur(' + vs.b.toFixed(2) + 'px)' : 'none';
    lock.style.opacity = vs.o.toFixed(3);
    // node 4 flash
    const f = t - tFlash;
    if (f >= 0) {
      const bright = Math.exp(-f / 0.3);
      n4flash.style.display = 'flex'; n4flash.style.opacity = clamp(f / 0.05).toFixed(3);
      n4flash.style.background = 'rgba(255,90,95,' + (0.14 + 0.35 * bright).toFixed(3) + ')';
      nodeEl.n4.t.style.opacity = '0'; nodeEl.n4.s.style.opacity = '0';
      nodeEl.n4.t.style.display = 'block';
    } else { n4flash.style.display = 'none'; nodeEl.n4.t.style.opacity = '1'; nodeEl.n4.s.style.opacity = '1'; }
    // connectors
    const draw = { c12: tSand + 0.0, c13: tSR, c24: tCmp, c34: tCmp + 0.1, c45: tCut, c56: tClaude };
    for (const k in draw) {
      const p = easeOut((t - draw[k]) / 0.6);
      pathEl[k].setAttribute('stroke-dashoffset', (1 - p).toFixed(4));
      pathEl[k].style.display = p > 0 ? 'block' : 'none';
    }
    const vl = vis(t, tClaude + 0.2); put(lblFail, vl.o, vl.b, 'translateY(' + vl.dy.toFixed(2) + 'px)');
    const vj = vis(t, tClaude + 0.35); put(lblJson, vj.o, vj.b, 'translateY(' + vj.dy.toFixed(2) + 'px)');
    const vk = vis(t, tClaude + 0.5); put(lblLeak, vk.o, vk.b, 'translateY(' + vk.dy.toFixed(2) + 'px)');
    // bracket
    const bp = easeOut((t - tNoAI) / 0.7);
    brk.setAttribute('stroke-dashoffset', (1 - bp).toFixed(4)); brk.style.display = bp > 0 ? 'block' : 'none'; brk.style.opacity = (1 - clamp((t - (T.b2 - 0.15)) / 0.12)).toFixed(3);
    const vb = vis(t, tNoAI + 0.35, T.b2 - 0.15);
    put(brkLbl, t >= tNoAI ? vb.o : 0, vb.b, 'translateY(' + vb.dy.toFixed(2) + 'px)');
    // chip: grey bars drop to the shrunk size, then swap into the real input
    if (t >= tA - 0.15 && t < tZ0 + 0.7) {
      const cp = chipPos(t);
      const vin = vis(t, tA - 0.15);
      let ho, hb;
      if (t < tCut + 0.3) { const x = clamp((t - (tCut + 0.1)) / 0.15); ho = 1 - x; hb = 10 * x; }
      else { const e = clamp((t - (tCut + 0.4)) / 0.15); ho = e; hb = 10 * (1 - e); }
      const red = t >= tFlash;
      chip.style.borderColor = red ? C.failD : C.bronzeD;
      for (let i = 0; i < NBARS; i++) {
        const td = dropT0 + DSTEP * (NBARS - 1 - i);
        const bar = barEl[i];
        bar.style.background = red ? 'rgba(255,90,95,.6)' : '#6f7b90';
        if (i < NKEEP || t < td) { bar.style.width = '18px'; bar.style.marginRight = '8px'; bar.style.opacity = '1'; bar.style.filter = 'none'; }
        else {
          const sp = stepR(t - td, { w: 20, z: 1 }), dd = clamp((t - td) / 0.16);
          bar.style.width = (18 * (1 - sp)).toFixed(2) + 'px'; bar.style.marginRight = (8 * (1 - sp)).toFixed(2) + 'px';
          bar.style.opacity = (1 - clamp(dd * 1.5)).toFixed(3); bar.style.filter = dd > 0 ? 'blur(' + (6 * dd).toFixed(2) + 'px)' : 'none';
        }
      }
      const bo = 1 - clamp((t - (swapT - 0.12)) / 0.12);
      barsEl.style.display = t < swapT ? 'flex' : 'none'; barsEl.style.opacity = bo.toFixed(3);
      const vt = vis(t, swapT);
      txtEl.style.display = t >= swapT ? 'block' : 'none';
      txtEl.style.color = red ? C.failD : C.txt;
      txtEl.style.opacity = vt.o.toFixed(3); txtEl.style.filter = vt.b > 0.05 ? 'blur(' + vt.b.toFixed(2) + 'px)' : 'none';
      put(chipW, vin.o * ho, vin.b + hb, 'translate(' + cp[0].toFixed(2) + 'px,' + cp[1].toFixed(2) + 'px)', 'block');
    } else put(chipW, 0);
  }

  function drawHints(t, c) {
    const tHZ = tZ0 + 0.25;
    const sZ = Math.exp(lerp(Math.log(0.1), 0, stepR(t - tHZ, { w: 6, z: 1 })));
    const hOn = t >= tHZ && t < T.b4 - 0.25;
    const v0 = vis(t, tHZ);
    put(cHint.el, hOn ? clamp((t - tHZ) / 0.2) : 0, 0, cardTF(cHint, sZ));
    if (!hOn) return;
    // which face: hint1 -> hint2 -> hint3 -> (fix flipbook over hint3) -> accepted
    const ST = [tHZ, tFSteps, tFull];
    for (let i = 0; i < 3; i++) {
      const tin = ST[i], tout = i < 2 ? ST[i + 1] : null;
      const v = vis(t, i === 0 ? tHZ : tin);
      // newer hint fully covers older: keep older visible underneath until newer has entered
      const showUnder = i < 2 ? t < ST[i + 1] + 0.4 : true;
      imH[i].style.display = t >= tin && showUnder ? 'block' : 'none';
      imH[i].style.opacity = (i === 0 ? 1 : v.o).toFixed(3);
      imH[i].style.filter = i > 0 && v.b > 0.05 ? 'blur(' + v.b.toFixed(2) + 'px)' : 'none';
    }
    // accepted swap
    const va = vis(t, tAcc);
    imAC.style.display = t >= tAcc ? 'block' : 'none';
    imAC.style.opacity = va.o.toFixed(3);
    imAC.style.filter = va.b > 0.05 ? 'blur(' + va.b.toFixed(2) + 'px)' : 'none';
    if (t >= tAcc + 0.5) { imH[0].style.display = imH[1].style.display = imH[2].style.display = 'none'; }
    // fix flipbook: shown after Int-to-long-long starts, until Accepted
    const fOn = t >= tInt && t < tAcc;
    fbFix.style.display = fOn ? 'block' : 'none';
    if (fOn) {
      const dtf = (tIntEnd - tInt) / fixFrames.length;
      const fi = clamp(Math.floor((t - tInt) / dtf), 0, fixFrames.length - 1);
      if (fi !== lastFix) { if (lastFix >= 0) fixFrames[lastFix].style.display = 'none'; fixFrames[fi].style.display = 'block'; lastFix = fi; }
    } else if (lastFix >= 0) { fixFrames[lastFix].style.display = 'none'; lastFix = -1; }
    // accepted squares: grey overlay turns green one by one
    acSq.forEach((q, i) => {
      const ti = tAcc + 0.45 + 0.05 * i;
      const k = clamp((t - ti) / 0.1);
      const r = Math.round(lerp(211, 30, k)), g = Math.round(lerp(216, 142, k)), b = Math.round(lerp(224, 78, k));
      q.style.background = 'rgb(' + r + ',' + g + ',' + b + ')';
      q.style.display = t >= tAcc ? 'block' : 'none';
      q.style.opacity = t >= tAcc + 0.4 + 0.05 * i + 0.3 ? '0' : '1';
    });
    // cursor S9
    const sb = L.ws_buggy.submitButton;
    cursorDraw(curHint, cHint, t, tPress9, 1.55, { x: 250, y: 200 }, { x: sb.x + sb.w / 2, y: sb.y + sb.h / 2 }, tPress9 + 0.9);
  }

  function drawCaptions(t) {
    const win = 1 - capWinOn(t);
    for (const p of phrases) {
      const on = !HIDE_G[p.g] && t >= p.t0 && t < p.t1 + p.fd;
      if (!on) { p.el.style.display = 'none'; continue; }
      const v = clamp((t - p.t0) / 0.12);
      const fo = 1 - clamp((t - p.t1) / p.fd);
      const o = win * fo * (0.3 + 0.7 * v);
      if (o <= 0.002) { p.el.style.display = 'none'; continue; }
      p.el.style.display = 'block';
      p.el.style.opacity = o.toFixed(3);
      p.el.style.filter = v < 1 ? 'blur(' + (6 * (1 - v)).toFixed(2) + 'px)' : 'none';
      p.spans.forEach((s, i) => { s.style.opacity = t >= p.ws[i].t0 ? '1' : '0.4'; });
    }
  }

  function drawChapter(t) {
    let ch = null;
    for (const c of CH) if (t >= c.t0 && t < c.t1) ch = c;
    if (!ch) { chapEl.style.display = 'none'; return; }
    chapEl.style.display = 'block';
    const x = clamp((t - (ch.t1 - 0.15)) / 0.15);
    chapEl.style.opacity = (1 - x).toFixed(4);
    const e = stepR(t - ch.t0, { w: 18, z: 1 });
    const b = 14 * (1 - e) + 14 * x * x;
    chapTxt.textContent = ch.word;
    chapTxt.style.color = ch.color;
    chapTxt.style.opacity = clamp((t - ch.t0) / 0.06).toFixed(3);
    chapTxt.style.filter = b > 0.05 ? 'blur(' + b.toFixed(2) + 'px)' : 'none';
    chapTxt.style.transform = 'scale(' + (1 + 0.06 * (1 - e)).toFixed(4) + ')';
  }

  window.seek = (t) => { seek(Math.max(0, Math.min(t, DUR))); };
  window.seek(0);
  window.READY = true;
}
main().catch((e) => { window.READY_ERROR = String(e && e.stack || e); console.error(e); });
})();
