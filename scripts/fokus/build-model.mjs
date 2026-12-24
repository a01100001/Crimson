// Builds Foküs from scratch: every shape below is a signed distance function
// written by hand, meshed with surface nets, and packed into one small binary
// (public/fokus/fokus.bin). No imported models, no downloaded assets.
//   node scripts/fokus/build-model.mjs [cell]
import { writeFileSync, mkdirSync } from 'node:fs';
import { len, mix, clamp, smooth, smin, smax, ell, cone, mir, flip, B, head, earAt, body, stub, arm, leg } from './shape.mjs';

const CELL = Number(process.argv[2] ?? 0.034);

// ---------------------------------------------------------------- parts
// tone: 0 white .. 1 black, fur: length, comb: direction the pile leans
const nose = [0, 1.31, 0.735];
const noise = (p) => Math.sin(p[0] * 31.7 + p[1] * 17.3) * Math.sin(p[1] * 27.1 - p[2] * 23.9) * Math.sin(p[2] * 29.3 + p[0] * 13.7);
const parts = [
  {
    f: body, box: [[-0.6, 0.0, -0.6], [0.6, 1.3, 0.62]],
    w: (p) => [B.hips, B.chest, smooth(0.42, 0.86, p[1])],
    fur: (p) => 0.05 + 0.035 * smooth(0.1, 0.28, p[2]) * smooth(0.66, 0.84, p[1]) * smooth(0.24, 0.1, Math.abs(p[0])),
    comb: (p) => [p[0] * 0.5, -1, 0.15 * Math.sign(p[2])],
  },
  {
    f: head, box: [[-0.85, 0.82, -0.6], [0.85, 2.25, 0.9]],
    w: () => [B.head, B.head, 0],
    fur: (p) => {
      const near = len(p[0] - nose[0], p[1] - nose[1], p[2] - nose[2]);
      const eye = Math.min(len(p[0] - 0.205, p[1] - 1.455, p[2] - 0.4), len(p[0] + 0.205, p[1] - 1.455, p[2] - 0.4));
      return mix(0.012, 0.05, smooth(0.08, 0.5, near)) * mix(0.15, 1, smooth(0.11, 0.23, eye)) + 0.02 * smooth(0.36, 0.55, Math.abs(p[0]));
    },
    comb: (p) => {
      const back = smooth(0.75, 0.1, p[2]);
      return [p[0] * 1.8, p[1] > 1.8 ? 0.7 : -0.35 + (p[1] - 1.35) * 0.9, -0.9 * back];
    },
  },
  ...[1, -1].map((s) => ({
    f: (p) => earAt(s > 0 ? p : flip(p)), box: s > 0 ? [[0.02, 1.42, -0.34], [0.64, 2.48, 0.16]] : [[-0.64, 1.42, -0.34], [-0.02, 2.48, 0.16]], cell: 0.8,
    w: (p) => [B.head, s > 0 ? B.earL : B.earR, smooth(1.68, 1.86, p[1])],
    fur: (p) => 0.032,
    inner: (p, n) => smooth(0.25, 0.75, n[2]) * smooth(1.68, 1.8, p[1]) * smooth(0.13, 0.06, Math.abs(Math.abs(p[0]) - mix(0.32, 0.46, clamp((p[1] - 1.77) / 0.48)))),
    comb: (p) => [0.3 * s, 1, -0.2],
  })),
  {
    f: (p) => arm(flip(p)), box: [[-0.74, 0.28, -0.18], [-0.1, 1.12, 0.46]], cell: 0.85,
    w: (p) => [B.armU, B.armL, smooth(0.8, 0.63, p[1])],
    fur: (p) => mix(0.024, 0.045, smooth(0.52, 0.68, p[1])),
    tone: (p) => smooth(0.665, 0.625, p[1] + 0.02 * noise(p) + 0.12 * (Math.abs(p[0]) - 0.48)),
    comb: () => [-0.4, -1, 0.35],
  },
  ...[1, -1].map((s) => ({
    f: (p) => leg(s > 0 ? p : flip(p)), box: s > 0 ? [[-0.02, -0.06, -0.24], [0.5, 0.62, 0.46]] : [[-0.5, -0.06, -0.24], [0.02, 0.62, 0.46]], cell: 0.85,
    w: (p) => [s > 0 ? B.legL : B.legR, s > 0 ? B.footL : B.footR, smooth(0.26, 0.14, p[1])],
    fur: (p) => mix(0.02, 0.045, smooth(0.2, 0.34, p[1])) * smooth(0.0, 0.07, p[1]),
    tone: (p) => smooth(0.262, 0.222, p[1] + 0.02 * noise(p) + 0.1 * (p[2] < 0 ? -p[2] : 0)),
    comb: () => [0.1 * s, -1, 0.3],
  })),
  {
    f: stub, box: [[-0.22, 0.2, -0.72], [0.22, 0.72, -0.16]], cell: 0.75,
    w: () => [B.hips, B.stub, 1],
    fur: (p) => 0.04 * smooth(0.02, -0.08, (p[1] - 0.505) * 0.34 + (p[2] + 0.55) * -0.94),
    comb: () => [0, 0.2, -1],
  },
];

// ---------------------------------------------------------------- mesher
function grad(f, p, e = 0.004) {
  const g = [
    f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]),
    f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]),
    f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e]),
  ];
  const l = len(...g) || 1;
  return g.map((v) => v / l);
}
function surfaceNets(f, [lo, hi], cell) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const v = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) v[at(i, j, k)] = f([lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell]);
  const idx = new Int32Array(v.length).fill(-1), pos = [], quads = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let mask = 0; const c = [];
    for (let q = 0; q < 8; q++) { const d = v[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; c.push(d); if (d < 0) mask |= 1 << q; }
    if (mask === 0 || mask === 255) continue;
    let s = [0, 0, 0], cnt = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      if (a & bit) continue; const b = a | bit;
      if ((c[a] < 0) === (c[b] < 0)) continue;
      const t = c[a] / (c[a] - c[b]);
      s[0] += (a & 1) + (bit === 1 ? t : 0); s[1] += ((a >> 1) & 1) + (bit === 2 ? t : 0); s[2] += (a >> 2) + (bit === 4 ? t : 0); cnt++;
    }
    let p = [lo[0] + (i + s[0] / cnt) * cell, lo[1] + (j + s[1] / cnt) * cell, lo[2] + (k + s[2] / cnt) * cell];
    for (let it = 0; it < 3; it++) { const d = f(p), g = grad(f, p); p = p.map((x, a) => x - g[a] * clamp(d, -cell / 2, cell / 2) * 0.9); }
    idx[at(i, j, k)] = pos.length; pos.push(p);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const s0 = v[at(i, j, k)] < 0;
    const e = [[[i + 1, j, k], [0, 1, 0], [0, 0, 1]], [[i, j + 1, k], [0, 0, 1], [1, 0, 0]], [[i, j, k + 1], [1, 0, 0], [0, 1, 0]]];
    for (const [b, u, w] of e) {
      if (s0 === v[at(...b)] < 0) continue;
      const q = [at(i, j, k), at(i - u[0], j - u[1], k - u[2]), at(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2]), at(i - w[0], j - w[1], k - w[2])].map((x) => idx[x]);
      if (q.some((x) => x < 0)) continue;
      quads.push(s0 ? q : q.reverse());
    }
  }
  return { pos, quads };
}

const all = (p) => Math.min(head(p), body(p), leg(mir(p)), arm(flip(p)), stub(p));
const out = { pos: [], nor: [], comb: [], tone: [], skin: [], idx: [] };
for (const part of parts) {
  const { pos, quads } = surfaceNets(part.f, part.box, CELL * (part.cell ?? 1));
  const base = out.pos.length;
  for (const p of pos) {
    const n = grad(part.f, p);
    // ambient occlusion: mostly the part itself, a little from its neighbours
    let ao = 0, w = 0;
    for (const h of [0.03, 0.07, 0.14, 0.24]) {
      const q = p.map((x, a) => x + n[a] * h);
      const k = 1 / (1 + h * 8);
      ao += k * clamp(mix(part.f(q), Math.min(part.f(q), all(q)), 0.6) / h); w += k;
    }
    let c = part.comb(p);
    const dn = c[0] * n[0] + c[1] * n[1] + c[2] * n[2];
    c = c.map((x, a) => x - n[a] * dn); const cl = len(...c) || 1; c = c.map((x) => x / Math.max(cl, 0.35));
    const [b0, b1, bw] = part.w(p);
    out.pos.push(p); out.nor.push(n); out.comb.push(c);
    out.tone.push([part.tone?.(p) ?? 0, clamp(ao / w), clamp(part.fur(p) / 0.1), part.inner?.(p, n) ?? 0]);
    out.skin.push([b0, b1, bw]);
  }
  for (const q of quads) {
    // split along the shorter diagonal
    const d = (a, b) => len(...pos[a].map((x, i) => x - pos[b][i]));
    const t = d(q[0], q[2]) <= d(q[1], q[3]) ? [0, 1, 2, 0, 2, 3] : [0, 1, 3, 1, 2, 3];
    for (const i of t) out.idx.push(base + q[i]);
  }
}

// ---------------------------------------------------------------- pack
// u32 magic, u32 nVerts, u32 nIdx, u32 0 | i16 pos xyz + u8 b0 b1 | i8 nor xyz, u8 weight | i8 comb xyz, 0 | u8 tone ao len inner | u16 idx
const nv = out.pos.length, ni = out.idx.length;
if (nv > 65535) throw new Error('too many vertices for u16 indices');
const buf = Buffer.alloc(16 + nv * 20 + ni * 2);
buf.writeUInt32LE(0x464f4b31, 0); buf.writeUInt32LE(nv, 4); buf.writeUInt32LE(ni, 8);
const i8 = (x) => Math.round(clamp(x, -1, 1) * 127), u8 = (x) => Math.round(clamp(x) * 255);
for (let i = 0; i < nv; i++) {
  const o = 16 + i * 8, o2 = 16 + nv * 8 + i * 4, o3 = 16 + nv * 12 + i * 4, o4 = 16 + nv * 16 + i * 4;
  out.pos[i].forEach((x, a) => buf.writeInt16LE(Math.round(x * 10000), o + a * 2));
  buf[o + 6] = out.skin[i][0]; buf[o + 7] = out.skin[i][1];
  out.nor[i].forEach((x, a) => buf.writeInt8(i8(x), o2 + a)); buf[o2 + 3] = u8(out.skin[i][2]);
  out.comb[i].forEach((x, a) => buf.writeInt8(i8(x), o3 + a));
  out.tone[i].forEach((x, a) => (buf[o4 + a] = u8(x)));
}
out.idx.forEach((x, i) => buf.writeUInt16LE(x, 16 + nv * 20 + i * 2));
mkdirSync(new URL('../../public/fokus/', import.meta.url), { recursive: true });
writeFileSync(new URL('../../public/fokus/fokus.bin', import.meta.url), buf);
console.log(`fokus.bin: ${nv} vertices, ${ni / 3} triangles, ${(buf.length / 1024).toFixed(0)} KB`);

// ---------------------------------------------------------------- anchors
// Places on the surface for the things that are sewn, glued or stuck on.
const rayZ = (f, x, y, z0 = 1, dir = -1) => { let z = z0; for (let i = 0; i < 80; i++) { const d = f([x, y, z]); if (Math.abs(d) < 0.0005) break; z += dir * d * 0.8; } return [x, y, z]; };
const snap = (f, p) => { for (let i = 0; i < 12; i++) { const d = f(p), g = grad(f, p); p = p.map((x, a) => x - g[a] * d * 0.9); } return p; };
const r4 = (p) => p.map((x) => Math.round(x * 1e4) / 1e4);
const withN = (f, p) => ({ p: r4(p), n: r4(grad(f, p)) });
const line = (pts, n = 14) => { // Catmull-Rom through 2D points, dropped onto the muzzle
  const o = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), u = t - k;
    const g = (j) => pts[clamp(j, 0, pts.length - 1)];
    const c = [0, 1].map((a) => 0.5 * (2 * g(k)[a] + (g(k + 1)[a] - g(k - 1)[a]) * u + (2 * g(k - 1)[a] - 5 * g(k)[a] + 4 * g(k + 1)[a] - g(k + 2)[a]) * u * u + (3 * g(k)[a] - g(k - 1)[a] - 3 * g(k + 1)[a] + g(k + 2)[a]) * u ** 3));
    o.push(r4(rayZ(head, c[0], c[1])));
  }
  return o;
};
const anchors = {
  mouth: [
    line([[0, 1.275], [0, 1.235], [0, 1.212]], 5),
    line([[0, 1.212], [-0.03, 1.193], [-0.066, 1.2], [-0.085, 1.222]], 10), // his flat side
    line([[0, 1.212], [0.035, 1.19], [0.08, 1.205], [0.112, 1.25]], 12), // the smirk
  ],
  mouthOpen: withN(head, rayZ(head, 0, 1.19)),
  nose: withN(head, rayZ(head, 0, 1.305)),
  whiskers: [-1, 1].flatMap((s) => [[0.075, 1.27], [0.088, 1.243], [0.075, 1.218]].map(([x, y]) => withN(head, snap(head, [s * (x + 0.03), y, 0.63])))),
  brow: [-1, 1].map((s) => withN(head, rayZ(head, s * 0.2, 1.62))),
  toes: [1, -1].flatMap((s) => [0.205, 0.285].map((x) => [0.17, 0.13, 0.09, 0.05].map((y) => r4(rayZ((p) => leg(mir(p)), s * x, y))))),
  shoulder: Array.from({ length: 12 }, (_, i) => { // ring where the real arm used to start
    const a = (i / 12) * Math.PI * 2, ax = [0.62, -0.77, 0.15], u = [0.78, 0.62, 0], v = [-0.09, 0.12, 0.98];
    const c = [0.31, 0.9, 0.01];
    return withN(body, snap(body, c.map((x, k) => x + ax[k] * 0.02 + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * 0.14)));
  }),
};
writeFileSync(new URL('../../src/fokus/stage/anchors.json', import.meta.url), JSON.stringify(anchors));
