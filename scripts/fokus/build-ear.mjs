// Teaches the small model the subjects that he knows. Run it after compile.mjs
// whenever an example in content/fokus/talk has changed (a few minutes):
//   node scripts/fokus/build-ear.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { Model, markOf, short } from '../../src/fokus/model.ts';
import { plain } from '../../src/fokus/hear.ts';

const root = new URL('../../', import.meta.url).pathname;
const bytes = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const share = async (texts) => {
  const model = new Model(bytes(`${root}public/fokus/ear.bin`));
  const out = [];
  for (const t of texts) out.push(await model.mean(t, () => {}));
  return out;
};
if (!isMainThread) {
  parentPort.postMessage(await share(workerData));
  process.exit(0);
}
const { topics, lines } = JSON.parse(readFileSync(`${root}src/fokus/data/talk.json`, 'utf8'));
const old = JSON.parse(readFileSync(`${root}src/fokus/data/lines.json`, 'utf8'));
const DIM = 384;
const known = topics.filter((t) => t.ex.length);
const keys = known.map((t) => t.key);
const texts = [];
const y = [];
for (const [k, t] of known.entries())
  for (const e of new Set(t.ex.map(plain))) {
    texts.push(e);
    y.push(k);
  }
// his own lines, so that he can pick the one that suits what she said
const his = [...new Set([...Object.entries(lines), ...Object.entries(old).filter(([k]) => k.startsWith('chat.'))].flatMap(([, v]) => v))];
const learn = texts.length;
texts.push(...his.map((t) => t.replace(/\{him\}/g, 'your husband').replace(/\{\w+\}/g, '')));
const hands = Math.max(1, cpus().length);
// what was worked out last time is still true
const store = `${tmpdir()}/crimson-ear.json`;
const had = existsSync(store) ? JSON.parse(readFileSync(store, 'utf8')) : {};
const todo = texts.filter((t) => !had[t]);
const part = Math.ceil(todo.length / hands) || 1;
const fresh = (await Promise.all(Array.from({ length: hands }, (_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: todo.slice(i * part, (i + 1) * part) }).once('message', ok).once('error', no))))).flat();
todo.forEach((t, i) => (had[t] = Buffer.from(fresh[i].buffer).toString('base64')));
writeFileSync(store, JSON.stringify(had));
const all = texts.map((t) => new Float32Array(new Uint8Array(Buffer.from(had[t], 'base64')).buffer));
const X = all.slice(0, learn);
const n = X.length;
const K = keys.length;
// one straight line for each subject (softmax regression); a subject with few
// examples counts for a bit more
const count = keys.map((_, k) => y.filter((v) => v === k).length);
let weight = y.map((k) => 1 / Math.sqrt(count[k] + 1));
const avg = weight.reduce((a, b) => a + b, 0) / n;
weight = weight.map((w) => w / avg);
const T = 30;
const W = new Float32Array(K * DIM);
const V = new Float32Array(K * DIM);
const b = new Float32Array(K);
const vb = new Float32Array(K);
for (let step = 0; step < 200; step++) {
  const G = new Float32Array(K * DIM);
  const gb = new Float32Array(K);
  const z = new Float32Array(K);
  for (let i = 0; i < n; i++) {
    const x = X[i];
    let top = -Infinity;
    for (let k = 0; k < K; k++) {
      let s = 0;
      let s2 = 0;
      for (let d = 0, w = k * DIM; d < DIM; d += 2) {
        s += W[w + d] * x[d];
        s2 += W[w + d + 1] * x[d + 1];
      }
      s += s2;
      z[k] = s * T + b[k];
      if (z[k] > top) top = z[k];
    }
    let sum = 0;
    for (let k = 0; k < K; k++) sum += z[k] = Math.exp(z[k] - top);
    for (let k = 0; k < K; k++) {
      const g = ((z[k] / sum - (k === y[i] ? 1 : 0)) * weight[i]) / n;
      if (Math.abs(g) < 1e-7) continue; // too small to matter
      gb[k] += g;
      for (let d = 0, w = k * DIM; d < DIM; d++) G[w + d] += g * x[d];
    }
  }
  for (let j = 0; j < W.length; j++) W[j] -= 0.6 * (V[j] = 0.9 * V[j] + G[j] + 3e-4 * W[j]);
  for (let k = 0; k < K; k++) b[k] -= 0.6 * (vb[k] = 0.9 * vb[k] + gb[k]);
}
const scale = [];
const q = new Int8Array(K * DIM);
for (let k = 0; k < K; k++) {
  const row = W.subarray(k * DIM, (k + 1) * DIM);
  const s = (Math.max(...row.map(Math.abs)) * T) / 127;
  scale.push(s);
  row.forEach((w, d) => (q[k * DIM + d] = Math.round((w * T) / s)));
}
const head = Buffer.from(JSON.stringify({ mark: markOf(known), keys, scale: scale.map((x) => +x.toFixed(6)), b: [...b].map((x) => +x.toFixed(4)), lines: his.map(short) }));
const said = new Int8Array(his.length * DIM);
all.slice(learn).forEach((v, i) => v.forEach((x, d) => (said[i * DIM + d] = Math.round(x * 127))));
const len = Buffer.alloc(4);
len.writeUInt32LE(head.length);
writeFileSync(`${root}public/fokus/ear-head.bin`, Buffer.concat([len, head, Buffer.from(q.buffer), Buffer.from(said.buffer)]));
console.log(`${n} examples, ${K} subjects, ${his.length} lines, ${Math.round((4 + head.length + q.length + said.length) / 1024)} KB`);
