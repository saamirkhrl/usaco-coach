// Headless check of the lesson page video: real vite dev server (not mock mode), API mocked via page.route.
import { spawn } from 'node:child_process'
import net from 'node:net'
import { chromium } from 'playwright'

const web = new URL('..', import.meta.url).pathname
const ID = 'dQw4w9WgXcQ'
const EMBED = `https://www.youtube-nocookie.com/embed/${ID}?rel=0`

function freePort() {
  return new Promise((res, rej) => {
    const s = net.createServer()
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port
      s.close(() => res(p))
    })
    s.on('error', rej)
  })
}

const port = await freePort()
const vite = spawn('npx', ['vite', '--port', String(port), '--host', '127.0.0.1'], {
  cwd: web,
  env: { ...process.env, WEB_PORT: String(port), VITE_MOCK: '' },
  stdio: 'ignore',
  detached: true,
})
const killVite = () => {
  try { process.kill(-vite.pid, 'SIGTERM') } catch {}
}
process.on('exit', killVite)

let browser
let failed = false
try {
  const base = `http://127.0.0.1:${port}`
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(base)).ok) break } catch {}
    await new Promise((r) => setTimeout(r, 300))
    if (i === 99) throw new Error('vite did not start')
  }
  browser = await chromium.launch()
  const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })

  async function check(videoUrl) {
    const page = await browser.newPage()
    await page.route(/^https?:\/\/[^/]*youtube[^/]*\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '' }))
    await page.route('**/api/**', (route) => {
      const p = new URL(route.request().url()).pathname
      if (p === '/api/health') return json(route, { ok: true, llm: 'fake', sandbox: false })
      if (p === '/api/lessons/simulation')
        return json(route, { id: 'simulation', title: 'Simulate it step by step', bodyMd: '# x', videoUrl, problemIds: [] })
      if (p === '/api/problems') return json(route, [])
      if (p === '/api/progress') return json(route, { solved: [], attempts: 0, bugHabits: [] })
      return route.fulfill({ status: 404, contentType: 'application/json', body: '{"error":{"code":"NOT_FOUND","message":"x"}}' })
    })
    await page.goto(`${base}/lessons/simulation`)
    await page.getByRole('heading', { name: 'Simulate it step by step' }).waitFor()
    const frames = await page.locator('iframe').evaluateAll((els) => els.map((e) => e.getAttribute('src')))
    const videos = await page.locator('video').count()
    await page.close()
    return { frames, videos }
  }

  const a = await check(`https://youtu.be/${ID}`)
  if (a.frames.length !== 1 || a.frames[0] !== EMBED || a.frames[0].includes('autoplay') || a.videos !== 0)
    throw new Error('youtube case failed: ' + JSON.stringify(a))
  console.log('ok: one iframe', a.frames[0])

  const b = await check(null)
  if (b.frames.length !== 0 || b.videos !== 0) throw new Error('null case failed: ' + JSON.stringify(b))
  console.log('ok: null videoUrl renders no iframe and no video')
} catch (e) {
  failed = true
  console.error('FAIL:', e.message)
} finally {
  if (browser) await browser.close()
  killVite()
}
process.exit(failed ? 1 : 0)
