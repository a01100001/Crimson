// node scripts/game/simulate.mjs [rounds] [out.json]   plays every level with
// three kinds of player and says how often each of them wins.
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (isMainThread) {
  const N = Number(process.argv[2] ?? 200);
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'sim-')), 'game.mjs');
  await build({ stdin: { contents: `export * from '${root}/src/game/players';export * from '${root}/src/game/levels';`, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', outfile: out, platform: 'node' });
  const todo = Array.from({ length: 100 }, (_, i) => i + 1);
  const res = [];
  await Promise.all(Array.from({ length: cpus().length }, () => new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { out, N } });
    const next = () => { const n = todo.shift(); if (n) w.postMessage(n); else { w.terminate(); ok(); } };
    w.on('message', (r) => { res[r.n - 1] = r; next(); });
    w.on('error', no);
    next();
  })));
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(res));
  const avg = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;
  for (let r = 0; r < 10; r++) {
    const a = res.slice(r * 10, r * 10 + 10);
    console.log(`room ${r + 1}`.padEnd(8), ['careless', 'ordinary', 'careful'].map((k) => `${k} ${(100 * avg(a, (x) => x[k].win)).toFixed(0)}%`).join('  '), ' ordinary round', avg(a, (x) => x.ordinary.sec).toFixed(0), 's', ' hardest', Math.round(100 * Math.min(...a.map((x) => x.ordinary.win))) + '%');
  }
  console.log('worst for careful:', res.slice().sort((a, b) => a.careful.win - b.careful.win).slice(0, 5).map((x) => `${x.n}: ${Math.round(100 * x.careful.win)}%`).join(', '));
  console.log('stuck boards:', res.reduce((s, x) => s + x.careless.stuck + x.ordinary.stuck + x.careful.stuck, 0), 'rounds played:', N * 300);
} else {
  const { LEVELS, round } = await import(workerData.out);
  parentPort.on('message', (n) => {
    const l = LEVELS[n - 1], r = { n };
    for (const k of ['careless', 'ordinary', 'careful']) {
      let win = 0, moves = 0, stuck = 0;
      for (let i = 0; i < workerData.N; i++) { const x = round(l, k, n * 1000003 + i * 104729 + 17); win += x.won; moves += x.moves; stuck += x.stuck; }
      // finding a move, plus about a second and a half of things falling
      r[k] = { win: win / workerData.N, moves: moves / workerData.N, sec: (moves / workerData.N) * 3.6, stuck };
    }
    parentPort.postMessage(r);
  });
}
