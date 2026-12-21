// node render_all.mjs [--film DIR] [--workers N] [--port P] : renders the whole film into out/film_noaudio.mp4
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const FILM = opt('--film', 'film');
const FILM_DIR = path.resolve(HERE, '..', FILM);
const workers = parseInt(opt('--workers', '6'), 10);
const port = parseInt(opt('--port', '8765'), 10);
const tl = JSON.parse(fs.readFileSync(path.join(FILM_DIR, 'timeline.json'), 'utf8'));
const total = Math.ceil(tl.duration * tl.fps);
const OUT = path.join(FILM_DIR, 'out'); fs.mkdirSync(OUT, { recursive: true });

const server = spawn(process.execPath, [path.join(HERE, 'serve.mjs'), String(port)], { stdio: ['ignore', 'inherit', 'inherit'] });
await new Promise((r) => setTimeout(r, 800));

const per = Math.ceil(total / workers);
const jobs = [];
for (let i = 0; i < workers; i++) {
  const a = i * per, b = Math.min(total, a + per);
  if (b <= a) continue;
  jobs.push({ a, b, file: path.join(OUT, 'chunk_' + String(i).padStart(2, '0') + '.mp4') });
}
function run(j) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(HERE, 'render.mjs'), '--from', String(j.a), '--to', String(j.b), '--out', j.file, '--port', String(port), '--film', FILM], { stdio: ['ignore', 'inherit', 'inherit'] });
    p.on('close', (code) => resolve(code));
  });
}
const codes = await Promise.all(jobs.map(run));
server.kill();
if (codes.some((c) => c !== 0)) { console.error('a chunk failed', codes); process.exit(1); }
const listFile = path.join(OUT, 'chunks.txt');
fs.writeFileSync(listFile, jobs.map((j) => "file '" + j.file.replace(/\\/g, '/').replace(/'/g, "'\\''") + "'").join('\n') + '\n');
const final = path.join(OUT, 'film_noaudio.mp4');
await new Promise((resolve, reject) => {
  const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', final], { stdio: ['ignore', 'inherit', 'inherit'] });
  p.on('close', (c) => (c === 0 ? resolve() : reject(new Error('concat failed ' + c))));
});
console.log('wrote', final, total, 'frames');
process.exit(0);
