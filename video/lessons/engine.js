'use strict';
/* USACO Coach lesson film engine. Shared by every lesson page.
   Pure seek(t): every style is computed from t; no CSS transitions, timers or state between frames.
   All component schedules are collected at build time and finalized once (fin) before READY. */
(function () {
window.READY = false;
window.DURATION = 0;
window.CUES = [];
window.seek = function () {};

/* ---------- helpers copied from film/film.js ---------- */
const C = {
  ink: '#121a2b', bronze: '#a0682f', bronzeD: '#c58a4e', fail: '#d0393b', failD: '#ff5a5f',
  pass: '#1e8e4e', passD: '#3ccf7e', txt: '#eef1f6', muted: '#8b96a8',
  panel: '#18223a', line: '#2c3a58', dim: '#56627a', punct: '#b4bccb', num: '#e6c07b', tag: '#121a2b',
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
const SP_CAM = { w: 8, z: 1 }, SP_SNAP = { w: 200, z: 1 }, SP_UI = { w: 22, z: 0.8 }, SP_TXT = { w: 18, z: 1 };
function mk(tag, cls, parent, css) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (css) Object.assign(e.style, css);
  if (parent) parent.appendChild(e);
  return e;
}
function put(el, o, b, tf, disp) {
  if (!(o > 0.002)) { el.style.display = 'none'; return false; }
  el.style.display = disp || el._d || 'block';
  el.style.opacity = o >= 0.999 ? '1' : o.toFixed(4);
  el.style.filter = b > 0.05 ? 'blur(' + b.toFixed(2) + 'px)' : 'none';
  el.style.transform = tf || 'none';
  return true;
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const px = (v) => v + 'px';
const NOVIS = { o: 0, b: 0, dy: 0, e: 0 };
const dyTf = (v) => 'translateY(' + v.dy.toFixed(2) + 'px)';
const hex = (c) => { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; };
const mixc = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const rgbS = (a, al) => 'rgba(' + a.map((v) => Math.round(v)).join(',') + ',' + (al == null ? 1 : al) + ')';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MONO = '"JetBrains Mono Variable",monospace';
const SANS = '"Instrument Sans Variable",sans-serif';

/* A list of show windows; v(t) = vis of the latest window that has started (NOVIS before any). */
function Wins() {
  const a = [];
  return {
    add(tin, tout) { a.push({ tin, tout: tout == null ? null : tout }); a.sort((p, q) => p.tin - q.tin); },
    v(t) {
      let w = null;
      for (const x of a) if (t >= x.tin) w = x;
      if (!w) return NOVIS;
      const r = vis(t, w.tin, w.tout);
      r.tin = w.tin;
      return r;
    },
  };
}
const cmb = (a, b) => ({ o: a.o * b.o, b: a.b + b.b, dy: a.dy + b.dy, e: a.e * b.e });

/* Content that blur-swaps. st = [{t, el}] sorted; the first state may start at -1e9 (always on). */
function Swap(mkEl) {
  const st = [];
  return {
    out: null,
    add(t, content, color) {
      const el = mkEl(content, color);
      el.style.display = 'none';
      st.push({ t, el });
      st.sort((p, q) => p.t - q.t);
    },
    setFirst(t) { st[0].t = t; },
    count() { return st.length; },
    draw(t, ov) {
      for (let i = 0; i < st.length; i++) {
        const tout = i + 1 < st.length ? st[i + 1].t : this.out;
        const v = cmb(ov || { o: 1, b: 0, dy: 0, e: 1 }, vis(t, st[i].t, tout));
        put(st[i].el, v.o, v.b, dyTf(v));
      }
    },
  };
}

/* The bronze band shared by Code.active and Table.hl. */
function Band(parent, w, h, y0, fin) {
  const el = mk('div', '', parent, { position: 'absolute', left: '0px', top: '0px', width: px(w), height: px(h), background: 'rgba(197,138,78,.16)', display: 'none' });
  mk('div', '', el, { position: 'absolute', left: '0px', top: '0px', width: '4px', height: px(h), background: C.bronzeD });
  const ev = [], ints = [];
  let tr = null;
  fin.push(() => {
    ev.sort((p, q) => p.t - q.t);
    let open = null;
    for (const e of ev) {
      if (e.i >= 0) { if (!tr) tr = new Track(y0 + e.i * h); else tr.to(e.t, y0 + e.i * h, SP_TXT); if (open == null) open = e.t; }
      else if (open != null) { ints.push([open, e.t]); open = null; }
    }
    if (open != null) ints.push([open, null]);
  });
  return {
    set(t, i) { ev.push({ t, i }); },
    draw(t) {
      let it = null;
      for (const x of ints) if (t >= x[0]) it = x;
      if (!it || !tr) { el.style.display = 'none'; return; }
      const v = vis(t, it[0], it[1], 0.15);
      put(el, v.o, 0, 'translateY(' + tr.at(t).toFixed(2) + 'px)');
    },
  };
}

/* python / cpp syntax coloring -> html */
const KW = {
  python: new Set('for in range if elif else while print def return and or not break len sum True False lambda'.split(' ')),
  cpp: new Set('int long for if else while return include using namespace std cout cin main'.split(' ')),
};
function highlight(text, lang) {
  const re = lang === 'cpp'
    ? /\/\/.*|"(?:[^"\\]|\\.)*"|\d+(?:\.\d+)?|[A-Za-z_]\w*|\s+|./g
    : /#.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\d+(?:\.\d+)?|[A-Za-z_]\w*|\s+|./g;
  const kw = KW[lang] || KW.python;
  let out = '', m;
  while ((m = re.exec(text))) {
    const s = m[0];
    let col = null;
    if (/^\s+$/.test(s)) { out += s; continue; }
    if (s[0] === '#' && lang !== 'cpp') col = C.muted;
    else if (s.startsWith('//')) col = C.muted;
    else if (s[0] === '"' || s[0] === "'") col = C.passD;
    else if (/^\d/.test(s)) col = C.num;
    else if (/^[A-Za-z_]/.test(s)) col = kw.has(s) ? C.bronzeD : C.txt;
    else col = C.punct;
    out += '<span style="color:' + col + '">' + esc(s) + '</span>';
  }
  return out;
}

/* ================================================================== */
window.Lesson = {
  run(build) {
    main(build).catch((e) => { window.READY_ERROR = String(e && e.stack || e); console.error(e); });
  },
};

async function main(build) {
  const tl = await fetch('timeline.json').then((r) => r.json());
  await Promise.all([
    document.fonts.load('700 100px "Instrument Sans Variable"'), document.fonts.load('600 100px "Instrument Sans Variable"'),
    document.fonts.load('500 100px "Instrument Sans Variable"'), document.fonts.load('400 100px "Instrument Sans Variable"'),
    document.fonts.load('700 100px "JetBrains Mono Variable"'), document.fonts.load('600 100px "JetBrains Mono Variable"'),
    document.fonts.load('500 100px "JetBrains Mono Variable"'), document.fonts.load('400 100px "JetBrains Mono Variable"'),
  ]);
  await document.fonts.ready;

  const DUR = tl.duration, FPS = tl.fps;
  window.DURATION = DUR;
  window.__fps = FPS;

  /* ---------- timeline helpers ---------- */
  const words = tl.words.map((w) => Object.assign({ n: norm(w.w), g: w.seg.split('.')[0] }, w));
  const G = (g) => { const ws = words.filter((w) => w.g === g); if (!ws.length) throw new Error('no group ' + g); return Math.min(...ws.map((w) => w.t0)); };
  const Gend = (g) => { const ws = words.filter((w) => w.g === g); if (!ws.length) throw new Error('no group ' + g); return Math.max(...ws.map((w) => w.t1)); };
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
  const W = (g, word, occ = 0) => WS(g, [word], occ).t0;

  /* ---------- DOM layers ---------- */
  const stage = document.getElementById('stage');
  stage.style.fontVariantLigatures = 'none'; stage.style.fontFeatureSettings = '"liga" 0, "calt" 0';
  mk('div', '', stage).id = 'bg';
  const world = mk('div', 'abs', stage, { left: 0, top: 0, width: '0px', height: '0px', transformOrigin: '0 0' });
  const hud = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px' });
  const capLayer = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px' });
  const titleLayer = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px' });
  const endLayer = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px' });
  const chapEl = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px', background: C.ink, display: 'none' });
  const chapTxt = mk('div', 'abs', chapEl, { left: 0, top: '0px', width: '1920px', height: '1080px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '230px', letterSpacing: '-0.03em', whiteSpace: 'nowrap', paddingBottom: '20px' });
  const fadeEl = mk('div', 'abs', stage, { left: 0, top: 0, width: '1920px', height: '1080px', background: C.ink, display: 'none' });

  const drawers = [], fin = [], CUES = [], NOCAP = [];
  let CH = [], endDef = null, titleDef = null;
  const cue = (t, kind) => CUES.push({ t: +t.toFixed(3), kind });
  const parentOf = (o) => (o && o.hud ? hud : world);

  /* ---------- camera ---------- */
  const CAMEV = [];
  let cx = null, cy = null, cz = null;
  function cam(t, x, y, z, sp = SP_CAM) { CAMEV.push([t, x, y, z, sp]); }
  fin.push(() => {
    CAMEV.sort((a, b) => a[0] - b[0]);
    if (!CAMEV.length) CAMEV.push([0, 960, 540, 1, SP_CAM]);
    const f = CAMEV[0];
    cx = new Track(f[1]); cy = new Track(f[2]); cz = new Track(Math.log(f[3]));
    for (let i = 1; i < CAMEV.length; i++) { const [t, x, y, z, sp] = CAMEV[i]; cx.to(t, x, sp); cy.to(t, y, sp); cz.to(t, Math.log(z), sp); }
  });
  function camAt(t) {
    const z = Math.exp(cz.at(t)) * (1 + 0.012 * Math.sin(2 * Math.PI * t / 13));
    return { x: cx.at(t) + 7 * Math.sin(2 * Math.PI * t / 17), y: cy.at(t) + 4 * Math.sin(2 * Math.PI * t / 11), z };
  }

  /* ================== components ================== */
  function Text(o) {
    const size = o.size || 48, weight = o.weight || 600, color = o.color || C.txt, mono = !!o.mono, center = o.align === 'center';
    const par = parentOf(o);
    const wins = Wins();
    const mkEl = (txt, col) => {
      const css = { position: 'absolute', top: px(o.y), fontSize: px(size), fontWeight: weight, color: col || color, fontFamily: mono ? MONO : SANS, lineHeight: '1.2', whiteSpace: 'pre' };
      if (center) { const w = o.w || 2000; Object.assign(css, { left: px(o.x - w / 2), width: px(w), textAlign: 'center' }); }
      else { css.left = px(o.x); if (o.w) css.width = px(o.w); }
      const el = mk('div', '', par, css);
      el.textContent = txt;
      return el;
    };
    const sw = Swap(mkEl);
    sw.add(-1e9, o.text, color);
    const api = {
      show(tin, tout) { wins.add(tin, tout); return api; },
      swap(t, text, col) { sw.add(t, text, col || color); return api; },
    };
    drawers.push((t) => sw.draw(t, wins.v(t)));
    return api;
  }

  function panelBase(par, x, y, w, h, file) {
    const el = mk('div', '', par, { position: 'absolute', left: px(x), top: px(y), width: px(w), height: px(h), background: C.panel, border: '1px solid ' + C.line, borderRadius: '18px', boxShadow: '0 30px 90px rgba(0,0,0,.45)', display: 'none' });
    el._d = 'block';
    const hd = mk('div', 'mono', el, { position: 'absolute', left: '0px', top: '0px', width: px(w - 2), height: '56px', borderBottom: '1px solid ' + C.line, color: C.muted, fontSize: '22px', lineHeight: '55px', paddingLeft: '34px', whiteSpace: 'pre' });
    hd.textContent = file;
    return el;
  }

  function Code(o) {
    const size = o.size || 34, lh = size * 1.55, n = o.lines.length, lang = o.lang || 'python';
    const par = parentOf(o);
    const h = 56 + 26 + n * lh + 26;
    const el = panelBase(par, o.x, o.y, o.w, h, o.file || '');
    const body0 = 56 + 26;
    const under = mk('div', '', el, { position: 'absolute', left: '0px', top: '0px', width: px(o.w), height: px(h) });
    const wins = Wins();
    const band = Band(under, o.w - 2, lh, body0, fin);
    const gut = size * 0.6 * 2.2, tx = 34 + gut + 24;
    const lines = o.lines.map((txt, i) => {
      const top = body0 + i * lh;
      const num = mk('div', 'mono', el, { position: 'absolute', left: '34px', top: px(top), width: px(gut), textAlign: 'right', fontSize: px(size), lineHeight: px(lh), color: C.dim, display: 'none' });
      num.textContent = String(i + 1);
      const mkEl = (t2) => mk('div', 'mono', el, { position: 'absolute', left: px(tx), top: px(top), fontSize: px(size), lineHeight: px(lh), whiteSpace: 'pre', color: C.txt }, null);
      const sw = Swap((t2) => { const e = mkEl(); e.innerHTML = highlight(t2, lang); return e; });
      sw.add(-1e9, txt);
      return { num, sw, appear: null, flashes: [], marks: [] };
    });
    const api = {
      show(tin, tout) { wins.add(tin, tout); return api; },
      lineAt(i, t) { lines[i].appear = t; lines[i].sw.setFirst(t); cue(t, 'key'); return api; },
      linesFrom(t0, dt) { lines.forEach((l, i) => { l.appear = t0 + i * dt; l.sw.setFirst(l.appear); if (dt >= 0.1 || i === 0) cue(l.appear, 'key'); }); return api; },
      active(t, i) { band.set(t, i); return api; },
      edit(t, i, newText, color) { lines[i].sw.add(t, newText); lines[i].flashes.push({ t, color }); return api; },
      mark(t, i, color, t1) {
        const m = mk('div', '', under, { position: 'absolute', left: '0px', top: px(body0 + i * lh), width: px(o.w - 2), height: px(lh), background: color, display: 'none' });
        lines[i].marks.push({ t, t1: t1 == null ? null : t1, el: m });
        return api;
      },
    };
    // flash elements are created lazily per edit at finalize
    fin.push(() => {
      lines.forEach((l, i) => l.flashes.forEach((f) => { f.el = mk('div', '', under, { position: 'absolute', left: '0px', top: px(body0 + i * lh), width: px(o.w - 2), height: px(lh), background: f.color, display: 'none' }); }));
    });
    drawers.push((t) => {
      const ov = wins.v(t);
      put(el, ov.o, ov.b, dyTf(ov));
      band.draw(t);
      lines.forEach((l) => {
        if (l.appear == null) { l.num.style.display = 'none'; l.sw.draw(t, NOVIS); return; }
        const v = vis(t, l.appear, null);
        put(l.num, v.o, v.b, dyTf(v));
        l.sw.draw(t, null);
        l.flashes.forEach((f) => put(f.el, 0.22 * clamp(1 - (t - f.t) / 0.6) * (t >= f.t ? 1 : 0), 0, 'none'));
        l.marks.forEach((m) => { const v2 = vis(t, m.t, m.t1, 0.15); put(m.el, 0.18 * v2.o, 0, 'none'); });
      });
    });
    return api;
  }

  function Output(o) {
    const par = parentOf(o);
    const el = panelBase(par, o.x, o.y, o.w, o.h, 'output');
    const wins = Wins();
    const LH = 56;
    const items = [];
    let row = 0;
    const api = {
      show(tin, tout) { wins.add(tin, tout); return api; },
      print(t, text, color) {
        const k = row++;
        const sw = Swap((txt, col) => { const e = mk('div', 'mono', el, { position: 'absolute', left: '34px', top: px(56 + 26 + k * LH), fontSize: '40px', lineHeight: px(LH), whiteSpace: 'pre', color: col || C.txt }); e.textContent = txt; return e; });
        sw.add(t, text, color || C.txt);
        items.push({ t, sw });
        return api;
      },
      clear(t) { items.forEach((it) => { if (it.t < t && it.sw.out == null) it.sw.out = t; }); row = 0; return api; },
    };
    drawers.push((t) => {
      const ov = wins.v(t);
      put(el, ov.o, ov.b, dyTf(ov));
      items.forEach((it) => it.sw.draw(t, null));
    });
    return api;
  }

  function Cells(o) {
    const par = parentOf(o);
    const size = o.size || 120, gap = o.gap == null ? 16 : o.gap, font = o.font || 52, n = o.values.length;
    const idxH = o.index ? 40 : 0;
    const cxOf = (i) => o.x + i * (size + gap) + size / 2;
    const NORM = { b: hex(C.line), f: hex(C.panel) };
    const boxes = o.values.map((v, i) => {
      const el = mk('div', '', par, { position: 'absolute', left: px(o.x + i * (size + gap)), top: px(o.y), width: px(size), height: px(size), background: C.panel, border: '2px solid ' + C.line, borderRadius: '16px', display: 'none' });
      const sw = Swap((txt, col) => { const e = mk('div', 'mono', el, { position: 'absolute', left: '0px', top: '0px', width: px(size - 4), height: px(size - 4), display: 'none', alignItems: 'center', justifyContent: 'center', fontSize: px(font), fontWeight: 600, color: col || C.txt, whiteSpace: 'pre' }); e.textContent = txt; e._d = 'flex'; return e; });
      sw.add(-1e9, String(v), C.txt);
      let lbl = null;
      if (o.index) { lbl = mk('div', 'mono', par, { position: 'absolute', left: px(o.x + i * (size + gap)), top: px(o.y + size + 8), width: px(size), textAlign: 'center', fontSize: '26px', lineHeight: '30px', color: C.muted, display: 'none' }); lbl.textContent = String(i); }
      return { el, sw, lbl, wins: [], hl: [] };
    });
    function colOf(c) { return c ? { b: hex(c), f: mixc(hex(C.panel), hex(c), 0.14) } : NORM; }
    const api = {
      top: o.y, bottom: o.y + size + idxH, cx: cxOf,
      show(tin, tout, stagger = 0.07) {
        boxes.forEach((b, i) => b.wins.push({ tin: tin + stagger * i, tout: tout == null ? null : tout }));
        cue(tin, 'pop');
        return api;
      },
      set(t, i, value, color) { boxes[i].sw.add(t, String(value), color || C.txt); return api; },
      hl(t, i, color) { boxes[i].hl.push({ t, c: color || null }); return api; },
      ptr(label, color, side = 'top') {
        const wins = Wins(), ev = [];
        const base = side === 'top' ? o.y - 8 : o.y + size + idxH + 8;
        const wrap = mk('div', '', par, { position: 'absolute', left: '0px', top: px(0), width: '0px', height: '0px', display: 'none' });
        const tri = mk('div', '', wrap, { position: 'absolute', width: '0px', height: '0px', left: '-11px', top: px(side === 'top' ? base - 14 : base), borderLeft: '11px solid transparent', borderRight: '11px solid transparent' });
        if (side === 'top') tri.style.borderTop = '14px solid ' + color; else tri.style.borderBottom = '14px solid ' + color;
        const lb = mk('div', 'mono', wrap, { position: 'absolute', left: '-200px', width: '400px', textAlign: 'center', fontSize: '34px', fontWeight: 600, lineHeight: '40px', color, whiteSpace: 'pre', top: px(side === 'top' ? base - 14 - 42 : base + 14 + 2) });
        lb.textContent = label;
        let tr = null;
        fin.push(() => {
          ev.sort((p, q) => p.t - q.t);
          ev.forEach((e, k) => { if (k === 0) tr = new Track(cxOf(e.i)); else tr.to(e.t, cxOf(e.i), SP_TXT); });
        });
        drawers.push((t) => {
          const v = wins.v(t);
          if (!tr) { wrap.style.display = 'none'; return; }
          put(wrap, v.o, v.b, 'translateX(' + tr.at(t).toFixed(2) + 'px) ' + dyTf(v));
        });
        return { at(t, i) { ev.push({ t, i }); }, show(tin, tout) { wins.add(tin, tout); } };
      },
    };
    drawers.push((t) => {
      boxes.forEach((b) => {
        let w = null;
        for (const x of b.wins) if (t >= x.tin) w = x;
        const v = w ? vis(t, w.tin, w.tout) : NOVIS;
        const sc = w ? 0.8 + 0.2 * stepR(t - w.tin, SP_UI) : 1;
        // highlight colors
        let bc = NORM.b, fc = NORM.f;
        const hs = b.hl.slice().sort((p, q) => p.t - q.t);
        let idx = -1;
        for (let k = 0; k < hs.length; k++) if (t >= hs[k].t) idx = k;
        if (idx >= 0) {
          const prev = idx > 0 ? colOf(hs[idx - 1].c) : NORM, nxt = colOf(hs[idx].c);
          const u = easeOut((t - hs[idx].t) / 0.15);
          bc = mixc(prev.b, nxt.b, u); fc = mixc(prev.f, nxt.f, u);
        }
        b.el.style.borderColor = rgbS(bc); b.el.style.background = rgbS(fc);
        put(b.el, v.o, v.b, dyTf(v) + ' scale(' + sc.toFixed(4) + ')');
        b.sw.draw(t, null);
        if (b.lbl) put(b.lbl, v.o, v.b, dyTf(v));
      });
    });
    return api;
  }

  function Table(o) {
    const par = parentOf(o);
    const rowH = o.rowH || 68, font = o.font || 38, HH = 56;
    const W_ = o.cols.reduce((s, c) => s + c.w, 0);
    const el = mk('div', '', par, { position: 'absolute', left: px(o.x), top: px(o.y), width: px(W_), height: '0px', display: 'none' });
    el._d = 'block';
    const wins = Wins();
    const colX = []; let acc = 0;
    o.cols.forEach((c) => { colX.push(acc); acc += c.w; });
    o.cols.forEach((c, i) => {
      const h = mk('div', '', el, { position: 'absolute', left: px(colX[i]), top: '0px', width: px(c.w), height: px(HH), lineHeight: px(HH - 2), paddingLeft: '16px', fontWeight: 600, fontSize: '30px', color: C.muted, whiteSpace: 'pre' });
      h.textContent = c.h;
    });
    mk('div', '', el, { position: 'absolute', left: '0px', top: px(HH - 2), width: px(W_), height: '2px', background: C.line });
    const bandUnder = mk('div', '', el, { position: 'absolute', left: '0px', top: px(HH), width: px(W_), height: '0px' });
    const band = Band(bandUnder, W_, rowH, 0, fin);
    const rows = [];
    const api = {
      show(tin, tout) { wins.add(tin, tout); return api; },
      row(t, cells, color) {
        const r = rows.length;
        const sws = cells.map((txt, c) => {
          const sw = Swap((tx, col) => { const e = mk('div', 'mono', el, { position: 'absolute', left: px(colX[c]), top: px(HH + r * rowH), width: px(o.cols[c].w), height: px(rowH), lineHeight: px(rowH), paddingLeft: '16px', fontSize: px(font), fontWeight: 500, color: col || C.txt, whiteSpace: 'pre' }); e.textContent = tx; return e; });
          sw.add(t, txt, color || C.txt);
          return sw;
        });
        rows.push({ t, sws });
        cue(t, 'tick');
        return api;
      },
      hl(t, r) { band.set(t, r); return api; },
      cell(t, r, c, text, color) { rows[r].sws[c].add(t, text, color || C.txt); return api; },
    };
    drawers.push((t) => {
      const ov = wins.v(t);
      put(el, ov.o, ov.b, dyTf(ov));
      band.draw(t);
      rows.forEach((r) => r.sws.forEach((s) => s.draw(t, null)));
    });
    return api;
  }

  function Tag(o) {
    const par = parentOf(o);
    const size = o.size || 40;
    const el = mk('div', '', par, { position: 'absolute', left: px(o.x), top: px(o.y), border: '2px solid ' + o.color, color: o.color, background: C.tag, borderRadius: '14px', padding: '10px 22px', fontFamily: SANS, fontWeight: 600, fontSize: px(size), lineHeight: '1.2', whiteSpace: 'pre', display: 'none' });
    el.textContent = o.text;
    const wins = Wins();
    drawers.push((t) => {
      const v = wins.v(t);
      const sc = v.tin == null ? 1 : 0.9 + 0.1 * stepR(t - v.tin, SP_UI);
      put(el, v.o, v.b, dyTf(v) + ' scale(' + sc.toFixed(4) + ')');
    });
    return { show(tin, tout) { wins.add(tin, tout); }, el };
  }

  function Box(o) {
    const par = parentOf(o);
    const el = mk('div', '', par, { position: 'absolute', left: px(o.x), top: px(o.y), width: px(o.w), height: px(o.h), border: '2px ' + (o.dash ? 'dashed ' : 'solid ') + o.color, borderRadius: px(o.radius == null ? 16 : o.radius), background: o.fill || 'transparent', display: 'none' });
    const wins = Wins();
    drawers.push((t) => { const v = wins.v(t); put(el, v.o, v.b, dyTf(v)); });
    return { show(tin, tout) { wins.add(tin, tout); }, el };
  }

  function Arrow(o) {
    const par = parentOf(o);
    const width = o.width || 4, head = o.head || 16;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '1'); svg.setAttribute('height', '1');
    svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;display:none';
    par.appendChild(svg);
    const dx = o.x2 - o.x1, dy = o.y2 - o.y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const sx = o.x2 - ux * head * 0.9, sy = o.y2 - uy * head * 0.9;
    const line = document.createElementNS(NS, 'path');
    line.setAttribute('d', 'M' + o.x1 + ',' + o.y1 + ' L' + sx + ',' + sy);
    line.setAttribute('fill', 'none'); line.setAttribute('stroke', o.color); line.setAttribute('stroke-width', width); line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('pathLength', '1'); line.setAttribute('stroke-dasharray', '1');
    svg.appendChild(line);
    const bx = o.x2 - ux * head, by = o.y2 - uy * head, hw = head * 0.55;
    const tri = document.createElementNS(NS, 'polygon');
    tri.setAttribute('points', o.x2 + ',' + o.y2 + ' ' + (bx - uy * hw) + ',' + (by + ux * hw) + ' ' + (bx + uy * hw) + ',' + (by - ux * hw));
    tri.setAttribute('fill', o.color);
    svg.appendChild(tri);
    const wins = Wins();
    drawers.push((t) => {
      const v = wins.v(t);
      if (!(v.o > 0.002)) { svg.style.display = 'none'; return; }
      const u = easeOut((t - v.tin) / 0.4);
      line.setAttribute('stroke-dashoffset', (1 - u).toFixed(4));
      tri.setAttribute('opacity', clamp((u - 0.75) / 0.25).toFixed(3));
      svg.style.display = 'block';
      svg.style.opacity = v.o >= 0.999 ? '1' : v.o.toFixed(4);
      svg.style.filter = v.b > 0.05 ? 'blur(' + v.b.toFixed(2) + 'px)' : 'none';
    });
    return { show(tin, tout) { wins.add(tin, tout); } };
  }

  function Group(children) {
    return { show(tin, tout) { children.forEach((c) => c.show(tin, tout)); } };
  }

  /* ================== chapters, title, end card, captions ================== */
  function chapters(list) {
    CH = list.map((c) => ({ word: c.word, t0: c.t0, t1: c.t1, color: c.color || C.txt }));
    CH.forEach((c) => { cue(c.t0, 'whoosh'); NOCAP.push([c.t0, c.t1]); });
  }

  const RADIAL = 'radial-gradient(ellipse 60% 60% at 35% 30%,#1c2742 0%,#121a2b 100%)';
  function logoRow(parent, cy, cxm, big) {
    // small logo: bronze square 40px radius 5 + "USACO Coach" Instrument Sans 700 34px
    const row = mk('div', '', parent, { position: 'absolute', left: px(cxm == null ? 72 : 0), top: px(cy - 20), height: '40px', display: 'flex', alignItems: 'center', gap: '14px', whiteSpace: 'nowrap' });
    if (cxm != null) { row.style.width = '1920px'; row.style.justifyContent = 'center'; }
    mk('div', '', row, { width: '40px', height: '40px', borderRadius: '5px', background: C.bronzeD, flex: 'none' });
    const tx = mk('div', '', row, { fontWeight: 700, fontSize: '34px', lineHeight: '1', color: C.txt });
    tx.textContent = 'USACO Coach';
    return row;
  }
  function title(o) {
    const bg = mk('div', 'abs', titleLayer, { left: 0, top: 0, width: '1920px', height: '1080px', background: RADIAL, display: 'none' });
    const logo = logoRow(titleLayer, 64 + 20);
    logo.style.display = 'none';
    const kWrap = mk('div', '', titleLayer, { position: 'absolute', left: '210px', width: '1500px', top: '430px', height: '0px' });
    const kick = mk('div', '', kWrap, { position: 'absolute', left: '0px', width: '1500px', top: '-20px', textAlign: 'center', fontWeight: 600, fontSize: '30px', letterSpacing: '0.14em', color: C.muted, lineHeight: '40px', whiteSpace: 'pre', display: 'none' });
    kick.textContent = o.kicker;
    const tWrap = mk('div', '', titleLayer, { position: 'absolute', left: '210px', width: '1500px', top: '540px', height: '0px' });
    const ttl = mk('div', '', tWrap, { position: 'absolute', left: '0px', width: '1500px', top: '0px', textAlign: 'center', fontWeight: 700, fontSize: '104px', letterSpacing: '-0.02em', color: C.txt, lineHeight: '1.1', whiteSpace: 'nowrap', display: 'none' });
    ttl.textContent = o.title;
    ttl.style.display = 'block';
    const natural = ttl.scrollWidth;
    ttl.style.display = 'none';
    const manual = o.title.includes('\n');
    if (manual) ttl.style.whiteSpace = 'pre';
    else if (natural > 1500) ttl.style.whiteSpace = 'normal';
    const lines = manual ? o.title.split('\n').length : (natural > 1500 ? Math.ceil(natural / 1500) : 1);
    ttl.style.top = px(-(104 * 1.1 * lines) / 2);
    kick.style.top = px(-20 - (lines - 1) * 57);
    titleDef = { o, bg, logo, kick, ttl };
  }
  function drawTitle(t) {
    if (!titleDef) return;
    const { o, bg, logo, kick, ttl } = titleDef;
    const bo = 1 - clamp((t - (o.t1 - 0.1)) / 0.1);
    put(bg, bo, 0, 'none');
    const vt = vis(t, o.t0, o.t1), vk = vis(t, o.t0 + 0.15, o.t1);
    const sc = 1 + 0.04 * (1 - stepR(t - o.t0, SP_TXT)), sk = 1 + 0.04 * (1 - stepR(t - o.t0 - 0.15, SP_TXT));
    put(ttl, vt.o, vt.b, dyTf(vt) + ' scale(' + sc.toFixed(4) + ')');
    put(kick, vk.o, vk.b, dyTf(vk) + ' scale(' + sk.toFixed(4) + ')');
    put(logo, vt.o, vt.b, 'none', 'flex');
  }

  function endCard(o) {
    const bg = mk('div', 'abs', endLayer, { left: 0, top: 0, width: '1920px', height: '1080px', background: RADIAL, display: 'none' });
    const now = mk('div', '', endLayer, { position: 'absolute', left: '0px', width: '1920px', top: px(380 - 72), textAlign: 'center', fontWeight: 700, fontSize: '120px', lineHeight: '144px', color: C.txt, whiteSpace: 'pre', display: 'none' });
    now.textContent = 'Now try';
    const logo = logoRow(endLayer, 900, 960);
    logo.style.display = 'none';
    // measure pills
    const probe = mk('div', '', endLayer, { position: 'absolute', left: '0px', top: '0px', visibility: 'hidden', display: 'block' });
    const pills = o.problems.map((name) => {
      const p = mk('div', '', endLayer, { position: 'absolute', left: '0px', top: '0px', fontWeight: 600, fontSize: '54px', lineHeight: '1.2', color: C.txt, border: '2px solid ' + C.bronzeD, borderRadius: '16px', padding: '18px 34px', whiteSpace: 'nowrap', display: 'none' });
      p.textContent = name;
      const m = mk('div', '', probe, { position: 'absolute', fontWeight: 600, fontSize: '54px', lineHeight: '1.2', border: '2px solid #000', padding: '18px 34px', whiteSpace: 'nowrap' });
      m.textContent = name;
      return { el: p, w: m.offsetWidth, h: m.offsetHeight };
    });
    probe.remove();
    const GAP = 28;
    const rowsL = []; let curRow = [], curW = 0;
    pills.forEach((p) => {
      const add = (curRow.length ? GAP : 0) + p.w;
      if (curRow.length && curW + add > 1700) { rowsL.push(curRow); curRow = []; curW = 0; }
      curW += (curRow.length ? GAP : 0) + p.w; curRow.push(p);
    });
    if (curRow.length) rowsL.push(curRow);
    rowsL.forEach((r, k) => {
      const tot = r.reduce((s, p) => s + p.w, 0) + GAP * (r.length - 1);
      let xx = 960 - tot / 2;
      const cyr = 600 + (k - (rowsL.length - 1) / 2) * 130;
      r.forEach((p) => { p.el.style.left = px(xx); p.el.style.top = px(cyr - p.h / 2); xx += p.w + GAP; });
    });
    const times = [];
    pills.forEach((p, i) => { const want = o.at && o.at[i] != null ? o.at[i] : o.t0 + 0.6 + 0.35 * i; const tt = i ? Math.max(want, times[i - 1] + 0.35) : want; times.push(tt); p.t = tt; cue(tt, 'pop'); });
    NOCAP.push([o.t0, 1e9]);
    endDef = { o, bg, now, logo, pills };
  }
  function drawEnd(t) {
    if (!endDef) { return; }
    const { o, bg, now, logo, pills } = endDef;
    const v = vis(t, o.t0, null);
    put(bg, v.o, 0, 'none');
    const vn = vis(t, o.t0 + 0.05, null);
    put(now, vn.o, vn.b, dyTf(vn) + ' scale(' + (1 + 0.04 * (1 - stepR(t - o.t0 - 0.05, SP_TXT))).toFixed(4) + ')');
    const vl = vis(t, o.t0 + 0.2, null);
    put(logo, vl.o, vl.b, 'none', 'flex');
    pills.forEach((p) => {
      const vp = vis(t, p.t, null);
      put(p.el, vp.o, vp.b, dyTf(vp) + ' scale(' + (0.9 + 0.1 * stepR(t - p.t, SP_UI)).toFixed(4) + ')');
    });
    const f = clamp((t - (DUR - 0.6)) / 0.6);
    put(fadeEl, t >= o.t0 ? f : 0, 0, 'none');
  }

  /* captions: copied from film.js (HIDE_G is empty here) */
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
  const capProbe = mk('div', 'cap', capLayer, { top: '0px', visibility: 'hidden' });
  const probePill = mk('span', 'pill', capProbe); const probeSpan = mk('span', '', probePill); probeSpan.textContent = 'Hg';
  const probeBase = mk('span', '', probePill, { display: 'inline-block', width: '0px', height: '0px' });
  const baseOff = probeBase.offsetTop;
  capProbe.remove();
  phrases.forEach((p) => {
    p.el = mk('div', 'cap', capLayer, { top: (1000 - baseOff) + 'px', display: 'none' });
    const pill = mk('span', 'pill', p.el);
    p.spans = p.ws.map((w, i) => { const s = mk('span', '', pill); s.textContent = w.w; if (i < p.ws.length - 1) pill.appendChild(document.createTextNode(' ')); return s; });
  });
  const capWinOn = (t) => { let m = 0; for (const [a, b] of NOCAP) { m = Math.max(m, clamp((t - a) / 0.1) * clamp((b - t) / 0.1)); } return m; };
  function drawCaptions(t) {
    const win = 1 - capWinOn(t);
    for (const p of phrases) {
      const on = t >= p.t0 && t < p.t1 + p.fd;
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

  /* ================== build ================== */
  const E = {
    C, clamp, lerp, easeOut, easeIO, stepR, Track, vis, put, mk, norm,
    SP_CAM, SP_UI, SP_TXT, SP_SNAP,
    tl, DUR, G, Gend, WS, W,
    world, hud,
    cam, chapters, title, endCard, cue, nocap: (list) => list.forEach((p) => NOCAP.push(p)),
    Text, Code, Output, Cells, Table, Tag, Box, Arrow, Group,
  };
  const scene = build(E) || {};
  fin.forEach((f) => f());
  CUES.sort((a, b) => a.t - b.t);
  window.CUES = CUES;

  await Promise.all(Array.from(document.images).map((im) => im.decode().catch(() => {})));

  function seek(t) {
    const c = camAt(t);
    world.style.transform = 'translate(960px,540px) scale(' + c.z.toFixed(5) + ') translate(' + (-c.x).toFixed(3) + 'px,' + (-c.y).toFixed(3) + 'px)';
    if (scene.draw) scene.draw(t);
    for (const d of drawers) d(t);
    drawTitle(t);
    drawCaptions(t);
    drawEnd(t);
    drawChapter(t);
  }
  window.seek = (t) => { seek(Math.max(0, Math.min(t, DUR))); };
  window.seek(0);
  window.READY = true;
}
})();
