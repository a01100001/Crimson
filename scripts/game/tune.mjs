// node scripts/game/tune.mjs [rounds]   finds the number of moves (or seconds)
// for each level at which an ordinary player wins as often as planned, and
// writes src/game/tuned.json. Ends with a line for every level it is unhappy about.
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** how often an ordinary player should win at the first go */
export function target(n) {
  const base = 0.95 - 0.37 * ((n - 1) / 99);
  if (n === 100) return 0.45;
  if (n <= 5) return 0.97;
  if (n % 10 === 0) return base - 0.13;
  if (n % 10 === 5) return base - 0.07;
  if (n % 10 === 1) return Math.min(0.96, base + 0.08);
  return base;
}

if (isMainThread) {
  const N = Number(process.argv[2] ?? 300);
  const dir = mkdtempSync(path.join(tmpdir(), 'tune-'));
  const out = path.join(dir, 'game.mjs');
  await build({ stdin: { contents: `export * from '${root}/src/game/players';export * from '${root}/src/game/levels';`, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', outfile: out, platform: 'node' });
  const todo = Array.from({ length: 100 }, (_, i) => i + 1);
  const res = [];
  await Promise.all(Array.from({ length: Math.max(1, cpus().length) }, () => new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { out, N } });
    const next = () => { const n = todo.shift(); if (n) w.postMessage(n); else { w.terminate(); ok(); } };
    w.on('message', (r) => { res[r.n - 1] = r; next(); });
    w.on('error', no);
    next();
  })));
  writeFileSync(path.join(root, 'src/game/tuned.json'), JSON.stringify(res.map((r) => r.give)) + '\n');
  for (const r of res) console.log(String(r.n).padStart(3), r.rush ? 'sec ' : 'move', String(r.give).padStart(3), 'aim', r.aim.toFixed(2), 'got', r.p.toFixed(2), Math.abs(r.p - r.aim) > 0.09 ? '  <-- off' : '');
} else {
  const { LEVELS, round } = await import(workerData.out);
  parentPort.on('message', (n) => {
    const l = LEVELS[n - 1];
    const rush = !!l.seconds;
    const aim = target(n);
    const p = (give, N) => { let w = 0; const lv = { ...l, ...(rush ? { seconds: give } : { moves: give }) }; for (let i = 0; i < N; i++) if (round(lv, 'ordinary', n * 100003 + i * 7919 + give).won) w++; return w / N; };
    let lo = rush ? 25 : 6, hi = rush ? 90 : 34;
    while (hi - lo > (rush ? 5 : 1)) { const mid = rush ? Math.round((lo + hi) / 10) * 5 : (lo + hi) >> 1; if (mid === lo || mid === hi) break; if (p(mid, workerData.N) < aim) lo = mid; else hi = mid; }
    const a = p(lo, workerData.N), b = p(hi, workerData.N);
    const give = Math.abs(a - aim) < Math.abs(b - aim) ? lo : hi;
    parentPort.postMessage({ n, rush, give, aim, p: give === lo ? a : b });
  });
}
