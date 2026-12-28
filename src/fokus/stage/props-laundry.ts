import * as THREE from 'three';
import { RED } from './left-sock';
import { BACK, drawFixed } from './papers';
import { CAPS, DRAPE, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, rnd, sph, type G, type V } from './paint';
import { family } from './props-queue';

// A basket, a badge, a plan with arrows, and a long line with everything on it.

export const FUR = '#cfc8d6';
/** a tortoise, on a pin */
export function badge(g: G, at: V, s = 1) {
  const q = group(g, at, [-0.05, 0, 0], s);
  cyl(q, '#e3bd5a', [0, 0, 0], [0.16, 0.03, 0.16], [Math.PI / 2, 0, 0], 'metal');
  cyl(q, '#fbf6ea', [0, 0, 0.012], [0.132, 0.02, 0.132], [Math.PI / 2, 0, 0], 'glaze');
  const t = paint('#5f7a3c', 'glaze', 0.3), d = paint('#8a5f3c', 'glaze', 0.3);
  put(q, SPH(), d, [-0.012, 0.012, 0.026], [0.078, 0.058, 0.016]);
  put(q, SPH(), t, [0.082, 0.012, 0.026], [0.03, 0.026, 0.014]);
  for (const x of [-0.055, 0.035]) put(q, SPH(), t, [x, -0.046, 0.024], [0.018, 0.026, 0.012]);
  put(q, SPH(), t, [-0.095, -0.01, 0.024], [0.02, 0.01, 0.01]);
  sph(q, '#17111a', [0.09, 0.02, 0.04], 0.0065, undefined, 'glaze');
}
/** a small arm with a paw, in wool of its own. The paw is on `top`, so that it can wave */
export function hollowArm(g: G, top: G) {
  const f = paint(FUR, 'fuzz');
  put(g, CAPS(0.13, 0.36), f, [0, 0.24, 0]);
  put(top, CAPS(0.12, 0.24), f, [0, 0.2, 0]);
  put(top, SPH(), paint('#3a3040', 'fuzz'), [0, 0.45, 0.01], [0.17, 0.165, 0.13]);
  for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.42; put(top, CAPS(0.052, 0.07), paint('#3a3040', 'fuzz'), [Math.sin(a) * 0.17, 0.46 + Math.cos(a) * 0.13, 0.01], 1, [0, 0, -a]); sph(top, '#e9b7bd', [Math.sin(a) * 0.185, 0.48 + Math.cos(a) * 0.14, 0.055], [0.026, 0.03, 0.014], undefined, 'skin'); }
  sph(top, '#e9b7bd', [0, 0.42, 0.115], [0.075, 0.06, 0.03], undefined, 'skin');
  // it was cold, and she's a kind person
  const w = paint('#e8b04a', 'cloth'), d = paint('#c98f2e', 'cloth');
  put(g, LATHE('armcardi', [[0.19, 0.0], [0.185, 0.2], [0.175, 0.42], [0.15, 0.5]], 30), w);
  put(top, LATHE('armcardi2', [[0.165, -0.02], [0.16, 0.12], [0.155, 0.22]], 30), w);
  put(top, TOR(0.17), d, [0, 0.22, 0], [0.152, 0.152, 0.16], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 3; k++) sph(g, '#fff6ea', [0.02, 0.1 + k * 0.13, 0.185], 0.022, undefined, 'glaze');
}
/** wicker, on wheels. There's always somebody in it */
const basket = (g: G) => {
  const c = '#c79a5b', d = '#a87c42';
  put(g, LATHE('wbasket', [[0.62, 0.12], [0.72, 0.4], [0.78, 0.66], [0.74, 0.66], [0.68, 0.4], [0.58, 0.14], [0, 0.14]], 44), Object.assign(paint(c, 'straw').clone(), { side: THREE.DoubleSide }), [0, 0, 0], [1.12, 1, 0.66]);
  for (let r = 0; r < 7; r++) { const y = 0.17 + r * 0.072, q = 0.635 + 0.145 * ((y - 0.12) / 0.54); for (let k = 0; k < 34; k++) { if ((k + r) % 2) continue; const a = (k / 34) * Math.PI * 2; put(g, SPH(), paint(r % 2 ? c : d, 'straw'), [Math.sin(a) * q * 1.12, y, Math.cos(a) * q * 0.66], [0.075, 0.034, 0.03], [0, a, 0]); } }
  put(g, TOR(0.05), paint(d, 'straw'), [0, 0.67, 0], [0.855, 0.505, 0.8], [Math.PI / 2, 0, 0]);
  for (const s of [1, -1]) put(g, TUBE('wbgrip' + s, [[s * 0.84, 0.62, -0.14], [s * 0.98, 0.72, -0.08], [s * 0.98, 0.72, 0.08], [s * 0.84, 0.62, 0.14]], 0.03), paint('#7a5638', 'wood'));
  for (const x of [-0.48, 0.48]) for (const z of [-0.22, 0.26]) { cyl(g, '#3a3a44', [x, 0.07, z], [0.07, 0.04, 0.07], [0, 0, Math.PI / 2], 'metal'); }
};
/** what's left hanging over the side */
const linen = (g: G) => {
  put(g, geo('wbsheet', () => { const q = new THREE.PlaneGeometry(0.42, 0.44, 12, 12), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.022 * Math.sin(p.getX(i) * 26) * (0.4 - p.getY(i))); q.computeVertexNormals(); return q; }), Object.assign(paint('#f4efe6', 'cloth').clone(), { side: THREE.DoubleSide }), [-0.36, 0.47, 0.51], 1, [0.18, -0.24, 0.05]);
};
/** one sock, hanging; toes to the right */
const hung = (g: G, at: V, c: string, d: string, s = 1, r = 0, stripes = 0) => {
  const q = group(g, at, [0, 0, r], s);
  put(q, CAPS(0.075, 0.24), paint(c, 'cloth'), [0, -0.2, 0], [1, 1, 0.5]);
  put(q, CAPS(0.07, 0.14), paint(c, 'cloth'), [0.1, -0.41, 0], [1, 1, 0.55], [0, 0, Math.PI / 2 - 0.12]);
  put(q, SPH(), paint(d, 'cloth'), [0.205, -0.395, 0], [0.062, 0.066, 0.042]);
  put(q, SPH(), paint(d, 'cloth'), [-0.025, -0.4, 0.004], [0.066, 0.066, 0.042]);
  box(q, d, [0, -0.045, 0], [0.165, 0.07, 0.085], undefined, 'cloth', 0.03);
  for (let k = 0; k < stripes; k++) box(q, d, [0, -0.14 - k * 0.075, 0], [0.156, 0.03, 0.08], undefined, 'cloth', 0.012);
  return q;
};
const WASH: [string, string, number][] = [['#3f6b9a', '#f0e6cf', 0], ['#e8b04a', '#8a4a2e', 2], ['#5d8f58', '#f6f1e6', 3], ['#8a5a9e', '#e8b8c0', 0], ['#e8b8c0', '#c9607a', 2], ['#2f3550', '#e2574c', 3], ['#d2604f', '#fbf6ea', 0], ['#a9d0c6', '#3f7a78', 3], ['#fbf6ea', '#3f6b9a', 2]];
/** everything that he has ever taken, with dates; and a glove */
export const line = (g: G, w = 4.8, h = 2.0, n = 13, tags = true, sag = 0.32) => {
  const y = (u: number) => h - sag * (1 - (u * 2 - 1) ** 2), at = (k: number) => (k + 0.6) / (n + 0.2);
  put(g, TUBE(`sline${w}|${n}|${sag}`, Array.from({ length: 13 }, (_, k) => [-w / 2 + (w * k) / 12, y(k / 12), 0] as V), 0.012 * Math.min(1, w / 3), 60), paint('#d9cbb0', 'cloth'));
  for (let k = 0; k < n; k++) {
    const u = at(k), x = -w / 2 + w * u, [c, d, st] = WASH[k % WASH.length], tilt = 0.09 * Math.sin(k * 2.3), s = w / (n * 0.34);
    if (k === n - 4) { // that one's a mistake
      const q = group(g, [x, y(u), 0], [0, 0, tilt], s);
      box(q, '#7a5638', [0, -0.05, 0], [0.13, 0.07, 0.06], undefined, 'cloth', 0.02); put(q, SPH(), paint('#8a6238', 'cloth'), [0, -0.17, 0], [0.095, 0.11, 0.045]);
      for (let f = 0; f < 4; f++) put(q, CAPS(0.026, 0.09), paint('#8a6238', 'cloth'), [(f - 1.5) * 0.05, -0.3 + 0.012 * Math.abs(f - 1.5), 0], 1, [0, 0, (f - 1.5) * 0.1]);
      put(q, CAPS(0.028, 0.06), paint('#8a6238', 'cloth'), [-0.12, -0.17, 0], 1, [0, 0, -0.7]);
    } else hung(g, [x, y(u), 0], c, d, s, tilt, st);
    box(g, '#d9b98a', [x, y(u) + 0.0, 0.03 * s], [0.03 * s, 0.1 * s, 0.03 * s], undefined, 'wood', 0.006);
    if (tags) { const t = group(g, [x + 0.05 * s, y(u) - 0.6 * s, 0.02], [0, 0, tilt - 0.06], s); put(t, TUBE('sltag', [[0, 0.12, 0], [0.01, 0.06, 0.01], [0, 0.02, 0]], 0.004), paint('#8a7a68')); box(t, '#fbf3df', [0, -0.03, 0], [0.17, 0.09, 0.008], undefined, 'plain', 0.004); for (const q of [0.014, -0.014]) box(t, '#8a4a4a', [0, -0.03 + q, 0.006], [0.11 - (q < 0 ? 0.04 : 0), 0.009, 0.003]); }
  }
};
const sheet = (k: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const g = typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
  if (!g) return null;
  draw(g);
  const t = new THREE.CanvasTexture(g.canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  void k;
  return t;
};
const pinned = (g: G, w: number, h: number, map: THREE.Texture | null, c = '#fbf3e0', y = 1.05) => {
  const q = group(g, [0, y, 0], [-0.04, 0, -0.03]);
  box(q, c, [0, 0, 0], [w, h, 0.014], undefined, 'plain', 0.004);
  put(q, new THREE.PlaneGeometry(w * 0.985, h * 0.985), new THREE.MeshStandardMaterial({ map, color: map ? '#fff' : c, roughness: 1 }), [0, 0, 0.009]).castShadow = false;
  return q;
};
let planMap: THREE.Texture | null | undefined, fixedMap: THREE.Texture | null | undefined;
const drawPlan = (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#e8eef4'; g.fillRect(0, 0, 640, 440);
  g.strokeStyle = '#c3d2e0'; g.lineWidth = 2; for (let k = 1; k < 16; k++) { g.beginPath(); g.moveTo(k * 40, 0); g.lineTo(k * 40, 440); g.moveTo(0, k * 40); g.lineTo(640, k * 40); g.stroke(); }
  g.strokeStyle = g.fillStyle = '#27405e'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
  // a basket, a house, a sock
  g.beginPath(); g.moveTo(50, 250); g.lineTo(74, 330); g.lineTo(170, 330); g.lineTo(194, 250); g.closePath(); g.stroke(); g.beginPath(); g.arc(90, 344, 9, 0, 7); g.arc(154, 344, 9, 0, 7); g.fill();
  g.beginPath(); g.moveTo(98, 246); g.lineTo(92, 190); g.lineTo(110, 214); g.lineTo(134, 214); g.lineTo(152, 190); g.lineTo(146, 246); g.stroke(); g.beginPath(); g.arc(112, 230, 5, 0, 7); g.arc(132, 230, 5, 0, 7); g.fill();
  g.beginPath(); g.moveTo(268, 330); g.lineTo(268, 200); g.lineTo(334, 140); g.lineTo(400, 200); g.lineTo(400, 330); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(316, 330); g.lineTo(316, 262); g.lineTo(352, 262); g.lineTo(352, 330); g.stroke();
  g.save(); g.translate(486, 176); g.scale(1.25, 1.55); g.fillStyle = '#b3202f'; if (typeof Path2D !== 'undefined') { g.fill(new Path2D(BACK.leg)); g.lineWidth = 4; g.stroke(new Path2D(BACK.leg)); } g.restore();
  // it had arrows
  g.strokeStyle = g.fillStyle = '#d2443a'; g.lineWidth = 10;
  const to = (x: number, y: number, x2: number, y2: number, up: number) => { const mx = (x + x2) / 2, my = Math.min(y, y2) - up; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, x2, y2); g.stroke(); const a = Math.atan2(y2 - my, x2 - mx); g.beginPath(); g.moveTo(x2 + 14 * Math.cos(a), y2 + 14 * Math.sin(a)); g.lineTo(x2 + 24 * Math.cos(a + 2.5), y2 + 24 * Math.sin(a + 2.5)); g.lineTo(x2 + 24 * Math.cos(a - 2.5), y2 + 24 * Math.sin(a - 2.5)); g.closePath(); g.fill(); };
  to(140, 170, 262, 172, 70); to(404, 172, 492, 168, 80); to(540, 350, 120, 384, -110); to(334, 60, 334, 118, 0);
  g.font = '700 46px Georgia, "Noto Serif", serif'; g.textAlign = 'center'; g.fillStyle = '#27405e'; g.fillText('THE PLAN', 180, 74);
};
const shelf = (g: G, her: boolean) => {
  for (const y of [0.4, 1.42]) { box(g, '#4a3528', [0, y, -0.05], [2.5, 0.08, 0.5], undefined, 'wood', 0.02); }
  for (const s of [1, -1]) box(g, '#4a3528', [s * 1.25, 0.95, -0.05], [0.08, 1.9, 0.5], undefined, 'wood', 0.02);
  const C = ['#54627f', '#6b5a7d', '#4f7370', '#7d6a52', '#5b5f6b', '#6f5560'];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) {
    const x = -1.0 + k * 0.4, y = 0.45 + r * 1.02;
    if (r === 0 && k === 3) continue;
    for (let j = 0; j < 2; j++) { box(g, C[(k + j * 2 + r) % 6], [x, y + 0.075 + j * 0.13, 0], [0.3, 0.13, 0.3], [0, 0.06 * (j - 0.5), 0], 'cloth', 0.055); }
  }
  if (!her) return;
  // the shy one, with both hands over her mouth, if she had any
  const q = group(g, [0.2, 0.45, 0.02], [0, 0, 0.1], 0.95);
  put(q, CAPS(0.13, 0.32), paint(RED, 'cloth'), [0, 0.27, 0]);
  for (let k = 0; k < 3; k++) put(q, TOR(0.12), paint(k % 2 ? RED : '#8f1626', 'cloth'), [0, 0.5 - k * 0.032, 0], [0.13, 0.13, 0.13], [Math.PI / 2, 0, 0]);
  for (const e of [1, -1]) put(q, TUBE('shutlaugh' + e, [[e * 0.018, 0.3, 0.128], [e * 0.052, 0.335, 0.132], [e * 0.088, 0.3, 0.118]], 0.011), paint('#2a0a10', 'plain'));
  put(q, SPH(), paint('#e8b04a', 'cloth'), [0, 0.12, 0], [0.15, 0.13, 0.15]);
  for (const s of [1, -1]) for (let k = 0; k < 3; k++) put(g, TUBE('shake' + s, [[0, 0.12, 0], [0.04, 0.06, 0], [0, 0, 0], [0.04, -0.06, 0], [0, -0.12, 0]], 0.012), glow('#fff6ea', 0.9 - k * 0.25), [0.2 + s * (0.27 + k * 0.075), 0.82 + k * 0.03, 0.16], [s, 1, 1]);
};

export const LAUNDRY_PROPS: Record<string, (g: G) => void> = {
  washbasket: (g) => { basket(g); linen(g); },
  /** the bit of the photo that he's been looking at for five days */
  photobadge: (g) => {
    const q = group(g, [0, 1.0, 0]);
    const s = group(q, [0, -0.02, 0], [0, 0, 0], 1);
    cyl(s, '#bfe0e6', [0, 0, -0.03], [0.62, 0.02, 0.62], [Math.PI / 2, 0, 0], 'plain');
    // very close: wool, a button, and what's pinned to it
    put(s, SPH(), paint(RED, 'cloth'), [0, 0.24, 0.0], [0.27, 0.3, 0.06]);
    for (const e of [1, -1]) { put(s, SPH(), paint('#fdfbf6', 'glaze', 0.2), [e * 0.105, 0.29, 0.05], [0.085, 0.1, 0.03]); put(s, SPH(), paint('#17111a', 'glaze', 0.1), [e * 0.09, 0.285, 0.075], [0.04, 0.05, 0.02]); }
    put(s, SPH(), paint('#e8b04a', 'cloth'), [0, -0.26, 0.02], [0.4, 0.33, 0.07]);
    for (let k = 0; k < 3; k++) sph(s, '#fff6ea', [0.07, -0.1 - k * 0.14, 0.09], 0.026, undefined, 'glaze');
    badge(s, [-0.17, -0.15, 0.1], 0.95);
    // the glass that he looks through
    put(q, TOR(0.07), paint('#d9b04a', 'metal', 0.25), [0, 0, 0.09], [0.64, 0.64, 0.6]);
    put(q, SPH(), glow('#ffffff', 0.13), [-0.26, 0.3, 0.13], [0.16, 0.1, 0.01], [0, 0, 0.7]);
    cyl(q, '#7a5638', [0.62, -0.72, 0.09], [0.055, 0.62, 0.055], [0, 0, 0.72], 'wood');
    const f = group(g, [0, 0.98, -0.32], [0, 0, 0], 1.55);
    family(f, true);
  },
  plan: (g) => { planMap ??= sheet('plan', 640, 440, drawPlan); const q = pinned(g, 1.6, 1.1, planMap, '#e8eef4', 1.2); for (const x of [-0.72, 0.72]) sph(q, '#d9404f', [x, 0.48, 0.03], 0.035, undefined, 'glaze'); cyl(g, '#7a5638', [0, 0.34, -0.05], [0.035, 0.68, 0.035], undefined, 'wood'); },
  badge: (g) => badge(g, [0, 0.85, 0], 3.4),
  /** a whole shelf of them, and one that isn't as quiet as the others */
  sockshelf: (g) => shelf(g, true),
  sockshelfgap: (g) => shelf(g, false),
  /** the word has changed */
  lostfixed: (g) => { fixedMap ??= sheet('fixed', 480, 630, (c) => { c.fillStyle = '#fff6e2'; c.fillRect(0, 0, 480, 630); drawFixed(c, 480); }); pinned(g, 0.92, 1.2, fixedMap, '#fff6e2', 1.12); cyl(g, '#7a5638', [0, 0.28, -0.05], [0.035, 0.56, 0.035], undefined, 'wood'); },
  /** signed, in his way */
  bittenletter: (g) => {
    const q = group(g, [0, 0.82, 0], [-0.12, 0, 0.04]);
    box(q, '#fbf6ea', [0, 0, 0], [0.86, 1.1, 0.014], undefined, 'plain', 0.005);
    for (let k = 0; k < 7; k++) box(q, '#7a6a78', [-0.03 * (k % 2), 0.4 - k * 0.095, 0.01], [0.62 - 0.12 * ((k * 0.62) % 1), 0.016, 0.004]);
    box(q, '#c99a3a', [0, 0.5, 0.008], [0.86, 0.02, 0.006], undefined, 'metal', 0.002);
    const l = group(q, [0.12, -0.35, 0.03], [0, 0, 0.25]);
    put(l, geo('lettuce', () => { const s = new THREE.Shape(); s.moveTo(0, -0.2); for (let k = 0; k <= 22; k++) { const a = -Math.PI / 2 + (k / 22) * Math.PI * 2, bite = k > 13 && k < 18 ? 0.55 : 1, r = (0.19 + 0.018 * Math.sin(k * 2.4)) * bite; s.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 }); }), paint('#8fc25a', 'leaf'));
    put(l, TUBE('lettvein', [[0, -0.2, 0.03], [0.01, -0.03, 0.036], [0.02, 0.13, 0.03]], 0.014), paint('#dff0b8', 'leaf'));
    for (const s of [1, -1]) for (let k = 0; k < 2; k++) put(l, TUBE('lettv' + k + s, [[0, -0.1 + k * 0.09, 0.032], [s * 0.06, -0.03 + k * 0.09, 0.034], [s * 0.1, 0.03 + k * 0.08, 0.028]], 0.007), paint('#dff0b8', 'leaf'));
  },
  /** very soft in there */
  headphonesock: (g) => {
    const q = group(g, [0, 0.72, 0], [0, 0.3, 0], 1.25);
    put(q, TOR(0.05, Math.PI), paint('#d9dde4', 'metal', 0.25), [0, 0.18, 0], [0.56, 0.62, 0.8]);
    for (const s of [1, -1]) { put(q, CAPS(0.13, 0.05), paint('#e2574c', 'glaze', 0.2), [s * 0.53, 0.0, 0], [1, 1.6, 1.7], [0, 0, Math.PI / 2]); put(q, TOR(0.3), paint('#1f1d26', 'cloth'), [s * 0.44, 0.0, 0], [0.19, 0.21, 0.24], [0, Math.PI / 2, 0]); }
    // the left one, and who's in it
    const w = group(q, [-0.3, -0.02, 0.0], [0, 0, -0.1]);
    put(w, CAPS(0.105, 0.16), paint(RED, 'cloth'), [0.03, 0, 0.0], 1, [0, 0, Math.PI / 2]);
    put(w, TOR(0.09), paint('#8f1626', 'cloth'), [0.1, 0, 0], [0.105, 0.105, 0.1], [0, Math.PI / 2, 0]);
    for (const e of [1, -1]) { const y = group(w, [0.07 + e * 0.052, 0.085, 0.075], [-0.5, 0.2, 0]); put(y, SPH(), paint('#fdfbf6', 'glaze', 0.15), [0, 0, 0], [0.047, 0.054, 0.034]); put(y, SPH(), paint('#17111a', 'glaze', 0.05), [0.005, -0.006, 0.024], [0.024, 0.029, 0.016]); }
    for (let k = 0; k < 3; k++) { const n = group(q, [0.75 + k * 0.17, 0.35 + k * 0.2, 0], [0, 0, -0.15 + k * 0.1], 1.1 - k * 0.15); sph(n, '#ffd24a', [0, 0, 0], [0.055, 0.042, 0.03]); cyl(n, '#ffd24a', [0.045, 0.12, 0], [0.011, 0.24, 0.011]); box(n, '#ffd24a', [0.085, 0.22, 0], [0.09, 0.03, 0.015], [0, 0, -0.4]); }
  },
  /** where his shadow lives */
  castledoor: (g) => {
    const w = '#4b4560', d = '#3a354e';
    for (const s of [1, -1]) { box(g, w, [s * 1.35, 1.75, 0], [1.1, 3.5, 0.5], undefined, 'stone', 0.05); for (let r = 0; r < 7; r++) for (let k = 0; k < 2; k++) box(g, rnd(r * 2 + k, s + 3) > 0.5 ? w : d, [s * (1.08 + k * 0.52 + (r % 2) * 0.06), 0.25 + r * 0.49, 0.24], [0.48, 0.44, 0.08], undefined, 'stone', 0.03); cone(g, '#2c2742', [s * 1.35, 4.1, 0], [0.85, 1.3, 0.6], undefined, 'wood'); }
    box(g, w, [0, 3.1, 0], [1.8, 0.9, 0.46], undefined, 'stone', 0.05);
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; box(g, '#6d6688', [Math.cos(a) * 0.86, 1.75 + Math.sin(a) * 0.86, 0.26], [0.3, 0.26, 0.16], [0, 0, a], 'stone', 0.04); }
    put(g, geo('cdlight', () => { const s = new THREE.Shape(); s.moveTo(-0.76, 0); s.lineTo(-0.76, 1.75); s.absarc(0, 1.75, 0.76, Math.PI, 0, true); s.lineTo(0.76, 0); s.closePath(); return new THREE.ShapeGeometry(s, 24); }), glow('#ffcf8a'), [0, 0, 0.21]);
    put(g, geo('cdpool', () => new THREE.CircleGeometry(1.2, 36)), glow('#ffcf8a', 0.3), [0, 0.02, 0.9], [0.8, 1, 1], [-Math.PI / 2, 0, 0]);
    const l = group(g, [0.78, 0, 0.26], [0, 1.95, 0]); for (let k = 0; k < 4; k++) box(l, k % 2 ? '#5a3f38' : '#6b4a3f', [-0.1 - k * 0.19, 1.15, 0], [0.185, 2.3, 0.07], undefined, 'wood', 0.02);
  },
  /** the one that stays has work to do */
  bedsocks: (g) => {
    const q = group(g, [-0.4, 0, -0.35], [0, -0.75, 0]);
    box(q, '#7a5638', [0, 0.28, 0], [2.3, 0.26, 1.3], undefined, 'wood', 0.05); box(q, '#7a5638', [-1.18, 0.7, 0], [0.12, 1.25, 1.36], undefined, 'wood', 0.05);
    box(q, '#f6efe4', [0, 0.5, 0], [2.24, 0.24, 1.24], undefined, 'cloth', 0.1);
    put(q, SPH(), paint('#fbf6ee', 'cloth'), [-0.86, 0.7, 0], [0.3, 0.13, 0.46]);
    // somebody asleep under a blanket, and two feet; one has a sock on
    for (const [x, y, sx, sy] of [[-0.35, 0.68, 0.5, 0.24], [0.25, 0.66, 0.55, 0.19]] as const) put(q, SPH(), paint('#8a5a9e', 'cloth'), [x, y, 0], [sx, sy, 0.5]);
    box(q, '#8a5a9e', [0.05, 0.56, 0], [1.45, 0.2, 1.32], undefined, 'cloth', 0.09); for (let k = 0; k < 4; k++) box(q, '#e8b8c0', [-0.5 + k * 0.36, 0.665, 0.02], [0.05, 0.02, 1.3], undefined, 'cloth', 0.01);
    const foot = (z: number, sock: boolean) => { const f = group(q, [0.96, 0.7, z], [0, 0, -0.1], 1.7); put(f, CAPS(0.075, 0.16), paint(sock ? '#3f8f9a' : '#e3b08c', sock ? 'cloth' : 'skin'), [-0.06, 0, 0], 1, [0, 0, Math.PI / 2]); put(f, SPH(), paint(sock ? '#3f8f9a' : '#e3b08c', sock ? 'cloth' : 'skin'), [0.06, 0.07, 0], [0.075, 0.15, 0.075]); if (sock) { put(f, SPH(), paint('#f6d9a8', 'cloth'), [0.06, 0.17, 0], [0.07, 0.06, 0.07]); put(f, TOR(0.2), paint('#f6d9a8', 'cloth'), [-0.12, 0, 0], 0.08, [0, Math.PI / 2, 0]); } else for (let k = 0; k < 4; k++) sph(f, '#e3b08c', [0.075, 0.22 - 0.008 * k, -0.045 + k * 0.03], 0.02, undefined, 'skin'); };
    foot(0.3, true); foot(-0.2, false);
    // the other one is on its way out
    const o = group(g, [0.86, 0, 0.6], [0, -0.1, 0], 1.25); hung(o, [0, 0.62, 0], '#3f8f9a', '#f6d9a8', 1.1, 0.12);
    put(o, SPH(), paint('#3a3040', 'fuzz'), [0, 0.64, 0.03], [0.09, 0.08, 0.08]); put(o, TUBE('thief', [[0, 0.66, 0], [0.16, 0.74, -0.04], [0.4, 0.62, -0.1], [0.62, 0.4, -0.14]], 0.065, 24), paint(FUR, 'fuzz'));
  },
  /** thirty degrees isn't the weather */
  tub: (g) => {
    put(g, LATHE('tub', [[0.46, 0], [0.52, 0.42], [0.55, 0.46], [0.5, 0.46], [0.44, 0.36], [0, 0.36]], 40), paint('#b98a5c', 'wood')); for (const y of [0.1, 0.36]) put(g, TOR(0.03), paint('#8b919c', 'metal'), [0, y, 0], [0.485 + y * 0.12, 0.485 + y * 0.12, 0.6], [Math.PI / 2, 0, 0]);
    cyl(g, '#d86a78', [0, 0.4, 0], [0.47, 0.02, 0.47], undefined, 'glaze');
    for (let k = 0; k < 26; k++) put(g, SPH(), paint(k % 3 ? '#ffffff' : '#f7c9d0', 'glaze', 0.1), [Math.sin(k * 2.4) * 0.36 * Math.sqrt(rnd(k, 1)), 0.43 + 0.1 * rnd(k, 2), Math.cos(k * 2.4) * 0.36 * Math.sqrt(rnd(k, 1))], 0.05 + 0.05 * rnd(k, 3));
    // the guilty party
    const p = group(g, [0.12, 0.62, 0.1], [0.2, -0.2, 0.18]); put(p, DRAPE('tubpants', [[0.25, 0.16], [0.3, 0.04], [0.31, -0.08]], 6, 0.06), paint('#d8283a', 'cloth'), [0, 0, 0], [1, 1, 0.5]); box(p, '#f3e8d2', [0, 0.16, 0], [0.5, 0.06, 0.26], undefined, 'cloth', 0.028);
  },
  /** wool, a needle, and somebody who knows how */
  needlethread: (g) => { cyl(g, '#d3d9e1', [0, 0.1, 0], [0.012, 0.3, 0.012], [0, 0, 0.8], 'metal'); put(g, TUBE('nthread', [[0.1, 0.2, 0], [0.2, 0.34, 0], [0.3, 0.2, 0.02], [0.38, 0.12, 0]], 0.008), paint(RED, 'cloth')); },
  sockline: (g) => { for (const s of [1, -1]) { cyl(g, '#8a6238', [s * 2.45, 1.05, 0], [0.045, 2.1, 0.045], undefined, 'wood'); sph(g, '#a57b4b', [s * 2.45, 2.12, 0], 0.075, undefined, 'wood'); } line(g); },
  /** a pair */
  bothsocks: (g) => { for (const s of [-1, 1]) { const q = group(g, [s * 0.26 - 0.06, 1.42, 0.03 * s], [0, 0, -s * 0.1], 2.3); hung(q, [0, 0, 0], '#e8b04a', '#8a4a2e', 1, 0, 2); } put(g, TUBE('pairbow', [[-0.24, 1.42, 0.06], [-0.05, 1.52, 0.12], [0.02, 1.44, 0.14], [0.1, 1.53, 0.12], [0.26, 1.4, 0.06]], 0.02, 40), paint('#d8283a', 'cloth')); },
  /** somebody has been in there for a while */
  giftopen: (g) => {
    const c = '#6b4fa0', r = '#e8b04a';
    for (const s of [1, -1]) { box(g, c, [s * 0.36, 0.28, 0], [0.04, 0.56, 0.72], undefined, 'cloth', 0.012); box(g, c, [0, 0.28, s * 0.36], [0.76, 0.56, 0.04], undefined, 'cloth', 0.012); }
    box(g, r, [0, 0.28, 0.385], [0.12, 0.565, 0.012], undefined, 'cloth', 0.004); box(g, r, [-0.385, 0.28, 0], [0.012, 0.565, 0.12], undefined, 'cloth', 0.004); box(g, '#33254d', [0, 0.03, 0], [0.7, 0.04, 0.7], undefined, 'plain', 0.01);
    const l = group(g, [0.5, 0.36, -0.2], [0, 0.3, -1.15]); box(l, c, [0, 0, 0], [0.8, 0.14, 0.8], undefined, 'cloth', 0.02); box(l, r, [0, 0.005, 0], [0.125, 0.145, 0.81], undefined, 'cloth', 0.006); for (const s of [1, -1]) put(l, TOR(0.28), paint(r, 'cloth'), [s * 0.11, 0.13, 0], [0.1, 0.075, 0.1], [0, 0, s * 0.5]);
  },
};
export const LAUNDRY_WIDTH: Record<string, number> = { washbasket: 1.0, photobadge: 0.8, plan: 0.85, badge: 0.6, sockshelf: 1.3, sockshelfgap: 1.3, lostfixed: 0.5, bittenletter: 0.5, headphonesock: 1.1, castledoor: 1.4, bedsocks: 1.5, tub: 0.6, needlethread: 0.3, sockline: 2.5, bothsocks: 0.6, giftopen: 0.7 };
