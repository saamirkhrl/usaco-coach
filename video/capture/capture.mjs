import { chromium } from 'playwright'
import fs from 'node:fs'

const BASE = 'http://localhost:5173'
const OUT = new URL('.', import.meta.url).pathname
const layout = {}
const data = { responses: [] }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const BUGGY = [
  '#include <bits/stdc++.h>',
  'using namespace std;',
  '',
  'int main() {',
  '    int t;',
  '    cin >> t;',
  '    while (t--) {',
  '        int n, k, p;',
  '        cin >> n >> k >> p;',
  '        long long need = n * k;',
  '        cout << (need + p - 1) / p << "\\n";',
  '    }',
  '    return 0;',
  '}',
]
const PRESET = BUGGY.map((l, i) => (i >= 7 && i <= 10 ? '' : l)).join('\n')
const TYPED = BUGGY.slice(7, 11)

const browser = await chromium.launch({ headless: true })
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 })
const page = await ctx.newPage()

page.on('response', async (r) => {
  const u = r.url()
  if (u.includes('/api/submit') || u.includes('/api/coach/hint')) {
    try {
      const json = await r.json()
      data.responses.push({ url: new URL(u).pathname, status: r.status(), at: new Date().toISOString(), json })
    } catch {
      data.responses.push({ url: new URL(u).pathname, status: r.status(), at: new Date().toISOString(), json: null })
    }
  }
})

async function settle(ms = 500) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})
  await sleep(ms)
}
async function rect(loc) {
  const l = loc.first()
  if ((await l.count()) === 0) return null
  return l.evaluate((el) => {
    const b = el.getBoundingClientRect()
    return { x: b.x, y: b.y, w: b.width, h: b.height }
  })
}
async function shot(name, elems = {}, opts = {}) {
  await settle(opts.wait ?? 600)
  await page.screenshot({ path: OUT + name + '.png' })
  const l = {}
  for (const [k, v] of Object.entries(elems)) {
    if (Array.isArray(v)) l[k] = v
    else if (v && typeof v.first === 'function') l[k] = await rect(v)
    else l[k] = null
  }
  layout[name] = l
  console.log('shot', name)
}
async function allRects(loc) {
  const n = await loc.count()
  const out = []
  for (let i = 0; i < n; i++) out.push(await rect(loc.nth(i)))
  return out
}
const editorLoc = () => page.locator('.monaco-editor').first()
async function editorClip() {
  return rect(editorLoc())
}
async function codeLines() {
  return page.evaluate(() => {
    const els = [...document.querySelectorAll('.monaco-editor .view-lines .view-line')]
    els.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
    return els.map((e) => ({ t: e.textContent.replace(/\u00a0/g, ' '), r: (() => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height } })() }))
  })
}
async function clipShot(path, clip) {
  await page.screenshot({ path, clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h } })
}
const tabPanel = () => page.locator('[role=tabpanel]')
const resultElems = () => ({
  verdict: tabPanel().locator('h2').first(),
  failedTest: tabPanel().getByText(/^on test \d+/),
  testSquares: tabPanel().locator('span[title^="Test "]').first().locator('..'),
  counterexample: page.locator('section', { has: page.locator('h3', { hasText: 'Smallest input that breaks it' }) }),
  counterexampleHeading: page.locator('h3', { hasText: 'Smallest input that breaks it' }),
  shrunkText: tabPanel().getByText(/Shrunk from size/),
  inputBlock: page.locator('section:has(h3:text("Smallest input")) .mono-pre').first(),
  expectedBlock: page.locator('section:has(h3:text("Smallest input")) .grid > div').nth(0),
  yourOutputBlock: page.locator('section:has(h3:text("Smallest input")) .grid > div').nth(1),
  bugHabitPill: page.locator('section:has(h3:text("Smallest input")) span.bg-bronze-soft'),
  hints: page.locator('section', { has: page.locator('h3', { hasText: /^Hints$/ }) }),
})

async function submitAndWait() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const respP = page.waitForResponse((r) => r.url().includes('/api/submit'), { timeout: 150000 })
    await page.getByRole('button', { name: /^Submit$/ }).click()
    await sleep(150)
    await page.screenshot({ path: OUT + 'submit_pending.tmp.png' })
    const resp = await respP
    if (resp.status() >= 500) {
      console.log('submit status', resp.status(), 'waiting 60s');
      await sleep(60000)
      continue
    }
    await tabPanel().locator('h2').first().waitFor({ timeout: 30000 })
    return resp
  }
  throw new Error('submit failed 3 times')
}

// 1 learn
await page.goto(BASE + '/')
await page.getByText(/of \d+ solved/).waitFor()
await page.locator('ol > li').first().waitFor()
await shot('learn', {
  lessonRows: await allRects(page.locator('ol > li')).then((a) => a),
  solvedText: page.getByText(/of \d+ solved/),
  solvedBar: page.getByText(/of \d+ solved/).locator('xpath=..'),
})

// 2 problems
await page.goto(BASE + '/problems')
await page.locator('tbody tr').first().waitFor()
await shot('problems', {
  problemRows: await allRects(page.locator('tbody tr')),
  pencilPacksRow: page.locator('tbody tr', { hasText: 'Pencil Packs' }),
})

// 3 workspace start
await page.goto(BASE + '/problems/pencil-packs')
await page.locator('[role=tabpanel] h1.text-\\[24px\\]', { hasText: 'Pencil Packs' }).waitFor()
await page.locator('.monaco-editor .view-line').first().waitFor({ timeout: 30000 })
await page.getByRole('button', { name: 'C++' }).click()
await sleep(800)
const wsElems = () => ({
  problemTitle: page.locator('[role=tabpanel] h1.text-\\[24px\\]', { hasText: 'Pencil Packs' }),
  statement: page.locator('[role=tabpanel] .prose, [role=tabpanel] > div > div').first(),
  watchOutParagraph: page.locator('p', { hasText: 'Watch out for the size of the numbers' }),
  editorArea: editorLoc(),
  submitButton: page.getByRole('button', { name: /^Submit$/ }),
  runButton: page.getByRole('button', { name: /^Run$/ }),
  languageTabs: page.locator('[role=group][aria-label=Language]'),
})
await shot('ws_start', wsElems())

// 4 typing flipbook
await page.evaluate((c) => localStorage.setItem('uc.code.pencil-packs.cpp', c), PRESET)
await page.reload()
await page.locator('[role=tabpanel] h1.text-\\[24px\\]', { hasText: 'Pencil Packs' }).waitFor()
await page.locator('.monaco-editor .view-line').first().waitFor({ timeout: 30000 })
await sleep(800)
fs.mkdirSync(OUT + 'type', { recursive: true })
fs.mkdirSync(OUT + 'fix', { recursive: true })
for (const f of fs.readdirSync(OUT + 'type')) fs.unlinkSync(OUT + 'type/' + f)
for (const f of fs.readdirSync(OUT + 'fix')) fs.unlinkSync(OUT + 'fix/' + f)
await settle(300)
let lines = await codeLines()
console.log('preset lines', lines.length)
const clip = await editorClip()
// click into line 8 (index 7)
await page.mouse.click(lines[7].r.x + 40, lines[7].r.y + lines[7].r.h / 2)
await page.keyboard.press('End')
let frame = 0
let count = 0
await clipShot(OUT + `type/${String(frame++).padStart(4, '0')}.png`, clip)
for (let li = 0; li < TYPED.length; li++) {
  for (const ch of TYPED[li]) {
    await page.keyboard.type(ch)
    count++
    if (count % 2 === 0) await clipShot(OUT + `type/${String(frame++).padStart(4, '0')}.png`, clip)
  }
  await page.keyboard.press('Escape')
  if (li < TYPED.length - 1) {
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Home')
  }
}
if (count % 2 === 1) await clipShot(OUT + `type/${String(frame++).padStart(4, '0')}.png`, clip)
await sleep(500)
await clipShot(OUT + `type/${String(frame++).padStart(4, '0')}.png`, clip)
lines = await codeLines()
const got = lines.map((l) => l.t)
const ok = got.length === BUGGY.length && got.every((t, i) => t === BUGGY[i])
console.log('typed ok', ok, 'frames', frame)
if (!ok) {
  console.log(JSON.stringify(got))
  throw new Error('typed text mismatch')
}
layout.type = {
  editorClip: clip,
  line8: lines[7].r,
  line9: lines[8].r,
  line10: lines[9].r,
  line11: lines[10].r,
  totalChars: count,
  frames: frame,
}

// 5 ws_buggy
await page.mouse.click(lines[12].r.x + 300, lines[12].r.y + 5) // park caret on another line
await shot('ws_buggy', {
  editor: editorLoc(),
  codeLine10: null,
  submitButton: page.getByRole('button', { name: /^Submit$/ }),
})
layout.ws_buggy.codeLine10 = lines[9].r

// 6 submit
let best = null
const submits = []
for (let run = 1; run <= 3; run++) {
  await submitAndWait()
  await sleep(700)
  const last = [...data.responses].reverse().find((r) => r.url === '/api/submit')
  const ce = last.json?.counterexample
  submits.push({ run, shrunk: ce?.shrunkSize, verdict: last.json?.verdict })
  if (run === 1) {
    fs.renameSync(OUT + 'submit_pending.tmp.png', OUT + 'submit_pending.png')
    layout.submit_pending = { submitButton: await rect(page.getByRole('button', { name: /Submit/ })) }
  }
  if (!ce || ce.shrunkSize <= 6 || run === 3) break
  console.log('shrunk', ce.shrunkSize, '> 6, resubmitting')
}
try { fs.unlinkSync(OUT + 'submit_pending.tmp.png') } catch {}
data.submitRuns = submits
console.log('submits', JSON.stringify(submits))
// result shot(s)
await sleep(600)
const scroller = page.locator('[data-scroll]')
await scroller.evaluate((el) => (el.scrollTop = 0))
const fits = await scroller.evaluate((el) => el.scrollHeight <= el.clientHeight + 2)
console.log('result fits one screen', fits)
async function collectResult() {
  const e = resultElems()
  const o = {}
  for (const [k, v] of Object.entries(e)) o[k] = v
  return o
}
await shot('result_wa', await collectResult())
if (!fits) {
  // top shot is result_wa (scrollTop 0); also save explicit names
  await page.screenshot({ path: OUT + 'result_wa_top.png' })
  layout.result_wa_top = JSON.parse(JSON.stringify(layout.result_wa))
  await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight))
  await sleep(300)
  await shot('result_wa_hints', await collectResult())
}

// 7 hints
for (let lv = 1; lv <= 3; lv++) {
  await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight))
  const hintsSec = resultElems().hints
  await hintsSec.locator('button', { hasText: 'Show' }).first().click()
  await page.waitForFunction((n) => document.querySelectorAll('.uc-expand').length >= n, lv, { timeout: 90000 })
  await sleep(900)
  await scroller.evaluate((el) => (el.scrollTop = el.scrollHeight))
  await sleep(300)
  const rows = hintsSec.locator('ol > li')
  const texts = hintsSec.locator('.uc-expand')
  await shot('hint' + lv, {
    hintRows: await allRects(rows),
    hintTexts: await allRects(texts),
    hintsSection: hintsSec,
  })
  const overflow = await scroller.evaluate((el) => el.scrollHeight > el.clientHeight + 2)
  layout['hint' + lv].scrolledToBottom = overflow
}

// 8 fix flipbook
lines = await codeLines()
const l8 = lines[7]
await page.mouse.click(l8.r.x + l8.r.w + 60, l8.r.y + l8.r.h / 2).catch(() => {})
await page.mouse.click(l8.r.x + 300, l8.r.y + l8.r.h / 2)
await page.keyboard.press('End')
await page.keyboard.press('Home')
// ensure caret at first non-space column
await page.keyboard.press('Shift+ArrowRight')
await page.keyboard.press('Shift+ArrowRight')
await page.keyboard.press('Shift+ArrowRight')
await sleep(300)
const clip2 = await editorClip()
let ff = 0
await clipShot(OUT + `fix/${String(ff++).padStart(4, '0')}.png`, clip2)
for (const ch of 'long long') {
  await page.keyboard.type(ch)
  await sleep(40)
  await clipShot(OUT + `fix/${String(ff++).padStart(4, '0')}.png`, clip2)
}
await page.keyboard.press('Escape')
await sleep(500)
await clipShot(OUT + `fix/${String(ff++).padStart(4, '0')}.png`, clip2)
lines = await codeLines()
const FIXED = BUGGY.slice()
FIXED[7] = '        long long n, k, p;'
const got2 = lines.map((l) => l.t)
const ok2 = got2.length === FIXED.length && got2.every((t, i) => t === FIXED[i])
console.log('fix ok', ok2, 'frames', ff)
if (!ok2) { console.log(JSON.stringify(got2)); throw new Error('fix mismatch') }
layout.fix = { editorClip: clip2, line8: lines[7].r, frames: ff }

// 9 submit fixed
await submitAndWait()
await sleep(1200)
await scroller.evaluate((el) => (el.scrollTop = 0))
await shot('result_ac', {
  verdict: tabPanel().locator('h2').first(),
  allPassedText: tabPanel().getByText(/All \d+ tests passed/),
  testSquares: tabPanel().locator('span[title^="Test "]').first().locator('..'),
})

// 10 progress
await page.goto(BASE + '/progress')
await page.getByRole('heading', { name: 'Bug habits' }).waitFor()
await sleep(500)
await shot('progress', {
  solvedCount: page.getByText('solved', { exact: true }).locator('xpath=..'),
  bugHabitsList: page.locator('section:has(h2:text("Bug habits")) ul'),
  integerOverflowRow: page.locator('li', { hasText: /overflow/i }),
})

fs.writeFileSync(OUT + 'layout.json', JSON.stringify(layout, null, 2))
data.capturedAt = new Date().toISOString()
fs.writeFileSync(OUT + 'data.json', JSON.stringify(data, null, 2))
await browser.close()
console.log('DONE')
