import * as THREE from 'three';
import { letters } from './letters';
import { CAPS, LATHE, RBOX, SPH, TOR, TUBE, box, cyl, geo, glow, group, paint, put, rnd, sph, type G, type V } from './paint';

// Evidence, and the things that people leave behind.

const DARK = '#3d3743';
/** a hair that somebody has had a go at: kinked, and frayed at the end */
const stub = (g: G, at: V, len: number, r = 0) => {
  const q = group(g, at, [0, 0, r], len);
  put(q, TUBE('stubhair', [[-0.5, 0, 0], [-0.2, 0.05, 0], [0.1, 0.03, 0], [0.3, 0.09, 0], [0.48, 0.0, 0]], 0.021), paint(DARK, 'plain'));
  for (const a of [0.55, 0, -0.6]) put(q, CAPS(0.009, 0.1), paint(DARK, 'plain'), [0.52, a * 0.05, 0], 1, [0, 0, Math.PI / 2 + a]);
};
const feather = (g: G, at: V, s: number, r: V) => { const q = group(g, at, r, s); put(q, SPH(), paint('#ffffff', 'fuzz'), [0, 0, 0], [0.055, 0.15, 0.012]); put(q, CAPS(0.006, 0.26), paint('#e6ddd0', 'plain'), [0, -0.05, 0.01]); return q; };
/** a bed from above: everybody in it is standing up, and nobody will know */
function bed(g: G, sheet: string, quilt: string, dots: string, pillow: string) {
  box(g, sheet, [0, 1.5, -0.62], [9, 7, 0.1], undefined, 'cloth', 0.02);
  const p = group(g, [0.05, 1.42, -0.5]);
  const m = paint(pillow, 'cloth');
  put(p, geo('bigpillow', () => { const q = new THREE.SphereGeometry(1, 40, 28); const a = q.attributes.position; for (let i = 0; i < a.count; i++) { const f = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55; a.setXYZ(i, f(a.getX(i)), f(a.getY(i)), a.getZ(i)); } q.computeVertexNormals(); return q; }), m, [0, 0, 0], [1.42, 0.7, 0.2]);
  for (const [x, y, r] of [[-1.1, 0.42, 0.7], [1.12, 0.4, -0.7], [-1.15, -0.4, -0.6], [1.12, -0.42, 0.6]]) put(p, CAPS(0.02, 0.3), paint(sheet, 'cloth'), [x, y, 0.13], 1, [0, 0, r]);
  // the quilt, with the edge turned down
  const q = group(g, [0, 0.12, 0.62], [-0.1, 0, 0]);
  put(q, geo('quiltface', () => { const s = new THREE.PlaneGeometry(9, 3.6, 90, 36); const a = s.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setZ(i, 0.05 * Math.abs(Math.sin(x * 3.3)) * Math.abs(Math.sin(y * 3.3)) + 0.22 * Math.exp(-(((x + 0.35) / 0.6) ** 2)) + 0.22 * Math.exp(-(((x - 0.5) / 0.5) ** 2))); } s.computeVertexNormals(); return s; }), paint(quilt, 'cloth'), [0, -1.45, 0]);
  put(q, geo('quiltfold', () => { const s = new THREE.CapsuleGeometry(0.09, 9, 6, 16, 60); s.rotateZ(Math.PI / 2); const a = s.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setZ(i, a.getZ(i) + 0.22 * Math.exp(-(((x + 0.35) / 0.6) ** 2)) + 0.22 * Math.exp(-(((x - 0.5) / 0.5) ** 2))); } s.computeVertexNormals(); return s; }), paint('#fffaf1', 'cloth'), [0, 0.34, 0.02], [1, 1.25, 1]);
  for (let i = 0; i < 40; i++) { const x = -3.8 + (i % 10) * 0.86 + (Math.floor(i / 10) % 2) * 0.43, y = 0.06 - Math.floor(i / 10) * 0.4; sph(q, dots, [x, y, 0.045 + 0.22 * Math.exp(-(((x + 0.35) / 0.6) ** 2)) + 0.22 * Math.exp(-(((x - 0.5) / 0.5) ** 2))], [0.05, 0.05, 0.02], undefined, 'cloth'); }
}

export const LATE: Record<string, (g: G) => void> = {
  bednight: (g) => { bed(g, '#7f8bb8', '#4a4f8a', '#ffe08a', '#aab3d8'); },
  bedday: (g) => { bed(g, '#f3dcc4', '#d9707a', '#fff1dc', '#fff8ec'); },
  /** one hair, from here to there */
  longhair: (g) => { put(g, TUBE('longhair', [[-0.3, 0.02, 0], [-0.1, -0.035, 0.05], [0.12, -0.03, 0.06], [0.3, 0.02, 0.03]], 0.0085, 30), paint(DARK, 'plain')); },
  /** what's left, on a cushion, with a ruler */
  chewed: (g) => {
    box(g, '#7a5638', [0, 0.3, 0], [1.25, 0.6, 0.7], undefined, 'wood', 0.03);
    put(g, RBOX(1.05, 0.2, 0.6, 0.09), paint('#7d2f3f', 'cloth'), [0, 0.69, 0.02]);
    for (const x of [-0.5, 0.5]) for (const z of [-0.26, 0.3]) sph(g, '#d9b04a', [x, 0.69, z], 0.045, undefined, 'cloth');
    const q = group(g, [0, 0.83, 0.16], [-0.75, 0, 0]);
    stub(q, [-0.16, 0.1, 0.03], 0.62, 0.18); stub(q, [0.1, -0.06, 0.03], 0.5, -0.12);
    box(q, '#e8cf8a', [0, -0.24, 0.02], [0.9, 0.11, 0.02], [0, 0, 0.03], 'wood', 0.005);
    for (let k = 0; k < 15; k++) box(q, '#4a3326', [-0.4 + k * 0.057, -0.212 + (k * 0.057 - 0.4) * 0.03, 0.034], [0.008, k % 5 ? 0.03 : 0.055, 0.004], undefined, 'plain', 0.001);
    // and a glass that makes everything look guilty
    const m = group(g, [0.55, 1.12, 0.28], [-0.1, -0.25, -0.5]);
    put(m, TOR(0.1), paint('#d9b04a', 'metal', 0.25), [0, 0, 0], [0.2, 0.2, 0.25]);
    put(m, SPH(), new THREE.MeshPhysicalMaterial({ color: '#dff2ff', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }), [0, 0, 0], [0.19, 0.19, 0.03]);
    cyl(m, '#5d3b28', [0, -0.37, 0], [0.032, 0.34, 0.032], undefined, 'wood');
  },
  /** it told us everything */
  pillowburst: (g) => {
    const p = group(g, [0, 0.42, 0], [-0.12, 0.2, 0.12]);
    put(p, RBOX(1.05, 0.72, 0.34, 0.16), paint('#f3e8f4', 'cloth'));
    for (const x of [-0.53, 0.53]) for (const y of [-0.35, 0.35]) put(p, SPH(), paint('#f3e8f4', 'cloth'), [x, y, 0], [0.09, 0.09, 0.05], [0, 0, Math.sign(x * y) * 0.8]);
    put(p, SPH(), paint('#a88fae', 'cloth'), [0.08, 0.14, 0.155], [0.27, 0.085, 0.04], [0, 0, 0.5]);
    for (let k = 0; k < 9; k++) feather(p, [-0.1 + 0.045 * k, 0.05 + 0.028 * k + 0.05 * rnd(k, 1), 0.22], 0.7 + 0.3 * rnd(k, 2), [0, 0, rnd(k, 3) * 3]);
    // a face, if you've been awake for long enough
    for (const x of [-0.32, -0.12]) sph(p, '#5a4660', [x, -0.02, 0.172], [0.028, 0.04, 0.012]);
    put(p, TUBE('sorrypillow', [[-0.07, 0, 0], [0, 0.03, 0.006], [0.07, 0, 0]], 0.009), paint('#5a4660'), [-0.22, -0.16, 0.172]);
    for (let k = 0; k < 26; k++) { const f = feather(g, [-1.5 + 3.0 * rnd(k, 4), 0.3 + 3.0 * rnd(k, 5), -0.5 + 1.2 * rnd(k, 6)], 0.6 + 0.4 * rnd(k, 7), [rnd(k, 8) * 2, rnd(k, 9) * 3, rnd(k, 10) * 6]); f.name = 'flake'; }
    for (let k = 0; k < 26; k++) feather(g, [-1.4 + 2.8 * rnd(k, 14), 0.02, -0.4 + 1.1 * rnd(k, 16)], 0.7, [1.5, 0, rnd(k, 10) * 6]);
  },
  /** it's suddenly all over the furniture */
  monday: (g) => {
    const page = (at: V, r: V, s: number) => { const q = group(g, at, r, s); box(q, '#fffaf0', [0, 0, 0], [0.62, 0.72, 0.02], undefined, 'plain', 0.006); box(q, '#a8323c', [0, 0.27, 0.006], [0.62, 0.18, 0.02], undefined, 'plain', 0.006); letters(q, 'MON', [0, -0.07, 0.014], 0.031, '#2b2630'); return q; };
    const main = page([0, 1.0, 0], [-0.08, 0, 0.03], 1.45);
    for (const x of [-0.2, 0.2]) put(main, TOR(0.2), paint('#cfd5dd', 'metal', 0.2), [x, 0.37, 0], [0.04, 0.06, 0.05]);
    // it looks pleased with itself
    for (const x of [-0.12, 0.12]) { sph(main, '#fffaf0', [x, 0.27, 0.025], [0.045, 0.04, 0.012]); sph(main, '#17131a', [x + 0.012, 0.262, 0.036], [0.018, 0.024, 0.008]); put(main, CAPS(0.009, 0.08), paint('#17131a'), [x, 0.325, 0.03], 1, [0, 0, Math.PI / 2 + Math.sign(x) * 0.35]); }
    for (const [x, y, z, r, s] of [[-0.95, 0.3, 0.3, 0.4, 0.62], [0.95, 0.27, 0.35, -0.3, 0.6], [0.85, 1.75, -0.6, -0.5, 0.7], [-0.8, 1.9, -0.7, 0.35, 0.62], [1.75, 1.2, -0.8, 0.25, 0.7]]) page([x, y, z], [-0.1, 0, r], s);
  },
  /** it has an attitude */
  onespoon: (g) => { const q = group(g, [0, 0.1, 0], [0.05, 0.2, 0.09]); put(q, SPH(), paint('#cfd5dd', 'metal', 0.18), [0, 1.0, 0], [0.17, 0.24, 0.05]); put(q, SPH(), paint('#9aa2ad', 'metal', 0.25), [0, 1.0, 0.025], [0.135, 0.2, 0.035]); put(q, CAPS(0.032, 0.75), paint('#cfd5dd', 'metal', 0.18), [0, 0.42, 0]); },
  /** a door from the side: one of them is here, and the other one is there */
  doorside: (g0) => {
    const g = group(g0, [0, 0, 0], [0, -0.3, 0]);
    for (const z of [-0.75, 0.42]) box(g, '#6b4c38', [0, 1.2, z], [0.34, 2.4, 0.14], undefined, 'wood', 0.03);
    box(g, '#6b4c38', [0, 2.42, -0.17], [0.4, 0.16, 1.4], undefined, 'wood', 0.03);
    box(g, '#3f7a74', [0, 1.16, -0.17], [0.13, 2.3, 1.06], undefined, 'wood', 0.02);
    box(g, '#8a6238', [0, 0.03, -0.17], [0.5, 0.06, 1.3], undefined, 'wood', 0.02);
    for (const k of [1, -1]) { cyl(g, '#d9b04a', [k * 0.12, 1.05, 0.28], [0.022, 0.14, 0.022], [0, 0, Math.PI / 2], 'metal'); sph(g, '#d9b04a', [k * 0.21, 1.05, 0.28], 0.065, undefined, 'metal'); }
  },
  /** the part of a tail that the door has got */
  tailroot: (g) => {
    const m = put(g, geo('tailroot', () => {
      const n = 25, r = 19, q = new THREE.InstancedBufferGeometry(), pos: number[] = [], nor: number[] = [], comb: number[] = [], tone: number[] = [], idx: number[] = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const u = i / (n - 1), a = (j / (r - 1)) * Math.PI * 2, w = 0.085 + 0.045 * Math.abs(u - 0.5) * 2; pos.push(-0.5 + u, 0.1 * (u - 0.5) ** 2 * 4 + Math.sin(a) * w, Math.cos(a) * w); nor.push(0, Math.sin(a), Math.cos(a)); comb.push(1, 0, 0); tone.push(0, 0.8, 0.45, 0); if (i < n - 1 && j < r - 1) { const k = i * r + j; idx.push(k, k + r, k + 1, k + 1, k + r, k + r + 1); } }
      q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('comb', new THREE.Float32BufferAttribute(comb, 3)); q.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 4)); q.setIndex(idx);
      q.setAttribute('shell', new THREE.InstancedBufferAttribute(new Float32Array([0.97, 0.8, 0.65, 0.5, 0.34, 0.17, 0]), 1)); q.instanceCount = 7; return q;
    }), paint('#fbfaff', 'fuzz'));
    m.userData.coat = true; m.frustumCulled = false;
  },
  /** the good brush */
  goodbrush: (g) => { const q = group(g, [0, 0.12, 0], [0, 0.3, 0.12]); put(q, CAPS(0.1, 0.3), paint('#a8323c', 'glaze', 0.2), [-0.12, 0, 0], [1, 1, 0.55], [0, 0, Math.PI / 2]); put(q, CAPS(0.035, 0.36), paint('#a8323c', 'glaze', 0.2), [0.33, 0, 0], 1, [0, 0, Math.PI / 2]); for (let k = 0; k < 24; k++) cyl(q, '#fff1dc', [-0.32 + (k % 8) * 0.057, 0.09, -0.04 + Math.floor(k / 8) * 0.04], [0.009, 0.1, 0.009]); },
  /** nobody's in, and it isn't locked */
  tailjar: (g) => {
    const o = put(g, LATHE('tailglass', [[0, 0.02], [0.33, 0.02], [0.4, 0.07], [0.42, 0.18], [0.42, 0.72], [0.39, 0.84], [0.31, 0.92], [0.31, 1.0]], 40), new THREE.MeshPhysicalMaterial({ color: '#e4f4fa', transparent: true, opacity: 0.24, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
    o.renderOrder = 4; o.castShadow = false;
    put(g, LATHE('tailglassfloor', [[0, 0.02], [0.33, 0.02], [0.4, 0.07], [0.37, 0.085], [0, 0.06]], 40), paint('#bfdbe4', 'glaze', 0.1));
    put(g, TOR(0.06), paint('#cfe6ea', 'glaze', 0.1), [0, 1.0, 0], [0.31, 0.31, 0.4], [Math.PI / 2, 0, 0]);
    for (const x of [-0.3, 0.27]) put(g, CAPS(0.013, 0.42), glow('#ffffff', 0.5), [x, 0.46, 0.3], 1, [0, 0, 0.02]).renderOrder = 5;
    const l = group(g, [0, 0.42, 0.415], [0, 0, -0.03]);
    put(l, RBOX(0.56, 0.26, 0.012, 0.005), paint('#fff6e0', 'plain')); letters(l, 'TAIL', [0, 0, 0.01], 0.021, '#a8323c');
    // the lid's next to it. It always is
    const c = group(g, [0.56, 0.05, 0.3], [0.1, 0, 0]);
    cyl(c, '#d9b04a', [0, 0, 0], [0.34, 0.09, 0.34], undefined, 'metal'); cyl(c, '#e8c566', [0, 0.05, 0], [0.29, 0.025, 0.29], undefined, 'metal');
    // a cushion, in case it's tired
    put(g, RBOX(0.5, 0.12, 0.4, 0.055), paint('#d9707a', 'cloth'), [0, 0.13, 0]);
  },
};
export const LATE_WIDTH: Record<string, number> = { bednight: 0.2, bedday: 0.2, longhair: 0.2, chewed: 0.8, pillowburst: 0.9, monday: 1.75, onespoon: 0.3, doorside: 0.6, tailroot: 0.4, goodbrush: 0.4, tailjar: 0.7 };
