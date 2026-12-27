import * as THREE from 'three';
import { LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, rnd, sph, type G } from './paint';

// What turned up in spring: a bin, three villages, some slides, and a cello.

const fluff = (g: G, at: [number, number, number], k: number, n = 26) => { const c = ['#8f8a94', '#a39ea6', '#7d7884']; for (let i = 0; i < n; i++) { const a = i * 2.4; const r = k * Math.sqrt((i + 0.5) / n); put(g, SPH(), paint(c[i % 3], 'fuzz'), [at[0] + Math.cos(a) * r, at[1] + 0.05 * k * (1 + Math.sin(i * 3)), at[2] + Math.sin(a) * r * 0.7], [0.13 * k, 0.07 * k, 0.11 * k], [i, a, 0]); } };
const house = (g: G, x: number, z: number, k: number, i: number, burnt: boolean) => {
  const q = group(g, [x, 0, z], [0, 0.3 * Math.sin(i * 2.1), 0], k);
  const w = burnt ? '#3a333a' : ['#f3e3c4', '#ead2a8', '#f1dcc9'][i % 3];
  if (burnt) {
    box(q, w, [-0.2, 0.2, 0], [0.42, 0.4, 0.7], [0, 0, 0.04], 'stone', 0.03); box(q, '#2b262c', [0.28, 0.1, 0], [0.4, 0.2, 0.66], [0, 0, -0.08], 'stone', 0.03);
    for (const [a, y, r] of [[-0.3, 0.55, 0.5], [0.1, 0.48, -0.7], [0.32, 0.34, 1.1]]) cyl(q, '#1d1a20', [a, y, 0], [0.028, 0.6, 0.028], [0, 0, r], 'wood');
    put(q, TUBE('vsmoke', [[0, 0.5, 0], [0.12, 0.85, 0], [-0.08, 1.2, 0], [0.1, 1.6, 0]], 0.05, 22), glow('#8d8790', 0.5));
    sph(q, '#ff8a3c', [0.1, 0.12, 0.34], [0.09, 0.04, 0.03]);
  } else {
    box(q, w, [0, 0.3, 0], [0.86, 0.6, 0.7], undefined, 'cloth', 0.03);
    for (const s of [1, -1]) { box(q, '#7a5638', [s * 0.4, 0.3, 0.355], [0.05, 0.6, 0.03], undefined, 'wood', 0.01); box(q, '#7a5638', [s * 0.2, 0.36, 0.355], [0.04, 0.55, 0.025], [0, 0, s * 0.75], 'wood', 0.01); }
    put(q, geo('thatch', () => { const s = new THREE.Shape(); s.moveTo(-0.62, 0.5); s.quadraticCurveTo(-0.3, 0.8, 0, 1.14); s.quadraticCurveTo(0.3, 0.8, 0.62, 0.5); s.quadraticCurveTo(0, 0.62, -0.62, 0.5); return new THREE.ExtrudeGeometry(s, { depth: 0.86, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); }), paint('#d9b65a', 'straw'), [0, 0, -0.43]);
    box(q, '#6a4030', [0.02, 0.2, 0.36], [0.2, 0.4, 0.03], undefined, 'wood', 0.02); box(q, '#ffe3a0', [-0.26, 0.36, 0.36], [0.14, 0.14, 0.03], undefined, 'plain', 0.01);
    box(q, '#a5654c', [0.24, 0.98, -0.1], [0.14, 0.34, 0.14], undefined, 'stone', 0.02);
  }
};
const village = (g: G, burnt: boolean) => { [[-0.75, -0.2, 0.95], [0.1, -0.5, 1.12], [0.85, -0.1, 0.88], [-0.2, 0.35, 0.8]].forEach(([x, z, k], i) => house(g, x, z, k, i, burnt)); };
const screen = (g: G) => {
  for (const s of [1, -1]) cyl(g, '#4a4552', [s * 0.35, 0.45, -0.05], [0.025, 1.0, 0.025], [0, 0, s * 0.25], 'metal');
  box(g, '#2b2832', [0, 1.55, 0], [1.9, 1.3, 0.05], undefined, 'plain', 0.03); box(g, '#fdfaf2', [0, 1.55, 0.03], [1.78, 1.18, 0.03], undefined, 'cloth', 0.01);
};

export const SPRING: Record<string, (g: G) => void> = {
  /** he's asked for this to be emptied. Three weeks running */
  bin: (g) => {
    const m = new THREE.MeshStandardMaterial({ color: '#dfeaf2', transparent: true, opacity: 0.38, roughness: 0.1, side: THREE.DoubleSide });
    fluff(g, [0, 0.1, 0], 0.34, 40); fluff(g, [0.04, 0.24, 0], 0.26, 24);
    for (const [x, y, z, r] of [[-0.12, 0.3, 0.2, 0.6], [0.14, 0.25, 0.22, -0.9], [0.02, 0.36, 0.14, 0.2]]) put(g, TUBE('hairpin', [[-0.08, 0, 0], [0.07, 0.005, 0], [0.09, 0.02, 0], [0.07, 0.035, 0], [-0.07, 0.03, 0]], 0.006), paint('#2b2832', 'metal', 0.3), [x, y, z], 1, [0, 0, r]);
    cyl(g, '#d99a52', [0.12, 0.38, 0.06], [0.07, 0.03, 0.07], [0.5, 0, 0.3], 'cloth'); cyl(g, '#4f86c9', [-0.2, 0.2, 0.25], [0.045, 0.016, 0.045], [1.2, 0, 0], 'glaze', 0.2);
    put(g, LATHE('binwall', [[0.38, 0.02], [0.44, 0.06], [0.46, 0.55], [0.43, 0.57], [0.41, 0.08], [0.0, 0.03]], 30), m);
    put(g, TOR(0.06), paint('#2b2832', 'glaze', 0.3), [0, 0.56, 0], [0.45, 0.45, 0.5], [Math.PI / 2, 0, 0]); put(g, TOR(0.11, Math.PI), paint('#c81f2b', 'glaze', 0.3), [0, 0.56, 0], [0.44, 0.3, 0.44]);
  },
  village: (g) => village(g, false),
  villageburnt: (g) => village(g, true),
  /** it was made of wood */
  notus: (g) => { cyl(g, '#2b2420', [0, 0.4, 0], [0.04, 0.8, 0.04], [0, 0, 0.12], 'wood'); box(g, '#3a2e28', [-0.05, 0.86, 0.02], [0.62, 0.3, 0.05], [0, 0, 0.2], 'wood', 0.02); sph(g, '#ff8a3c', [0.24, 0.98, 0.04], [0.05, 0.03, 0.03]); put(g, TUBE('nsmoke', [[0, 0, 0], [0.05, 0.16, 0], [-0.03, 0.34, 0]], 0.022), glow('#8d8790', 0.6), [0.22, 1.0, 0]); },
  /** eleven metres, and that's only the first corner */
  hanky: (g) => { for (let k = 0; k < 9; k++) { const y = 0.07 + k * 0.1; put(g, geo(`hanky${k}`, () => { const q = new THREE.BoxGeometry(1.7 - k * 0.1, 0.09, 0.95 - k * 0.05, 22, 1, 10); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.03 * Math.sin(p.getX(i) * 5 + k) * Math.cos(p.getZ(i) * 5)); q.computeVertexNormals(); return q; }), paint(k % 2 ? '#fbf5e6' : '#4d8f8a', 'cloth'), [0.05 * Math.sin(k * 2), y, 0]); } },
  /** he finished it before we sat down */
  slides: (g) => { screen(g); box(g, '#2b3a70', [-0.32, 1.95, 0.05], [0.9, 0.1, 0.01], undefined, 'cloth', 0.004); for (let k = 0; k < 5; k++) box(g, k === 4 ? '#8f1d33' : '#8fa3cc', [-0.62 + k * 0.3, 1.1 + (0.1 + k * k * 0.035) / 2, 0.05], [0.2, 0.1 + k * k * 0.035, 0.01], undefined, 'cloth', 0.004); put(g, TUBE('slidearrow', [[-0.66, 1.3, 0], [-0.1, 1.42, 0], [0.62, 1.9, 0]], 0.022), paint('#c81f2b'), [0, 0, 0.07]); cone(g, '#c81f2b', [0.67, 1.945, 0.07], [0.06, 0.13, 0.02], [0, 0, -0.95]); },
  /** the last one. It was added on the day */
  slidegone: (g) => { screen(g); box(g, '#2b3a70', [-0.32, 1.95, 0.05], [0.9, 0.1, 0.01], undefined, 'cloth', 0.004); put(g, TUBE('slidelife', [[-0.72, 1.18, 0], [-0.5, 1.2, 0], [-0.36, 1.85, 0], [-0.24, 1.3, 0], [-0.12, 1.88, 0], [0.02, 1.25, 0], [0.12, 1.14, 0], [0.76, 1.14, 0]], 0.022, 60), paint('#c81f2b'), [0, 0, 0.06]); cyl(g, '#c9c08a', [0.55, 1.62, 0.05], [0.2, 0.02, 0.2], [Math.PI / 2, 0, 0], 'cloth'); for (const s of [1, -1]) { cyl(g, '#fdfbf0', [0.55 + s * 0.09, 1.67, 0.065], [0.085, 0.02, 0.085], [Math.PI / 2, 0, 0], 'cloth'); sph(g, '#1b1620', [0.55 + s * 0.09, 1.67, 0.08], [0.03, 0.03, 0.01]); } box(g, '#3f9a6a', [0.55, 1.8, 0.075], [0.34, 0.05, 0.02], undefined, 'cloth', 0.01); },
  /** all over the minutes of the last meeting */
  whitecloud: (g) => { for (let k = 0; k < 70; k++) { const a = rnd(k, 81) * 6.28; const r = rnd(k, 82); put(g, SPH(), glow('#ffffff', 0.2 + 0.4 * rnd(k, 84)), [Math.cos(a) * r * 1.2, 0.95 + rnd(k, 83) * 0.95, Math.sin(a) * r * 0.45 + 0.35], 0.1 + 0.2 * rnd(k, 85)).name = 'mote'; } for (let k = 0; k < 60; k++) sph(g, '#ffffff', [-1.2 + 2.4 * rnd(k, 86), 0.92, 0.05 + 0.4 * rnd(k, 87)], [0.09, 0.02, 0.06], undefined, 'cloth'); },
  cello: (g) => {
    const q = group(g, [0, 0.62, 0], [-0.15, 0, 0.14], 0.8); const w = paint('#9a4f26', 'glaze', 0.2);
    put(q, SPH(), w, [0, -0.2, 0], [0.33, 0.32, 0.12]); put(q, SPH(), w, [0, 0.22, 0], [0.25, 0.24, 0.11]); put(q, SPH(), w, [0, 0.02, 0], [0.19, 0.24, 0.11]);
    box(q, '#241c1a', [0, 0.55, 0.09], [0.06, 0.8, 0.035], undefined, 'glaze', 0.012); put(q, TOR(0.4), w, [0, 1.0, 0.07], [0.05, 0.05, 0.06]); box(q, '#d9b98a', [0, -0.08, 0.14], [0.16, 0.06, 0.02], undefined, 'wood', 0.008);
    for (let k = 0; k < 4; k++) cyl(q, '#e8e2d4', [-0.024 + k * 0.016, 0.42, 0.135], [0.003, 1.02, 0.003]);
    for (const s of [1, -1]) put(q, TUBE('fhole', [[0.02, 0.09, 0], [-0.015, 0.03, 0], [0.015, -0.03, 0], [-0.02, -0.09, 0]], 0.008), paint('#241c1a'), [s * 0.13, 0.0, 0.115], [s, 1, 1]);
    cyl(q, '#4a4552', [0, -0.62, 0], [0.012, 0.3, 0.012], undefined, 'metal'); cyl(q, '#6a3d28', [0.3, 0.1, 0.2], [0.012, 1.1, 0.012], [0.1, 0, 1.2], 'wood');
  },
  /** he took them off first. He was tidy */
  eyeshade: (g) => { put(g, geo('gvisor2', () => new THREE.CylinderGeometry(0.44, 0.34, 0.04, 26, 1, false, -1.25, 2.5)), paint('#3f9a6a', 'glaze', 0.25), [0, 0.1, 0.05], 1, [0.1, 0, 0]); put(g, TOR(0.09), paint('#2f6a4a', 'cloth'), [0, 0.09, -0.04], [0.27, 0.25, 0.3], [Math.PI / 2, 0, 0]); for (const s of [1, -1]) put(g, TOR(0.08), paint('#2b2832', 'glaze', 0.3), [0.55 + s * 0.13, 0.05, 0.2], [0.11, 0.11, 0.12], [Math.PI / 2 - 0.2, 0, 0]); box(g, '#2b2832', [0.55, 0.06, 0.2], [0.06, 0.02, 0.02], undefined, 'glaze', 0.006); },
};
export const SPRING_WIDTH: Record<string, number> = { bin: 0.5, village: 1.25, villageburnt: 1.25, notus: 0.4, hanky: 0.95, slides: 1.0, slidegone: 1.0, whitecloud: 1.2, cello: 0.4, eyeshade: 0.75 };
export const SPRING_TALL: Record<string, number> = { slides: 2.25, slidegone: 2.25, village: 1.35, villageburnt: 1.5, 'dusty=floorlamp': 1.9, 'dusty=chair': 1.4 };

/** anything that the Dust has been lying on: nobody can say what it was */
export function forgotten(o: THREE.Object3D, k0 = 1) {
  const box3 = new THREE.Box3().setFromObject(o);
  const grey = ['#8f8a94', '#a39ea6', '#84808a'].map((c) => paint(c, 'fuzz'));
  let n = 0;
  o.traverse((m) => { const q = m as THREE.Mesh; if (q.isMesh) { if ((q.material as THREE.Material).transparent) q.visible = false; else q.material = grey[n++ % 3]; } if (m.name === 'flame') m.visible = false; });
  // and it's settled wherever something was in the way
  o.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const w = box3.max.x - box3.min.x;
  const h = box3.max.y - box3.min.y;
  const at: THREE.Vector3[] = [];
  for (let k = 0; k < 60 / k0; k++) {
    ray.set(new THREE.Vector3(box3.min.x + w * rnd(k, 91), box3.min.y + h * rnd(k, 94), box3.max.z + 1), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObject(o, true).find((x) => x.object.visible);
    if (hit) at.push(o.worldToLocal(hit.point));
  }
  at.forEach((p, k) => {
    const r = (0.03 + 0.045 * rnd(k, 93)) * k0;
    put(o, SPH(), grey[k % 3], [p.x, p.y, p.z], [r * 1.3, r * 0.8, r * 0.6], [0, 0, k]);
  });
}
