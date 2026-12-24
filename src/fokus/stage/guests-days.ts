import { ANIMALS, type Beast } from './animals';
import { CAPS, DRAPE, HALF, LATHE, SPH, TOR, TUBE, box, cyl, geo, glow, group, paint, put, sph, type G, type V } from './paint';
import { her, him, face, hairCap, person, plates, type Face, type Figure } from './people';
import { roses, vacuumDisc } from './props-days';
import * as THREE from 'three';

// The same people in better clothes, and some others who came along.

type Lids = (h: G, at: V, r: number, skin: string, turn: number) => Face;

const bow = (p: Figure, c: string, y: number, z: number) => { for (const s of [1, -1]) put(p.top, SPH(), paint(c, 'cloth'), [s * 0.085, y, z], [0.085, 0.055, 0.035], [0, 0, s * 0.25]); sph(p.top, c, [0, y, z + 0.012], 0.032, undefined, 'cloth'); };
/** a white shirt front and two lapels */
const jacket = (p: Figure, c: string) => {
  const w = p.wide; const t = p.tall;
  put(p.top, geo('shirtfront', () => { const q = new THREE.CylinderGeometry(0.3, 0.392, 0.46, 20, 1, true, -0.42, 0.84); return q; }), paint('#fbf8f0', 'cloth'), [0, 1.08 * t, 0.008], [w, t, w * 0.92]);
  for (const s of [1, -1]) box(p.top, c, [s * 0.135 * w, 1.1 * t, 0.335 * w], [0.1, 0.44, 0.03], [-0.16, s * 0.3, s * -0.24], 'cloth', 0.012);
  for (let k = 0; k < 2; k++) sph(p.top, '#d9b04a', [0.02, (0.8 - k * 0.12) * t, 0.36 * w], 0.018, undefined, 'metal');
};
const SUIT = { cloth: '#2a2f42', trim: '#20242f', legs: '#262b3b', boots: '#1b1a20' };
const pot = (h: G) => { put(h, LATHE('potlid', [[0.52, 0.5], [0.5, 0.53], [0.45, 0.55], [0.44, 0.72], [0.36, 0.88], [0.16, 0.97], [0, 0.98]], 34), paint('#a7adb8', 'metal')); sph(h, '#c8a052', [0, 0.99, 0], 0.045, undefined, 'metal'); put(h, TOR(0.05), paint('#7b818c', 'metal'), [0, 0.53, 0], [0.5, 0.5, 0.6], [Math.PI / 2, 0, 0]); };
/** a man with an armful of roses */
const pal = (hair: string, skin: string, o: { beard?: string; tall?: number; wide?: number; cloth: string }) => {
  const p = person({ cloth: o.cloth, trim: '#20242f', legs: o.cloth, boots: '#1b1a20', skin, tall: o.tall ?? 1.06, wide: o.wide ?? 1, belt: null });
  p.face = face(p.head, { skin, brow: hair, nose: 1.15, beard: o.beard });
  hairCap(p.head, hair, [0.4, 0.4, 0.39]);
  for (let i = 0; i < 26; i++) { const k = i / 25; const a = i * 2.39996; const r = 0.34 * Math.sqrt(k); put(p.head, SPH(), paint(hair, 'fuzz', 0.7), [Math.cos(a) * r, 0.8 - r * r * 1.2, Math.sin(a) * r * 0.9 + 0.03], 0.075); }
  jacket(p, new THREE.Color(o.cloth).multiplyScalar(0.8).getStyle());
  const b = new THREE.Group();
  put(b, geo('wrap', () => new THREE.ConeGeometry(0.24, 0.5, 22, 1, true)), paint('#f3ecd9', 'cloth'), [0, 0.06, 0.05], 1, [Math.PI, 0, 0]);
  roses(group(b, [0, 0, 0.05], [0, 0, 0], 0.8), 16, 0.27, 0.4);
  p.off = { o: b, kind: 'plate' };
  return p;
};
/** him, up close, with a face like a warm coin */
const sun = (tie: boolean) => {
  const p = person({ cloth: '#f2b53a', trim: '#e08a2e', legs: '#e8a52e', boots: '#d9772e', skin: '#ffd766', tall: 0.72, wide: 0.95, belt: null, headScale: 1.35 });
  const h = p.head;
  for (let k = 0; k < 6; k++) put(h, SPH(), glow('#ffd98a', 0.045), [0, 0.4, -0.12], [0.68 + 0.07 * k, 0.68 + 0.07 * k, 0.1]);
  for (let k = 0; k < 14; k++) { const a = k * 0.4488; put(h, CAPS(0.05, 0.16), paint(k % 2 ? '#ffc24a' : '#f2a53a', 'plain'), [Math.sin(a) * 0.62, 0.38 + Math.cos(a) * 0.62, -0.08], [1, k % 2 ? 1 : 1.35, 0.6], [0, 0, -a]); }
  p.face = face(h, { skin: '#ffd766', brow: '#d9772e', iris: '#a8521f', cheeks: '#ff8a4a', shape: [0.47, 0.46, 0.4], ears: false, nose: 1.1, eye: 1.15 });
  if (tie) { box(p.top, '#a8323c', [0, 0.7, 0.36], [0.1, 0.36, 0.03], [-0.1, 0, 0], 'cloth', 0.02); box(p.top, '#8a2430', [0, 0.9, 0.31], [0.11, 0.09, 0.05], undefined, 'cloth', 0.02); }
  p.h += 0.28;
  return p;
};
/** soft, cocoa, one bite missing */
const cookie = (general: boolean, lids: Lids) => {
  const p = person({ cloth: general ? '#4b5d4a' : '#5a3322', trim: general ? '#d9b04a' : '#4a2a1e', legs: general ? '#3b4a3c' : '#4a2a1e', boots: general ? '#1f1a20' : '#3a2018', skin: '#5a3322', glove: '#5a3322', tall: 0.5, wide: 0.62, belt: general ? '#d9b04a' : null, headScale: 1.2 });
  const h = p.head;
  put(h, geo('bitten', () => {
    const s = new THREE.Shape(); const R = 0.46; const n = 60;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; let r = R * (1 + 0.025 * Math.sin(a * 7) + 0.02 * Math.sin(a * 11)); const d = Math.abs(((a - 0.85 + Math.PI) % (Math.PI * 2)) - Math.PI); if (d < 0.42) r -= 0.2 * Math.sqrt(Math.max(0, 1 - (d / 0.42) ** 2)) + 0.018 * Math.sin(a * 34); const x = Math.cos(a) * r; const y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.06, bevelSegments: 5 });
  }), paint('#5a3322', 'earth', 0.75), [0, 0.42, -0.06]);
  for (const [x, y] of [[-0.3, 0.18], [0.02, 0.34], [-0.26, -0.24], [0.28, -0.2], [0.0, -0.34], [-0.4, -0.04], [0.36, -0.02]]) sph(h, '#2a1712', [x, 0.42 + y, 0.135], [0.05, 0.045, 0.03], undefined, 'glaze');
  p.face = lids(h, [0.15, 0.46, 0.12], 0.1, '#5a3322', 0.1);
  put(h, TUBE('cmouth', general ? [[-0.09, 0, 0], [0, 0.005, 0], [0.09, 0, 0]] : [[-0.08, 0, 0], [0, 0.025, 0], [0.08, 0, 0]], 0.014), paint('#1f100c', 'plain'), [0, 0.26, 0.15]);
  if (general) {
    put(h, LATHE('gcap', [[0.34, 0], [0.33, 0.1], [0.44, 0.2], [0.4, 0.27], [0, 0.3]], 30), paint('#4b5d4a', 'cloth'), [-0.04, 0.8, 0.02], 1, [-0.1, 0, 0.1]);
    put(h, HALF(), paint('#1f1a20', 'glaze', 0.3), [-0.04, 0.8, 0.2], [0.3, 0.03, 0.22], [0.25, 0, 0.08]); sph(h, '#d9b04a', [-0.03, 0.96, 0.4], [0.06, 0.07, 0.03], undefined, 'metal');
    for (let k = 0; k < 4; k++) { const x = 0.1 - k * 0.075; box(p.top, ['#b8333c', '#3f7fb0', '#d9b04a', '#5c8f6a'][k], [x, 0.55, 0.23], [0.055, 0.09, 0.02], undefined, 'cloth', 0.006); sph(p.top, '#e3b94a', [x, 0.475, 0.24], [0.032, 0.032, 0.012], undefined, 'metal'); }
    for (const s of [1, -1]) for (let k = 0; k < 6; k++) cyl(p.arms[s > 0 ? 0 : 1].up, '#d9b04a', [-0.06 + k * 0.025, -0.02, 0.07], [0.01, 0.1, 0.01], undefined, 'metal');
  }
  return p;
};
/** the vacuum cleaner, the way he feels on the inside */
const robot = () => {
  const W = '#eceae5'; const D = '#3a3d47'; const C = '#b9773a';
  const p = person({ cloth: D, trim: C, legs: D, boots: '#2b2d36', tall: 1.5, wide: 1.42, sleeve: 'steel', glove: W, belt: C, headScale: 1.0 });
  const w = p.wide; const t = p.tall;
  // no tunic: shorts, like a wrestler
  p.top.children.slice(1, 3).forEach((c) => { c.visible = false; });
  put(p.top, SPH(), paint(D, 'metal'), [0, 0.63 * t, 0], [0.36 * w, 0.17 * t, 0.29 * w]); put(p.top, TOR(0.14), paint(C, 'metal'), [0, 0.76 * t, 0], [0.33 * w, 0.29 * w, 0.4], [Math.PI / 2, 0, 0]);
  // a chest that has its own weather
  for (const s of [1, -1]) {
    put(p.top, SPH(), paint(W, 'glaze', 0.2), [s * 0.235 * w, 1.13 * t, 0.17 * w], [0.27 * w, 0.17 * t, 0.2 * w], [0.12, s * 0.2, s * 0.1]);
    put(p.top, SPH(), paint(W, 'glaze', 0.2), [s * 0.3 * w, 1.2 * t, -0.1], [0.24 * w, 0.17 * t, 0.24 * w]);
    for (let k = 0; k < 3; k++) box(p.top, k % 2 ? '#d9d6cf' : W, [s * 0.112 * w, (0.94 - k * 0.095) * t, 0.33 * w], [0.2 * w, 0.082 * t, 0.12], undefined, 'glaze', 0.05);
    put(p.top, SPH(), paint(W, 'glaze', 0.2), [s * 0.13 * w, 1.34 * t, -0.06], [0.16 * w, 0.1 * t, 0.15 * w], [0, 0, -s * 0.5]);
  }
  sph(p.top, '#ffb04a', [0, 1.12 * t, 0.35 * w], [0.05, 0.05, 0.03], undefined, 'glaze'); put(p.top, SPH(), glow('#ffb04a', 0.18), [0, 1.12 * t, 0.35 * w], 0.14);
  p.arms.forEach((a) => {
    put(a.up, SPH(), paint(W, 'glaze', 0.2), [a.side * 0.03, 0.0, 0], [0.27, 0.24, 0.27]);
    put(a.up, SPH(), paint(W, 'glaze', 0.2), [0, -0.27, 0.05], [0.2, 0.22, 0.21]);
    put(a.up, SPH(), paint('#d9d6cf', 'glaze', 0.2), [0, -0.28, -0.09], [0.16, 0.2, 0.14]);
    put(a.lo, SPH(), paint(D, 'metal'), [0, 0, 0], 0.12);
    put(a.lo, SPH(), paint(W, 'glaze', 0.2), [0, -0.2, 0], [0.18, 0.22, 0.18]);
    a.hand.scale.setScalar(1.75);
  });
  p.legs.forEach((l, i) => {
    put(l, SPH(), paint(W, 'glaze', 0.2), [0, -0.1 * t, 0.04], [0.225, 0.28, 0.225]);
    put(l, SPH(), paint(D, 'metal'), [0, -0.27 * t, 0.05], 0.12);
    put(l, SPH(), paint(W, 'glaze', 0.2), [0, -0.41 * t, 0.0], [0.16, 0.2, 0.17]);
    // wheels, as nature intended
    for (const s of [1, -1]) put(l, geo('robwheel', () => { const q = new THREE.CylinderGeometry(0.13, 0.13, 0.09, 24); q.rotateZ(Math.PI / 2); return q; }), paint('#1f1d24', 'fuzz'), [s * 0.12, -(0.62 - 0.085) * t, 0.05]);
    void i;
  });
  // his head is the part that people know
  const h = p.head;
  h.children.slice().forEach((c) => { c.visible = false; });
  cyl(h, D, [0, 0.03, 0], [0.13, 0.2, 0.13], undefined, 'metal');
  const d = group(h, [0, 0.22, 0], [0, 0, 0], 1.02);
  put(d, LATHE('robjaw', [[0, 0], [0.34, 0.0], [0.46, 0.06], [0.5, 0.16], [0.5, 0.2]], 44), paint(D, 'plain', 0.4), [0, -0.04, 0]);
  vacuumDisc(group(d, [0, 0.22, 0]), true);
  const eyes = [1, -1].map((s) => { const e = group(d, [s * 0.17, 0.11, 0.47], [0.1, s * 0.36, 0]); put(e, SPH(), paint('#14151b', 'glaze', 0.1), [0, 0, -0.01], [0.13, 0.075, 0.03]); const g = put(e, SPH(), glow('#ffc060'), [0, 0, 0.012], [0.085, 0.045, 0.02]); return g; });
  const brows = [1, -1].map((s) => box(d, W, [s * 0.17, 0.205, 0.49], [0.24, 0.045, 0.06], [0, s * 0.36, s * 0.16], 'glaze', 0.02));
  let base = 1;
  const f: Face = {
    set: (m) => { base = m === 'sleep' ? 0.1 : m === 'scared' ? 1.6 : m === 'laugh' || m === 'happy' ? 0.55 : 1; const up = m === 'scared' || m === 'sad' || m === 'cry'; brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (up ? -0.3 : 0.16); b.position.y = up ? 0.26 : 0.205; }); f.blink(0); },
    blink: (k) => eyes.forEach((e) => (e.scale.y = 0.045 * Math.max(0.08, base * (1 - k)))),
  };
  f.set('calm');
  p.face = f;
  p.h = 1.4 * t + 0.62;
  return p;
};
export const dayGuests = (lids: Lids): Record<string, (i: number) => Figure> => ({
  /** her, on an evening out */
  curlsfine: () => { const p = her({ cloth: '#8a2338', trim: '#d9b04a', gown: true, boots: '#d9b04a' }); for (let k = 0; k < 9; k++) sph(p.top, '#f6efe2', [Math.sin((k - 4) * 0.26) * 0.235, 1.3 - 0.035 * (4 - Math.abs(k - 4)) + 0.02, Math.cos((k - 4) * 0.26) * 0.25], 0.026, undefined, 'glaze'); return p; },
  hoodiefine: () => { const p = him(SUIT); jacket(p, '#1f2433'); bow(p, '#8a2338', 1.33, 0.27); return p; },
  /** ... and on THE evening out */
  bride: () => {
    const p = her({ cloth: '#fdfaf4', trim: '#f1e4d2', gown: true, boots: '#fdfaf4', sleeve: 'puff' });
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false });
    put(p.head, DRAPE('veil', [[0.2, 0.92], [0.5, 0.7], [0.66, 0.2], [0.74, -0.5], [0.8, -1.15]], 8, 0.09, Math.PI * 0.55, Math.PI * 0.9), m, [0, 0.02, -0.06]).castShadow = false;
    for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.34; sph(p.head, k % 2 ? '#f3b8c8' : '#ffffff', [Math.sin(a) * 0.43, 0.83 - 0.05 * Math.abs(k - 4) * 0.6, 0.14 + Math.cos(a) * 0.1], 0.07, undefined, 'cloth'); sph(p.head, '#e8c84a', [Math.sin(a) * 0.44, 0.84 - 0.05 * Math.abs(k - 4) * 0.6, 0.2 + Math.cos(a) * 0.1], 0.024); }
    return p;
  },
  groom: () => { const p = him(SUIT); jacket(p, '#1f2433'); bow(p, '#fbf8f0', 1.33, 0.27); sph(p.top, '#ffffff', [0.24, 1.12, 0.35], 0.05, undefined, 'cloth'); sph(p.top, '#5f9160', [0.24, 1.06, 0.35], [0.02, 0.05, 0.02], undefined, 'leaf'); return p; },
  /** ... and dressed for the traffic */
  curlsarmed: () => { const p = her(); plates(p, '#a7adb8'); pot(p.head); return p; },
  hoodiearmed: () => { const p = him(); plates(p, '#a7adb8'); pot(p.head); return p; },
  palone: () => pal('#241a18', '#dba580', { cloth: '#3a4a63', beard: '#241a18' }),
  paltwo: () => pal('#5a3a26', '#e8bb98', { cloth: '#5a4038', tall: 1.0, wide: 1.1 }),
  sun: () => sun(false),
  sunday: () => sun(true),
  robot,
  cookie: () => cookie(false, lids),
  general: () => cookie(true, lids),
});
export const DAY_STRAYS: Record<string, (i: number) => Beast> = {
  /** she'd rather not say where she's from */
  lilith: () => {
    const a = ANIMALS.hen(0);
    const h = a.head!;
    const c = paint('#2f7f7a', 'cloth');
    put(h, HALF(), c, [0, 0.03, -0.02], [0.2, 0.2, 0.2], [-0.45, 0, 0]);
    put(h, TOR(0.2), c, [0, -0.1, 0.0], [0.155, 0.155, 0.2], [Math.PI / 2 - 0.2, 0, 0]);
    for (const s of [1, -1]) { put(h, SPH(), c, [s * 0.05, -0.16, 0.16], [0.075, 0.03, 0.03], [0, 0, s * 0.6]); put(h, SPH(), paint('#15131a', 'glaze', 0.06), [s * 0.092, 0.055, 0.135], [0.082, 0.066, 0.035], [0, s * 0.55, 0]); put(h, TOR(0.16), paint('#e3b94a', 'metal'), [s * 0.092, 0.055, 0.135], [0.082, 0.066, 0.06], [0, s * 0.55, 0]); }
    cyl(h, '#e3b94a', [0, 0.065, 0.165], [0.008, 0.06, 0.008], [0, 0, Math.PI / 2], 'metal');
    return a;
  },
  /** it was under the bed the whole time */
  dust: (i) => {
    const a = ANIMALS.hedgehog(0);
    a.body.children.slice().forEach((c) => { c.visible = false; });
    if (a.head) a.head.visible = false;
    a.legs.forEach((l) => (l.visible = false));
    const q = group(a.body, [0, 0.36, 0]);
    const cs = ['#8f8a94', '#a39ea6', '#7d7884'];
    for (let k = 0; k < 120; k++) { const u = 1 - (2 * (k + 0.5)) / 120; const th = k * 2.39996 + i; const r = Math.sqrt(1 - u * u); const n = 0.3 + 0.05 * Math.sin(k * 7 + i); put(q, SPH(), paint(cs[k % 3], 'fuzz'), [Math.cos(th) * r * n, u * n * 0.92, Math.sin(th) * r * n], [0.1, 0.075, 0.1], [k, th, 0]); }
    for (let k = 0; k < 16; k++) put(q, TUBE(`fluff${k % 4}`, [[0, 0, 0], [0.05, 0.08, 0.02 * (k % 4)], [0.0 + 0.04 * (k % 3), 0.16, 0]], 0.008), paint('#b8b3ba', 'fuzz'), [Math.cos(k * 2.4) * 0.3, 0.12 * Math.sin(k * 3.1) + 0.08, Math.sin(k * 2.4) * 0.3], 1, [0, k, Math.cos(k) * 1.1]);
    for (const s of [1, -1]) { put(q, SPH(), paint('#fdfbf6', 'glaze', 0.12), [s * 0.12, 0.07, 0.32], [0.085, 0.095, 0.06]); put(q, SPH(), paint('#16121a', 'glaze', 0.05), [s * 0.105, 0.06, 0.37], [0.038, 0.045, 0.03]); box(q, '#4f4a56', [s * 0.12, 0.19, 0.34], [0.17, 0.035, 0.05], [0, 0, s * (i % 2 ? 0.3 : 0.45)], 'fuzz', 0.015); }
    put(q, SPH(), paint('#2b2630', 'plain'), [0, -0.09, 0.37], [0.07, 0.03, 0.03]);
    // a crisp packet and a hairpin: they've made themselves at home
    if (i % 3 === 0) box(q, '#d9b04a', [0.2, 0.26, 0.1], [0.12, 0.08, 0.012], [0.4, 0.3, 0.5], 'metal', 0.005);
    return a;
  },
};
