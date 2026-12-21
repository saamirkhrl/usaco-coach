// node render.mjs [--film DIR] --from <frame> --to <frame> --out <chunk.mp4> [--port N]
// Renders frames [from, to) at timeline fps by seek(frame/fps) + screenshot, piped into ffmpeg. No audio.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const from = parseInt(opt('--from', '0'), 10), to = parseInt(opt('--to', '0'), 10);
const FILM = opt('--film', 'film');
const FILM_DIR = path.resolve(HERE, '..', FILM);
const out = opt('--out', path.join(FILM_DIR, 'out', 'chunk.mp4'));
let port = opt('--port', null);
if (!(to > from)) { console.error('need --from F --to T (T > F)'); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
let server = null;
if (!port) { server = await startServer(0); port = server.address().port; }
const url = 'http://127.0.0.1:' + port + '/' + FILM.replace(/\\/g, '/') + '/index.html';

let fps = 60;
let browser, page;
async function launch() {
  if (browser) { try { await browser.close(); } catch (e) {} }
  browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--force-color-profile=srgb', '--font-render-hinting=none'] });
  page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto(url);
  await page.waitForFunction('window.READY === true || window.READY_ERROR', null, { timeout: 180000 });
  const err = await page.evaluate('window.READY_ERROR || null');
  if (err) throw new Error(err);
  fps = await page.evaluate('window.__fps || 60').catch(() => 60);
}
await launch();
const timeline = JSON.parse(fs.readFileSync(path.join(FILM_DIR, 'timeline.json'), 'utf8'));
fps = timeline.fps || 60;

const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(fps), path.resolve(out)], { stdio: ['pipe', 'inherit', 'inherit'] });
const ffDone = new Promise((res) => ff.on('close', res));
ff.stdin.on('error', () => {});

async function shot(f) {
  await page.evaluate((t) => window.seek(t), f / fps);
  await page.evaluate(() => (window.settle ? window.settle() : null));
  return page.screenshot({ type: 'jpeg', quality: 92 });
}
const t0 = Date.now();
for (let f = from; f < to; f++) {
  let buf = null;
  for (let attempt = 0; attempt < 3 && !buf; attempt++) {
    try { buf = await shot(f); }
    catch (e) {
      console.error('frame', f, 'failed:', String(e.message || e).split('\n')[0]);
      if (attempt >= 0) { try { await launch(); } catch (e2) { console.error('relaunch failed', e2.message); } }
    }
  }
  if (!buf) { console.error('giving up on frame', f); process.exit(3); }
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if ((f - from) % 60 === 59) console.error('frame', f + 1, 'of', to, ((Date.now() - t0) / 1000 / (f - from + 1)).toFixed(3), 's/frame');
}
ff.stdin.end();
await ffDone;
console.log('done', to - from, 'frames,', ((Date.now() - t0) / 1000 / (to - from)).toFixed(3), 's/frame ->', out);
try { await browser.close(); } catch (e) {}
process.exit(0);
