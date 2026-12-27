import * as THREE from 'three';
import { CAPS, CYL, FLAME, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, rnd, sph, type G, type V } from './paint';

// What the eldest brings, buys, sacks and leaves behind.

const powder = (g: G, at: V, n: number, w: number, d: number) => { for (let k = 0; k < n; k++) sph(g, '#ffffff', [at[0] + (rnd(k, 71) - 0.5) * w, at[1], at[2] + (rnd(k, 72) - 0.5) * d], [0.012 + 0.02 * rnd(k, 73), 0.008, 0.012 + 0.016 * rnd(k, 74)], undefined, 'cloth'); };
const desk = (g: G) => {
  box(g, '#7a4a30', [0, 0.72, 0], [1.7, 0.08, 0.8], undefined, 'wood', 0.02);
  for (const x of [-0.72, 0.72]) for (const z of [-0.28, 0.28]) cyl(g, '#6a3d28', [x, 0.35, z], [0.045, 0.7, 0.045], undefined, 'wood');
  box(g, '#6a3d28', [0, 0.6, 0.36], [1.4, 0.14, 0.04], undefined, 'wood', 0.01);
  sph(g, '#e0b24a', [0, 0.6, 0.39], 0.03, undefined, 'metal');
};
const pouch = (g: G, at: V, k = 1) => {
  const q = group(g, at, [0, 0.2, 0], k);
  put(q, LATHE('pouch', [[0, 0], [0.13, 0.0], [0.17, 0.06], [0.165, 0.16], [0.1, 0.25], [0.045, 0.29], [0.07, 0.34], [0.1, 0.38]], 24), paint('#f7f5f0', 'glaze', 0.35));
  put(q, TOR(0.25), paint('#a8323c', 'cloth'), [0, 0.29, 0], [0.052, 0.052, 0.06], [Math.PI / 2, 0, 0]);
  sph(q, '#ffffff', [0, 0.36, 0], [0.07, 0.04, 0.07], undefined, 'cloth');
};
/** a face for things that didn't have one this morning */
const look = (g: G, at: V, k: number, down: boolean) => {
  const q = group(g, at, [0, 0, 0], k);
  for (const s of [1, -1]) { sph(q, '#fdfbf6', [s * 0.16, 0.1, 0], [0.095, 0.11, 0.05], undefined, 'glaze', 0.15); sph(q, '#16121a', [s * 0.15, down ? 0.065 : 0.1, 0.035], [0.05, 0.06, 0.03], undefined, 'glaze', 0.1); }
  put(q, TUBE(down ? 'lookd' : 'looku', down ? [[-0.1, -0.16, 0.02], [0, -0.11, 0.03], [0.1, -0.16, 0.02]] : [[-0.16, -0.1, 0.02], [0, -0.19, 0.03], [0.16, -0.1, 0.02]], 0.016), paint('#3a2620'));
};
const car = (g: G) => {
  const red = paint('#c81f2b', 'glaze', 0.14);
  // low, wide, and no use to anybody with a shell
  const side = geo('scbody', () => { const s = new THREE.Shape(); s.moveTo(-1.5, 0.2); s.lineTo(-1.52, 0.42); s.bezierCurveTo(-1.4, 0.62, -1.05, 0.66, -0.72, 0.66); s.bezierCurveTo(-0.2, 0.64, 0.4, 0.62, 0.7, 0.58); s.bezierCurveTo(1.15, 0.53, 1.48, 0.44, 1.56, 0.3); s.lineTo(1.54, 0.2); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.1, bevelSegments: 4, curveSegments: 18 }); });
  put(g, side, red, [0, 0, -0.5]);
  for (const x of [-0.95, 0.98]) for (const z of [0.58, -0.58]) { put(g, geo('scarch', () => new THREE.TorusGeometry(0.34, 0.05, 8, 26, Math.PI)), red, [x, 0.26, z], 1); put(g, CYL(), paint('#1b1820', 'plain', 0.8), [x, 0.26, z], [0.27, 0.2, 0.27], [Math.PI / 2, 0, 0]); put(g, CYL(), paint('#d6dbe2', 'metal', 0.2), [x, 0.26, z + Math.sign(z) * 0.09], [0.17, 0.05, 0.17], [Math.PI / 2, 0, 0]); for (let k = 0; k < 5; k++) box(g, '#5a5f6a', [x + Math.sin(k * 1.257) * 0.09, 0.26 + Math.cos(k * 1.257) * 0.09, z + Math.sign(z) * 0.118], [0.03, 0.13, 0.012], [0, 0, -k * 1.257], 'metal', 0.004); }
  const glass = paint('#bfe0ee', 'glaze', 0.06);
  put(g, geo('scglass', () => { const q = new THREE.CylinderGeometry(0.5, 0.56, 0.4, 26, 1, true, 0.35, 2.45); return q; }), glass, [0.12, 0.8, 0], [1, 1, 0.92]);
  (glass as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  box(g, '#e8d9b8', [-0.3, 0.7, 0], [0.16, 0.42, 0.8], [0, 0, 0.18], 'cloth', 0.06);
  sph(g, '#2b211d', [-0.02, 0.62, 0], [0.4, 0.07, 0.42], undefined, 'cloth');
  put(g, TOR(0.13), paint('#2b211d', 'fuzz'), [0.28, 0.82, 0.2], [0.13, 0.13, 0.13], [0, Math.PI / 2 - 0.3, 0]);
  for (const z of [0.36, -0.36]) { sph(g, '#fff6d8', [1.42, 0.4, z], [0.09, 0.07, 0.13], undefined, 'glaze', 0.05); sph(g, '#7c1420', [-1.55, 0.44, z], [0.04, 0.06, 0.12], undefined, 'glaze', 0.1); }
  box(g, '#17131a', [1.56, 0.27, 0], [0.06, 0.1, 0.6], undefined, 'plain', 0.02);
  box(g, '#c81f2b', [-1.42, 0.86, 0], [0.24, 0.04, 1.2], [0, 0, 0.1], 'glaze', 0.015); for (const z of [0.42, -0.42]) box(g, '#a81823', [-1.42, 0.74, z], [0.07, 0.22, 0.05], undefined, 'glaze', 0.01);
};
const smallTortoise = (g: G, x: number, y: number, k: number, cloth: string, m: (c: string) => THREE.Material) => {
  const q = group(g, [x, y, 0.04], [0, 0, 0], k);
  put(q, SPH(), m('#6d4a30'), [0, 0.3, -0.02], [0.33, 0.36, 0.05]);
  put(q, SPH(), m(cloth), [0, 0.18, 0.02], [0.24, 0.32, 0.06]);
  put(q, CAPS(0.075, 0.2), m('#a9b27a'), [0, 0.58, 0.04]);
  put(q, SPH(), m('#a9b27a'), [0, 0.78, 0.06], [0.17, 0.13, 0.07]);
  for (const s of [1, -1]) { put(q, SPH(), m('#fdfbf6'), [s * 0.08, 0.82, 0.12], [0.045, 0.045, 0.02]); put(q, SPH(), m('#16121a'), [s * 0.08, 0.815, 0.14], [0.02, 0.022, 0.012]); }
  return q;
};

export const SLOW: Record<string, (g: G) => void> = {
  /** six of them sat for it. Five of them sat for it. */
  familyframe: (g) => {
    const q = group(g, [0, 1.62, -0.05]);
    box(q, '#c99a3a', [0, 0, 0], [2.9, 1.86, 0.1], undefined, 'metal', 0.05); box(q, '#a87c2a', [0, 0, 0.03], [2.7, 1.66, 0.08], undefined, 'metal', 0.03);
    box(q, '#4c4a3c', [0, 0, 0.05], [2.54, 1.5, 0.07], undefined, 'cloth', 0.01);
    const m = (c: string) => paint(c, 'cloth');
    const wear = ['#7d2340', '#3f6b5c', '#a8703a', '#5d4a7d', '#3f6b9a'];
    [[-0.02, -0.52, 1.24], [-0.98, -0.68, 0.94], [-0.52, -0.74, 0.78], [0.44, -0.74, 0.74], [0.02, -0.92, 0.6]].forEach(([x, y, k], i) => { const t = smallTortoise(q, x, y, k, wear[i], m); t.position.z += i ? 0.05 : 0.03; });
    // and him
    for (let k = 0; k < 7; k++) { const f = (c: string) => glow(c, k === 3 ? 0.5 : 0.2); const t = smallTortoise(q, 0.72 + k * 0.075, -0.66 + 0.03 * Math.sin(k * 1.7), 0.95, '#2f3a70', f); t.position.z = 0.09 + 0.002 * k; t.rotation.z = -0.05 * (k - 3); const w = group(q, [0.92 + k * 0.075, 0.12 + 0.03 * Math.sin(k * 1.7), 0.13]); put(w, SPH(), glow('#ffd98a', 0.28), [0, 0, 0], [0.05, 0.09, 0.02]); }
  },
  /** it slows him down */
  sportscar: car,
  /** it's Wednesday */
  whitebag: (g) => { desk(g); pouch(g, [0.1, 0.76, 0.08]); powder(g, [-0.12, 0.765, 0.18], 16, 0.4, 0.2); },
  /** one line, drawn very carefully with a menu */
  whiteline: (g) => { desk(g); pouch(g, [0.5, 0.76, -0.12], 0.85); for (let k = 0; k < 30; k++) sph(g, '#ffffff', [-0.55 + k * 0.026, 0.768, 0.12 + 0.006 * Math.sin(k * 2.3)], [0.026, 0.017, 0.024], undefined, 'cloth'); box(g, '#f7ecd8', [0.34, 0.775, 0.17], [0.2, 0.01, 0.13], [0, 0.5, 0], 'cloth', 0.004); powder(g, [-0.15, 0.765, 0.15], 14, 0.8, 0.22); },
  /** he had it on him the whole time */
  onlybag: (g) => { pouch(g, [0, 0, 0], 1.4); powder(g, [0, 0.01, 0.2], 14, 0.6, 0.3); },
  /** thirty years, and they gave it a box for its things */
  sackedmoon: (g) => {
    const q = group(g, [0, 1.35, 0]);
    put(q, SPH(), glow('#fdf0c8'), [0, 0, 0], 0.62); put(q, SPH(), glow('#fdf0c8', 0.16), [0, 0, -0.1], 0.82);
    for (const [x, y, r] of [[-0.36, 0.28, 0.1], [0.34, -0.26, 0.13], [0.1, 0.44, 0.07], [-0.3, -0.34, 0.07]]) put(q, SPH(), paint('#e3cf97', 'cloth'), [x, y, Math.sqrt(0.36 - x * x - y * y)], [r, r, 0.03]);
    look(q, [0, 0.02, 0.6], 1.05, true); sph(q, '#9fd0ee', [-0.24, -0.1, 0.63], [0.035, 0.055, 0.02], undefined, 'glaze', 0.05);
    const b = group(g, [0, 0.42, 0.52], [0.05, 0.08, 0]);
    box(b, '#b98a5c', [0, 0, 0], [0.74, 0.34, 0.42], undefined, 'cloth', 0.012); box(b, '#a5784c', [0, 0.18, 0.24], [0.74, 0.02, 0.12], [0.5, 0, 0], 'cloth', 0.006);
    cone(b, '#c65f3f', [-0.18, 0.24, 0], [0.09, 0.16, 0.09], [Math.PI, 0, 0], 'cloth'); for (let k = 0; k < 6; k++) put(b, SPH(), paint(k % 2 ? '#6fa355' : '#86b968', 'leaf'), [-0.18 + Math.sin(k) * 0.07, 0.4, Math.cos(k) * 0.07], [0.03, 0.12, 0.02], [Math.cos(k) * 0.5, 0, -Math.sin(k) * 0.5]);
    box(b, '#7a5638', [0.16, 0.26, 0], [0.24, 0.2, 0.03], [-0.15, -0.2, 0.05], 'wood', 0.01); box(b, '#9fd0ee', [0.16, 0.26, 0.018], [0.19, 0.15, 0.02], [-0.15, -0.2, 0.05], 'plain', 0.006);
    for (const s of [1, -1]) sph(b, '#fdf0c8', [s * 0.4, 0.02, 0.1], [0.08, 0.1, 0.1]);
  },
  /** he is it */
  heirwall: (g) => {
    for (let r = 0; r < 11; r++) for (let k = -1; k < 5; k++) { const x = -1.02 + k * 0.5 + (r % 2) * 0.25; if (x < -1.3 || x > 1.3) continue; box(g, ['#a5654c', '#94573f', '#b37256', '#9d5f46'][(r * 3 + k + 8) % 4], [x, 0.12 + r * 0.24, 0], [0.47, 0.215, 0.3], undefined, 'stone', 0.03); }
    box(g, '#d8c8b0', [0, 1.3, -0.06], [2.6, 2.66, 0.2], undefined, 'stone', 0.02);
    const q = group(g, [0, 1.62, 0.17]);
    for (const s of [1, -1]) { sph(q, '#fdfbf6', [s * 0.33, 0.12, 0], [0.24, 0.26, 0.13], undefined, 'glaze', 0.12); sph(q, '#16121a', [s * 0.33, 0.12, 0.09], [0.15, 0.17, 0.07], undefined, 'glaze', 0.05); put(q, SPH(), glow('#ffffff'), [s * 0.33 - 0.06, 0.2, 0.155], 0.03); }
    put(q, TUBE('wallmouth', [[-0.4, -0.38, 0], [-0.2, -0.5, 0.03], [0, -0.42, 0.05], [0.2, -0.5, 0.03], [0.4, -0.38, 0]], 0.035, 30), paint('#3a2620'));
    box(g, '#8f1d33', [0, 0.93, 0.2], [0.17, 0.13, 0.08], undefined, 'glaze', 0.03); put(g, CAPS(0.07, 0.42), paint('#8f1d33', 'glaze', 0.45), [0, 0.6, 0.19], [1.1, 1, 0.45]);
    const c = group(g, [0.86, 2.66, 0]); cyl(c, '#fbf1d8', [0, 0.18, 0], [0.09, 0.36, 0.09], undefined, 'glaze', 0.4); const f = put(c, FLAME(), glow('#ffb53a'), [0, 0.5, 0], [0.07, 0.1, 0.07]); f.name = 'flame';
  },
  /** it's got his language in it */
  phrasebook: (g) => { box(g, '#2f7a4f', [0, 0.3, 0], [0.5, 0.6, 0.1], [-0.18, 0, 0], 'cloth', 0.02); box(g, '#c8323c', [0.12, 0.3, 0.012], [0.26, 0.61, 0.1], [-0.18, 0, 0], 'cloth', 0.02); sph(g, '#e8c04a', [-0.01, 0.34, 0.06], [0.09, 0.09, 0.02], undefined, 'metal'); },
  /** two castles, one table; it was a different time */
  longtable: (g) => {
    box(g, '#7a4a30', [0, 0.84, 0], [4.7, 0.09, 1.0], undefined, 'wood', 0.02); box(g, '#f7ecd8', [0, 0.893, 0], [4.5, 0.02, 0.56], undefined, 'cloth', 0.006);
    for (const x of [-2.05, 0, 2.05]) for (const z of [-0.34, 0.34]) cyl(g, '#6a3d28', [x, 0.42, z], [0.06, 0.84, 0.06], undefined, 'wood');
    for (let k = 0; k < 5; k++) { const x = -1.9 + k * 0.95; cyl(g, '#f1e4d2', [x, 0.915, 0.2], [0.2, 0.02, 0.2], undefined, 'glaze', 0.2); sph(g, '#c9783a', [x, 0.94, 0.2], [0.14, 0.022, 0.14], undefined, 'glaze', 0.1); put(g, LATHE('cupg', [[0, 0], [0.06, 0], [0.018, 0.03], [0.018, 0.11], [0.066, 0.15], [0.07, 0.24], [0.06, 0.24], [0.05, 0.16], [0, 0.14]], 20), paint('#d9b04a', 'metal', 0.25), [x + 0.27, 0.9, 0.12]); }
    for (const x of [-1.42, 0, 1.42]) { cyl(g, '#d9b04a', [x, 0.92, -0.12], [0.12, 0.03, 0.12], undefined, 'metal'); for (const s of [-1, 0, 1]) { const h = s ? 0.24 : 0.36; if (s) cyl(g, '#d9b04a', [x + s * 0.09, 1.02, -0.12], [0.012, 0.2, 0.012], [0, 0, -s * 0.8], 'metal'); cyl(g, '#fbf5e6', [x + s * 0.17, 1.0 + h / 2, -0.12], [0.03, h, 0.03]); put(g, FLAME(), glow('#ffd27a'), [x + s * 0.17, 1.06 + h, -0.12], [0.032, 0.062, 0.032]).name = 'flame'; } }
  },
  /** it only takes one */
  gust: (g) => { group(g).name = 'gust'; },
  /** he's dead now */
  snowman: (g) => {
    const w = paint('#f6f9ff', 'cloth');
    put(g, SPH(), w, [0, 0.42, 0], [0.5, 0.46, 0.5]); put(g, SPH(), w, [0, 1.02, 0], 0.35); put(g, SPH(), w, [0, 1.48, 0], 0.25);
    cone(g, '#e8823a', [0, 1.47, 0.34], [0.045, 0.24, 0.045], [Math.PI / 2, 0, 0]);
    for (const s of [1, -1]) { sph(g, '#1d1a22', [s * 0.09, 1.56, 0.215], 0.03); put(g, TUBE('smarm', [[0.28, 1.08, 0], [0.55, 1.22, 0.05], [0.8, 1.42, 0.04]], 0.022), paint('#5d3b28', 'wood'), [0, 0, 0], [s, 1, 1]); }
    for (let k = 0; k < 3; k++) sph(g, '#1d1a22', [0, 0.88 + k * 0.13, 0.33 - 0.01 * k], 0.03);
    put(g, TUBE('smsmile', [[-0.09, 1.4, 0.21], [0, 1.36, 0.235], [0.09, 1.4, 0.21]], 0.012), paint('#1d1a22'));
    put(g, TOR(0.2), paint('#a8323c', 'cloth'), [0, 1.27, 0], [0.24, 0.24, 0.3], [Math.PI / 2, 0, 0]); put(g, CAPS(0.05, 0.3), paint('#a8323c', 'cloth'), [0.16, 1.08, 0.26], [1, 1, 0.5], [0.1, 0, 0.12]);
  },
  /** you can only see his shoes */
  blanketover: (g) => {
    const b = geo('blanketover', () => { const q = new THREE.PlaneGeometry(2.0, 2.5, 34, 34); q.rotateX(-Math.PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const z = p.getZ(i); const r = Math.hypot(x / 0.86, (z + 0.02) / 1.12); p.setY(i, Math.max(0.03, 1.16 * Math.cos(Math.min(1.45, r * 1.35))) + 0.025 * Math.sin(x * 9) * Math.sin(z * 7) + 0.03 * Math.sin(Math.atan2(z, x) * 9) * Math.min(1, r)); } q.computeVertexNormals(); return q; });
    const m = paint('#4d8f8a', 'cloth'); m.side = THREE.DoubleSide; put(g, b, m, [0, 0.04, 0]);
    for (let k = 0; k < 40; k++) { const a = k * 2.4; const r = 0.14 + 0.62 * ((k * 0.618) % 1); const x = Math.cos(a) * r * 0.86; const z = Math.sin(a) * r * 1.12; sph(g, '#f0d9a8', [x, 0.085 + 1.16 * Math.cos(Math.min(1.45, r * 1.35)), z - 0.02], [0.045, 0.02, 0.045], undefined, 'cloth'); }
  },
  /** for a very small funeral */
  matchbox: (g) => {
    box(g, '#d8b04a', [0, 0.16, 0], [0.86, 0.26, 0.5], undefined, 'cloth', 0.012); box(g, '#6a4030', [0, 0.16, 0.255], [0.84, 0.12, 0.01], undefined, 'stone', 0.003); box(g, '#fbf4e2', [0, 0.292, 0], [0.7, 0.01, 0.38], undefined, 'cloth', 0.004);
    for (const k of [-1, 0, 1]) { put(g, TUBE('mstem', [[0, 0, 0], [0, 0.1, 0.02], [0, 0.18, 0]], 0.01), paint('#6fa355', 'leaf'), [k * 0.13, 0.29, 0], 1, [0, 0, k * -0.5]); sph(g, ['#fff1dc', '#d9404f', '#fff1dc'][k + 1], [k * 0.215, 0.48 - Math.abs(k) * 0.03, 0], 0.05, undefined, 'cloth'); }
  },
};
export const SLOW_WIDTH: Record<string, number> = { familyframe: 1.55, sportscar: 1.65, whitebag: 0.95, whiteline: 0.95, onlybag: 0.35, sackedmoon: 0.85, heirwall: 1.4, phrasebook: 0.35, matchbox: 0.55, longtable: 2.4, gust: 0.1, snowman: 0.8, blanketover: 1.0 };

/** the ones that a picture has to look up at */
export const TALL: Record<string, number> = { familyframe: 2.5, heirwall: 3.0, sackedmoon: 1.9, sportscar: 1.1, longtable: 1.4 };
