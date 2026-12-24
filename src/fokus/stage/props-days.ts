import * as THREE from 'three';
import { letters } from './letters';
import { CAPS, CYL, FLAME, LATHE, RBOX, SPH, TOR, TUBE, box, cyl, geo, glow, group, many, paint, put, rnd, sph, type G, type V } from './paint';

// Things from days that were really had: a park, a road, an island, a roof.

const bloom = (g: G, at: V, r: number, c: string, dark: string) => { // one rose
  const q = group(g, at, [0.5 * Math.sin(at[0] * 9), at[0] * 7, 0.3 * Math.sin(at[2] * 8)]);
  put(q, SPH(), paint(dark, 'cloth'), [0, 0, 0], [r * 0.62, r * 0.7, r * 0.62]);
  for (let k = 0; k < 5; k++) { const a = k * 1.257; put(q, SPH(), paint(c, 'cloth'), [Math.sin(a) * r * 0.48, r * 0.02, Math.cos(a) * r * 0.48], [r * 0.56, r * 0.62, r * 0.2], [-0.32, a, 0]); }
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.6; put(q, SPH(), paint(c, 'cloth'), [Math.sin(a) * r * 0.2, r * 0.3, Math.cos(a) * r * 0.2], [r * 0.32, r * 0.42, r * 0.14], [-0.2, a, 0]); }
};
/** an armful of them; `r` is how far they reach */
export function roses(g: G, n: number, r: number, y: number) {
  for (let k = 0; k < n; k++) { const a = k * 2.39996; const d = r * Math.sqrt((k + 0.4) / n); bloom(g, [Math.cos(a) * d, y + (r - d) * 0.75, Math.sin(a) * d * 0.8], 0.125, k % 4 ? '#b3202e' : '#c93340', '#7d1420'); }
  for (let k = 0; k < 16; k++) { const a = k * 0.3927 * 2; put(g, SPH(), paint(k % 2 ? '#4f7f4a' : '#5f9160', 'leaf'), [Math.cos(a) * r * 1.02, y - 0.05 + 0.05 * Math.sin(k * 3), Math.sin(a) * r * 0.86], [0.13, 0.03, 0.07], [0.3, -a, 0.5]); }
}
/** the side of a car, long ways on; people sit behind it */
function car(g: G, c: string, o: { open?: boolean; bent?: boolean } = {}) {
  const m = paint(c, 'glaze', 0.22);
  const body = geo(`carbody${o.open ? 1 : 0}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-1.25, 0.22); s.quadraticCurveTo(-1.32, 0.62, -1.16, 0.7); s.lineTo(-0.72, 0.76);
    if (o.open) s.lineTo(0.42, 0.76); else { s.quadraticCurveTo(-0.5, 1.22, -0.3, 1.24); s.lineTo(0.26, 1.24); s.quadraticCurveTo(0.44, 1.2, 0.62, 0.78); }
    s.lineTo(1.08, 0.7); s.quadraticCurveTo(1.32, 0.64, 1.3, 0.3); s.lineTo(1.26, 0.2); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: o.open ? 0.16 : 0.94, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4 });
  });
  put(g, body, m, [0, 0.02, o.open ? 0.32 : -0.47]);
  if (o.open) { put(g, body, m, [0, 0.02, -0.62]); box(g, c, [0.92, 0.6, -0.05], [0.7, 0.22, 0.9], [0, 0, -0.06], 'glaze', 0.06); box(g, '#4a3a3a', [0, 0.3, -0.05], [2.3, 0.1, 0.9]); for (const x of [-0.62, 0.05]) box(g, '#7a4a3a', [x - 0.22, 0.66, -0.12], [0.14, 0.7, 0.72], [0, 0, 0.12], 'fuzz', 0.06); put(g, RBOX(0.03, 0.42, 0.86, 0.012), new THREE.MeshPhysicalMaterial({ color: '#dff2ff', transparent: true, opacity: 0.35, roughness: 0.04 }), [0.56, 0.98, -0.08], 1, [0, 0, 0.35]); }
  else for (const [x, w] of [[-0.2, 0.42], [0.24, 0.34]]) box(g, '#26303c', [x - 0.02, 0.98, 0.515], [w, 0.32, 0.03], undefined, 'glaze', 0.03);
  for (const x of [-0.78, 0.8]) for (const z of o.open ? [0.46, -0.6] : [0.48, -0.48]) { put(g, CYL(), paint('#1f1d24', 'fuzz'), [x, 0.24, z], [0.25, 0.16, 0.25], [Math.PI / 2, 0, 0]); put(g, CYL(), paint('#c9ced6', 'metal'), [x, 0.24, z + 0.085], [0.13, 0.02, 0.13], [Math.PI / 2, 0, 0]); }
  sph(g, '#fff3c4', [1.26, 0.52, o.open ? 0.3 : 0.32], [0.06, 0.09, 0.1], undefined, 'glaze'); sph(g, '#c9333b', [-1.24, 0.54, 0.32], [0.05, 0.08, 0.1], undefined, 'glaze');
  box(g, new THREE.Color(c).multiplyScalar(0.7).getStyle(), [0.02, 0.6, o.open ? 0.55 : 0.53], [0.16, 0.03, 0.02], undefined, 'metal', 0.01);
  if (o.bent) { sph(g, new THREE.Color(c).multiplyScalar(0.55).getStyle(), [-0.62, 0.52, o.open ? 0.5 : 0.48], [0.2, 0.14, 0.07], [0, 0, 0.4], 'glaze'); box(g, '#f3ecd9', [0.3, 0.52, o.open ? 0.55 : 0.53], [0.34, 0.08, 0.01], [0, 0, 0.6], 'cloth', 0.004); box(g, '#f3ecd9', [0.3, 0.52, o.open ? 0.553 : 0.533], [0.34, 0.08, 0.01], [0, 0, -0.6], 'cloth', 0.004); }
}
/** round, flat, and very serious about floors */
export function vacuumDisc(g: G, awake = false) {
  put(g, LATHE('vacdisc', [[0, -0.06], [0.44, -0.06], [0.5, -0.03], [0.5, 0.06], [0.46, 0.1], [0, 0.11]], 48), paint('#f2f1ee', 'glaze', 0.18));
  put(g, geo('vacbump', () => new THREE.CylinderGeometry(0.515, 0.515, 0.12, 40, 1, true, -Math.PI / 2, Math.PI)), paint('#3a3d47', 'plain', 0.4), [0, 0.01, 0]);
  put(g, CYL(), paint('#b9773a', 'glaze', 0.25), [0, 0.13, -0.05], [0.17, 0.07, 0.17]); put(g, CYL(), paint('#2b2d36', 'glaze', 0.2), [0, 0.17, -0.05], [0.13, 0.02, 0.13]);
  put(g, CYL(), glow(awake ? '#ffb04a' : '#8fe0c0'), [0, 0.115, 0.28], [0.05, 0.012, 0.05]);
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) box(g, '#2b2d36', [s * 0.42 + Math.cos(k * 2.09) * 0.11, -0.075, 0.32 + Math.sin(k * 2.09) * 0.11], [0.2, 0.012, 0.03], [0, -k * 2.09, 0], 'plain', 0.005);
}
/** a very old round tower. It has looked down on a lot of things. */
function oldTower(g: G, awake: boolean) {
  const t = group(g, [0, 0, 0], [0, 0, awake ? 0.17 : 0]);
  const c = '#c9b393';
  put(t, LATHE('otow', [[0.62, 0], [0.56, 0.12], [0.54, 1.7], [0.62, 1.78], [0.62, 1.86], [0.5, 1.88], [0.5, 2.2], [0.57, 2.24], [0.57, 2.3], [0, 2.3]], 36), paint(c, 'stone'));
  many(t, RBOX(1, 1, 1, 0.12), paint('#ffffff', 'stone'), 80, (i, m, col) => { const a = -1.6 + 3.2 * rnd(i, 1); const y = 0.2 + 1.4 * rnd(i, 2); m.position.set(Math.sin(a) * 0.55, y, Math.cos(a) * 0.55); m.rotation.y = a; m.scale.set(0.2, 0.09, 0.035); col.set(c).multiplyScalar(0.78 + 0.34 * rnd(i, 3)); }, true);
  put(t, TOR(0.05), paint('#8a7a62', 'metal'), [0, 1.98, 0], [0.64, 0.64, 0.5], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 18; k++) cyl(t, '#8a7a62', [Math.sin(k * 0.349) * 0.64, 1.9, Math.cos(k * 0.349) * 0.64], [0.01, 0.16, 0.01], undefined, 'metal');
  for (let k = -2; k <= 2; k++) box(t, '#5a4434', [Math.sin(k * 0.5) * 0.5, 2.05, Math.cos(k * 0.5) * 0.5], [0.13, 0.22, 0.03], [0, k * 0.5, 0], 'plain', 0.05);
  put(t, LATHE('ocap', [[0.6, 0], [0.42, 0.34], [0.2, 0.78], [0.06, 1.06], [0, 1.1]], 32), paint('#5f7480', 'metal', 0.5), [0, 2.28, 0]);
  sph(t, '#d9b04a', [0, 3.42, 0], 0.05, undefined, 'metal'); cyl(t, '#d9b04a', [0, 3.52, 0], [0.015, 0.24, 0.015], undefined, 'metal');
  // two windows and a door, if you're not looking closely
  for (const s of [1, -1]) {
    const a = s * 0.42; const e = group(t, [Math.sin(a) * 0.54, 1.34, Math.cos(a) * 0.54], [0, a, 0]);
    box(e, '#8a7a62', [0, 0, 0.01], [0.24, 0.34, 0.05], undefined, 'stone', 0.06); box(e, awake ? '#ffd98a' : '#2a2230', [0, 0, 0.032], [0.17, 0.27, 0.03], undefined, 'plain', 0.06);
    if (awake) { put(e, SPH(), glow('#ffd98a', 0.2), [0, 0, 0.05], 0.26); sph(e, '#2a2230', [0.03, 0.0, 0.05], [0.045, 0.06, 0.02]); }
    else box(e, '#a08c70', [0, 0.1, 0.05], [0.25, 0.1, 0.05], [0, 0, 0], 'stone', 0.02);
  }
  const y = 0.92;
  if (awake) { put(t, TOR(0.3, Math.PI), paint('#3a2a2a', 'plain'), [0, y + 0.06, 0.535], [0.17, 0.13, 0.12], [0.02, 0, Math.PI]); sph(t, '#3a2a2a', [0, y + 0.02, 0.515], [0.15, 0.09, 0.04]); }
  else box(t, '#3a2a2a', [0, y, 0.55], [0.3, 0.035, 0.03], undefined, 'plain', 0.012);
}

export const DAYS: Record<string, (g: G) => void> = {
  /** four words long, and very heavy */
  question: (g) => {
    const m = paint('#e6b93f', 'metal', 0.24);
    put(g, TUBE('qmark', [[-0.42, 1.55, 0], [-0.34, 1.98, 0], [0.04, 2.16, 0], [0.42, 1.94, 0], [0.42, 1.5, 0], [0.12, 1.2, 0], [0.0, 0.92, 0], [0, 0.68, 0]], 0.17, 60), m);
    sph(g, '#e6b93f', [-0.42, 1.55, 0], 0.17, undefined, 'metal', 0.24); sph(g, '#e6b93f', [0, 0.68, 0], 0.17, undefined, 'metal', 0.24); sph(g, '#e6b93f', [0, 0.2, 0], 0.2, undefined, 'metal', 0.24);
  },
  /** a vase of roses that comes up to your chin */
  roses: (g) => { put(g, LATHE('rosevase', [[0, 0], [0.3, 0.01], [0.33, 0.08], [0.2, 0.3], [0.23, 0.55], [0.3, 0.72]], 34), paint('#e9e3da', 'glaze', 0.12)); put(g, TOR(0.05), paint('#d9b04a', 'metal'), [0, 0.3, 0], [0.21, 0.21, 0.4], [Math.PI / 2, 0, 0]); roses(g, 30, 0.44, 0.84); },
  /** the same, with room in the middle for somebody small */
  rosebed: (g) => { put(g, LATHE('rosebowl', [[0, 0], [0.42, 0.01], [0.55, 0.12], [0.62, 0.3], [0.6, 0.36]], 34), paint('#e9e3da', 'glaze', 0.12)); for (let k = 0; k < 34; k++) { const a = (k / 17) * Math.PI * 2 + (k > 16 ? 0.18 : 0); const r = k > 16 ? 0.62 : 0.5; bloom(g, [Math.sin(a) * r, 0.42 + (k > 16 ? 0 : 0.12) + 0.03 * Math.sin(k * 5) + (Math.cos(a) < 0 ? 0.34 : 0), Math.cos(a) * r * 0.86], 0.12, k % 4 ? '#b3202e' : '#c93340', '#7d1420'); } },
  bench: (g) => { for (let k = 0; k < 4; k++) box(g, k % 2 ? '#9a6b42' : '#a8764a', [0, 0.52, 0.2 - k * 0.15], [2.7, 0.06, 0.13], undefined, 'wood', 0.02); for (let k = 0; k < 3; k++) box(g, k % 2 ? '#9a6b42' : '#a8764a', [0, 0.78 + k * 0.17, -0.36 - k * 0.03], [2.7, 0.13, 0.05], [-0.16, 0, 0], 'wood', 0.02); for (const x of [-1.15, 1.15]) { box(g, '#3a3a44', [x, 0.26, 0.16], [0.07, 0.52, 0.07], undefined, 'metal', 0.02); box(g, '#3a3a44', [x, 0.6, -0.36], [0.07, 1.2, 0.07], [-0.1, 0, 0], 'metal', 0.02); put(g, TUBE('benarm', [[0, 0.5, 0.24], [0, 0.76, 0.26], [0, 0.8, 0.05], [0, 0.78, -0.34]], 0.035), paint('#3a3a44', 'metal'), [x, 0, 0]); } },
  /** home-made */
  cookies: (g) => { box(g, '#c9dcd6', [0, 0.06, 0], [1.0, 0.12, 0.7], undefined, 'metal', 0.05); box(g, '#fff6ea', [0, 0.125, 0], [0.92, 0.02, 0.62], undefined, 'cloth', 0.01); for (let k = 0; k < 8; k++) { const q = group(g, [-0.33 + (k % 4) * 0.22, 0.17 + 0.012 * (k % 3), k < 4 ? -0.14 : 0.14], [0.1 * Math.sin(k), k, 0.12 * Math.cos(k * 2)]); put(q, SPH(), paint(k % 2 ? '#4a2a1e' : '#53301f', 'earth', 0.7), [0, 0, 0], [0.125, 0.05, 0.12]); for (let j = 0; j < 5; j++) sph(q, '#2a1712', [0.07 * Math.cos(j * 2.4), 0.04, 0.07 * Math.sin(j * 2.4)], 0.02, undefined, 'glaze'); } },
  car: (g) => car(g, '#f1efe9'),
  carred: (g) => car(g, '#b8333c', { bent: true }),
  carblue: (g) => car(g, '#3f7fb0'),
  cargreen: (g) => car(g, '#5c8f6a', { bent: true }),
  /** ours. You can see who's in it. */
  opencar: (g) => car(g, '#e8b23a', { open: true, bent: true }),
  /** somebody who was brave once */
  indicator: (g) => {
    box(g, '#9d9aa3', [0, 0.3, 0], [1.3, 0.6, 1.0], undefined, 'stone', 0.04); box(g, '#d9b04a', [0, 0.32, 0.51], [0.7, 0.26, 0.02], undefined, 'metal', 0.01);
    const c = '#b3b0b9'; const p = group(g, [0, 0.6, 0]);
    for (const s of [1, -1]) cyl(p, c, [s * 0.13, 0.3, 0], [0.1, 0.62, 0.11], undefined, 'stone');
    put(p, CAPS(0.25, 0.34), paint(c, 'stone'), [0, 0.86, 0], [1, 1, 0.8]); sph(p, c, [0, 1.42, 0], [0.22, 0.25, 0.22], undefined, 'stone'); sph(p, c, [0, 1.4, 0.2], [0.04, 0.06, 0.06], undefined, 'stone');
    put(p, TUBE('salute', [[0.24, 1.08, 0], [0.52, 1.02, 0.1], [0.86, 1.06, 0.12]], 0.08), paint(c, 'stone')); put(p, TUBE('downarm', [[-0.24, 1.08, 0], [-0.36, 0.84, 0.04], [-0.3, 0.6, 0.1]], 0.08), paint(c, 'stone'));
    // the arm that points still works
    sph(p, '#ff9a2e', [0.96, 1.07, 0.13], 0.13, undefined, 'glaze'); put(p, SPH(), glow('#ffb04a', 0.22), [0.96, 1.07, 0.13], 0.36); for (const a of [-0.7, 0, 0.7]) box(p, '#ffb04a', [0.96 + 0.33 * Math.cos(a), 1.07 + 0.33 * Math.sin(a), 0.14], [0.13, 0.035, 0.02], [0, 0, a]);
    for (const s of [1, -1]) { const f = group(g, [s * 0.86, 0, 0.42]); roses(f, 7, 0.14, 0.24); }
  },
  /** nobody was going to buy it */
  floorlamp: (g) => { cyl(g, '#d9b04a', [0, 0.03, 0], [0.26, 0.05, 0.26], undefined, 'metal'); cyl(g, '#d9b04a', [0, 0.75, 0], [0.025, 1.45, 0.025], undefined, 'metal'); put(g, LATHE('lampshade', [[0.42, 0], [0.24, 0.46]], 30), new THREE.MeshStandardMaterial({ color: '#f6c9a0', emissive: '#e8915a', emissiveIntensity: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), [0, 1.42, 0]); put(g, SPH(), glow('#ffd9a0', 0.14), [0, 1.6, 0], 0.85); for (let k = 0; k < 20; k++) { const a = k * 0.314; cyl(g, '#c9705a', [Math.sin(a) * 0.42, 1.38, Math.cos(a) * 0.42], [0.012, 0.1, 0.012], undefined, 'cloth'); sph(g, '#c9705a', [Math.sin(a) * 0.42, 1.32, Math.cos(a) * 0.42], 0.024, undefined, 'cloth'); } box(g, '#fffaf0', [0.36, 1.2, 0.26], [0.2, 0.14, 0.01], [0, 0, 0.2], 'plain', 0.005); },
  /** chicken, on a leaf, still smoking */
  grilled: (g) => {
    box(g, '#8a6238', [0, 0.4, 0], [1.5, 0.08, 0.9], undefined, 'wood', 0.02); for (const x of [-0.62, 0.62]) for (const z of [-0.34, 0.34]) cyl(g, '#7a5638', [x, 0.2, z], [0.05, 0.4, 0.05], undefined, 'wood');
    put(g, SPH(), paint('#4f8f4a', 'leaf'), [0, 0.46, 0], [0.68, 0.025, 0.36], [0, 0.12, 0]); cyl(g, '#8fbf6a', [0, 0.485, 0], [0.012, 1.3, 0.012], [0, 0.12, Math.PI / 2], 'leaf');
    for (let k = 0; k < 4; k++) { const q = group(g, [-0.36 + k * 0.24, 0.55, 0.02 * (k % 2)], [0, 0.5, 0]); put(q, CAPS(0.075, 0.2), paint(k % 2 ? '#b0622c' : '#a2551f', 'glaze', 0.45), [0, 0, 0], [1, 1, 0.8], [Math.PI / 2, 0, 0]); for (let j = -1; j <= 1; j++) box(q, '#4a2412', [0, 0.06, j * 0.07], [0.12, 0.012, 0.018], [0, 0.4, 0]); cyl(q, '#e8d2a0', [0, 0, 0.3], [0.013, 0.34, 0.013], [Math.PI / 2, 0, 0], 'wood'); }
    for (const [x, c] of [[-0.56, '#c9333b'], [0.54, '#8fbf4a']] as const) { put(g, LATHE('sambal', [[0, 0], [0.1, 0.0], [0.13, 0.08]], 20), paint('#efe6d6', 'glaze'), [x, 0.48, 0.24]); sph(g, c, [x, 0.55, 0.24], [0.11, 0.03, 0.11], undefined, 'glaze'); }
    for (let k = 0; k < 5; k++) put(g, SPH(), glow('#ffffff', 0.13), [-0.26 + 0.13 * k, 0.86 + 0.2 * ((k * 2) % 3), 0], [0.08, 0.15, 0.06]);
  },
  oldtower: (g) => oldTower(g, false),
  oldtowerlean: (g) => oldTower(g, true),
  /** somebody very hot, under a blanket, not fooling anyone */
  sunblanket: (g) => {
    for (let k = 0; k < 6; k++) put(g, SPH(), glow('#ffd27a', 0.045), [0, 0.8, -0.1], [1.0 + 0.1 * k, 0.92 + 0.1 * k, 0.2]);
    for (let k = 0; k < 14; k++) { const a = k * 0.449; box(g, '#ffc24a', [Math.cos(a) * 0.98, 0.72 + Math.sin(a) * 0.92, -0.12], [0.34, 0.09, 0.05], [0, 0, a], 'plain', 0.03); }
    put(g, geo('blanketlump', () => { const q = new THREE.SphereGeometry(1, 48, 26, 0, Math.PI * 2, 0, Math.PI * 0.62); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const a = Math.atan2(p.getZ(i), p.getX(i)); const f = 1 + 0.07 * Math.sin(a * 9) * (1 - y) * 0.8; p.setXYZ(i, p.getX(i) * f, y, p.getZ(i) * f); } q.computeVertexNormals(); return q; }), paint('#6a5d9a', 'cloth'), [0, 0.42, 0], [0.82, 0.98, 0.62]);
    for (let k = 0; k < 12; k++) sph(g, '#f0cf6a', [0.6 * Math.sin(k * 2.4) * 0.9, 0.35 + 0.8 * rnd(k, 7), 0.6 * Math.sqrt(Math.max(0.05, 1 - (0.9 * Math.sin(k * 2.4) * 0.75) ** 2)) * (1.02 - 0.38 * rnd(k, 7) ** 2)], 0.035, undefined, 'metal');
    for (const s of [1, -1]) sph(g, '#e8a52e', [s * 0.26, 0.07, 0.34], [0.15, 0.09, 0.22], undefined, 'fuzz');
  },
  /** late, on the last wall that the sun can reach */
  overtime: (g) => { box(g, '#8a6238', [0, 1.0, -0.03], [1.5, 1.05, 0.08], undefined, 'wood', 0.03); box(g, '#fffaf0', [0, 1.0, 0.02], [1.36, 0.92, 0.03], undefined, 'plain', 0.01); for (const x of [-0.6, 0.6]) cyl(g, '#7a5638', [x, 0.3, -0.03], [0.045, 0.62, 0.045], undefined, 'wood'); for (let k = 0; k < 9; k++) { box(g, k < 8 ? '#cfd5dd' : '#e8a52e', [-0.54 + k * 0.135, 0.72 + (k < 8 ? 0.06 + 0.03 * (k % 2) : 0.24), 0.045], [0.09, k < 8 ? 0.12 + 0.06 * (k % 2) : 0.48, 0.02], undefined, 'plain', 0.01); } put(g, SPH(), paint('#f2c14a', 'plain'), [0.54, 1.24, 0.06], [0.08, 0.08, 0.02]); letters(g, 'OVERTIME', [-0.12, 1.28, 0.05], 0.0195, '#8a4a2c'); },
  /** string lights, on two poles */
  lights: (g) => { for (const s of [1, -1]) cyl(g, '#4a4652', [s * 1.9, 1.2, 0], [0.035, 2.4, 0.035], undefined, 'metal'); const P: V[] = []; for (let k = 0; k <= 10; k++) P.push([-1.9 + k * 0.38, 2.35 - 0.5 * (1 - ((k - 5) / 5) ** 2), 0]); put(g, TUBE('strlight', P, 0.012, 40), paint('#2b2832', 'plain')); P.forEach((p) => { sph(g, '#ffe39a', [p[0], p[1] - 0.09, 0], 0.055, undefined, 'glaze'); put(g, SPH(), glow('#ffd98a', 0.2), [p[0], p[1] - 0.09, 0], 0.15); }); },
  /** what other people see */
  vacuum: (g) => vacuumDisc(group(g, [0, 0.1, 0])),
  sofa: (g) => { const c = '#4f7f86'; box(g, c, [0, 0.34, 0], [2.3, 0.34, 0.95], undefined, 'cloth', 0.1); box(g, c, [0, 0.78, -0.38], [2.3, 0.72, 0.28], [-0.12, 0, 0], 'cloth', 0.12); for (const s of [1, -1]) { box(g, c, [s * 1.12, 0.56, 0.02], [0.3, 0.56, 0.98], undefined, 'cloth', 0.13); box(g, '#5c919a', [s * 0.52, 0.56, 0.06], [0.98, 0.2, 0.82], undefined, 'cloth', 0.09); for (const z of [0.36, -0.36]) cyl(g, '#7a5638', [s * 1.02, 0.09, z], [0.045, 0.18, 0.045], undefined, 'wood'); } box(g, '#e8b23a', [-0.72, 0.84, 0.02], [0.44, 0.42, 0.16], [-0.3, 0.2, 0.2], 'cloth', 0.08); },
  /** one sock, on a floor. It's been in worse places. */
  floorsock: (g) => { put(g, TUBE('floorsock', [[-0.34, 0.09, -0.05], [-0.1, 0.1, 0], [0.1, 0.1, 0.02], [0.2, 0.1, 0.16], [0.26, 0.1, 0.32]], 0.1, 30), paint('#d2454c', 'cloth')); sph(g, '#fff1dc', [0.27, 0.1, 0.36], [0.11, 0.1, 0.11], undefined, 'cloth'); sph(g, '#fff1dc', [0.16, 0.12, 0.06], [0.12, 0.1, 0.12], undefined, 'cloth'); put(g, TOR(0.3), paint('#fff1dc', 'cloth'), [-0.35, 0.09, -0.05], [0.09, 0.09, 0.1], [0, Math.PI / 2 - 0.2, 0]); },
  candles: (g) => { cyl(g, '#d9b04a', [0, 0.02, 0], [0.24, 0.04, 0.24], undefined, 'metal'); cyl(g, '#d9b04a', [0, 0.5, 0], [0.035, 0.98, 0.035], undefined, 'metal'); for (const [x, y] of [[0, 1.1], [-0.3, 0.95], [0.3, 0.95]]) { if (x) put(g, TUBE('cbranch', [[0, 0.68, 0], [0.18, 0.66, 0], [0.3, 0.84, 0]], 0.024), paint('#d9b04a', 'metal'), [0, 0, 0], [Math.sign(x), 1, 1]); cyl(g, '#d9b04a', [x, y - 0.1, 0], [0.09, 0.03, 0.09], undefined, 'metal'); cyl(g, '#fbf5e6', [x, y + 0.08, 0], [0.045, 0.34, 0.045]); put(g, FLAME(), glow('#ffd27a'), [x, y + 0.33, 0], [0.04, 0.08, 0.04]).name = 'flame'; for (const s of [1, -1]) { cyl(g, '#fbf5e6', [x + s * 0.075, y + 0.12, 0], [0.014, 0.1, 0.014]); put(g, FLAME(), glow('#ffd27a'), [x + s * 0.075, y + 0.2, 0], [0.013, 0.026, 0.013]).name = 'flame'; } put(g, SPH(), glow('#ffd98a', 0.12), [x, y + 0.33, 0], 0.32); } },
};
export const DAYS_WIDTH: Record<string, number> = { question: 0.6, roses: 0.5, rosebed: 0.75, bench: 1.4, cookies: 0.5, car: 1.35, carred: 1.35, carblue: 1.35, cargreen: 1.35, opencar: 1.35, indicator: 1.15, floorlamp: 0.5, grilled: 0.8, oldtower: 0.7, oldtowerlean: 1.0, sunblanket: 1.2, overtime: 0.8, lights: 1.9, candles: 0.45, vacuum: 0.5, sofa: 1.3, floorsock: 0.4 };
