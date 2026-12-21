// node snap.mjs <outdir> [--film DIR] t1 t2 ... | --every N | --cues
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let FILM = 'film';
{ const i = args.indexOf('--film'); if (i >= 0) { FILM = args[i + 1]; args.splice(i, 2); } }
const FILM_DIR = path.resolve(HERE, '..', FILM);
const outdir = args[0];
if (!outdir) { console.error('usage: node snap.mjs <outdir> [--film DIR] t1 t2 ... | --every N | --cues'); process.exit(1); }
fs.mkdirSync(outdir, { recursive: true });
const server = await startServer(0);
const port = server.address().port;
const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--force-color-profile=srgb', '--font-render-hinting=none'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('pageerror', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('console', m.text()); });
await page.goto('http://127.0.0.1:' + port + '/' + FILM.replace(/\\/g, '/') + '/index.html');
await page.waitForFunction('window.READY === true || window.READY_ERROR', null, { timeout: 120000 });
const err = await page.evaluate('window.READY_ERROR || null');
if (err) { console.error(err); process.exit(2); }
const dur = await page.evaluate('window.DURATION');
let times = [];
const rest = args.slice(1);
if (rest[0] === '--cues') {
  const cues = await page.evaluate('window.CUES');
  fs.writeFileSync(path.join(FILM_DIR, 'cues.json'), JSON.stringify(cues, null, 1));
  const by = {}; cues.forEach((c) => { by[c.kind] = (by[c.kind] || 0) + 1; });
  console.log('cues', cues.length, JSON.stringify(by));
} else {
  if (rest[0] === '--every') { const n = parseFloat(rest[1]); for (let t = 0; t < dur; t += n) times.push(t); times.push(dur - 0.02); }
  else times = rest.map(Number);
  for (const t of times) {
    await page.evaluate((x) => window.seek(x), t);
    await page.evaluate(() => (window.settle ? window.settle() : null));
    const name = 't' + t.toFixed(2).padStart(7, '0') + '.png';
    await page.screenshot({ path: path.join(outdir, name) });
  }
  console.log('wrote', times.length, 'stills to', outdir);
}
await browser.close();
server.close();
process.exit(0);
