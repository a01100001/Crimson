import * as THREE from 'three';
import { letters } from './letters';
import { CAPS, FLAME, HALF, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, rnd, sph, type G, type V } from './paint';

// Small lost things, the kind that turns up behind a sofa, and what they were
// kept in. Everything here is made of few pieces, because they come in crowds.

const ring = (g: G, c: string, at: V, r: number, t = 0.2, tilt = 0, st: 'metal' | 'cloth' | 'glaze' | 'plain' = 'metal') => put(g, TOR(t), paint(c, st, 0.3), at, r, [tilt, 0, 0]);
const eyes = (g: G, at: V, gap: number, r = 0.03) => { for (const s of [1, -1]) sph(g, '#17131a', [at[0] + s * gap, at[1], at[2]], r, undefined, 'glaze', 0.05); };
/** something from the farm set: a body, four pegs, and paint that stops at the seam */
const peggy = (g: G, c: string, o: { long?: number; y?: number; legs?: string; three?: boolean } = {}) => {
  const y = o.y ?? 0.26;
  put(g, CAPS(0.13, o.long ?? 0.2), paint(c, 'glaze', 0.4), [0, y, 0], 1, [0, 0, Math.PI / 2]);
  for (const [x, z] of [[0.12, 0.07], [0.12, -0.07], [-0.12, 0.07], [-0.12, -0.07]]) { const bit = o.three && x > 0 && z > 0; cyl(g, o.legs ?? c, [x, bit ? 0.14 : 0.08, z], [0.036, bit ? 0.05 : 0.17, 0.036], undefined, 'glaze', 0.4); }
};
const turtle = (g: G, shell: string, skin: string) => {
  put(g, HALF(), paint(shell, 'metal', 0.35), [0, 0.12, 0], [0.27, 0.24, 0.23]);
  for (const [x, y, z] of [[0, 0.33, 0.06], [0.13, 0.26, 0.12], [-0.13, 0.26, 0.12], [0, 0.22, 0.2]] as V[]) sph(g, '#d8a640', [x, y, z], [0.045, 0.03, 0.045], undefined, 'metal');
  sph(g, skin, [0.32, 0.2, 0.04], [0.1, 0.09, 0.085], undefined, 'glaze', 0.3); eyes(g, [0.37, 0.23, 0.1], 0.02, 0.018);
  for (const [x, z] of [[0.17, 0.17], [-0.17, 0.17], [0.17, -0.15], [-0.17, -0.15]]) sph(g, skin, [x, 0.06, z], [0.07, 0.06, 0.06], undefined, 'glaze');
  // the key
  cyl(g, '#d8a640', [-0.31, 0.2, 0], [0.016, 0.14, 0.016], [0, 0, Math.PI / 2], 'metal');
  for (const s of [1, -1]) ring(g, '#d8a640', [-0.41, 0.2 + s * 0.065, 0], 0.055, 0.3);
};
const duck = (g: G, c: string) => { sph(g, c, [0, 0.17, 0], [0.24, 0.17, 0.18], undefined, 'glaze', 0.15); sph(g, c, [0.13, 0.4, 0], 0.135, undefined, 'glaze', 0.15); sph(g, '#f08a2c', [0.27, 0.38, 0], [0.07, 0.025, 0.06], undefined, 'glaze'); cone(g, c, [-0.24, 0.27, 0], [0.07, 0.15, 0.08], [0, 0, 0.7], 'glaze'); sph(g, '#17131a', [0.19, 0.44, 0.1], 0.022, undefined, 'glaze'); };
const lying = (g: G, y = 0.06) => group(g, [0, y, 0], [0, 0, Math.PI / 2 - 0.08]);

const S: Record<string, (g: G) => void> = {
  /** lead. Somebody trod on him */
  dent: (g) => {
    cyl(g, '#6f7686', [0, 0.02, 0], [0.14, 0.04, 0.14], undefined, 'metal');
    for (const s of [1, -1]) { cyl(g, '#a9b0bb', [s * 0.05, 0.13, 0], [0.04, 0.2, 0.045], undefined, 'metal'); put(g, CAPS(0.035, 0.14), paint('#a9b0bb', 'metal'), [s * 0.13, 0.31, 0.02], 1, [0, 0, s * 0.25]); }
    cyl(g, '#a9b0bb', [0, 0.31, 0], [0.1, 0.2, 0.075], undefined, 'metal'); box(g, '#3f6b9a', [0, 0.3, 0.075], [0.12, 0.16, 0.02], undefined, 'glaze', 0.008);
    cyl(g, '#b4bbc7', [0, 0.48, 0], [0.085, 0.15, 0.085], undefined, 'metal'); box(g, '#0f0c12', [0, 0.49, 0.082], [0.11, 0.018, 0.012], undefined, 'plain', 0.004); sph(g, '#6f7686', [0.06, 0.53, 0.05], [0.035, 0.03, 0.03], undefined, 'metal');
    cyl(g, '#cfd5dd', [-0.17, 0.36, 0.05], [0.009, 0.42, 0.009], undefined, 'metal'); box(g, '#d8a640', [-0.17, 0.24, 0.05], [0.09, 0.014, 0.014], undefined, 'metal', 0.004);
  },
  /** nobody knows either */
  spud: (g) => { sph(g, '#c49a62', [0, 0.17, 0], [0.24, 0.17, 0.16], [0, 0, 0.1], 'skin'); for (let k = 0; k < 6; k++) sph(g, '#93703f', [0.17 * Math.sin(k * 2.4), 0.17 + 0.09 * Math.cos(k * 1.7), 0.14 - 0.03 * (k % 2)], [0.018, 0.012, 0.01]); put(g, TUBE('sprout', [[0, 0, 0], [0.02, 0.06, 0], [0.0, 0.11, 0]], 0.014), paint('#b9cf8a', 'leaf'), [0.13, 0.29, 0]); },
  chessking: (g) => { put(g, LATHE('smking', [[0, 0], [0.16, 0], [0.16, 0.05], [0.1, 0.09], [0.065, 0.16], [0.055, 0.34], [0.1, 0.37], [0.06, 0.4], [0.1, 0.52], [0, 0.55]], 26), paint('#f1e2c0', 'wood', 0.35)); box(g, '#f1e2c0', [0, 0.6, 0], [0.03, 0.12, 0.03], undefined, 'wood', 0.006); box(g, '#f1e2c0', [0, 0.61, 0], [0.09, 0.03, 0.03], undefined, 'wood', 0.006); },
  windup: (g) => turtle(g, '#7d2340', '#b7ab7e'),
  /** the same toy, wound all the way up, with somebody's birthday on it */
  windupheir: (g) => { turtle(g, '#232a4d', '#9fae6c'); cyl(g, '#fbf1d8', [-0.06, 0.45, 0], [0.026, 0.2, 0.026], undefined, 'glaze'); for (let k = 0; k < 3; k++) ring(g, '#e88aa2', [-0.06, 0.39 + k * 0.05, 0], 0.028, 0.25, Math.PI / 2 - 0.3, 'plain'); put(g, FLAME(), glow('#ffb53a'), [-0.06, 0.6, 0], [0.024, 0.045, 0.024]).name = 'flame'; },
  fishfly: (g) => { put(g, TUBE('smhook', [[0.16, 0.34, 0], [-0.02, 0.33, 0], [-0.17, 0.26, 0], [-0.19, 0.12, 0], [-0.08, 0.05, 0], [0.02, 0.13, 0]], 0.012, 30), paint('#4a4f5a', 'metal')); cyl(g, '#8a7a5c', [0.02, 0.33, 0], [0.032, 0.24, 0.032], [0, 0, Math.PI / 2], 'fuzz'); for (const s of [1, -1]) { const w = put(g, SPH(), glow('#dff0ea', 0.6), [0.04, 0.45, s * 0.03], [0.05, 0.13, 0.008], [0, 0, 0.3]); w.name = 'wing'; } for (let k = 0; k < 9; k++) cyl(g, k % 2 ? '#a8323c' : '#d9b04a', [0.11, 0.33, 0], [0.004, 0.24, 0.004], [k * 0.35, 0, 0.25], 'fuzz'); for (const s of [-1, 0, 1]) put(g, TUBE('smtail', [[0, 0, 0], [-0.13, 0.05, 0], [-0.24, 0.13, 0]], 0.006), paint('#7a6a4a'), [-0.1, 0.35, 0], 1, [0, s * 0.3, 0]); eyes(g, [0.16, 0.36, 0.02], 0.0, 0.02); },
  pairofgloves: (g) => { for (const s of [1, -1]) { const q = group(g, [s * 0.14, 0, s * 0.03], [0, 0, -s * 0.12]); cyl(q, '#fbf8f0', [0, 0.08, 0], [0.075, 0.15, 0.045], undefined, 'cloth'); ring(q, '#e0b24a', [0, 0.05, 0], 0.075, 0.12, Math.PI / 2, 'cloth'); sph(q, '#fbf8f0', [0, 0.21, 0], [0.095, 0.1, 0.045], undefined, 'cloth'); for (let k = 0; k < 4; k++) put(q, CAPS(0.024, 0.09), paint('#fbf8f0', 'cloth'), [-0.066 + k * 0.044, 0.34 - 0.012 * Math.abs(k - 1.5), 0]); put(q, CAPS(0.024, 0.07), paint('#fbf8f0', 'cloth'), [-s * 0.115, 0.23, 0], 1, [0, 0, s * 0.8]); } },
  squeakbird: (g) => { sph(g, '#5f9ad0', [0, 0.2, 0], [0.2, 0.19, 0.18], undefined, 'glaze', 0.25); sph(g, '#f3e8d2', [0, 0.16, 0.09], [0.13, 0.13, 0.11], undefined, 'glaze', 0.3); cone(g, '#f0a030', [0, 0.25, 0.21], [0.035, 0.08, 0.035], [Math.PI / 2, 0, 0], 'glaze'); for (const s of [1, -1]) { sph(g, '#fdfbf6', [s * 0.07, 0.3, 0.15], [0.042, 0.042, 0.025], undefined, 'glaze'); sph(g, '#17131a', [s * 0.065, 0.295, 0.172], 0.016); box(g, '#2b3a55', [s * 0.07, 0.345, 0.165], [0.09, 0.018, 0.02], [0, 0, s * 0.4], 'plain', 0.005); sph(g, '#4a80b8', [s * 0.19, 0.2, 0], [0.04, 0.1, 0.1], undefined, 'glaze'); } cyl(g, '#d8d2ca', [0, 0.02, 0], [0.03, 0.03, 0.03], undefined, 'metal'); },
  /** he was a knight afterwards */
  pfft: (g) => { sph(g, '#e8708a', [0, 0.09, 0], [0.28, 0.085, 0.26], undefined, 'glaze', 0.3); box(g, '#e8708a', [0, 0.06, 0.32], [0.12, 0.025, 0.18], undefined, 'glaze', 0.01); ring(g, '#c9506c', [0, 0.09, 0], 0.27, 0.06, Math.PI / 2, 'glaze'); for (const s of [1, -1]) box(g, '#fff1dc', [s * 0.08, 0.17, 0.03], [0.09, 0.012, 0.03], [0.1, 0, -s * 0.1], 'plain', 0.005); },
  /** it's lost its jumper */
  hotwater: (g) => { box(g, '#4f9a6a', [0, 0.25, 0], [0.36, 0.44, 0.09], [-0.12, 0, 0], 'glaze', 0.045); for (let k = 0; k < 6; k++) box(g, '#418458', [-0.125 + k * 0.05, 0.25, 0.05], [0.014, 0.36, 0.01], [-0.12, 0, 0], 'glaze', 0.004); cyl(g, '#4f9a6a', [0, 0.51, -0.03], [0.055, 0.09, 0.035], undefined, 'glaze'); cyl(g, '#2b2832', [0, 0.58, -0.03], [0.045, 0.05, 0.045], undefined, 'glaze'); },
  /** he came for the wool */
  realmoth: (g) => { put(g, CAPS(0.04, 0.16), paint('#d8cdbb', 'fuzz'), [0, 0.2, 0], 1, [0.2, 0, 0]); for (const s of [1, -1]) { sph(g, '#b8a78c', [s * 0.15, 0.26, -0.02], [0.15, 0.13, 0.012], [0, 0, s * 0.4], 'fuzz'); sph(g, '#cdbfa8', [s * 0.1, 0.12, -0.02], [0.09, 0.09, 0.012], undefined, 'fuzz'); sph(g, '#5b4a3a', [s * 0.17, 0.27, 0.0], [0.035, 0.035, 0.012], undefined, 'fuzz'); put(g, TUBE('smfeel', [[0, 0, 0], [0.05, 0.08, 0.02], [0.11, 0.11, 0.03]], 0.007), paint('#8a7a62', 'fuzz'), [s * 0.02, 0.32, 0.03], [s, 1, 1]); } eyes(g, [0, 0.31, 0.045], 0.025, 0.015); },
  /** which is why there were no teeth */
  pcmouse: (g) => { put(g, HALF(), paint('#d9d5c8', 'glaze', 0.45), [0, 0.01, 0], [0.16, 0.13, 0.25]); box(g, '#b8b3a4', [0, 0.115, 0.12], [0.012, 0.03, 0.17], [0.4, 0, 0], 'plain', 0.003); cyl(g, '#4a4a55', [0, 0.125, 0.12], [0.026, 0.02, 0.026], [0, 0, Math.PI / 2]); put(g, TUBE('smcord', [[0, 0.04, -0.24], [0.1, 0.02, -0.34], [0.26, 0.015, -0.28], [0.34, 0.02, -0.05], [0.42, 0.015, 0.08]], 0.014, 30), paint('#d9d5c8')); },
  hankie: (g) => { const c = geo('smhank', () => { const q = new THREE.PlaneGeometry(0.62, 0.62, 18, 18); q.rotateX(-Math.PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setXYZ(i, x * (1 - 0.35 * r), Math.max(0.015, 0.42 - r * 1.25 + 0.05 * Math.sin(Math.atan2(z, x) * 5) * r * 3), z * (1 - 0.35 * r)); } q.computeVertexNormals(); return q; }); put(g, c, paint('#fdfcf8', 'cloth')); },
  /** somebody's been chewing his foot */
  farmgoat: (g) => { peggy(g, '#efe6d4', { three: true }); sph(g, '#efe6d4', [0.24, 0.42, 0], [0.085, 0.08, 0.065], undefined, 'glaze', 0.4); for (const s of [1, -1]) put(g, TUBE('smhorn', [[0, 0, 0], [-0.03, 0.07, 0], [-0.1, 0.1, 0]], 0.014), paint('#7a6a55', 'glaze'), [0.23, 0.48, s * 0.03]); cone(g, '#cfc3ab', [0.28, 0.33, 0], [0.025, 0.08, 0.02], [Math.PI, 0, 0], 'glaze'); eyes(g, [0.28, 0.44, 0.055], 0, 0.014); cyl(g, '#efe6d4', [0.17, 0.35, 0], [0.05, 0.14, 0.05], [0, 0, -0.5], 'glaze'); },
  farmcow: (g) => { peggy(g, '#fbf5ea', { long: 0.26, y: 0.28 }); for (const [x, y, z] of [[0.05, 0.34, 0.1], [-0.12, 0.26, 0.12], [-0.05, 0.4, 0.02]] as V[]) sph(g, '#2b2527', [x, y, z], [0.07, 0.05, 0.03], undefined, 'glaze'); sph(g, '#fbf5ea', [0.29, 0.38, 0], [0.1, 0.085, 0.08], undefined, 'glaze'); sph(g, '#e8a3a8', [0.37, 0.35, 0], [0.045, 0.05, 0.065], undefined, 'glaze'); eyes(g, [0.32, 0.42, 0.065], 0, 0.014); },
  /** they were woolly. They're stuck together now */
  farmsheep: (g) => { [[-0.2, 0, 0], [0.17, 0, 0.03], [0, 0.0, -0.15]].forEach(([x, y, z], i) => { const q = group(g, [x, y, z], [0, i * 0.5 - 0.3, 0], 0.82); peggy(q, '#f3d9cd', { legs: '#4a4038' }); sph(q, '#4a4038', [0.22, 0.33, 0], [0.06, 0.055, 0.05], undefined, 'glaze'); for (let k = 0; k < 4; k++) sph(q, '#fbf8f0', [-0.1 + k * 0.05, 0.38, 0.03 * (k % 2)], [0.025, 0.018, 0.025], undefined, 'fuzz'); }); },
  soapgoose: (g) => { const c = '#f6eef8'; sph(g, c, [0, 0.13, 0], [0.24, 0.13, 0.15], undefined, 'glaze', 0.25); put(g, TUBE('smneck', [[0.14, 0.16, 0], [0.21, 0.3, 0], [0.17, 0.42, 0], [0.22, 0.48, 0]], 0.045), paint(c, 'glaze', 0.25)); sph(g, c, [0.23, 0.49, 0], 0.062, undefined, 'glaze', 0.25); sph(g, '#e8d3ee', [0.31, 0.48, 0], [0.045, 0.018, 0.03], undefined, 'glaze'); for (const [x, y, r] of [[-0.2, 0.3, 0.05], [-0.1, 0.36, 0.03], [-0.28, 0.2, 0.035]]) put(g, SPH(), glow('#ffffff', 0.4), [x, y, 0.1], r); },
  bathduck: (g) => duck(g, '#f7c92e'),
  otherduck: (g) => { duck(g, '#f3b81f'); ring(g, '#d2454c', [0.08, 0.29, 0], 0.12, 0.25, Math.PI / 2, 'cloth'); },
  owlkey: (g) => { ring(g, '#cfd5dd', [0, 0.55, 0], 0.075, 0.14); for (let k = 0; k < 2; k++) ring(g, '#cfd5dd', [0, 0.45 - k * 0.04, 0], 0.026, 0.3); box(g, '#a8703a', [0, 0.23, 0], [0.26, 0.34, 0.07], undefined, 'glaze', 0.03); sph(g, '#fdfbf6', [0.062, 0.29, 0.04], [0.055, 0.055, 0.015], undefined, 'glaze'); sph(g, '#17131a', [0.062, 0.29, 0.052], 0.024); ring(g, '#6a4326', [-0.062, 0.29, 0.038], 0.045, 0.18, 0, 'plain'); cone(g, '#f0a030', [0, 0.23, 0.05], [0.024, 0.05, 0.02], [Math.PI, 0, 0]); for (let k = 0; k < 3; k++) box(g, '#8a5a2c', [-0.06 + k * 0.06, 0.13, 0.037], [0.035, 0.05, 0.008], undefined, 'plain', 0.004); },
  stickers: (g) => { put(g, TOR(0.42), paint('#fbf6e8', 'plain'), [0, 0.2, 0], [0.14, 0.14, 0.24]); box(g, '#fbf6e8', [0.22, 0.012, 0], [0.42, 0.008, 0.13], undefined, 'plain', 0.003); const star = geo('smstar', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + Math.PI / 2; const r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }); }); for (let k = 0; k < 3; k++) put(g, star, paint('#e8b82e', 'metal', 0.25), [0.1 + k * 0.13, 0.018, 0], 0.05, [-Math.PI / 2, 0, 0]); for (let k = 0; k < 4; k++) put(g, star, paint('#e8b82e', 'metal', 0.25), [Math.sin(k * 0.9 - 1.3) * 0.15, 0.2 + Math.cos(k * 0.9 - 1.3) * 0.15, 0.1], 0.045); },
  fishmagnet: (g) => { sph(g, '#8fb4c9', [0, 0.24, 0.02], [0.22, 0.12, 0.05], undefined, 'glaze', 0.2); cone(g, '#6f97ad', [-0.25, 0.24, 0.02], [0.1, 0.13, 0.03], [0, 0, -Math.PI / 2], 'glaze'); sph(g, '#fdfbf6', [0.12, 0.27, 0.065], 0.032, undefined, 'glaze'); sph(g, '#17131a', [0.125, 0.27, 0.09], 0.014); for (let k = 0; k < 5; k++) sph(g, '#c3dbe6', [0.02 - 0.045 * k, 0.25 - 0.03 * (k % 2), 0.066], [0.02, 0.026, 0.008], undefined, 'glaze'); cyl(g, '#2b2832', [0.02, 0.12, -0.05], [0.12, 0.03, 0.12], [Math.PI / 2, 0, 0], 'plain'); },
  /** what's left of one, anyway */
  honeystick: (g) => { const q = lying(g, 0.09); cyl(q, '#b9824a', [0, 0.14, 0], [0.02, 0.4, 0.02], undefined, 'wood'); for (let k = 0; k < 5; k++) cyl(q, k % 2 ? '#a8703a' : '#c9955a', [0, -0.1 - k * 0.036, 0], [0.075 - 0.012 * Math.abs(k - 2), 0.024, 0.075 - 0.012 * Math.abs(k - 2)], undefined, 'wood'); sph(g, '#f0a92e', [0.2, 0.03, 0.05], [0.1, 0.025, 0.07], undefined, 'glaze', 0.05); },
  pompom: (g) => { for (let k = 0; k < 46; k++) { const u = 1 - (2 * (k + 0.5)) / 46, a = k * 2.4, r = Math.sqrt(1 - u * u); sph(g, k % 3 ? '#4b4652' : '#5d5766', [Math.cos(a) * r * 0.15, 0.18 + u * 0.15, Math.sin(a) * r * 0.15], [0.055, 0.045, 0.055], undefined, 'fuzz'); } },
  pincushion: (g) => { put(g, HALF(), paint('#a8553c', 'cloth'), [0, 0.01, 0], [0.23, 0.2, 0.21]); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.2 * Math.sqrt((k + 0.5) / 14); const q = group(g, [Math.cos(a) * r * 0.9, 0.17 * Math.cos(r * 5) + 0.05, Math.sin(a) * r * 0.9], [Math.sin(a) * r * 4, 0, -Math.cos(a) * r * 4]); cyl(q, '#cfd5dd', [0, 0.07, 0], [0.005, 0.16, 0.005], undefined, 'metal'); sph(q, ['#d2454c', '#f0cf6a', '#4d8f8a', '#fbf5e6'][k % 4], [0, 0.155, 0], 0.018, undefined, 'glaze'); } },
  umbrellatip: (g) => { const q = group(g, [0, 0.03, 0], [0, 0, 0.12]); cyl(q, '#c9ced6', [0, 0.52, 0], [0.018, 0.16, 0.018], undefined, 'metal'); for (let k = 0; k < 6; k++) { const a = k * 1.047; put(q, geo('smgore', () => { const s = new THREE.Shape(); s.moveTo(0, 0.45); s.lineTo(0.12, 0.05); s.quadraticCurveTo(0, 0.12, -0.12, 0.05); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }); }), paint(k % 2 ? '#1f1c26' : '#2b2734', 'cloth'), [Math.sin(a) * 0.03, 0, Math.cos(a) * 0.03], 1, [k === 2 ? -0.9 : -0.28, a, 0]).rotation.order = 'YXZ'; } },
  /** she used to have so much hair */
  balddoll: (g) => { for (const s of [1, -1]) { put(g, CAPS(0.045, 0.12), paint('#e8b490', 'glaze', 0.4), [s * 0.07, 0.1, 0.02]); put(g, CAPS(0.035, 0.13), paint('#e8b490', 'glaze', 0.4), [s * 0.16, 0.28, 0], 1, [0, 0, s * 0.9]); } cone(g, '#7fae5c', [0, 0.27, 0], [0.13, 0.24, 0.11], undefined, 'cloth'); sph(g, '#e8b490', [0, 0.47, 0], [0.135, 0.125, 0.12], undefined, 'glaze', 0.35); for (let k = 0; k < 12; k++) sph(g, '#c98f6c', [0.09 * Math.cos(k * 2.4) * ((k % 3) / 2), 0.585 - 0.012 * (k % 3), 0.07 * Math.sin(k * 2.4) * ((k % 3) / 2)], 0.007); for (let k = 0; k < 2; k++) put(g, TUBE('smtuft', [[0, 0, 0], [0.02, 0.08, 0], [0.07, 0.13, 0]], 0.006), paint('#f08a2c', 'fuzz'), [0.03 - k * 0.05, 0.58, 0], [k ? -1 : 1, 1, 1]); eyes(g, [0, 0.48, 0.115], 0.045, 0.018); },
  /** four and a half centimetres. They looked up to him */
  soldier: (g) => { const c = '#5d7a45'; sph(g, c, [0, 0.015, 0], [0.17, 0.02, 0.13], undefined, 'plain'); for (const s of [1, -1]) cyl(g, c, [s * 0.055, 0.15, s * 0.03], [0.042, 0.28, 0.045], [s * 0.12, 0, 0]); cyl(g, c, [0, 0.38, 0], [0.095, 0.22, 0.07]); sph(g, c, [0, 0.56, 0], 0.07); put(g, HALF(), paint(c), [0, 0.575, 0], [0.095, 0.085, 0.1]); cyl(g, c, [0.02, 0.4, 0.11], [0.018, 0.46, 0.018], [0, 0, 1.2]); for (const s of [1, -1]) put(g, CAPS(0.032, 0.14), paint(c), [s * 0.11, 0.4, 0.06], 1, [-0.9, 0, s * 0.4]); },
  cork: (g) => { cyl(g, '#c99a63', [0, 0.14, 0], [0.1, 0.27, 0.1], undefined, 'wood'); cyl(g, '#8f2a40', [0, 0.02, 0], [0.101, 0.04, 0.101], undefined, 'wood'); for (let k = 0; k < 7; k++) sph(g, '#94683b', [Math.sin(k * 0.9 - 2.6) * 0.1, 0.08 + 0.028 * k, Math.abs(Math.cos(k * 0.9 - 2.6)) * 0.1], [0.012, 0.016, 0.006]); },
  /** two centimetres, and still taking minutes */
  stub: (g) => { const q = group(g, [0, 0.08, 0], [0, 0, 1.35]); put(q, geo('smhex', () => new THREE.CylinderGeometry(1, 1, 1, 6)), paint('#e0a92e', 'glaze', 0.35), [0, 0, 0], [0.065, 0.2, 0.065]); cone(q, '#ecd0a2', [0, 0.16, 0], [0.062, 0.13, 0.062], undefined, 'wood'); cone(q, '#2b2832', [0, 0.205, 0], [0.022, 0.05, 0.022]); cyl(q, '#cfd5dd', [0, -0.12, 0], [0.067, 0.06, 0.067], undefined, 'metal'); cyl(q, '#e8909c', [0, -0.17, 0], [0.06, 0.06, 0.06], undefined, 'cloth'); },
  eggtimer: (g) => { put(g, HALF(), paint('#fbf5ea', 'glaze', 0.2), [0, 0.2, 0], [0.17, 0.27, 0.17]); put(g, HALF(), paint('#d2454c', 'glaze', 0.2), [0, 0.19, 0], [0.17, 0.19, 0.17], [Math.PI, 0, 0]); for (let k = 0; k < 13; k++) box(g, '#fbf5ea', [Math.sin(k * 0.24 - 1.44) * 0.167, 0.15, Math.cos(k * 0.24 - 1.44) * 0.167], [0.007, k % 3 ? 0.03 : 0.055, 0.008], [0, k * 0.24 - 1.44, 0], 'plain', 0.002); cone(g, '#17131a', [0, 0.225, 0.172], [0.018, 0.04, 0.01], [Math.PI, 0, 0]); },
  /** it knows one song */
  musicbox: (g) => { box(g, '#8a4f3a', [0, 0.11, 0], [0.42, 0.2, 0.28], undefined, 'wood', 0.015); box(g, '#a8323c', [0, 0.212, 0], [0.37, 0.01, 0.23], undefined, 'cloth', 0.004); box(g, '#8a4f3a', [0, 0.33, -0.17], [0.42, 0.26, 0.025], [-0.25, 0, 0], 'wood', 0.01); cyl(g, '#d9b04a', [0, 0.25, 0.02], [0.05, 0.22, 0.05], [0, 0, Math.PI / 2], 'metal'); for (let k = 0; k < 12; k++) sph(g, '#fff1c0', [-0.09 + 0.018 * k, 0.29 + 0.01 * (k % 2), 0.04], 0.008, undefined, 'metal'); cyl(g, '#d9b04a', [0.26, 0.12, 0], [0.012, 0.1, 0.012], [0, 0, Math.PI / 2], 'metal'); cyl(g, '#d9b04a', [0.31, 0.16, 0], [0.012, 0.09, 0.012], undefined, 'metal'); sph(g, '#2b2832', [0.31, 0.21, 0], 0.024, undefined, 'glaze'); },
  /** ask again later */
  fortune: (g) => { sph(g, '#17131f', [0, 0.23, 0], 0.22, undefined, 'glaze', 0.06); cyl(g, '#2f4fa8', [0, 0.25, 0.2], [0.095, 0.03, 0.095], [Math.PI / 2 - 0.1, 0, 0], 'glaze', 0.1); put(g, geo('smtri', () => new THREE.CylinderGeometry(1, 1, 1, 3)), paint('#dfe6ff', 'plain'), [0, 0.255, 0.218], [0.06, 0.008, 0.06], [Math.PI / 2 - 0.1, 0, 0]); cyl(g, '#4a4552', [0, 0.02, 0], [0.1, 0.04, 0.1], undefined, 'plain'); },
  farmman: (g) => { cyl(g, '#6fa06a', [0, 0.012, 0], [0.13, 0.024, 0.13]); for (const s of [1, -1]) { cyl(g, '#3f5a8a', [s * 0.05, 0.13, 0], [0.043, 0.22, 0.045], undefined, 'glaze', 0.4); put(g, CAPS(0.03, 0.15), paint('#c0453a', 'glaze', 0.4), [s * 0.125, 0.31, 0], 1, [0, 0, s * 0.2]); } cyl(g, '#c0453a', [0, 0.32, 0], [0.095, 0.18, 0.07], undefined, 'glaze', 0.4); box(g, '#3f5a8a', [0, 0.29, 0.065], [0.11, 0.12, 0.02], undefined, 'glaze', 0.006); sph(g, '#e8b490', [0, 0.48, 0], [0.075, 0.08, 0.075], undefined, 'glaze'); sph(g, '#d9d2c4', [0, 0.545, 0], [0.03, 0.012, 0.03], undefined, 'glaze'); eyes(g, [0, 0.49, 0.07], 0.027, 0.011); },
  /** he was going to be a jumper */
  halfknit: (g) => { for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (r < 7 || c > r - 5) sph(g, r % 4 < 2 ? '#7a8fb0' : '#f0d9a8', [-0.18 + c * 0.045, 0.44 - r * 0.045, 0.02 * Math.sin(r + c * 0.6)], [0.018, 0.028, 0.014], [0, 0, c % 2 ? 0.5 : -0.5], 'cloth'); for (const s of [1, -1]) { cyl(g, '#d9b98a', [s * 0.05, 0.47, s * 0.02], [0.012, 0.56, 0.012], [0, 0, Math.PI / 2 + s * 0.12], 'wood'); sph(g, '#c8553d', [s * 0.33, 0.47 + 0.035 * s * s, s * 0.02], 0.026, undefined, 'glaze'); } put(g, TUBE('smyarn', [[0.16, 0.06, 0], [0.24, 0.02, 0.05], [0.34, 0.02, 0], [0.42, 0.03, 0.06]], 0.011), paint('#7a8fb0', 'cloth')); },
  /** retired */
  button: (g) => { const q = group(g, [0, 0.2, 0], [-0.25, 0, 0]); cyl(q, '#7b2f55', [0, 0, 0], [0.2, 0.05, 0.2], [Math.PI / 2, 0, 0], 'glaze', 0.2); ring(q, '#8f3a66', [0, 0, 0.025], 0.17, 0.12, 0, 'glaze'); for (const [x, y] of [[0.05, 0.05], [-0.05, 0.05], [0.05, -0.05], [-0.05, -0.05]]) sph(q, '#2b1420', [x, y, 0.024], [0.022, 0.022, 0.008]); },
  /** somebody bent it while they were on the phone */
  clip: (g) => { put(g, TUBE('smclip', [[-0.05, 0.02, 0], [-0.06, 0.24, 0], [-0.12, 0.44, 0.02], [-0.02, 0.55, 0.03], [0.05, 0.42, 0.02], [0.03, 0.2, 0], [0.14, 0.05, 0], [0.24, 0.16, 0], [0.2, 0.34, 0.03], [0.32, 0.46, 0.04]], 0.013, 60), paint('#b8bec9', 'metal', 0.25)); },
  sponge: (g) => { box(g, '#e6c25a', [0, 0.13, 0], [0.4, 0.22, 0.26], [0, 0.2, 0], 'cloth', 0.06); for (let k = 0; k < 16; k++) sph(g, '#b8923a', [-0.15 + 0.3 * rnd(k, 5), 0.06 + 0.15 * rnd(k, 6), 0.125 - 0.05 * (rnd(k, 5) - 0.3)], 0.012 + 0.012 * rnd(k, 7)); for (let k = 0; k < 4; k++) sph(g, '#9fd0ee', [-0.2 + k * 0.13, 0.012, 0.2], [0.035, 0.008, 0.03], undefined, 'glaze', 0.05); },
  dollkettle: (g) => { put(g, LATHE('smket', [[0, 0], [0.14, 0], [0.18, 0.06], [0.17, 0.15], [0.09, 0.22], [0, 0.23]], 26), paint('#4d8f8a', 'glaze', 0.2)); sph(g, '#e8c04a', [0, 0.25, 0], 0.028, undefined, 'glaze'); put(g, TUBE('smspout', [[0.15, 0.08, 0], [0.24, 0.13, 0], [0.27, 0.22, 0]], 0.026), paint('#4d8f8a', 'glaze', 0.2)); put(g, TOR(0.12, Math.PI), paint('#2b2832', 'plain'), [0, 0.18, 0], [0.13, 0.17, 0.13]); for (let k = 0; k < 3; k++) sph(g, '#fff1dc', [-0.07 + k * 0.07, 0.1, 0.165], 0.02, undefined, 'glaze'); },
  /** nobody has opened it. It might be important */
  surprise: (g) => { sph(g, '#fbf5ea', [0, 0.2, 0], [0.15, 0.2, 0.15], undefined, 'glaze', 0.15); for (let k = 0; k < 12; k++) sph(g, '#e8762e', [Math.sin(k * 0.524) * 0.147, 0.17 + 0.02 * (k % 2), Math.cos(k * 0.524) * 0.147], [0.045, 0.05, 0.016], [0, k * 0.524, 0], 'glaze'); ring(g, '#d9b04a', [0, 0.03, 0], 0.09, 0.2, Math.PI / 2); },
  /** it's still on */
  trainlamp: (g) => { cyl(g, '#2f3b36', [0, 0.02, 0], [0.07, 0.04, 0.07], undefined, 'metal'); cyl(g, '#2f3b36', [0, 0.24, 0], [0.018, 0.44, 0.018], undefined, 'metal'); put(g, SPH(), glow('#ffdf94'), [0, 0.52, 0], [0.055, 0.07, 0.055]); put(g, SPH(), glow('#ffcf6b', 0.22), [0, 0.52, 0], 0.15); cone(g, '#2f3b36', [0, 0.61, 0], [0.08, 0.06, 0.08], undefined, 'metal'); },
  kazoo: (g) => { const q = lying(g, 0.09); cyl(q, '#d2454c', [0, 0, 0], [0.055, 0.42, 0.045], undefined, 'glaze', 0.2); cyl(q, '#d9b04a', [0.05, 0.03, 0], [0.04, 0.06, 0.04], [0, 0, Math.PI / 2], 'metal'); ring(q, '#d9b04a', [0, 0.2, 0], 0.055, 0.2, Math.PI / 2); },
  dollshoe: (g) => { sph(g, '#a8323c', [0.06, 0.07, 0], [0.17, 0.07, 0.085], undefined, 'cloth'); cyl(g, '#a8323c', [-0.05, 0.14, 0], [0.075, 0.14, 0.075], undefined, 'cloth'); ring(g, '#fff1dc', [-0.05, 0.21, 0], 0.075, 0.2, Math.PI / 2, 'cloth'); sph(g, '#f0cf6a', [0.08, 0.14, 0.03], 0.025, undefined, 'glaze'); },
};
export const SMALL_NAMES = Object.keys(S);

// ------------------------------------------------------------------ and where they were kept

const CARD = '#b98a5c';
const tape = (g: G, at: V, s: V) => box(g, '#d9bd86', at, s, undefined, 'glaze', 0.004);
const walls = (g: G, open: boolean) => {
  const W = 1.7, H = 0.86, D = 1.15;
  if (!open) box(g, CARD, [0, H / 2, 0], [W, H, D], undefined, 'cloth', 0.015);
  else {
    for (const s of [1, -1]) { box(g, CARD, [0, H / 2, (s * D) / 2], [W, H, 0.03], undefined, 'cloth', 0.008); box(g, CARD, [(s * W) / 2, H / 2, 0], [0.03, H, D], undefined, 'cloth', 0.008); }
    box(g, '#8f6640', [0, 0.02, 0], [W, 0.03, D], undefined, 'cloth', 0.008);
  }
  // a corner that somebody has sat on, a hole to carry it by, and old tape
  sph(g, '#5d4028', [0, 0.6, D / 2 + 0.012], [0.16, 0.05, 0.012]);
  tape(g, [0, 0.14, D / 2 + 0.016], [0.16, 0.3, 0.01]);
  for (const [x, y, r] of [[-0.6, 0.3, 0.4], [0.55, 0.2, -0.3], [0.66, 0.66, 0.9]]) put(g, TUBE('smcrease', [[-0.1, 0, 0], [0, 0.012, 0], [0.12, 0, 0]], 0.005), paint('#9a7046'), [x, y, D / 2 + 0.014], 1, [0, 0, r]);
};
const lid = (g: G, at: V, r: V = [0, 0, 0], k = 1) => { const q = group(g, at, r, k); box(q, '#c4976a', [0, 0, 0], [1.8, 0.16, 1.25], undefined, 'cloth', 0.015); tape(q, [0, 0.082, 0], [1.78, 0.006, 0.13]); return q; };
const crayon = (g: G, k: string, pts: V[], c: string, at: V, s: V | number, r = 0.016) => put(g, TUBE(k, pts, r, 46), paint(c, 'plain', 0.9), at, s);
/** by somebody who was very small, and very sure */
const crayonFox = (g: G, at: V, k: number) => {
  const q = group(g, at, [0, 0, 0.05], k), o = '#e07a2c', d = '#4a2f2a';
  crayon(q, 'cfhead', [[-0.3, 0.42, 0], [-0.4, 0.82, 0], [-0.16, 0.64, 0], [0.14, 0.66, 0], [0.4, 0.86, 0], [0.32, 0.4, 0], [0.04, 0.14, 0], [-0.28, 0.4, 0]], o, [0, 0, 0], 1);
  crayon(q, 'cfbody', [[-0.12, 0.2, 0], [-0.3, -0.3, 0], [-0.22, -0.52, 0], [0.24, -0.5, 0], [0.3, -0.28, 0], [0.12, 0.2, 0]], o, [0, 0, 0], 1);
  crayon(q, 'cftail', [[0.26, -0.44, 0], [0.62, -0.42, 0], [0.76, -0.05, 0], [0.62, 0.2, 0], [0.52, -0.1, 0], [0.3, -0.28, 0]], o, [0, 0, 0], 1);
  for (let i = 0; i < 9; i++) crayon(q, `cfs${i}`, [[-0.24 + i * 0.05, -0.44, 0], [-0.18 + i * 0.048, -0.1, 0]], '#f0a056', [0, 0, -0.004], 1, 0.012);
  for (const s of [1, -1]) { sph(q, d, [s * 0.13, 0.47, 0.012], [0.035, 0.045, 0.01]); crayon(q, 'cfleg', [[0, 0, 0], [0.01, -0.14, 0], [0.07, -0.15, 0]], d, [s * 0.12, -0.5, 0], 1); }
  sph(q, d, [0.02, 0.27, 0.012], [0.05, 0.035, 0.01]); crayon(q, 'cfsmile', [[-0.12, 0.22, 0.004], [0.02, 0.17, 0.004], [0.16, 0.23, 0.004]], d, [0, 0, 0], 1, 0.012);
};

export const SMALL: Record<string, (g: G) => void> = {
  ...Object.fromEntries(SMALL_NAMES.map((k) => [`small=${k}`, S[k]])),
  /** it was under his bed */
  parcel: (g) => { walls(g, false); lid(g, [0, 0.88, 0]); },
  /** ... with a line of light all the way round */
  parcelajar: (g) => { walls(g, true); lid(g, [0.02, 0.96, -0.04], [-0.1, 0, 0.02]); box(g, '#3a2718', [0, 0.45, 0], [1.6, 0.8, 1.0], undefined, 'plain', 0.01); put(g, geo('smslit', () => new THREE.BoxGeometry(1.66, 0.05, 0.02)), glow('#ffe2a0'), [0, 0.875, 0.575]); },
  /** ... with a very long, very straight line on it */
  parcelline: (g) => { SMALL.parcel(g); for (let k = 0; k < 42; k++) sph(g, '#ffffff', [-0.8 + k * 0.039, 0.972, 0.16 + 0.008 * Math.sin(k * 2.3)], [0.032, 0.02, 0.03], undefined, 'cloth'); for (let k = 0; k < 18; k++) sph(g, '#ffffff', [-0.8 + 1.6 * rnd(k, 21), 0.965, 0.05 + 0.28 * rnd(k, 22)], 0.011, undefined, 'cloth'); },
  /** ... with the lid off, at last */
  parcelopen: (g) => {
    walls(g, true); lid(g, [1.3, 0.56, -0.42], [0.1, 0.35, 1.18]);
    put(g, geo('smin', () => new THREE.BoxGeometry(1.6, 0.02, 1.05)), glow('#fff2cc'), [0, 0.5, 0]);
    for (let k = 0; k < 4; k++) put(g, geo('smbeam', () => new THREE.CylinderGeometry(1.5, 0.72, 2.3, 30, 1, true)), glow('#ffe9b0', 0.09), [0, 1.7, 0], [1 - k * 0.2, 1, 0.75 - k * 0.14]);
    for (let k = 0; k < 26; k++) put(g, SPH(), glow('#fff6da', 0.85), [-0.8 + 1.6 * rnd(k, 31), 0.8 + 1.9 * rnd(k, 32), -0.4 + 0.8 * rnd(k, 33)], 0.012 + 0.012 * rnd(k, 34)).name = 'mote';
  },
  /** the lid from above: what it says is written in marker, and who it's for in crayon */
  parcellid: (g) => { box(g, '#c4976a', [0, 1.35, -0.05], [3.5, 2.45, 0.08], undefined, 'cloth', 0.03); tape(g, [0, 2.32, 0.0], [3.48, 0.26, 0.01]); for (let k = 0; k < 9; k++) put(g, TUBE('smcrease2', [[-0.2, 0, 0], [0, 0.02, 0], [0.24, 0, 0]], 0.006), paint('#a57a4c'), [-1.5 + 3 * rnd(k, 41), 0.3 + 2 * rnd(k, 42), 0], 1, [0, 0, k * 1.3]); crayonFox(g, [0.95, 0.98, 0.01], 0.86); },
  /** it makes a very good roof */
  parcelhouse: (g) => {
    walls(g, false); const q = lid(g, [0, 1.12, 0.04], [0.2, 0, 0.03], 1.12); void q;
    for (const x of [-0.72, 0.72]) for (const z of [-0.42, 0.42]) cyl(g, '#8a6238', [x, 0.96, z], [0.03, 0.26, 0.03], undefined, 'wood');
    box(g, '#6a4030', [-0.34, 0.29, 0.585], [0.36, 0.56, 0.02], undefined, 'wood', 0.01); sph(g, '#e0b24a', [-0.22, 0.28, 0.605], 0.022, undefined, 'metal'); box(g, '#ffe3a0', [0.36, 0.46, 0.585], [0.36, 0.3, 0.02], undefined, 'plain', 0.01); for (const [a, b] of [[0.02, 0.32], [0.38, 0.02]]) box(g, '#8a6238', [0.36, 0.46, 0.6], [a, b, 0.012], undefined, 'wood', 0.003);
    for (let k = 0; k < 9; k++) sph(g, ['#e88aa2', '#fff1dc', '#e8c84a'][k % 3], [0.16 + k * 0.05, 0.29 + 0.02 * (k % 2), 0.62], 0.035, undefined, 'cloth');
  },
  /** forty-three pairs of them. It was dark, so that's all there was */
  manyeyes: (g) => { for (let k = 0; k < 43; k++) { const r = k % 9, c = Math.floor(k / 9); const x = -3.1 + r * 0.76 + 0.3 * (rnd(k, 51) - 0.5) + (c % 2) * 0.3, y = 0.22 + c * 0.42 + 0.2 * rnd(k, 52), z = -0.9 - c * 0.22, s = 0.05 + 0.035 * rnd(k, 53); if (Math.hypot(x, y - 0.8) < 0.75) continue; for (const q of [1, -1]) { put(g, SPH(), glow('#fff3cf'), [x + q * s * 1.5, y, z], [s, s * 1.1, s * 0.5]); put(g, SPH(), glow('#17131a'), [x + q * s * 1.4 - 0.1 * s * Math.sign(x), y - 0.1 * s, z + s * 0.45], [s * 0.45, s * 0.55, s * 0.3]); } } },
  /** everybody, on the carpet, in no order at all */
  manysmall: (g) => { SMALL_NAMES.forEach((k, i) => { const row = Math.floor(i / 7.2), first = Math.ceil(row * 7.2), n = Math.min(43, Math.ceil((row + 1) * 7.2)) - first; const q = group(g, [(i - first - (n - 1) / 2) * 0.5 + 0.06 * Math.sin(i * 5), 0, 1.0 - row * 0.46], [0, 0.35 * Math.sin(i * 3.1), 0], 0.8); S[k](q); }); },
};
/** in marker, by whoever does the moving */
export function written(g: G, text: string) { letters(g, text, [-0.5, 1.82, 0.0], 0.046, '#3a2620'); }
export const SMALL_WIDTH: Record<string, number> = { ...Object.fromEntries(SMALL_NAMES.map((k) => [`small=${k}`, 0.36])), parcel: 1.0, parcelajar: 1.0, parcelline: 1.0, parcelopen: 1.3, parcellid: 1.35, parcelhouse: 1.15, manyeyes: 2.2, manysmall: 1.75 };
export const SMALL_TALL: Record<string, number> = { ...Object.fromEntries(SMALL_NAMES.map((k) => [`small=${k}`, 0.65])), parcellid: 2.3, parcelopen: 1.9, manyeyes: 2.0, parcelhouse: 1.5 };
