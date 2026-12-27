import * as THREE from 'three';
import { written } from './props-small';
import { CONE4, FLAME, HALF, RBOX, SPH, TOR, CYL, CONE, geo, paint, put, type G, type Stuff, type V } from './paint';

import { MORE, saying, slip } from './props-more';
import { forgotten } from './props-spring';

// Things that lie around in his memories (and end up on his shelf).

/** what a thing of this colour is usually made of */
export function guess(color: string, metal = 0): Stuff {
  if (metal > 0.4) return 'metal';
  const h = { h: 0, s: 0, l: 0 };
  new THREE.Color(color).getHSL(h, THREE.SRGBColorSpace);
  const d = h.h * 360;
  if (h.s < 0.14 && h.l > 0.35 && h.l < 0.86) return 'stone';
  if (d > 62 && d < 165 && h.s > 0.15) return 'leaf';
  if (d > 14 && d < 40 && h.l < 0.6 && h.s > 0.16 && h.s < 0.62) return 'wood';
  if (d >= 40 && d < 56 && h.l > 0.5 && h.s < 0.75) return 'straw';
  return 'plain';
}
const mat = (c: string, rough?: number, metal = 0) => paint(c, guess(c, metal), rough, metal);
const sph = (p: G, c: string, at: V, s: V | number, r?: V, rough?: number) => put(p, SPH(), mat(c, rough), at, s, r);
const box = (p: G, c: string, at: V, s: V, r?: V, rough?: number, metal = 0) => put(p, RBOX(s[0], s[1], s[2], 0.02), mat(c, rough, metal), at, 1, r);
const cyl = (p: G, c: string, at: V, s: V, r?: V, rough?: number, metal = 0) => put(p, CYL(), mat(c, rough, metal), at, s, r);
const cone = (p: G, c: string, at: V, s: V, r?: V) => put(p, CONE(), mat(c), at, s, r);

const stripe = (p: G, c1: string, c2: string, n: number, at: V, size: [number, number]) => {
  for (let k = 0; k < n; k++) box(p, k % 2 ? c1 : c2, [at[0], at[1] + (k + 0.5) * (size[1] / n), at[2]], [size[0], size[1] / n, 0.03]);
};
/** the garment in question */
const pants = (g: G, at: V, k: number) => {
  const q = new THREE.Group();
  q.position.set(...at);
  q.scale.setScalar(k);
  g.add(q);
  const sh = geo('pants', () => { const s = new THREE.Shape(); s.moveTo(-0.34, 0.3); s.lineTo(0.34, 0.3); s.quadraticCurveTo(0.4, 0, 0.44, -0.26); s.quadraticCurveTo(0.26, -0.33, 0.12, -0.28); s.quadraticCurveTo(0.05, -0.08, 0, -0.06); s.quadraticCurveTo(-0.05, -0.08, -0.12, -0.28); s.quadraticCurveTo(-0.26, -0.33, -0.44, -0.26); s.quadraticCurveTo(-0.4, 0, -0.34, 0.3); const e = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 }); const p = e.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.05 * Math.sin(p.getX(i) * 8 + p.getY(i) * 5)); e.computeVertexNormals(); return e; });
  put(q, sh, paint('#d2333c', 'cloth'), [0, 0, -0.045]);
  put(q, RBOX(0.72, 0.09, 0.15, 0.03), paint('#fff4ec', 'cloth'), [0, 0.3, 0]);
  for (const [x, y] of [[-0.2, 0.12], [0.06, 0.16], [0.26, 0.04], [-0.3, -0.12], [0.3, -0.16], [-0.05, 0.02], [0.16, -0.12], [-0.18, -0.06]]) put(q, SPH(), paint('#fff4ec', 'cloth'), [x, y, 0.066 + 0.05 * Math.sin(x * 8 + y * 5)], [0.034, 0.034, 0.012]);
};
const line = (g: G) => { for (const x of [-1.35, 1.35]) { cyl(g, '#8a6238', [x, 0.9, 0], [0.045, 1.8, 0.045]); cyl(g, '#8a6238', [x, 1.68, 0], [0.03, 0.4, 0.03], [Math.PI / 2, 0, 0]); } put(g, geo('wline', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-1.35, 1.72, 0), new THREE.Vector3(-0.4, 1.63, 0), new THREE.Vector3(0.5, 1.63, 0), new THREE.Vector3(1.35, 1.72, 0)]), 20, 0.012, 6)), paint('#f3ead6', 'straw')); };
const shirtAndSock = (g: G) => {
  const s = geo('shirtline', () => { const q = new THREE.Shape(); q.moveTo(-0.16, 0.34); q.quadraticCurveTo(0, 0.26, 0.16, 0.34); q.lineTo(0.46, 0.2); q.lineTo(0.38, 0.0); q.lineTo(0.25, 0.07); q.lineTo(0.27, -0.4); q.lineTo(-0.27, -0.4); q.lineTo(-0.25, 0.07); q.lineTo(-0.38, 0.0); q.lineTo(-0.46, 0.2); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); });
  put(g, s, paint('#f7f1e6', 'cloth'), [-0.75, 1.28, -0.02]);
  put(g, geo('sockline', () => { const q = new THREE.Shape(); q.moveTo(-0.08, 0.3); q.lineTo(0.08, 0.3); q.lineTo(0.08, -0.08); q.quadraticCurveTo(0.3, -0.12, 0.28, -0.24); q.lineTo(-0.02, -0.26); q.quadraticCurveTo(-0.1, -0.2, -0.08, 0.3); return new THREE.ExtrudeGeometry(q, { depth: 0.07, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }); }), paint('#b3202f', 'cloth'), [0.0, 1.32, -0.03]);
  sph(g, '#fbf4ea', [-0.015, 1.11, 0.005], [0.085, 0.075, 0.055]); // the bit that didn't take
  for (const x of [-0.95, -0.55, 0.0]) box(g, '#d9b98a', [x, 1.64, 0.02], [0.035, 0.12, 0.03]);
};
/** him, as he would like to be remembered: with a tail */
const portrait = (g: G, flip = false) => {
  for (const s of [1, -1]) cyl(g, '#7a5638', [s * 0.42, 0.75, -0.08], [0.035, 1.5, 0.035], [0, 0, s * 0.12]);
  cyl(g, '#7a5638', [0, 0.75, -0.4], [0.035, 1.6, 0.035], [0.42, 0, 0]);
  box(g, '#7a5638', [0, 0.62, 0.02], [1.2, 0.06, 0.16]);
  const q = new THREE.Group(); q.position.set(0, 1.32, 0.02); q.rotation.set(-0.06, 0, flip ? Math.PI : 0); g.add(q);
  box(q, '#2f4a5c', [0, 0, 0], [1.0, 1.2, 0.05]);
  for (const s of [1, -1]) { box(q, '#d9b04a', [s * 0.54, 0, 0.02], [0.11, 1.4, 0.11], undefined, 0.3, 0.8); box(q, '#d9b04a', [0, s * 0.64, 0.02], [1.18, 0.11, 0.11], undefined, 0.3, 0.8); }
  const w = paint('#fbfaff', 'fuzz'); const k = paint('#1c1820', 'fuzz');
  const flat = (c: THREE.Material, x: number, y: number, a: number, b: number, r = 0, z = 0.035) => put(q, SPH(), c, [x, y, z], [a, b, 0.014], [0, 0, r]);
  for (let i = 0; i < 8; i++) flat(w, 0.2 + 0.2 * Math.sin(i * 0.36), -0.42 + i * 0.105, 0.13 - Math.abs(i - 5) * 0.012, 0.12);
  flat(w, -0.08, -0.36, 0.2, 0.24);
  flat(k, -0.18, -0.5, 0.08, 0.06, 0, 0.045); flat(k, 0.02, -0.5, 0.08, 0.06, 0, 0.045);
  for (const s of [1, -1]) put(q, CONE4(), w, [-0.08 + s * 0.15, 0.3, 0.036], [0.09, 0.32, 0.014], [0, 0, -s * 0.18]);
  flat(w, -0.08, 0.05, 0.27, 0.2, 0, 0.045); for (const s of [1, -1]) flat(w, -0.08 + s * 0.22, 0.0, 0.12, 0.09, s * 0.4, 0.044);
  flat(paint('#6a3a1e', 'glaze', 0.2), -0.18, 0.07, 0.042, 0.05, 0, 0.058); flat(paint('#120d12', 'glaze', 0.1), -0.18, 0.07, 0.022, 0.028, 0, 0.068);
  put(q, RBOX(0.1, 0.02, 0.02, 0.008), k, [0.03, 0.075, 0.06], 1, [0, 0, 0.12]); // a wink
  flat(k, -0.08, -0.02, 0.034, 0.024, 0, 0.066);
  put(q, RBOX(0.12, 0.016, 0.02, 0.006), k, [-0.05, -0.075, 0.06], 1, [0, 0, 0.25]);
};
const eye = (g: G, at: V, r: number, rim: string, iris: string) => {
  const q = new THREE.Group(); q.position.set(...at); q.scale.setScalar(r); g.add(q);
  put(q, SPH(), paint(rim, 'metal', 0.25), [0, 0, 0], [1.25, 1.25, 0.4]);
  put(q, SPH(), paint('#fdfbf6', 'glaze', 0.15), [0, 0, 0.12], [1.02, 1.02, 0.42]);
  put(q, SPH(), paint(iris, 'glaze', 0.1), [0, 0, 0.3], [0.78, 0.78, 0.32]);
  for (let k = 0; k < 14; k++) box(q, new THREE.Color(iris).multiplyScalar(0.6).getStyle(), [Math.cos(k * 0.449) * 0.52, Math.sin(k * 0.449) * 0.52, 0.545], [0.3, 0.035, 0.02], [0, 0, k * 0.449]);
  put(q, SPH(), paint('#120d12', 'glaze', 0.05), [0, 0, 0.5], [0.34, 0.34, 0.2]);
  put(q, SPH(), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [-0.26, 0.3, 0.63], 0.09);
};
const PROPS: Record<string, (g: THREE.Group) => void> = {
  soup: (g) => {
    cyl(g, '#3b3a44', [0, 0.42, 0], [0.55, 0.62, 0.55], undefined, 0.5, 0.5);
    cyl(g, '#d98a3a', [0, 0.72, 0], [0.5, 0.04, 0.5], undefined, 0.3);
    put(g, TOR(0.06), mat('#2b2a33', 0.5, 0.5), [0, 0.73, 0], [0.55, 0.55, 0.7], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 5; k++) sph(g, k % 2 ? '#e8b23a' : '#6fa355', [Math.sin(k * 2.4) * 0.3, 0.75, Math.cos(k * 2.4) * 0.3], 0.06);
    cyl(g, '#9a6237', [0.25, 1.02, 0.1], [0.03, 0.85, 0.03], [0, 0, -0.4]);
  },
  cheese: (g) => { put(g, geo('wheel', () => new THREE.CylinderGeometry(1, 1, 1, 30, 1, false, 0.4, 5.6)), mat('#f2c14e', 0.6), [0, 0.22, 0], [0.55, 0.4, 0.55]); cyl(g, '#d98f35', [0, 0.02, 0], [0.56, 0.03, 0.56]); for (const [x, z] of [[0.2, 0.2], [-0.25, 0.1], [0, -0.3]]) cyl(g, '#d9a53a', [x, 0.423, z], [0.07, 0.01, 0.07]); },
  banner: (g) => { cyl(g, '#7a5638', [0, 1.35, 0], [0.04, 2.7, 0.04]); stripe(g, '#a8323c', '#f3e8d2', 5, [0.45, 1.45, 0], [0.85, 1.15]); sph(g, '#d9b04a', [0, 2.74, 0], 0.08); },
  flagblue: (g) => { cyl(g, '#7a5638', [0, 1.35, 0], [0.04, 2.7, 0.04]); box(g, '#3f6b9a', [0.48, 2.05, 0], [0.92, 0.95, 0.03]); for (const y of [2.2, 1.95]) for (const s of [1, -1]) box(g, '#f3e8d2', [0.48 + s * 0.15, y, 0.02], [0.4, 0.11, 0.02], [0, 0, s * 0.7]); },
  whiteflag: (g) => { cyl(g, '#7a5638', [0, 1, 0], [0.03, 2, 0.03], [0, 0, 0.08]); box(g, '#fbfaf5', [0.28, 1.72, 0], [0.65, 0.5, 0.02], [0, 0.1, 0.06]); },
  letter: (g) => { box(g, '#f6ecd6', [0, 0.75, 0], [0.75, 1.0, 0.02], [-0.12, 0, 0.05]); for (let k = 0; k < 5; k++) box(g, '#8a7a68', [-0.03, 1.05 - k * 0.12, 0.05 - k * 0.012], [0.5 - (k % 2) * 0.12, 0.022, 0.01], [-0.12, 0, 0.05]); cyl(g, '#a8323c', [0.2, 0.38, 0.09], [0.09, 0.03, 0.09], [Math.PI / 2, 0, 0]); },
  map: (g) => { box(g, '#e9d3a2', [0, 0.72, 0], [1.5, 1.0, 0.02], [-0.25, 0, 0]); for (let k = 0; k < 7; k++) sph(g, '#a8323c', [-0.55 + k * 0.17, 0.6 + 0.2 * Math.sin(k * 1.3), 0.06 - 0.05 * Math.sin(k * 1.3)], 0.025); box(g, '#3d2b28', [0.6, 0.86, 0.0], [0.2, 0.03, 0.02], [0, 0, 0.8]); box(g, '#3d2b28', [0.6, 0.86, 0.0], [0.2, 0.03, 0.02], [0, 0, -0.8]); },
  ladder: (g) => { const l = new THREE.Group(); l.rotation.x = -0.22; g.add(l); for (const s of [1, -1]) cyl(l, '#8a6238', [s * 0.28, 1.6, 0], [0.045, 3.2, 0.045]); for (let k = 0; k < 7; k++) cyl(l, '#a57b4b', [0, 0.35 + k * 0.42, 0], [0.035, 0.56, 0.035], [0, 0, Math.PI / 2]); },
  catapult: (g) => { for (const s of [1, -1]) { box(g, '#7a5638', [s * 0.4, 0.35, 0], [0.12, 0.14, 1.7]); box(g, '#7a5638', [s * 0.4, 0.8, 0], [0.1, 0.9, 0.12]); for (const z of [0.6, -0.6]) cyl(g, '#5d3b28', [s * 0.55, 0.28, z], [0.28, 0.09, 0.28], [0, 0, Math.PI / 2]); } cyl(g, '#5d3b28', [0, 1.2, 0], [0.06, 0.9, 0.06], [0, 0, Math.PI / 2]); box(g, '#9a7146', [0, 1.35, -0.35], [0.1, 0.1, 1.9], [0.75, 0, 0]); put(g, HALF(), mat('#5d3b28'), [0, 2.05, -1.0], [0.26, 0.2, 0.26], [Math.PI, 0, 0]); },
  barrel: (g) => { put(g, geo('barrel', () => new THREE.LatheGeometry([[0, 0], [0.36, 0], [0.45, 0.45], [0.36, 0.95], [0, 0.95]].map(([x, y]) => new THREE.Vector2(x, y)), 24)), mat('#9a6b41'), [0, 0, 0]); for (const y of [0.16, 0.45, 0.76]) put(g, TOR(0.05), mat('#5b5e68', 0.4, 0.7), [0, y, 0], [0.43, 0.43, 0.6], [Math.PI / 2, 0, 0]); },
  crown: (g) => { cyl(g, '#d9b04a', [0, 0.14, 0], [0.34, 0.2, 0.34], undefined, 0.28, 0.85); for (let k = 0; k < 7; k++) { const a = k * 0.8976; put(g, CONE4(), mat('#d9b04a', 0.28, 0.85), [Math.sin(a) * 0.32, 0.34, Math.cos(a) * 0.32], [0.09, 0.26, 0.05], [0, a, 0]); sph(g, k % 2 ? '#a8323c' : '#4d8f8a', [Math.sin(a) * 0.345, 0.14, Math.cos(a) * 0.345], 0.045, undefined, 0.2); } },
  chest: (g) => { box(g, '#7a4f30', [0, 0.3, 0], [1.1, 0.6, 0.7]); put(g, geo('lid', () => new THREE.CylinderGeometry(1, 1, 1, 20, 1, false, 0, Math.PI)), mat('#8a5c39'), [0, 0.6, 0], [0.35, 1.1, 0.35], [0, 0, Math.PI / 2]); for (const x of [-0.4, 0, 0.4]) box(g, '#c79a4b', [x, 0.32, 0.36], [0.08, 0.62, 0.03], undefined, 0.35, 0.8); },
  gold: (g) => { for (let k = 0; k < 26; k++) cyl(g, '#e3b94a', [Math.sin(k * 2.4) * 0.09 * Math.sqrt(k), 0.05 + Math.max(0, 0.42 - Math.sqrt(k) * 0.09), Math.cos(k * 2.4) * 0.09 * Math.sqrt(k)], [0.1, 0.03, 0.1], [k % 3 ? 0.3 : 0, 0, k % 2 ? 0.3 : -0.2], 0.25, 0.85); },
  bed: (g) => { box(g, '#7a5638', [0, 0.25, 0], [1.3, 0.3, 2.1]); box(g, '#f3e8d2', [0, 0.48, 0], [1.2, 0.2, 2.0]); box(g, '#a8323c', [0, 0.53, 0.3], [1.28, 0.2, 1.4]); sph(g, '#ffffff', [0, 0.66, -0.75], [0.45, 0.13, 0.25]); box(g, '#7a5638', [0, 0.65, -1.05], [1.4, 1.1, 0.1]); },
  fence: (g) => { for (let k = -3; k <= 3; k++) box(g, '#a57b4b', [k * 0.36, 0.42, 0], [0.12, 0.85 + (k % 2 ? 0.06 : 0), 0.05]); for (const y of [0.28, 0.62]) box(g, '#8a6238', [0, y, -0.04], [2.5, 0.09, 0.04]); },
  sign: (g) => { cyl(g, '#7a5638', [0, 0.65, 0], [0.05, 1.3, 0.05]); box(g, '#c9a06a', [0.05, 1.25, 0.04], [1.0, 0.45, 0.06], [0, 0, 0.06]); for (let k = 0; k < 3; k++) box(g, '#4a3326', [0.03, 1.36 - k * 0.11, 0.08], [0.65 - k * 0.12, 0.03, 0.01], [0, 0, 0.06]); },
  torch: (g) => { cyl(g, '#5d3b28', [0, 0.8, 0], [0.05, 1.6, 0.05]); const m = new THREE.MeshBasicMaterial({ color: '#ffb347' }); const f = put(g, SPH(), m, [0, 1.75, 0], [0.13, 0.24, 0.13]); f.name = 'flame'; put(g, FLAME(), new THREE.MeshBasicMaterial({ color: '#fff0b8' }), [0, 1.7, 0.05], [0.07, 0.13, 0.08]).name = 'flame'; },
  fire: (g) => { for (let k = 0; k < 5; k++) cyl(g, '#5d3b28', [0, 0.1, 0], [0.06, 1.0, 0.06], [Math.PI / 2 - 0.15, k * 1.256, 0]); for (let k = 0; k < 4; k++) put(g, FLAME(), new THREE.MeshBasicMaterial({ color: k < 2 ? '#ff9a3c' : '#ffe08a' }), [(k % 2 ? 0.12 : -0.1), 0.4 + (k % 3) * 0.12, k > 1 ? 0.1 : 0], [0.17 - k * 0.025, 0.36 - k * 0.05, 0.16]).name = 'flame'; },
  anvil: (g) => { box(g, '#4b4f58', [0, 0.18, 0], [0.5, 0.36, 0.4], undefined, 0.45, 0.8); box(g, '#5b5f68', [0, 0.45, 0], [0.9, 0.22, 0.38], undefined, 0.4, 0.8); cone(g, '#5b5f68', [0.62, 0.47, 0], [0.13, 0.4, 0.13], [0, 0, -Math.PI / 2]); },
  barrow: (g) => { box(g, '#a57b4b', [0, 0.55, 0], [0.75, 0.35, 1.0], [0.1, 0, 0]); cyl(g, '#5d3b28', [0, 0.25, 0.7], [0.25, 0.08, 0.25], [0, 0, Math.PI / 2]); for (const s of [1, -1]) cyl(g, '#7a5638', [s * 0.3, 0.55, -0.8], [0.03, 0.8, 0.03], [Math.PI / 2 - 0.15, 0, 0]); },
  pie: (g) => { cyl(g, '#b9793f', [0, 0.14, 0], [0.5, 0.26, 0.5]); put(g, HALF(), mat('#dca560', 0.8), [0, 0.26, 0], [0.5, 0.2, 0.5]); for (let k = 0; k < 12; k++) sph(g, '#c98a48', [Math.sin(k * 0.5236) * 0.48, 0.28, Math.cos(k * 0.5236) * 0.48], [0.1, 0.06, 0.1]); },
  cake: (g) => { [[0.55, 0.18], [0.4, 0.5], [0.25, 0.8]].forEach(([r, y], k) => { cyl(g, k % 2 ? '#f7c9d4' : '#fff4e6', [0, y, 0], [r, 0.32, r]); put(g, TOR(0.1), mat('#ffffff'), [0, y + 0.16, 0], [r, r, 0.5], [Math.PI / 2, 0, 0]); }); sph(g, '#c9333b', [0, 1.03, 0], 0.08, undefined, 0.3); },
  fish: (g) => { sph(g, '#8fb4c9', [0, 0.35, 0], [0.55, 0.2, 0.13], [0, 0, 0.5], 0.3); put(g, CONE4(), mat('#7299b0', 0.3), [-0.5, 0.08, 0], [0.18, 0.3, 0.05], [0, 0, -1.1]); sph(g, '#1d1720', [0.36, 0.6, 0.1], 0.035); },
  basket: (g) => { put(g, geo('basket', () => new THREE.CylinderGeometry(0.42, 0.3, 0.45, 20, 1, true)), mat('#b88a52'), [0, 0.23, 0]); put(g, TOR(0.09, Math.PI), mat('#9a6b41'), [0, 0.45, 0], [0.4, 0.42, 0.4]); },
  bread: (g) => { for (let k = 0; k < 4; k++) sph(g, k % 2 ? '#c98a48' : '#d9a05c', [(k % 2) * 0.35 - 0.17, 0.16 + (k > 1 ? 0.24 : 0), k % 2 ? 0.1 : -0.05], [0.32, 0.17, 0.17], [0, k * 0.7, 0]); },
  egg: (g) => { sph(g, '#f1e3c4', [0, 0.55, 0], [0.42, 0.56, 0.42], undefined, 0.45); for (let k = 0; k < 6; k++) sph(g, '#7fae96', [Math.sin(k * 2.1) * 0.36, 0.4 + (k % 3) * 0.2, Math.cos(k * 2.1) * 0.36], [0.09, 0.09, 0.06]); },
  yarn: (g) => { ([[0, '#a8323c', 0.34], [0.55, '#4d8f8a', 0.26], [-0.45, '#d9b04a', 0.22]] as [number, string, number][]).forEach(([x, c, r]) => { sph(g, c, [x, r, 0], r); for (let k = 0; k < 4; k++) put(g, TOR(0.07), mat(c), [x, r, 0], r * 0.98, [k * 0.8, k, 0]); }); },
  scarf: (g) => { for (let k = 0; k < 14; k++) box(g, k % 2 ? '#a8323c' : '#f3e8d2', [-1.5 + k * 0.22, 0.06 + 0.05 * Math.sin(k), 0.1 * Math.sin(k * 0.8)], [0.22, 0.05, 0.42], [0, 0, 0.2 * Math.cos(k)]); },
  chair: (g) => { box(g, '#8a6238', [0, 0.55, 0], [0.8, 0.1, 0.75]); box(g, '#8a6238', [0, 1.15, -0.34], [0.8, 1.2, 0.1]); for (const x of [0.33, -0.33]) for (const z of [0.3, -0.3]) box(g, '#7a5638', [x, 0.25, z], [0.09, 0.5, 0.09]); },
  throne: (g) => { box(g, '#7d2f3f', [0, 0.6, 0.02], [1.0, 0.2, 0.85]); box(g, '#c79a4b', [0, 1.45, -0.4], [1.2, 2.2, 0.15], undefined, 0.35, 0.7); box(g, '#7d2f3f', [0, 1.4, -0.31], [0.9, 1.5, 0.08]); for (const s of [1, -1]) { box(g, '#c79a4b', [s * 0.56, 0.85, 0.02], [0.13, 0.13, 0.85], undefined, 0.35, 0.7); box(g, '#c79a4b', [s * 0.5, 0.25, 0], [0.16, 0.5, 0.85], undefined, 0.35, 0.7); sph(g, '#c79a4b', [s * 0.56, 2.62, -0.4], 0.12, undefined, 0.3); } },
  table: (g) => { box(g, '#8a6238', [0, 0.85, 0], [2.4, 0.1, 0.95]); for (const x of [1.05, -1.05]) for (const z of [0.35, -0.35]) box(g, '#7a5638', [x, 0.42, z], [0.12, 0.85, 0.12]); },
  feast: (g) => { PROPS.table(g); sph(g, '#c07a3f', [0, 1.05, 0], [0.4, 0.22, 0.25], undefined, 0.5); for (const s of [1, -1]) { cyl(g, '#d9b04a', [s * 0.65, 1.02, 0.15], [0.08, 0.24, 0.08], undefined, 0.3, 0.8); sph(g, s > 0 ? '#c9333b' : '#6fa355', [s * 0.9, 0.98, -0.1], 0.1, undefined, 0.4); } },
  chess: (g) => { box(g, '#8a6238', [0, 0.5, 0], [1.1, 1.0, 1.1]); for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) box(g, (x + z) % 2 ? '#f3e8d2' : '#4a3326', [x * 0.25 - 0.375, 1.02, z * 0.25 - 0.375], [0.25, 0.04, 0.25]); for (let k = 0; k < 6; k++) { const c = k % 2 ? '#fbf7ee' : '#2c2a32'; cyl(g, c, [(k % 3) * 0.3 - 0.3, 1.14, k > 2 ? 0.25 : -0.25], [0.06, 0.2, 0.06]); sph(g, c, [(k % 3) * 0.3 - 0.3, 1.28, k > 2 ? 0.25 : -0.25], 0.07); } },
  boat: (g) => { put(g, geo('hull', () => new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), mat('#8a5c39'), [0, 0.62, 0], [1.5, 0.62, 0.7]); put(g, TOR(0.05), mat('#6d452c'), [0, 0.62, 0], [1.5, 0.7, 1], [Math.PI / 2, 0, 0]); cyl(g, '#7a5638', [0, 1.6, 0], [0.05, 2.1, 0.05]); put(g, geo('sail', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.9, 0.3, 0, 1.5); s.closePath(); return new THREE.ShapeGeometry(s, 10); }), mat('#f3e8d2'), [0.06, 1.05, 0]); },
  bucket: (g) => { put(g, geo('bucket', () => new THREE.CylinderGeometry(0.3, 0.22, 0.45, 20, 1, true)), mat('#8f959f', 0.4, 0.7), [0, 0.23, 0]); cyl(g, '#7fb6d9', [0, 0.36, 0], [0.27, 0.02, 0.27], undefined, 0.15); put(g, TOR(0.04, Math.PI), mat('#6c727c', 0.4, 0.7), [0, 0.44, 0], [0.3, 0.32, 0.4]); },
  bell: (g) => { put(g, geo('bell', () => new THREE.LatheGeometry([[0.5, 0], [0.42, 0.12], [0.32, 0.45], [0.26, 0.72], [0.1, 0.82], [0, 0.83]].map(([x, y]) => new THREE.Vector2(x, y)), 26)), mat('#c79a4b', 0.3, 0.85), [0, 0.35, 0]); sph(g, '#7a5638', [0, 0.32, 0], 0.1); box(g, '#7a5638', [0, 1.35, 0], [1.4, 0.12, 0.12]); for (const s of [1, -1]) box(g, '#7a5638', [s * 0.65, 0.68, 0], [0.12, 1.36, 0.12]); },
  statue: (g) => { box(g, '#9d9aa3', [0, 0.25, 0], [1.0, 0.5, 1.0]); cyl(g, '#b3b0b9', [0, 1.0, 0], [0.3, 1.0, 0.3]); sph(g, '#b3b0b9', [0, 1.75, 0], [0.42, 0.36, 0.38]); for (const s of [1, -1]) cone(g, '#b3b0b9', [s * 0.24, 2.2, 0], [0.12, 0.5, 0.08], [0, 0, -s * 0.2]); cone(g, '#b3b0b9', [0, 1.68, 0.42], [0.12, 0.3, 0.1], [Math.PI / 2, 0, 0]); },
  rock: (g) => { sph(g, '#8b8791', [0, 0.35, 0], [0.7, 0.5, 0.6]); sph(g, '#9c98a2', [0.45, 0.2, 0.2], [0.35, 0.28, 0.32]); },
  flowers: (g) => { for (let k = 0; k < 9; k++) { const x = Math.sin(k * 2.4) * 0.13 * Math.sqrt(k + 1); const z = Math.cos(k * 2.4) * 0.1 * Math.sqrt(k + 1); const h = 0.32 + (k % 3) * 0.12; cyl(g, '#5d8f47', [x, h / 2, z], [0.015, h, 0.015]); for (let q = 0; q < 5; q++) sph(g, ['#f7c9d4', '#fff4e6', '#c9a7f0'][k % 3], [x + Math.sin(q * 1.257) * 0.06, h, z + Math.cos(q * 1.257) * 0.06], 0.04); sph(g, '#e8b23a', [x, h + 0.02, z], 0.035); } },
  pumpkin: (g) => { for (let k = 0; k < 8; k++) sph(g, '#e08a35', [Math.sin(k * 0.785) * 0.26, 0.36, Math.cos(k * 0.785) * 0.26], [0.22, 0.36, 0.22], undefined, 0.6); cyl(g, '#5d8f47', [0, 0.75, 0], [0.05, 0.18, 0.05], [0, 0, 0.3]); },
  turnip: (g) => { sph(g, '#f1e6ef', [0, 0.45, 0], [0.42, 0.42, 0.42]); sph(g, '#b86b9a', [0, 0.6, 0], [0.4, 0.3, 0.4]); for (let k = 0; k < 4; k++) sph(g, '#6fa355', [Math.sin(k * 1.6) * 0.12, 1.05, Math.cos(k * 1.6) * 0.12], [0.07, 0.28, 0.05], [Math.cos(k * 1.6) * 0.4, 0, -Math.sin(k * 1.6) * 0.4]); },
  book: (g) => { for (const s of [1, -1]) box(g, '#f6ecd6', [s * 0.32, 0.5, 0], [0.62, 0.85, 0.05], [-0.4, s * -0.25, 0]); box(g, '#7d2f3f', [0, 0.48, -0.06], [1.4, 0.95, 0.03], [-0.4, 0, 0]); for (const s of [1, -1]) for (let k = 0; k < 4; k++) box(g, '#8a7a68', [s * 0.33, 0.7 - k * 0.13, 0.0 + k * 0.05], [0.42, 0.02, 0.01], [-0.4, s * -0.25, 0]); },
  swordstone: (g) => { PROPS.rock(g); const s = new THREE.Group(); g.add(s); box(s, '#cfd5dd', [0, 1.2, 0], [0.12, 0.95, 0.04], undefined, 0.25, 0.85); box(s, '#b98a3e', [0, 1.7, 0], [0.45, 0.07, 0.09], undefined, 0.4, 0.8); cyl(s, '#5d3b28', [0, 1.9, 0], [0.045, 0.34, 0.045]); },
  balloon: (g) => { sph(g, '#c9333b', [0, 2.6, 0], [0.75, 0.9, 0.75], undefined, 0.6); for (let k = 0; k < 4; k++) cyl(g, '#7a5638', [Math.sin(k * 1.57 + 0.78) * 0.24, 1.3, Math.cos(k * 1.57 + 0.78) * 0.24], [0.012, 1.2, 0.012]); box(g, '#b88a52', [0, 0.55, 0], [0.55, 0.4, 0.55]); },
  drum: (g) => { cyl(g, '#a8323c', [0, 0.4, 0], [0.45, 0.6, 0.45]); cyl(g, '#f6ecd6', [0, 0.71, 0], [0.45, 0.03, 0.45]); put(g, TOR(0.07), mat('#d9b04a', 0.4, 0.6), [0, 0.7, 0], [0.45, 0.45, 0.6], [Math.PI / 2, 0, 0]); },
  scale: (g) => { cyl(g, '#c79a4b', [0, 0.75, 0], [0.04, 1.5, 0.04], undefined, 0.3, 0.8); box(g, '#c79a4b', [0, 1.48, 0], [1.3, 0.05, 0.05], [0, 0, 0.12], 0.3, 0.8); for (const s of [1, -1]) { cyl(g, '#c79a4b', [s * 0.62, 1.2 + s * 0.08, 0], [0.008, 0.55, 0.008]); put(g, HALF(), mat('#d9b04a', 0.3, 0.8), [s * 0.62, 0.95 + s * 0.08, 0], [0.26, 0.1, 0.26], [Math.PI, 0, 0]); } },
  tent: (g) => { cone(g, '#f3e8d2', [0, 1.1, 0], [1.3, 2.2, 1.3]); for (let k = 0; k < 4; k++) put(g, geo('stripe', () => new THREE.ConeGeometry(1, 1, 24, 1, true, 0, 0.42)), mat('#3f6b9a'), [0, 1.1, 0], [1.31, 2.21, 1.31], [0, k * 1.57, 0]); },
  mooncake: (g) => { for (let k = 0; k < 3; k++) cyl(g, '#c98a48', [k * 0.4 - 0.4, 0.12, (k % 2) * 0.15], [0.2, 0.16, 0.2]); },
  noodles: (g) => { cyl(g, '#a8323c', [0, 0.28, 0], [0.55, 0.4, 0.55], undefined, 0.35); cyl(g, '#d99a4c', [0, 0.485, 0], [0.5, 0.02, 0.5], undefined, 0.3); for (let k = 0; k < 6; k++) put(g, TOR(0.08, 4.6), mat('#f3d58b'), [-0.05, 0.5, 0], [0.1 + k * 0.05, 0.1 + k * 0.05, 0.3], [Math.PI / 2, 0, k]); sph(g, '#fbf5e6', [0.25, 0.51, 0.15], [0.14, 0.07, 0.14]); sph(g, '#f2a531', [0.25, 0.56, 0.15], [0.07, 0.04, 0.07]); for (const s of [0, 0.09]) cyl(g, '#5d3b28', [0.2 + s, 0.8, -0.1], [0.016, 0.95, 0.016], [0.3, 0, -0.9]); },
  tail: (g) => { sph(g, '#fbfaff', [0, 0.35, 0], [0.75, 0.28, 0.27], [0, 0, 0.25]); sph(g, '#fbfaff', [0.55, 0.55, 0], [0.32, 0.2, 0.2], [0, 0, 0.6]); },
  /** white, that day */
  sock: (g) => { const w = '#f8f4ec'; cyl(g, w, [0, 0.55, 0], [0.16, 0.6, 0.16]); sph(g, w, [0.14, 0.2, 0], [0.32, 0.17, 0.17]); for (const y of [0.76, 0.83]) cyl(g, '#ddd4c6', [0, y, 0], [0.168, 0.025, 0.168]); },
  jar: (g) => { cyl(g, '#cfe6ea', [0, 0.35, 0], [0.28, 0.62, 0.28], undefined, 0.1); cyl(g, '#d9a53a', [0, 0.26, 0], [0.25, 0.42, 0.25], undefined, 0.35); cyl(g, '#8a6238', [0, 0.7, 0], [0.29, 0.08, 0.29]); },
  mirror: (g) => { put(g, TOR(0.09), mat('#c79a4b', 0.3, 0.85), [0, 1.2, 0], [0.55, 0.8, 1]); put(g, geo('disc', () => new THREE.CircleGeometry(1, 32)), mat('#dfe9f2', 0.05, 0.9), [0, 1.2, 0.01], [0.54, 0.78, 1]); box(g, '#7a5638', [0, 0.2, 0], [0.7, 0.4, 0.4]); },
  wheel: (g) => { put(g, TOR(0.09), mat('#7a5638'), [0, 0.8, 0], 0.8); for (let k = 0; k < 4; k++) box(g, '#8a6238', [0, 0.8, 0], [1.55, 0.07, 0.07], [0, 0, k * 0.785]); },
  hole: (g) => { cyl(g, '#241c22', [0, 0.012, 0], [0.7, 0.01, 0.5]); for (let k = 0; k < 9; k++) sph(g, '#7a5a42', [Math.sin(k * 0.7) * 0.75, 0.06, Math.cos(k * 0.7) * 0.55], [0.17, 0.12, 0.15]); },
  stick: (g) => { cyl(g, '#8a6238', [0, 0.4, 0], [0.04, 1.6, 0.04], [0, 0, 1.2]); cyl(g, '#8a6238', [0.35, 0.62, 0], [0.025, 0.4, 0.025], [0, 0, 0.4]); },
  lantern: (g) => { for (const x of [0.16, -0.16]) for (const z of [0.16, -0.16]) cyl(g, '#4a3a30', [x, 0.4, z], [0.018, 0.5, 0.018]); box(g, '#4a3a30', [0, 0.14, 0], [0.42, 0.05, 0.42]); put(g, CONE4(), mat('#4a3a30'), [0, 0.76, 0], [0.33, 0.24, 0.33], [0, 0.785, 0]); put(g, TOR(0.08), mat('#4a3a30'), [0, 0.94, 0], 0.08); put(g, FLAME(), new THREE.MeshBasicMaterial({ color: '#ffd98a' }), [0, 0.38, 0], [0.1, 0.17, 0.1]).name = 'flame'; put(g, SPH(), new THREE.MeshBasicMaterial({ color: '#ffcf7a', transparent: true, opacity: 0.16, depthWrite: false }), [0, 0.4, 0], 0.75); },
  leaves: (g) => { for (let k = 0; k < 40; k++) sph(g, ['#c9632f', '#e09a3a', '#a8432c'][k % 3], [Math.sin(k * 2.4) * 0.11 * Math.sqrt(k), 0.05 + Math.max(0, 0.5 - Math.sqrt(k) * 0.085), Math.cos(k * 2.4) * 0.11 * Math.sqrt(k)], [0.11, 0.03, 0.08], [k, 0, k * 0.5]); },
  plate: (g) => { put(g, geo('plate', () => new THREE.LatheGeometry([[0, 0.02], [0.3, 0.03], [0.42, 0.09], [0.44, 0.1], [0.41, 0.11], [0.29, 0.055], [0, 0.045]].map(([x, y]) => new THREE.Vector2(x, y)), 36)), paint('#f7f3ea', 'glaze')); put(g, TOR(0.03), paint('#3f6b9a', 'glaze'), [0, 0.1, 0], [0.415, 0.415, 0.3], [Math.PI / 2, 0, 0]); for (let k = 0; k < 5; k++) put(g, SPH(), paint('#8a5a34', 'glaze'), [Math.sin(k * 2.4) * 0.17, 0.052, Math.cos(k * 2.4) * 0.15], [0.02 + 0.01 * (k % 2), 0.004, 0.02]); },
  dumpling: (g) => { const m = paint('#f3e2c0', 'skin', 0.5); put(g, SPH(), m, [0, 0.11, 0], [0.24, 0.13, 0.15]); for (let k = 0; k < 9; k++) { const a = (k / 8) * Math.PI; put(g, SPH(), m, [Math.cos(a) * 0.19, 0.17 + Math.sin(a) * 0.075, 0], [0.04, 0.055, 0.045], [0, 0, a - 1.57]); } put(g, SPH(), paint('#d9a35c', 'skin'), [0, 0.03, 0.02], [0.2, 0.035, 0.13]); },
  dumplings: (g) => { box(g, '#8a6238', [0, 0.36, 0], [1.3, 0.09, 0.8]); for (const x of [-0.55, 0.55]) for (const z of [-0.3, 0.3]) cyl(g, '#7a5638', [x, 0.17, z], [0.045, 0.34, 0.045]); const p = makeProp('plate'); p.position.set(0, 0.4, 0.02); g.add(p); const d = makeProp('dumpling'); d.position.set(0, 0.45, 0.02); d.scale.setScalar(1.1); g.add(d); },
  biscuits: (g) => { box(g, '#8a6238', [0, 0.36, 0], [1.3, 0.09, 0.8]); for (const x of [-0.55, 0.55]) for (const z of [-0.3, 0.3]) cyl(g, '#7a5638', [x, 0.17, z], [0.045, 0.34, 0.045]); const p = makeProp('plate'); p.position.set(0, 0.4, 0.02); g.add(p); const b = paint('#d39a55', 'skin'); put(g, CYL(), b, [-0.1, 0.475, 0.02], [0.13, 0.045, 0.13]); put(g, geo('halfbis', () => new THREE.CylinderGeometry(0.13, 0.13, 0.045, 20, 1, false, 0.6, 3.6)), b, [0.16, 0.475, 0.1]); for (let k = 0; k < 9; k++) put(g, SPH(), b, [Math.sin(k * 2.4) * 0.27, 0.46, 0.02 + Math.cos(k * 2.4) * 0.24], 0.012 + 0.008 * (k % 3)); for (let k = 0; k < 5; k++) put(g, SPH(), paint('#3c2015', 'glaze'), [-0.1 + Math.sin(k * 2.4) * 0.07, 0.5, 0.02 + Math.cos(k * 2.4) * 0.07], 0.016); },
  pants: (g) => { pants(g, [0, 0.4, 0], 1); },
  pantsfold: (g) => { box(g, '#8a6238', [0, 0.36, 0], [1.1, 0.09, 0.7]); for (const x of [-0.45, 0.45]) for (const z of [-0.26, 0.26]) cyl(g, '#7a5638', [x, 0.17, z], [0.045, 0.34, 0.045]); box(g, '#f7f1e6', [0, 0.42, 0], [0.72, 0.05, 0.52]); const m = paint('#d2333c', 'cloth'); for (let k = 0; k < 3; k++) put(g, RBOX(0.5, 0.06, 0.36, 0.028), m, [0, 0.475 + k * 0.058, 0]); for (let k = 0; k < 6; k++) put(g, SPH(), paint('#fff4ec', 'cloth'), [-0.18 + (k % 3) * 0.18, 0.622, k < 3 ? -0.08 : 0.08], [0.03, 0.006, 0.03]); put(g, TOR(0.3), paint('#f0cf6a', 'cloth'), [0, 0.63, 0], [0.05, 0.05, 0.05], [Math.PI / 2, 0, 0]); },
  washing: (g) => { line(g); shirtAndSock(g); pants(g, [0.72, 1.17, 0.02], 0.85); },
  washing2: (g) => { line(g); shirtAndSock(g); for (const x of [0.5, 0.94]) box(g, '#d9b98a', [x, 1.63, 0.02], [0.035, 0.12, 0.03]); },
  pantsflag: (g) => { cyl(g, '#7a5638', [0, 1.7, 0], [0.045, 3.4, 0.045]); sph(g, '#d9b04a', [0, 3.44, 0], 0.09, undefined, 0.3); pants(g, [0.5, 2.62, 0], 1.25); },
  scissors: (g) => { const m = paint('#d3d9e1', 'metal', 0.2); for (const s of [1, -1]) { const q = new THREE.Group(); q.rotation.z = s * 0.34; g.add(q); q.position.y = 0.7; put(q, geo('sblade', () => { const p = new THREE.Shape(); p.moveTo(-0.055, -0.05); p.lineTo(0.06, -0.05); p.lineTo(0.03, 0.75); p.lineTo(-0.02, 0.82); p.closePath(); return new THREE.ExtrudeGeometry(p, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1 }); }), m, [0, 0, s * 0.014]); box(q, '#d3d9e1', [0, -0.2, 0], [0.06, 0.34, 0.03], undefined, 0.2, 0.9); put(q, TOR(0.24), paint('#2b1d40', 'glaze'), [s * 0.05, -0.5, 0], [0.13, 0.17, 0.16]); } sph(g, '#e0b24a', [0, 0.7, 0.04], 0.045, undefined, 0.2); },
  spoons: (g) => { box(g, '#8a6238', [0, 0.36, 0], [1.3, 0.09, 0.8]); for (const x of [-0.55, 0.55]) for (const z of [-0.3, 0.3]) cyl(g, '#7a5638', [x, 0.17, z], [0.045, 0.34, 0.045]); for (let k = 0; k < 11; k++) { const q = new THREE.Group(); q.position.set(-0.55 + k * 0.11, 0.6, 0.12 + 0.04 * Math.sin(k * 2)); q.scale.setScalar(1.35); q.rotation.set(1.05, 0.12 * Math.sin(k * 3), 0); g.add(q); const m = k % 3 ? paint('#cfd5dd', 'metal', 0.2) : paint('#a57b4b', 'wood'); put(q, SPH(), m, [0, 0, -0.18], [0.042, 0.016, 0.062]); put(q, CYL(), m, [0, 0, 0.04], [0.011, 0.34, 0.011], [Math.PI / 2, 0, 0]); } },
  needle: (g) => { const q = new THREE.Group(); q.position.set(0, 0.62, 0); q.rotation.z = 0.5; g.add(q); cyl(q, '#d9b98a', [0, 0, 0], [0.022, 1.1, 0.022]); cone(q, '#d9b98a', [0, 0.6, 0], [0.022, 0.12, 0.022]); sph(q, '#c8553d', [0, -0.56, 0], 0.06, undefined, 0.3); },
  portrait: (g) => { portrait(g); },
  portraitflip: (g) => { portrait(g, true); },
  jumper: (g) => {
    line(g);
    const red = paint('#d2454c', 'cloth'); const cream = paint('#fff1dc', 'cloth');
    for (let k = 0; k < 9; k++) put(g, RBOX(0.86 - Math.abs(k - 4) * 0.012, 0.115, 0.16, 0.05), k % 3 === 1 ? cream : red, [0, 0.5 + k * 0.11, 0.02]);
    for (let k = 0; k < 4; k++) put(g, RBOX(0.36, 0.1, 0.17, 0.045), k % 2 ? cream : red, [0, 1.47 + k * 0.09, 0.02]);
    for (const s of [1, -1]) { for (let k = 0; k < 5; k++) put(g, RBOX(0.2, 0.15, 0.15, 0.05), k % 3 === 1 ? cream : red, [s * (0.48 + k * 0.13), 1.3 - k * 0.1, 0.02], 1, [0, 0, s * -0.65]); put(g, SPH(), paint('#2b1d22', 'cloth'), [s * 0.27, 1.12, 0.1], [0.06, 0.13, 0.02]); }
  },
  stainmap: (g) => { PROPS.map(g); const q = new THREE.Group(); q.position.set(0, 0.72, 0); q.rotation.x = -0.25; g.add(q); for (const [x, y, r] of [[-0.12, 0.08, 0.17], [0.02, 0.12, 0.13], [-0.2, -0.04, 0.1], [0.06, -0.02, 0.12], [0.2, -0.16, 0.035], [-0.02, -0.2, 0.05]]) put(q, SPH(), paint('#8a4f24', 'glaze', 0.3), [x, y, 0.012], [r, r * 0.86, 0.012]); },
  slipper: (g) => { put(g, SPH(), paint('#3f6b9a', 'cloth'), [0, 0.05, 0], [0.24, 0.05, 0.52]); put(g, HALF(), paint('#4f7fb3', 'cloth'), [0, 0.07, 0.17], [0.23, 0.2, 0.34]); put(g, SPH(), paint('#fff1dc', 'fuzz'), [0, 0.27, 0.2], 0.075); },
  turnipking: (g) => { PROPS.throne(g); const q = new THREE.Group(); q.position.set(0, 0.62, 0.06); q.scale.setScalar(0.92); g.add(q); PROPS.turnip(q); const c = new THREE.Group(); c.position.set(0, 0.8, 0); c.scale.setScalar(0.8); q.add(c); PROPS.crown(c); },
  turnips: (g) => { for (const [x, z, k] of [[-0.42, 0, 1], [0.44, 0.05, 0.92]]) { const q = new THREE.Group(); q.position.set(x, 0, z); q.scale.setScalar(k); q.rotation.y = x * 2; g.add(q); PROPS.turnip(q); } },
  railsword: (g) => { const q = new THREE.Group(); q.position.y = 0.12; g.add(q); const st = paint('#cfd5dd', 'metal', 0.25); put(q, RBOX(0.15, 1.25, 0.045, 0.02), st, [0, 0.95, 0]); cone(q, '#cfd5dd', [0, 1.68, 0], [0.075, 0.22, 0.024]); box(q, '#b98a3e', [0, 0.32, 0], [0.52, 0.08, 0.1], undefined, 0.4, 0.8); cyl(q, '#5d3b28', [0, 0.14, 0], [0.045, 0.32, 0.045]); for (const y of [0.55, 0.95, 1.35]) box(q, '#a57b4b', [0.17, y, 0], [0.22, 0.045, 0.045]); box(q, '#a57b4b', [0.28, 0.95, 0], [0.06, 1.0, 0.07]); put(q, SPH(), paint('#d2333c', 'cloth'), [0.28, 1.47, 0], 0.055); },
  noodleline: (g) => { put(g, geo('nline', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.3, 0.62, 0.52], [-0.95, 0.3, 0.55], [-0.55, 0.5, 0.42], [-0.2, 0.3, 0.55], [0.15, 0.48, 0.42], [0.45, 0.3, 0.55], [0.75, 0.75, 0.6], [0.98, 1.22, 0.55]].map((p) => new THREE.Vector3(p[0], p[1], p[2]))), 60, 0.032, 8)), paint('#f3d58b', 'glaze', 0.3)); },
  noodlethird: (g) => { PROPS.noodleline(g); put(g, geo('n3', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.0, 0.38, 0.48], [0.05, 0.1, 0.2], [-0.05, 0.6, -0.6], [0.1, 1.1, -1.4], [0.0, 2.6, -2.2]].map((p) => new THREE.Vector3(p[0], p[1], p[2]))), 50, 0.032, 8)), paint('#f3d58b', 'glaze', 0.3)); },
  secret: (g) => { const q = new THREE.Group(); q.position.set(0, 0.72, 0); q.rotation.set(-0.12, 0, -0.25); g.add(q); put(q, geo('bigleaf', () => { const s = new THREE.Shape(); s.moveTo(0, -0.6); s.bezierCurveTo(0.62, -0.35, 0.5, 0.35, 0, 0.72); s.bezierCurveTo(-0.5, 0.35, -0.62, -0.35, 0, -0.6); return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 18 }); }), paint('#e0813a', 'leaf'), [0, 0, 0]); cyl(q, '#8a4f24', [0, 0.02, 0.03], [0.012, 1.25, 0.012]); cyl(q, '#8a4f24', [0, -0.74, 0], [0.02, 0.3, 0.02]); for (let k = 0; k < 4; k++) box(q, '#5a2c14', [0.01, 0.26 - k * 0.15, 0.045], [0.44 - (k % 2) * 0.14, 0.03, 0.01]); },
  toaster: (g) => { put(g, RBOX(0.8, 0.52, 0.46, 0.12), paint('#cfd5dd', 'metal', 0.22), [0, 0.34, 0]); for (const z of [0.09, -0.09]) box(g, '#2b2a30', [0, 0.6, z], [0.56, 0.02, 0.07]); put(g, RBOX(0.46, 0.4, 0.06, 0.05), paint('#c98a48', 'straw'), [0, 0.72, 0.09]); put(g, RBOX(0.38, 0.32, 0.066, 0.04), paint('#efc98a', 'straw'), [0, 0.72, 0.09]); box(g, '#2b2a30', [0.43, 0.42, 0], [0.06, 0.07, 0.14]); },
  /** a door that looks back */
  eyedoor: (g) => {
    box(g, '#5a3a52', [0, 1.15, -0.05], [1.5, 2.3, 0.1]);
    for (let k = 0; k < 6; k++) put(g, RBOX(0.215, 2.1, 0.09, 0.02), paint(k % 2 ? '#3f6f73' : '#377075', 'wood'), [-0.55 + k * 0.22, 1.06, 0.02]);
    put(g, TOR(0.09, Math.PI), paint('#d9b04a', 'metal', 0.3), [0, 2.1, 0], [0.72, 0.5, 1]);
    for (const s of [1, -1]) cyl(g, '#d9b04a', [s * 0.72, 1.05, 0], [0.065, 2.1, 0.065], undefined, 0.3, 0.8);
    eye(g, [-0.27, 1.42, 0.1], 0.18, '#cfd5dd', '#7a4426'); eye(g, [0.27, 1.42, 0.1], 0.18, '#e3b94a', '#7fb4d6');
    sph(g, '#d9b04a', [0.4, 0.92, 0.12], 0.055, undefined, 0.25); box(g, '#c79a4b', [0, 0.05, 0.22], [1.6, 0.1, 0.5]);
  },
  bracelets: (g) => {
    box(g, '#7d2f3f', [0, 0.32, 0], [1.3, 0.14, 0.7]); for (const s of [1, -1]) { put(g, TOR(0.09), paint(s < 0 ? '#cfd5dd' : '#e3b94a', 'metal', 0.25), [s * 0.31, 0.62, -0.05], [0.24, 0.24, 0.26]); eye(g, [s * 0.31, 0.44, 0.1], 0.13, s < 0 ? '#cfd5dd' : '#e3b94a', s < 0 ? '#7a4426' : '#7fb4d6'); }
  },
  invite: (g) => {
    const q = new THREE.Group(); q.position.set(0, 0.62, 0); q.rotation.set(-0.16, 0, 0.06); g.add(q);
    box(q, '#fff1dc', [0, 0, 0], [1.15, 0.78, 0.04]);
    for (const s of [1, -1]) box(q, '#dcc3a0', [s * 0.27, 0.14, 0.026], [0.66, 0.018, 0.008], [0, 0, s * 0.6]);
    cyl(q, '#a8323c', [0, -0.05, 0.035], [0.13, 0.035, 0.13], [Math.PI / 2, 0, 0], 0.3); eye(q, [0, -0.05, 0.055], 0.062, '#a8323c', '#7fb4d6');
  },
  laidtable: (g) => {
    put(g, geo('cloth2', () => new THREE.LatheGeometry([[0, 0.88], [0.78, 0.88], [0.84, 0.82], [0.88, 0.45], [0.93, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)), 30)), new THREE.MeshStandardMaterial({ color: '#fffaf1', side: THREE.DoubleSide, roughness: 0.9 }), [0, 0, 0]);
    for (const s of [1, -1]) { cyl(g, '#f1e4d2', [s * 0.42, 0.9, 0.12], [0.24, 0.025, 0.24], undefined, 0.2); cyl(g, '#ffffff', [s * 0.42, 0.915, 0.12], [0.17, 0.02, 0.17], undefined, 0.2); cyl(g, '#d9b04a', [s * 0.42, 1.0, -0.28], [0.012, 0.18, 0.012], undefined, 0.3, 0.8); sph(g, '#a8323c', [s * 0.42, 1.14, -0.28], [0.075, 0.09, 0.075], undefined, 0.1); }
    cyl(g, '#fbf5e6', [0, 1.06, 0], [0.045, 0.32, 0.045]); put(g, FLAME(), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), [0, 1.29, 0], [0.04, 0.08, 0.04]).name = 'flame';
  },
  kite: (g) => { put(g, geo('kite', () => { const s = new THREE.Shape(); s.moveTo(0, 0.7); s.lineTo(0.45, 0.1); s.lineTo(0, -0.7); s.lineTo(-0.45, 0.1); s.closePath(); return new THREE.ShapeGeometry(s); }), mat('#e08a35'), [0.4, 2.5, 0], 1, [0, 0, -0.4]); for (let k = 0; k < 5; k++) sph(g, k % 2 ? '#a8323c' : '#4d8f8a', [0.05 - k * 0.12, 1.75 - k * 0.2, 0], [0.09, 0.05, 0.03]); },
};
Object.assign(PROPS, MORE);
export const PROP_NAMES = Object.keys(PROPS);
export const isProp = (n: string) => PROP_NAMES.includes(n.replace(/^dusty=/, '')) || /^(says|written)=[A-Z0-9_!?-]{1,24}$/.test(n) || /^slip=\S{1,60}$/.test(n);
export function makeProp(name: string): THREE.Group {
  if (name.startsWith('says=')) {
    const q = new THREE.Group();
    saying(q, name.slice(5));
    return q;
  }
  if (name.startsWith('written=')) {
    const q = new THREE.Group();
    written(q, name.slice(8));
    return q;
  }
  if (name.startsWith('dusty=')) {
    const q = makeProp(name.slice(6));
    forgotten(q, name.includes('parcel') ? 0.55 : 1); // on something flat it's finer
    return q;
  }
  if (name.startsWith('slip=')) {
    const q = new THREE.Group();
    slip(q, name.slice(5).replaceAll('_', ' ').split('/'));
    return q;
  }
  const f = PROPS[name];
  if (!f) throw new Error(`unknown prop ${name}`);
  const g = new THREE.Group();
  f(g);
  return g;
}
