import * as THREE from 'three';
import { letters } from './letters';
import { RED } from './left-sock';
import { CAPS, CONE, DRAPE, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, rnd, sph, type G, type V } from './paint';

// What's on a counter, in a cabinet, on a lunch table, and in the back row.

const puff = (g: G, at: V, n: number, s: number, o = 0.2) => { for (let k = 0; k < n; k++) put(g, SPH(), glow('#ffffff', o - k * 0.012), [at[0] + 0.12 * Math.sin(k * 2.2) * s, at[1] + k * 0.13 * s, at[2]], (0.09 + 0.02 * k) * s); };
const paper = (g: G, at: V, r: V, w = 0.5, h = 0.66, lines = 7, c = '#fbf6ea') => { const q = group(g, at, r); box(q, c, [0, 0, 0], [w, h, 0.012], undefined, 'plain', 0.004); for (let k = 0; k < lines; k++) box(q, '#8a7a88', [-0.03 * (k % 2), h * 0.36 - k * h * 0.11, 0.008], [w * (0.74 - 0.12 * (k % 3)), 0.014, 0.004], undefined, 'plain', 0.001); return q; };
/** a big old book; `open` shows two pages of it */
export function ledger(g: G, open: boolean) {
  if (!open) {
    box(g, '#5d2433', [0, 0.09, 0], [0.62, 0.18, 0.82], undefined, 'cloth', 0.03);
    box(g, '#f3e6c8', [0.03, 0.09, 0], [0.6, 0.13, 0.78], undefined, 'plain', 0.01);
    box(g, '#d9b04a', [0, 0.185, 0.06], [0.36, 0.01, 0.2], undefined, 'metal', 0.004);
    const t = group(g, [0, 0.192, 0.06], [-Math.PI / 2, 0, 0]);
    letters(t, 'LOST', [0, 0, 0.002], 0.0125, '#5d2433');
    return;
  }
  for (const s of [1, -1]) {
    const q = group(g, [0, 0.02, 0], [0, 0, s * 0.07]);
    box(q, '#5d2433', [s * 0.36, 0.02, 0], [0.72, 0.035, 0.94], undefined, 'cloth', 0.014);
    box(q, '#f6ebd0', [s * 0.34, 0.07, 0], [0.66, 0.08, 0.88], undefined, 'plain', 0.02);
    for (let k = 0; k < 8; k++) box(q, k === 3 && s > 0 ? RED : '#8a7a88', [s * 0.33 - 0.03 * (k % 2), 0.113, -0.32 + k * 0.088], [0.46 - 0.08 * (k % 3), 0.004, 0.016], undefined, 'plain', 0.001);
  }
}
const bell = (g: G, at: V, s = 1) => { const q = group(g, at, [0, 0, 0], s); cyl(q, '#3a2a24', [0, 0.02, 0], [0.12, 0.04, 0.12], undefined, 'wood'); put(q, LATHE('deskbell', [[0.12, 0.05], [0.11, 0.1], [0.06, 0.15], [0, 0.16]], 28), paint('#e0b24a', 'metal', 0.2)); sph(q, '#e0b24a', [0, 0.18, 0], 0.022, undefined, 'metal'); };
/** the long one that thinks it's a sword. It's lunch */
export const spit = {
  knife: (g: G) => {
    put(g, geo('donerblade', () => { const s = new THREE.Shape(); s.moveTo(-0.05, 0); s.lineTo(-0.05, 0.98); s.quadraticCurveTo(0.02, 1.1, 0.07, 0.94); s.quadraticCurveTo(0.1, 0.5, 0.055, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }); }), paint('#dfe4ea', 'metal', 0.18), [0, 0.12, 0]);
    put(g, CAPS(0.036, 0.17), paint('#2b2430', 'wood'), [0, 0.0, 0.006]);
    for (const y of [-0.05, 0.05]) sph(g, '#d9b04a', [0, y, 0.044], 0.012, undefined, 'metal');
  },
};
/** Lunch, going round slowly. `fog`: somebody's in there, and it isn't the lunch */
const stand = (g: G, fog: boolean) => {
  box(g, '#a8323c', [0, 0.46, 0], [1.9, 0.92, 0.8], undefined, 'wood', 0.03);
  for (let k = 0; k < 6; k++) box(g, k % 2 ? '#a8323c' : '#fbf6ea', [-0.8 + k * 0.32, 0.46, 0.41], [0.3, 0.8, 0.02], undefined, 'cloth', 0.01);
  box(g, '#e8dcc4', [0, 0.95, 0.03], [2.02, 0.07, 0.96], undefined, 'wood', 0.02);
  for (const x of [-0.94, 0.94]) cyl(g, '#d9dde4', [x, 1.65, -0.1], [0.03, 1.45, 0.03], undefined, 'metal');
  // the roof
  for (let k = 0; k < 7; k++) box(g, k % 2 ? '#fbf6ea' : '#a8323c', [-0.93 + k * 0.31, 2.42, 0.12], [0.31, 0.05, 1.15], [0.24, 0, 0], 'cloth', 0.02);
  for (let k = 0; k < 7; k++) put(g, SPH(), paint(k % 2 ? '#fbf6ea' : '#a8323c', 'cloth'), [-0.93 + k * 0.31, 2.25, 0.68], [0.155, 0.12, 0.03]);
  letters(g, 'DONER', [0, 2.72, 0.02], 0.034, '#a8323c'); for (const s of [1, -1]) sph(g, '#a8323c', [-0.2 + s * 0.04, 2.9, 0.03], 0.03);
  // it's been turning since the morning
  const q = group(g, [-0.42, 1.0, -0.05]);
  cyl(q, '#c9cfd8', [0, 0.6, 0], [0.022, 1.25, 0.022], undefined, 'metal');
  put(q, LATHE('donermeat', [[0.05, 0.1], [0.17, 0.16], [0.24, 0.45], [0.3, 0.8], [0.31, 0.98], [0.1, 1.06], [0, 1.06]], 34), paint('#a4592f', 'earth', 0.55));
  for (let k = 0; k < 9; k++) put(q, TOR(0.09), paint(k % 2 ? '#c9793f' : '#8c4826', 'skin', 0.4), [0, 0.2 + k * 0.095, 0], [0.19 + k * 0.0135, 0.19 + k * 0.0135, 0.2], [Math.PI / 2 + 0.05 * Math.sin(k * 2), 0.05 * Math.cos(k), 0]);
  sph(q, '#d9404f', [0, 1.13, 0], 0.075, undefined, 'glaze'); cone(q, '#6fa355', [0, 1.22, 0], [0.03, 0.08, 0.03], undefined, 'leaf');
  box(g, '#3a2a28', [-0.42, 1.55, -0.42], [0.7, 1.1, 0.06], undefined, 'metal', 0.02);
  for (let k = 0; k < 4; k++) box(g, '#ff9a4a', [-0.42, 1.18 + k * 0.24, -0.38], [0.56, 0.05, 0.02], undefined, 'glaze', 0.01);
  for (let k = 0; k < 3; k++) { cyl(g, ['#f0c27c', '#79c267', '#ef5a5a'][k], [0.25 + k * 0.27, 1.03, 0.18], [0.11, 0.1, 0.11], undefined, 'glaze'); }
  if (!fog) return;
  box(g, '#dff1f4', [0.36, 1.58, 0.3], [1.0, 1.05, 0.03], undefined, 'glaze', 0.01);
  for (let k = 0; k < 16; k++) put(g, SPH(), glow('#ffffff', 0.32), [-0.05 + 0.82 * ((k * 0.618) % 1), 1.15 + 0.85 * ((k * 0.37) % 1), 0.33], [0.13, 0.11, 0.02]);
  // two noses against the glass, and a heart that nobody meant to draw
  for (const s of [1, -1]) put(g, SPH(), paint('#8fa9b2', 'plain'), [0.36 + s * 0.17, 1.62, 0.325], [0.15, 0.24, 0.008]);
  for (const s of [1, -1]) put(g, SPH(), paint('#fdfefe', 'glaze'), [0.36 + s * 0.055, 1.98, 0.35], [0.07, 0.075, 0.01], [0, 0, 0]);
  put(g, CONE(), paint('#fdfefe', 'glaze'), [0.36, 1.9, 0.35], [0.118, 0.15, 0.01], [Math.PI, 0, 0]);
  puff(g, [0.9, 1.9, 0.1], 7, 1.1, 0.3);
};
/** Everybody. She's between the two tall ones, at the back */
export function family(g: G, wall = false) {
  const q = group(g, [0, wall ? 0 : 0.98, 0], [wall ? 0 : -0.05, 0, 0]);
  box(q, '#8a5f3f', [0, 0, 0], [1.62, 1.16, 0.05], undefined, 'wood', 0.02);
  box(q, '#bfe0e6', [0, 0.02, 0.028], [1.44, 0.98, 0.01], undefined, 'plain', 0.004);
  box(q, '#86b264', [0, -0.34, 0.032], [1.44, 0.26, 0.008], undefined, 'plain', 0.004);
  const one = (x: number, y: number, s: number, cloth: string, hair: string, skin = '#f0c3a2', bald = false) => { const o = group(q, [x, y, y < 0 ? 0.1 : 0.045], [0, 0, 0], s); put(o, SPH(), paint(cloth, 'cloth'), [0, -0.22, 0], [0.16, 0.24, 0.02]); if (!bald) put(o, SPH(), paint(hair, 'fuzz'), [0, 0.035, -0.004], [0.115, 0.115, 0.014]); put(o, SPH(), paint(skin, 'skin'), [0, 0, 0.004], [0.095, 0.1, 0.02]); for (const e of [1, -1]) put(o, SPH(), paint('#1b141c', 'plain'), [e * 0.034, 0.012, 0.024], 0.011); put(o, TUBE('famsmile', [[-0.03, 0.008, 0], [0, -0.008, 0], [0.03, 0.008, 0]], 0.006), paint('#a34a44', 'plain'), [0, -0.035, 0.024]); };
  // the back row: a barn of a man, somebody small, and an apron
  one(-0.6, 0.15, 0.95, '#2b2932', '#241a22'); one(-0.27, 0.26, 1.28, '#3a3d4c', '#23242e', '#7d828e'); one(0.27, 0.22, 1.08, '#d8283a', '#eceaf0'); one(0.6, 0.16, 1, '#fbf9f6', '#2a2226');
  box(q, '#23242e', [-0.27, 0.275, 0.085], [0.2, 0.035, 0.01], undefined, 'plain', 0.01); // his visor
  for (const s of [1, -1]) put(q, SPH(), paint('#e2574c', 'glaze'), [-0.6 + s * 0.11, 0.15, 0.07], [0.022, 0.034, 0.014]);
  const s = group(q, [0.015, 0.15, 0.075], [0, 0, 0.06], 1.3);
  put(s, SPH(), paint(RED, 'cloth'), [0, 0.0, 0], [0.055, 0.12, 0.016]); box(s, RED, [0, 0.1, 0], [0.105, 0.05, 0.02], undefined, 'cloth', 0.01); put(s, SPH(), paint('#e8b04a', 'cloth'), [0, -0.075, 0.006], [0.075, 0.075, 0.018]);
  for (const e of [1, -1]) { put(s, SPH(), paint('#fdfbf6', 'plain'), [e * 0.022, 0.045, 0.014], [0.019, 0.023, 0.008]); put(s, SPH(), paint('#1b141c', 'plain'), [e * 0.02, 0.043, 0.022], 0.009); }
  one(-0.6, -0.13, 1, '#2f2a3a', '#efe3cb', '#f6cdb0'); one(-0.36, -0.12, 1.02, '#24407e', '#efb898', '#efb898', true); one(-0.11, -0.13, 1, '#f7ecd8', '#33211b', '#e8b48e'); one(0.14, -0.11, 1.04, '#e9a524', '#4a3024'); one(0.39, -0.13, 0.98, '#5c1f45', '#4a271d'); one(0.61, -0.15, 0.9, '#dcb98c', '#1f1720', '#f7cfae');
  // him, in front, sure that it's a picture of him
  const f = group(q, [0.02, -0.4, 0.14]);
  put(f, SPH(), paint('#f2ebe0', 'fuzz'), [0, 0, 0], [0.085, 0.075, 0.015]); for (const e of [1, -1]) { put(f, CONE(), paint('#f2ebe0', 'fuzz'), [e * 0.05, 0.09, 0], [0.035, 0.11, 0.012], [0, 0, -e * 0.15]); put(f, SPH(), paint('#1b141c', 'plain'), [e * 0.03, 0.01, 0.014], 0.012); } put(f, SPH(), paint('#1b141c', 'plain'), [0, -0.018, 0.018], 0.01);
}
const soup = (g: G, at: V, s: number) => { const q = group(g, at, [0, 0, 0], s); put(q, LATHE('soupbowl', [[0, 0], [0.12, 0], [0.24, 0.14], [0.26, 0.16], [0.23, 0.15], [0, 0.12]], 30), paint('#fdfaf4', 'glaze', 0.2)); cyl(q, '#e8963f', [0, 0.135, 0], [0.215, 0.012, 0.215], undefined, 'glaze'); puff(q, [0, 0.24, 0], 5, 0.7, 0.16); };
/** folded by somebody without hands */
export const napkin = (g: G, s = 1) => { const q = group(g, [0, 0, 0], [0, 0.25, 0], s); cone(q, '#fdfaf4', [0, 0.16, 0], [0.17, 0.34, 0.11], undefined, 'cloth'); for (const x of [1, -1]) cone(q, '#f1e8dc', [x * 0.1, 0.1, 0.03], [0.09, 0.2, 0.05], [0, 0, x * 0.35], 'cloth'); for (let k = 0; k < 3; k++) box(q, '#7d1f2b', [0.004 * k, 0.17 - k * 0.04, 0.085 + k * 0.012], [0.1 - 0.02 * k, 0.011, 0.004], [-0.28, 0, 0.05], 'plain', 0.001); };

export const QUEUE_PROPS: Record<string, (g: G) => void> = {
  /** for when it doesn't rain */
  wateringcan: (g) => {
    put(g, LATHE('canbody', [[0, 0], [0.24, 0], [0.24, 0.4], [0.2, 0.44], [0.12, 0.44]], 30), paint('#5f9aa8', 'metal', 0.4));
    put(g, TUBE('canspout', [[0.2, 0.12, 0], [0.42, 0.24, 0], [0.56, 0.52, 0]], 0.035), paint('#5f9aa8', 'metal', 0.4));
    put(g, CONE(), paint('#d9b04a', 'metal'), [0.6, 0.57, 0], [0.09, 0.09, 0.09], [0, 0, 2.5]);
    put(g, TUBE('cangrip', [[-0.2, 0.36, 0], [-0.44, 0.34, 0], [-0.4, 0.1, 0], [-0.22, 0.08, 0]], 0.022), paint('#d9b04a', 'metal'));
    for (let k = 0; k < 14; k++) put(g, SPH(), paint('#a9dcf2', 'glaze', 0.05), [0.66 + 0.2 * rnd(k, 2), 0.5 - 0.46 * rnd(k, 3), -0.08 + 0.16 * rnd(k, 5)], [0.013, 0.032, 0.013]);
  },
  /** it said that it was warm enough. Nobody listened */
  lampcardi: (g) => {
    cyl(g, '#d9b04a', [0, 0.03, 0], [0.26, 0.05, 0.26], undefined, 'metal'); cyl(g, '#d9b04a', [0, 0.75, 0], [0.025, 1.45, 0.025], undefined, 'metal');
    const q = group(g, [0, 1.36, 0]), m = paint('#8a78b8', 'cloth');
    put(q, LATHE('cardishade', [[0.42, 0.04], [0.24, 0.52]], 30), new THREE.MeshStandardMaterial({ color: '#f6c9a0', emissive: '#e8915a', emissiveIntensity: 0.65, side: THREE.DoubleSide, roughness: 0.9 }));
    put(q, DRAPE('lampwool', [[0.28, 0.44], [0.4, 0.26], [0.47, 0.0], [0.5, -0.14]], 8, 0.04, 0.2, Math.PI * 2 - 0.4), m);
    put(q, TOR(0.1), m, [0, 0.45, 0], [0.27, 0.27, 0.3], [Math.PI / 2, 0, 0]);
    for (const s of [1, -1]) { put(q, CAPS(0.07, 0.42), m, [s * 0.52, 0.02, 0.02], 1, [0, 0, s * 0.35]); put(q, TOR(0.22), paint('#6d5c9a', 'cloth'), [s * 0.61, -0.24, 0.02], [0.075, 0.075, 0.09], [Math.PI / 2, s * 0.35, 0]); }
    for (let k = 0; k < 4; k++) sph(q, '#fff6ea', [0.05, 0.32 - k * 0.12, 0.37 + k * 0.035], 0.024, undefined, 'glaze');
    put(g, SPH(), glow('#ffd9a0', 0.14), [0, 1.6, 0], 0.85);
  },
  /** nobody uses a rug like that */
  threadrug: (g) => {
    put(g, geo('rugdisc', () => new THREE.CylinderGeometry(0.92, 0.94, 0.05, 48)), paint('#3f8a86', 'cloth'), [0.32, 0.03, -0.1]);
    for (const r of [0.8, 0.56]) put(g, TOR(0.03), paint('#fff1c4', 'cloth'), [0.32, 0.055, -0.1], [r, r, 0.5], [Math.PI / 2, 0, 0]);
    put(g, TUBE('runaway', [[-1.35, 0.035, 0.95], [-1.05, 0.035, 0.7], [-0.9, 0.06, 0.95], [-0.7, 0.035, 0.7], [-0.52, 0.04, 0.45], [-0.38, 0.0, 0.2]], 0.032, 50), paint(RED, 'cloth'));
    // the edge, where something has gone in
    put(g, SPH(), paint('#3f8a86', 'cloth'), [-0.42, 0.045, 0.2], [0.17, 0.055, 0.12], [0, 0.4, 0.2]);
  },
  /** the smallest one she makes */
  tinycardigan: (g) => {
    const c = '#e8b04a', m = paint(c, 'cloth'), q = group(g, [0, 0.62, 0], [0, 0, 0], 1.5);
    put(q, DRAPE('tinycardi', [[0.14, 0.08], [0.2, -0.02], [0.215, -0.2], [0.225, -0.34]], 6, 0.05), m, [0, 0, 0], [1, 1, 0.5]);
    for (const s of [1, -1]) put(q, CAPS(0.052, 0.24), m, [s * 0.23, -0.1, 0], 1, [0, 0, s * 0.5]);
    for (let k = 0; k < 3; k++) sph(q, '#fff6ea', [0, -0.03 - k * 0.1, 0.112], 0.017, undefined, 'glaze');
    put(q, TUBE('hanger', [[-0.2, 0.07, 0], [0, 0.16, 0], [0.2, 0.07, 0]], 0.012), paint('#a5714e', 'wood')); put(q, TUBE('hook', [[0, 0.16, 0], [0, 0.24, 0], [0.04, 0.27, 0], [0.05, 0.23, 0]], 0.009), paint('#8b919c', 'metal'));
  },
  /** ring once. He's heard you */
  counter: (g) => {
    box(g, '#6d4830', [0, 0.46, 0], [2.2, 0.92, 0.6], undefined, 'wood', 0.02);
    for (let k = 0; k < 5; k++) box(g, '#7f573b', [-0.86 + k * 0.43, 0.46, 0.31], [0.36, 0.7, 0.03], undefined, 'wood', 0.02);
    box(g, '#a5714e', [0, 0.95, 0.02], [2.34, 0.07, 0.76], undefined, 'wood', 0.02);
    bell(g, [-0.62, 0.985, 0.18]);
    cyl(g, '#3f6b9a', [0.72, 1.06, 0.12], [0.07, 0.15, 0.07], undefined, 'glaze'); for (let k = 0; k < 3; k++) cyl(g, ['#e2574c', '#fff1c4', '#79c267'][k], [0.7 + 0.03 * k, 1.17, 0.12], [0.012, 0.24, 0.012], [0, 0, 0.25 - k * 0.25], 'wood');
    const n = group(g, [0, 0.62, 0.34]); box(n, '#f6ecd6', [0, 0, 0], [1.24, 0.24, 0.02], undefined, 'plain', 0.006); letters(n, 'LOST PROPERTY', [0, 0, 0.014], 0.0115, '#7d2f3f');
  },
  /** the pen goes down */
  penlaid: (g) => { cyl(g, '#e2574c', [0, 0.03, 0], [0.028, 0.72, 0.028], [0, 0.4, Math.PI / 2], 'wood'); cone(g, '#f0c27c', [0.35, 0.03, -0.15], [0.028, 0.09, 0.028], [0, 0.4, -Math.PI / 2], 'wood'); },
  form: (g) => { const q = paper(g, [0, 0.62, 0], [-0.1, 0, 0.04], 0.86, 1.1, 0); letters(q, 'LOST', [0, 0.42, 0.01], 0.017, '#7d2f3f'); for (let k = 0; k < 5; k++) { box(q, '#cdbb98', [0, 0.2 - k * 0.15, 0.008], [0.68, 0.01, 0.004], undefined, 'plain', 0.001); if (k < 3) box(q, '#3a4d7a', [-0.14 + 0.03 * k, 0.225 - k * 0.15, 0.009], [0.34 - 0.06 * k, 0.026, 0.004], [0, 0, 0.03], 'plain', 0.002); } },
  /** the last of five */
  formeaten: (g) => { const q = paper(g, [0, 0.42, 0], [-0.1, 0, 0.1], 0.62, 0.8, 6); for (let k = 0; k < 5; k++) sph(q, '#d8cdba', [0.31 - 0.02 * Math.sin(k * 3), 0.38 - k * 0.13, 0.0], [0.09, 0.08, 0.012], undefined, 'fuzz'); for (let k = 0; k < 4; k++) paper(g, [-0.55 + k * 0.32, 0.02 + 0.01 * k, 0.35], [-Math.PI / 2, 0, k * 0.8], 0.16, 0.13, 1); },
  /** the same thing three times; she charges for each */
  threecopies: (g) => { for (let k = 0; k < 3; k++) { const q = group(g, [-0.42 + k * 0.42, 0.62 + 0.06 * (k % 2), k * 0.02], [-0.08, 0, 0.12 - k * 0.12]); box(q, '#ffe3a8', [0, 0, 0], [0.38, 0.6, 0.014], undefined, 'plain', 0.01); letters(q, '41', [0, 0.08, 0.012], 0.024, '#a03325'); for (let j = 0; j < 3; j++) box(q, '#c98a3a', [0, -0.09 - j * 0.06, 0.01], [0.26 - j * 0.05, 0.014, 0.004], undefined, 'plain', 0.001); } },
  /** forms are in the second one down. So are they */
  cabinet: (g) => {
    box(g, '#5f6f78', [0, 1.3, -0.35], [1.75, 2.6, 0.1], undefined, 'metal', 0.02);
    for (const s of [1, -1]) box(g, '#6d7f89', [s * 0.86, 1.3, 0], [0.07, 2.6, 0.75], undefined, 'metal', 0.02);
    box(g, '#7d909a', [0, 2.6, 0], [1.85, 0.08, 0.82], undefined, 'metal', 0.02); box(g, '#2c343a', [0, 1.3, -0.28], [1.62, 2.44, 0.02], undefined, 'plain', 0.01);
    box(g, '#6d7f89', [0, 0.06, 0], [1.75, 0.12, 0.75], undefined, 'metal', 0.02);
    for (const s of [1, -1]) { const d = group(g, [s * 0.88, 1.3, 0.36], [0, s * -0.35, 0]); box(d, '#7d909a', [s * 0.42, 0, 0], [0.84, 2.46, 0.05], undefined, 'metal', 0.02); sph(d, '#d9b04a', [s * 0.74, 0, 0.05], 0.045, undefined, 'metal'); }
    for (let k = 0; k < 9; k++) paper(g, [-0.72 + 1.44 * rnd(k, 3), 2.02 + 0.32 * rnd(k, 4), -0.2], [0, 0, rnd(k, 5) - 0.5], 0.2, 0.26, 3);
    // a feather, and another one
    for (let k = 0; k < 16; k++) put(g, SPH(), paint('#fbf8f0', 'fuzz'), [-0.95 + 1.9 * rnd(k, 8), 0.3 + 2.0 * rnd(k, 9), 0.55 + 0.3 * rnd(k, 10)], [0.02, 0.075, 0.01], [rnd(k, 11) * 3, 0, rnd(k, 12) * 3]);
  },
  stool: (g) => { cyl(g, '#a5714e', [0, 0.9, 0], [0.5, 0.06, 0.4], undefined, 'wood'); for (let k = 0; k < 3; k++) cyl(g, '#8a5f3f', [Math.sin(k * 2.09) * 0.3, 0.44, Math.cos(k * 2.09) * 0.24], [0.035, 0.9, 0.035], [Math.cos(k * 2.09) * -0.12, 0, Math.sin(k * 2.09) * 0.12], 'wood'); },
  /** somebody has to be looked at when you're crying */
  tree: (g) => { put(g, TUBE('lookedat', [[0, 0, 0], [0.05, 0.7, 0], [-0.04, 1.5, 0.02], [0.02, 2.1, 0]], 0.16, 30), paint('#7a5638', 'wood')); for (let k = 0; k < 15; k++) put(g, SPH(), paint(k % 3 ? '#6fa355' : '#86b968', 'leaf'), [Math.sin(k * 2.4) * 0.55 * Math.sqrt((k + 1) / 15), 2.35 + 0.55 * Math.cos(k * 1.7), Math.cos(k * 2.4) * 0.45], 0.36 + 0.08 * (k % 3)); for (let k = 0; k < 4; k++) sph(g, '#d9404f', [Math.sin(k * 2.1) * 0.75, 2.2 + 0.2 * k, 0.5], 0.075, undefined, 'glaze'); },
  register: (g) => ledger(g, true),
  registershut: (g) => ledger(g, false),
  /** the head waiter's tray, on a bad day */
  soupfortwo: (g) => { cyl(g, '#d9dde4', [0, 0.02, 0], [0.62, 0.03, 0.42], undefined, 'metal'); soup(g, [-0.27, 0.04, 0], 1); soup(g, [0.27, 0.04, 0], 1); },
  soupforone: (g) => { cyl(g, '#d9dde4', [0, 0.02, 0], [0.62, 0.03, 0.42], undefined, 'metal'); soup(g, [0, 0.04, 0], 0.42); const s = group(g, [0.2, 0.045, 0.06], [0, 0.3, 0], 0.4); sph(s, '#cfd5dd', [0, 0.01, 0], [0.08, 0.015, 0.055], undefined, 'metal'); box(s, '#cfd5dd', [0.2, 0.01, 0], [0.3, 0.015, 0.025], undefined, 'metal', 0.004); },
  /** it's a high chair now */
  thirdchair: (g) => { for (const x of [-0.24, 0.24]) for (const z of [-0.22, 0.22]) cyl(g, '#8a5f3f', [x, 0.36, z], [0.035, 0.72, 0.035], undefined, 'wood'); box(g, '#a5714e', [0, 0.73, 0], [0.62, 0.07, 0.58], undefined, 'wood', 0.02); for (let k = 0; k < 3; k++) box(g, ['#7d2340', '#3f6b9a', '#5c8f6a'][k], [0.02 * (k - 1), 0.8 + k * 0.075, 0], [0.48, 0.07, 0.42], [0, 0.12 * (k - 1), 0], 'cloth', 0.015); for (const x of [-0.26, 0.26]) cyl(g, '#8a5f3f', [x, 1.25, -0.26], [0.032, 1.05, 0.032], undefined, 'wood'); for (let k = 0; k < 3; k++) box(g, '#a5714e', [0, 1.2 + k * 0.22, -0.26], [0.54, 0.09, 0.04], undefined, 'wood', 0.02); },
  /** don't look. Look */
  undertable: (g) => {
    box(g, '#fdfaf4', [0, 1.02, 0], [2.5, 0.05, 1.3], undefined, 'cloth', 0.02);
    put(g, geo('tablefall', () => { const q = new THREE.PlaneGeometry(2.5, 0.98, 90, 14), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2.5, v = 0.5 - p.getY(i) / 0.98; const lift = Math.max(0, 1 - Math.abs(u - 0.12) * 5) * v; p.setZ(i, Math.sin(u * 44) * 0.045 * v + lift * 0.3); p.setY(i, p.getY(i) + lift * 0.17); } q.computeVertexNormals(); return q; }), Object.assign(paint('#fdfaf4', 'cloth').clone(), { side: THREE.DoubleSide }), [0, 0.53, 0.66]);
    for (let k = 0; k < 9; k++) sph(g, '#d9b04a', [-1.15 + k * 0.288, 0.98, 0.67], 0.028, undefined, 'metal');
    // a toe, a heel's worth of doubt, and two eyes
    put(g, SPH(), paint(RED, 'cloth'), [0.3, 0.12, 0.98], [0.13, 0.115, 0.22]); put(g, CAPS(0.115, 0.1), paint(RED, 'cloth'), [0.3, 0.26, 0.8], 1);
    for (const s of [1, -1]) { put(g, SPH(), paint('#fdfbf6', 'glaze', 0.1), [0.3 + s * 0.052, 0.3, 0.915], [0.05, 0.058, 0.036]); put(g, SPH(), paint('#17111a', 'glaze', 0.05), [0.3 + s * 0.05, 0.295, 0.945], [0.027, 0.033, 0.016]); }
  },
  /** none of them had these */
  knees: (g) => {
    put(g, LATHE('kneesock', [[0.52, 1.35], [0.53, 0.98], [0.5, 0.9]], 40), paint('#a8323c', 'cloth'), [0, 0, 0], [1.2, 1, 0.9]);
    for (let k = 0; k < 4; k++) put(g, TOR(0.06), paint(k % 2 ? '#a8323c' : '#8c2531', 'cloth'), [0, 0.95 + k * 0.1, 0], [0.63, 0.47, 0.6], [Math.PI / 2, 0, 0]);
    for (const s of [1, -1]) { cyl(g, '#9aa1ac', [s * 0.26, 0.52, 0], [0.13, 0.9, 0.13], undefined, 'metal'); sph(g, '#c9d0da', [s * 0.26, 0.62, 0.11], [0.16, 0.17, 0.11], undefined, 'metal'); sph(g, '#cf9f4b', [s * 0.26, 0.62, 0.22], 0.03, undefined, 'metal'); sph(g, '#8b93a2', [s * 0.26, 0.07, 0.08], [0.15, 0.1, 0.25], undefined, 'metal'); for (let k = 0; k < 2; k++) put(g, TOR(0.08), paint('#cf9f4b', 'metal'), [s * 0.26, 0.4 - k * 0.12, 0], [0.135, 0.135, 0.2], [Math.PI / 2, 0, 0]); }
  },
  donerstand: (g) => stand(g, false),
  donerfog: (g) => stand(g, true),
  /** wrapped in the first thing he found */
  present: (g) => { box(g, '#3f8a86', [0, 0.17, 0], [0.62, 0.34, 0.5], undefined, 'cloth', 0.03); box(g, '#f0cf6a', [0, 0.17, 0], [0.09, 0.35, 0.51], undefined, 'cloth', 0.01); for (const s of [1, -1]) put(g, SPH(), paint('#f0cf6a', 'cloth'), [s * 0.1, 0.39, 0], [0.12, 0.055, 0.06], [0, 0, s * 0.45]); },
  onesock: (g) => { const q = group(g, [0, 0.62, 0], [-0.1, 0.3, 0.05], 1.25), m = paint('#3f6b9a', 'cloth'); put(q, CAPS(0.13, 0.34), m, [0, 0.14, 0]); put(q, CAPS(0.12, 0.2), m, [0.13, -0.14, 0], 1, [0, 0, Math.PI / 2 - 0.15]); for (const x of [0, 1]) put(q, TOR(0.16), paint('#f0cf6a', 'cloth'), [0, 0.26 - x * 0.12, 0], [0.133, 0.133, 0.14], [Math.PI / 2, 0, 0]); put(q, SPH(), paint('#f0cf6a', 'cloth'), [0.3, -0.12, 0], [0.09, 0.115, 0.115]); },
  familyphoto: (g) => { family(g); for (const s of [1, -1]) cyl(g, '#8a5f3f', [s * 0.5, 0.3, -0.12], [0.03, 0.9, 0.03], [0.2, 0, 0], 'wood'); },
  napkin: (g) => napkin(g, 2),
};
export const QUEUE_WIDTH: Record<string, number> = { wateringcan: 0.65, stool: 0.5, tree: 0.7, lampcardi: 0.6, threadrug: 1.4, tinycardigan: 0.5, counter: 1.2, penlaid: 0.4, form: 0.5, formeaten: 0.6, threecopies: 0.7, cabinet: 1.7, register: 0.8, registershut: 0.5, soupfortwo: 0.65, soupforone: 0.65, thirdchair: 0.35, undertable: 1.3, knees: 0.65, donerstand: 1.05, donerfog: 1.05, present: 0.35, onesock: 0.45, familyphoto: 0.85, napkin: 0.3 };
