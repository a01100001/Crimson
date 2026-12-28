import * as THREE from 'three';
import { DRAPE, HALF, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, sph, type G, type V } from './paint';
import { letters } from './letters';
import { RED } from './left-sock';
import { vacuumDisc } from './props-days';

// Evidence, most of it overlooked.

const steam = (g: G, at: V, n = 7, s = 1) => { for (let k = 0; k < n; k++) put(g, SPH(), glow('#ffffff', 0.26 - k * 0.026), [at[0] + 0.05 * Math.sin(k * 1.9) * s, at[1] + k * 0.09 * s, at[2]], (0.05 + k * 0.02) * s); };
/** a hand that has been up for three days */
export function handUp(g: G) {
  vacuumDisc(group(g, [0, 0.1, 0]));
  cyl(g, '#8f939c', [0.12, 0.42, -0.05], [0.028, 0.5, 0.028], [0, 0, -0.08], 'metal');
  sph(g, '#3a3d47', [0.14, 0.68, -0.05], 0.045, undefined, 'metal');
  cyl(g, '#8f939c', [0.13, 0.86, -0.05], [0.024, 0.34, 0.024], [0, 0, 0.06], 'metal');
  const h = group(g, [0.12, 1.06, -0.05]);
  sph(h, '#fbf8f0', [0, 0, 0], [0.085, 0.095, 0.05], undefined, 'cloth');
  for (let k = 0; k < 4; k++) put(h, SPH(), paint('#fbf8f0', 'cloth'), [(k - 1.5) * 0.045, 0.12 - 0.012 * Math.abs(k - 1.5), 0], [0.021, 0.075, 0.022], [0, 0, -(k - 1.5) * 0.12]);
  put(h, SPH(), paint('#fbf8f0', 'cloth'), [-0.1, 0.02, 0.01], [0.055, 0.022, 0.022], [0, 0, -0.5]);
}
/** one boot. It's a left one */
export function boot(g: G, at: V = [0, 0, 0], r: V = [0, 0, 0], s = 1) {
  const q = group(g, at, r, s), c = '#8a4a2e';
  put(q, LATHE('bootleg', [[0.15, 0.12], [0.145, 0.4], [0.165, 0.62], [0.15, 0.63], [0.13, 0.55]], 28), paint(c, 'fuzz', 0.55));
  put(q, SPH(), paint(c, 'fuzz', 0.55), [0, 0.12, 0.13], [0.14, 0.11, 0.25]);
  put(q, SPH(), paint('#a8603c', 'fuzz', 0.5), [0, 0.12, 0.28], [0.12, 0.09, 0.12]);
  box(q, '#2b1c16', [0, 0.02, 0.11], [0.27, 0.045, 0.52], undefined, 'plain', 0.02);
  box(q, '#2b1c16', [0, 0.05, -0.09], [0.24, 0.09, 0.14], undefined, 'plain', 0.02);
  put(q, TOR(0.14), paint('#6b3420', 'fuzz'), [0, 0.6, 0], [0.16, 0.16, 0.16], [Math.PI / 2, 0, 0]);
  sph(q, '#d9b04a', [0.15, 0.36, 0.02], 0.028, undefined, 'metal');
}
const curtain = (g: G, open: boolean) => {
  cyl(g, '#d9b04a', [0, 2.5, 0], [0.035, 2.7, 0.035], [0, 0, Math.PI / 2], 'metal');
  for (const s of [1, -1]) sph(g, '#d9b04a', [s * 1.38, 2.5, 0], 0.075, undefined, 'metal');
  for (let k = 0; k < 9; k++) put(g, TOR(0.18), paint('#d9b04a', 'metal'), [open ? (k < 5 ? -1.24 + k * 0.09 : 0.86 + (k - 5) * 0.1) : -1.12 + k * 0.28, 2.47, 0], 0.055, [0, Math.PI / 2, 0]);
  const cloth = (x: number, w: number, key: string) => put(g, geo(key, () => {
    const q = new THREE.PlaneGeometry(w, 2.42, 60, 12), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = 0.5 - p.getY(i) / 2.42; p.setZ(i, Math.sin(u * (open ? 5 : 9) * Math.PI * 2) * (0.05 + 0.045 * v)); }
    q.computeVertexNormals();
    return q;
  }), Object.assign(paint('#7d2340', 'cloth').clone(), { side: THREE.DoubleSide }), [x, 1.26, 0]);
  if (open) { cloth(-1.02, 0.6, 'drapeopen'); cloth(1.02, 0.6, 'drapeopen'); } else cloth(0, 2.5, 'drapeshut');
  // whatever they were doing, it was warm
  for (let k = 0; k < 14; k++) put(g, SPH(), glow('#ffffff', open ? 0.1 : 0.13), [-0.9 + ((k * 0.618) % 1) * 1.8, 2.2 + ((k * 0.37) % 1) * 0.7, open ? -0.2 : 0.12], 0.16 + 0.14 * ((k * 0.71) % 1));
};
/** the light that asks the questions */
const inquiry = (g: G) => {
  cyl(g, '#2b2832', [0, 3.05, 0], [0.012, 1.3, 0.012]);
  put(g, LATHE('inqshade', [[0.52, 0], [0.5, 0.05], [0.14, 0.3], [0.07, 0.4], [0, 0.4]], 34), Object.assign(paint('#2f6a4a', 'glaze', 0.25).clone(), { side: THREE.DoubleSide }), [0, 2.1, 0]);
  put(g, SPH(), glow('#fff2c4'), [0, 2.1, 0], 0.13);
  put(g, geo('inqbeam', () => new THREE.CylinderGeometry(0.42, 1.5, 2.1, 36, 1, true)), glow('#ffeab0', 0.11), [0, 1.05, 0]);
  put(g, geo('inqpool', () => new THREE.CircleGeometry(1.5, 40)), glow('#ffeab0', 0.2), [0, 0.02, 0], 1, [-Math.PI / 2, 0, 0]);
};
const lamp = (g: G, on: number) => {
  cyl(g, '#d9b04a', [0, 0.03, 0], [0.26, 0.05, 0.26], undefined, 'metal'); cyl(g, '#d9b04a', [0, 0.75, 0], [0.025, 1.45, 0.025], undefined, 'metal');
  put(g, LATHE('lampshade', [[0.42, 0], [0.24, 0.46]], 30), new THREE.MeshStandardMaterial({ color: '#f6c9a0', emissive: '#e8915a', emissiveIntensity: on, side: THREE.DoubleSide, roughness: 0.9 }), [0, 1.42, 0]);
  if (on > 0.2) put(g, SPH(), glow('#ffd9a0', 0.14), [0, 1.6, 0], 0.85);
};
/** a small tag with a number; it stays on */
export const tag = (g: G, at: V, s = 1) => { const q = group(g, at, [0, 0.2, 0.12], s); put(q, TUBE('tagstring', [[-0.12, 0.13, -0.1], [-0.05, 0.1, 0.03], [0, 0.06, 0.05]], 0.007), paint('#8a7a68')); box(q, '#fbf3df', [0, -0.03, 0.05], [0.3, 0.19, 0.012], undefined, 'plain', 0.02); letters(q, '041', [0, -0.03, 0.058], 0.016, '#3a2620'); };

export const CASE_PROPS: Record<string, (g: G) => void> = {
  handup: handUp,
  /** warm every morning, and nobody's used it */
  ironing: (g) => {
    for (const s of [1, -1]) cyl(g, '#8b919c', [s * 0.0, 0.42, 0.02 * s], [0.022, 1.12, 0.022], [0, 0, s * 0.72], 'metal');
    put(g, geo('ironboard', () => { const s = new THREE.Shape(); s.moveTo(-0.95, -0.19); s.lineTo(0.45, -0.19); s.quadraticCurveTo(0.95, -0.12, 0.98, 0); s.quadraticCurveTo(0.95, 0.12, 0.45, 0.19); s.lineTo(-0.95, 0.19); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }); q.rotateX(-Math.PI / 2); return q; }), paint('#7fb2dd', 'cloth'), [0, 0.8, 0]);
    for (let k = 0; k < 7; k++) box(g, '#a9cdea', [-0.8 + k * 0.24, 0.876, 0], [0.05, 0.006, 0.36], undefined, 'cloth', 0.002);
    const i = group(g, [0.2, 0.9, 0.02], [0, -0.35, 0], 1.25);
    put(i, geo('ironsole', () => { const s = new THREE.Shape(); s.moveTo(-0.17, -0.1); s.lineTo(0.02, -0.1); s.quadraticCurveTo(0.16, -0.07, 0.22, 0); s.quadraticCurveTo(0.16, 0.07, 0.02, 0.1); s.lineTo(-0.17, 0.1); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); q.rotateX(-Math.PI / 2); return q; }), paint('#d9dde4', 'metal', 0.2));
    put(i, HALF(), paint('#e2574c', 'glaze', 0.2), [-0.01, 0.03, 0], [0.17, 0.12, 0.09]);
    put(i, TUBE('irongrip', [[-0.14, 0.09, 0], [-0.1, 0.21, 0], [0.04, 0.22, 0], [0.09, 0.12, 0]], 0.022), paint('#2b2832', 'plain'));
    put(i, TUBE('ironcord', [[-0.14, 0.12, 0], [-0.3, 0.2, 0.02], [-0.42, 0.0, 0.05], [-0.62, -0.1, 0.1]], 0.012), paint('#2b2832', 'plain'));
    steam(g, [0.28, 1.12, 0], 7, 1.1);
  },
  /** in pairs. In front of children */
  sockrail: (g) => {
    for (const s of [1, -1]) cyl(g, '#8a6238', [s * 0.95, 0.75, 0], [0.035, 1.5, 0.035], undefined, 'wood');
    cyl(g, '#8a6238', [0, 1.45, 0], [0.028, 1.95, 0.028], [0, 0, Math.PI / 2], 'wood');
    ['#3f6b9a', '#e8b04a', '#5d8f58', '#8a5a9e', '#d2604f'].forEach((c, i) => { for (const s of [1, -1]) { const q = group(g, [-0.72 + i * 0.36 + s * 0.06, 1.42, 0.03 + s * 0.02], [0, s * 0.35, s * 0.05]); cyl(q, c, [0, -0.2, 0], [0.055, 0.4, 0.045], undefined, 'cloth'); sph(q, c, [0, -0.42, 0.06], [0.056, 0.055, 0.12], undefined, 'cloth'); box(q, '#fff6ea', [0, -0.05, 0], [0.115, 0.03, 0.095], undefined, 'cloth', 0.01); } box(g, '#b98a5c', [-0.72 + i * 0.36, 1.47, 0.05], [0.04, 0.12, 0.04], undefined, 'wood', 0.01); });
  },
  bigpot: (g) => {
    put(g, LATHE('bigpot', [[0, 0], [0.5, 0], [0.56, 0.06], [0.57, 0.6], [0.62, 0.64], [0.55, 0.64], [0.52, 0.55]], 40), paint('#c4ccd8', 'metal', 0.25));
    cyl(g, '#8f3f2a', [0, 0.56, 0], [0.53, 0.02, 0.53], undefined, 'glaze', 0.2);
    for (const s of [1, -1]) put(g, TOR(0.2, Math.PI), paint('#8b919c', 'metal'), [s * 0.58, 0.48, 0], [0.12, 0.12, 0.14], [0, 0, -s * Math.PI / 2]);
    for (let k = 0; k < 6; k++) sph(g, k % 2 ? '#c98a52' : '#b9763f', [Math.sin(k * 1.05) * 0.3, 0.59, Math.cos(k * 1.05) * 0.3], [0.13, 0.08, 0.1], undefined, 'glaze', 0.3);
    steam(g, [0, 0.8, 0], 9, 1.5);
  },
  /** it's got to be exactly right */
  measure: (g) => {
    for (const s of [1, -1]) { cone(g, '#8a6238', [s * 0.95, 0.12, 0], [0.04, 0.26, 0.04], undefined, 'wood'); sph(g, '#d2604f', [s * 0.95, 0.27, 0], 0.05); }
    box(g, '#ffd24a', [0, 0.2, 0], [1.9, 0.09, 0.012], undefined, 'plain', 0.004);
    for (let k = 0; k < 24; k++) box(g, '#2b2832', [-0.9 + k * 0.078, 0.2 + (k % 4 ? 0.022 : 0.008), 0.009], [0.01, k % 4 ? 0.035 : 0.065, 0.004]);
    put(g, TOR(0.09), glow('#ffffff', 0.8), [0, 0.015, 0.5], [0.52, 0.34, 0.1], [Math.PI / 2, 0, 0]);
  },
  inquiry,
  /** the accused */
  lampscared: (g) => { lamp(g, 0.75); for (const s of [1, -1]) { put(g, TUBE('shiver' + s, [[0, 0.16, 0], [0.05, 0.08, 0], [0, 0, 0], [0.05, -0.08, 0], [0, -0.16, 0]], 0.012), glow('#fff6ea'), [s * 0.56, 1.66, 0.1], [s, 1, 1]); } },
  /** ... on the way out */
  lamptaken: (g) => {
    lamp(g, 0);
    put(g, DRAPE('lampcloth', [[0.02, 0.6], [0.24, 0.56], [0.4, 0.36], [0.5, 0.02], [0.54, -0.4], [0.58, -0.62]], 9, 0.09), paint('#7a8fb0', 'cloth'), [0, 1.42, 0]);
    for (const s of [1, -1]) put(g, TOR(0.12), paint('#c9ced6', 'metal'), [0, 0.42 + s * 0.05, 0.03], [0.09, 0.09, 0.09], [Math.PI / 2 + s * 0.3, 0, 0]);
  },
  /** ... out on bail */
  lamptagged: (g) => { lamp(g, 0.45); tag(g, [0.1, 0.3, 0.12], 1.3); },
  /** nobody's in there. Nobody that you can see */
  curtainplain: (g) => curtain(g, false),
  curtainshut: (g) => { curtain(g, false); boot(g, [0.5, 0, 0.12], [0, 0.25, 0]); },
  curtainopen: (g) => { curtain(g, true); boot(g, [0.92, 0, 0.2], [0, 0.3, 0]); },
  leftboot: (g) => boot(g, [0, 0, 0], [0, -0.7, 0], 1.3),
  /** it was here before the house was */
  armchair: (g) => {
    const c = '#5a2f2a', d = '#6d3a33';
    box(g, c, [0, 0.3, 0], [1.5, 0.4, 1.0], undefined, 'glaze', 0.09); box(g, d, [0, 0.52, 0.08], [1.02, 0.18, 0.9], undefined, 'glaze', 0.08);
    box(g, c, [0, 1.25, -0.42], [1.5, 1.8, 0.28], [-0.08, 0, 0], 'glaze', 0.12);
    for (const s of [1, -1]) { box(g, c, [s * 0.68, 0.62, 0.03], [0.26, 0.66, 0.98], undefined, 'glaze', 0.11); put(g, SPH(), paint(d, 'glaze', 0.35), [s * 0.68, 1.75, -0.28], [0.2, 0.42, 0.22]); for (let k = 0; k < 6; k++) sph(g, '#d9b04a', [s * 0.68 - 0.1 + k * 0.04, 0.82, 0.53], 0.014, undefined, 'metal'); cyl(g, '#2b1c16', [s * 0.6, 0.05, 0.4], [0.05, 0.12, 0.05]); }
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4 + (r % 2); k++) sph(g, '#3f201c', [-0.42 + (r % 2 ? -0.13 : 0) + k * 0.27, 0.95 + r * 0.3, -0.265 - r * 0.024], 0.028, undefined, 'glaze');
  },
  /** nobody mentioned it */
  threadknob: (g) => {
    box(g, '#7a5638', [0, 1.1, -0.06], [1.7, 2.2, 0.1], undefined, 'wood', 0.02); for (const y of [0.55, 1.65]) box(g, '#8f6844', [-0.15, y, 0], [1.1, 0.85, 0.03], undefined, 'wood', 0.02);
    cyl(g, '#d9b04a', [0.62, 1.08, 0.02], [0.13, 0.03, 0.13], [Math.PI / 2, 0, 0], 'metal'); cyl(g, '#d9b04a', [0.62, 1.08, 0.08], [0.04, 0.12, 0.04], [Math.PI / 2, 0, 0], 'metal'); sph(g, '#e3bd5a', [0.62, 1.08, 0.18], [0.115, 0.115, 0.085], undefined, 'metal', 0.2);
    knot(g, [0.62, 1.08, 0.1], 1);
  },
};
/** a bit of red wool, caught on something */
export function knot(g: G, at: V, s = 1) {
  const q = group(g, at, [0, 0, 0], s), m = paint(RED, 'cloth');
  put(q, TOR(0.2), m, [0, 0, 0], [0.062, 0.062, 0.07]);
  put(q, TUBE('knobwool', [[0.02, -0.06, 0.02], [0.05, -0.2, 0.05], [-0.03, -0.32, 0.03], [0.05, -0.46, 0.05], [0.0, -0.58, 0.03], [0.07, -0.68, 0.06]], 0.0125, 34), m);
}
export const CASE_WIDTH: Record<string, number> = { handup: 0.55, ironing: 1.0, sockrail: 1.0, bigpot: 0.65, measure: 1.0, inquiry: 0.6, lampscared: 0.55, lamptaken: 0.6, lamptagged: 0.5, curtainshut: 1.4, curtainplain: 1.4, curtainopen: 1.4, leftboot: 0.45, armchair: 0.8, threadknob: 0.85 };
