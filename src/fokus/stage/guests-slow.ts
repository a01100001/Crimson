import * as THREE from 'three';
import { CAPS, FLAME, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, sph, type G, type V } from './paint';
import { person, type Face, type Figure } from './people';

// A very old tortoise who owns everything, the young one who would like to,
// and a mayfly from accounts.

type Lids = (h: G, at: V, r: number, skin: string, turn: number) => Face;
const dim = (c: string, k: number) => new THREE.Color(c).multiplyScalar(k).getStyle();

/** a tortoise's head on a neck that keeps coming */
function tortoiseHead(p: Figure, lidded: Lids, o: { skin: string; dark: string; old?: boolean; up?: number; eye?: number; rest?: number }) {
  const h = p.head;
  const m = paint(o.skin, 'skin');
  const up = o.up ?? 0;
  put(h, TUBE(`tneck${up}`, [[0, -0.06, -0.06], [0, 0.12, 0.0], [0, 0.3 + up * 0.6, 0.05], [0, 0.44 + up, 0.05]], 0.135, 18), m);
  for (let i = 0; i < 4; i++) put(h, TOR(0.16), paint(i % 2 ? o.dark : o.skin, 'skin'), [0, 0.03 + i * 0.075, 0.0 + i * 0.012], [0.14, 0.14, 0.13], [Math.PI / 2 - 0.12, 0, 0]);
  const q = group(h, [0, 0.3 + up, 0.05], [0, 0, 0], 1.22);
  put(q, SPH(), m, [0, 0.17, 0.0], [0.285, 0.2, 0.29]);
  put(q, SPH(), m, [0, 0.12, 0.13], [0.215, 0.15, 0.2]);
  // the beak, which is where the opinions come out
  const lip = paint(o.dark, 'skin');
  put(q, SPH(), paint(dim(o.skin, 1.08), 'skin'), [0, 0.095, 0.235], [0.14, 0.085, 0.11]);
  put(q, TUBE('tmouth', [[-0.165, 0.085, 0.19], [-0.09, 0.055, 0.31], [0, 0.075, 0.352], [0.09, 0.055, 0.31], [0.165, 0.085, 0.19]], 0.011, 26), paint('#4a3a2c', 'plain'));
  for (const s of [1, -1]) { sph(q, '#4a3a2c', [s * 0.032, 0.135, 0.333], 0.011); for (let k = 0; k < 3; k++) sph(q, o.dark, [s * (0.06 + 0.07 * k), 0.355 - 0.02 * k * k, -0.03 + 0.03 * k], [0.05 - 0.008 * k, 0.018, 0.045], [0, 0, -s * 0.35 * k], 'skin'); }
  const f = lidded(q, [0.165, 0.215, 0.17], o.eye ?? 0.078, o.skin, 0.6);
  const rest = o.rest ?? 0; // some of them have never been wide awake
  p.face = { set: (x) => { f.set(x); f.blink(rest); }, blink: (k) => f.blink(Math.max(rest, k)) };
  if (o.old) {
    // he's had this chin for a very long time
    put(q, LATHE('tchin', [[0, -0.2], [0.05, -0.17], [0.1, -0.06], [0.13, 0.03], [0, 0.05]], 18), lip, [0, 0.02, 0.09], [1, 1, 0.55]);
    const w = paint('#f3efe6', 'fuzz');
    for (const s of [1, -1]) for (let k = 0; k < 7; k++) put(q, SPH(), w, [s * (0.075 + k * 0.026), 0.335 + 0.03 * Math.sin(k * 0.5) - 0.012 * Math.max(0, k - 3), 0.215 - k * 0.014], [0.034, 0.024 + 0.008 * (k % 2), 0.036], [0, 0, s * (0.5 - k * 0.2)]);
  }
  p.h += up;
  return q;
}
/** what they all carry, and won't discuss */
function shell(p: Figure, c: string, d: string, k = 1) {
  const q = group(p.top, [0, 0.93 * p.tall, -0.17], [0.06, 0, 0], k);
  put(q, SPH(), paint(c, 'glaze', 0.34), [0, 0, -0.03], [0.56, 0.64, 0.37]);
  put(q, geo('tshellrim', () => new THREE.TorusGeometry(1, 0.075, 10, 44)), paint('#d9b36a', 'glaze', 0.4), [0, 0, 0.0], [0.565, 0.645, 0.7]);
  const plate = geo('tplate', () => new THREE.CylinderGeometry(0.78, 1, 0.5, 6, 1));
  const at: [number, number, number][] = [[0, 0, 0.2], [0, 0.31, 0.17], [0, -0.31, 0.17], [0.27, 0.155, 0.16], [-0.27, 0.155, 0.16], [0.27, -0.155, 0.16], [-0.27, -0.155, 0.16], [0.24, 0.42, 0.12], [-0.24, 0.42, 0.12], [0.24, -0.42, 0.12], [-0.24, -0.42, 0.12]];
  for (const [x, y, r] of at) {
    const z = -0.03 - 0.37 * Math.sqrt(Math.max(0.05, 1 - (x / 0.56) ** 2 - (y / 0.64) ** 2));
    const e = group(q, [x, y, z]);
    e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x / 0.31, y / 0.41, (z + 0.03) / 0.137).normalize());
    put(e, plate, paint(d, 'glaze', 0.36), [0, 0.0, 0], [r, 0.06, r]);
    put(e, plate, paint(dim(c, 1.25), 'glaze', 0.3), [0, 0.018, 0], [r * 0.6, 0.06, r * 0.6]);
  }
  return q;
}

/** in case it gets dark; `lit` is how much he's had, 1 is none */
function candle(p: Figure, lit: number) {
  const q = group(p.top, [0.3, 1.44, -0.27], [-0.05, 0, -0.1]);
  put(q, LATHE('cdish', [[0, 0], [0.13, 0.0], [0.17, 0.045], [0.15, 0.045], [0.12, 0.02], [0, 0.02]], 26), paint('#d8a640', 'metal', 0.25));
  const wax = paint('#fbf1d8', 'glaze', 0.42);
  cyl(q, '#fbf1d8', [0, 0.2, 0], [0.074, 0.38, 0.074], undefined, 'glaze', 0.42);
  for (let k = 0; k < 6; k++) put(q, CAPS(0.02, 0.09), wax, [Math.sin(k * 1.05) * 0.07, 0.32 - 0.05 * ((k * 0.618) % 1) * 2, Math.cos(k * 1.05) * 0.07]);
  cyl(q, '#2b211d', [0, 0.415, 0], [0.01, 0.06, 0.01]);
  if (lit > 0) {
    const f = group(q, [0, 0.5 + 0.075 * (lit - 1), 0]);
    const a = put(f, FLAME(), glow('#ffb53a', 0.92), [0, 0, 0], [0.055 * (0.4 + 0.6 * lit), 0.075 * lit, 0.055 * (0.4 + 0.6 * lit)]);
    const b = put(f, FLAME(), glow('#fff6cf'), [0, -0.018 * lit, 0.012], [0.03 * (0.4 + 0.6 * lit), 0.045 * lit, 0.03 * (0.4 + 0.6 * lit)]);
    a.name = b.name = 'flame';
    put(q, SPH(), glow('#ffcf6b', 0.13), [0, 0.52 + 0.05 * lit, 0], [0.14 * Math.sqrt(lit), 0.17 * lit, 0.14 * Math.sqrt(lit)]);
  } else {
    put(q, TUBE('csmoke', [[0, 0.44, 0], [0.04, 0.54, 0], [-0.03, 0.66, 0.01], [0.05, 0.79, 0], [0, 0.93, 0]], 0.014, 26), glow('#d8d2dc', 0.6));
  }
}
const SKIN = '#9fae6c';
/** he's ready to take over */
function heir(lidded: Lids, lit: number, mood?: 'wide' | 'out'): Figure {
  const p = person({ cloth: '#232a4d', trim: '#1a2040', legs: '#232a4d', boots: '#17131a', skin: SKIN, belt: null, tall: 1.06, wide: 0.9 });
  // a jacket that stops where a jacket should
  p.top.remove(p.top.children[1], p.top.children[2]);
  put(p.top, LATHE('hjacket', [[0.36, 0.86], [0.385, 0.7], [0.405, 0.55], [0.415, 0.47], [0.4, 0.465], [0.38, 0.52]], 36), paint('#232a4d', 'cloth'), [0, 0, 0], [0.92, 1.06, 0.8]);
  shell(p, '#7a4a2a', '#4f2d1b', 0.92);
  candle(p, lit);
  const q = tortoiseHead(p, lidded, { skin: SKIN, dark: '#7f8e50', up: 0.04, eye: mood === 'wide' ? 0.108 : 0.08, rest: mood ? 0 : 0.42 });
  if (mood === 'wide') p.face = { set: () => undefined, blink: () => undefined }; // he isn't going to need to blink
  // white shirt, narrow tie, and lapels that cost more than the castle
  const B = 0.86 * 0.9;
  put(p.top, geo('hshirt', () => { const s = new THREE.Shape(); s.moveTo(-0.15, 0.24); s.lineTo(0.15, 0.24); s.lineTo(0.005, -0.27); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }); }), paint('#fbf8f0', 'cloth'), [0, 1.17, 0.375 * B], 1, [-0.2, 0, 0]);
  put(p.top, geo('htie', () => { const s = new THREE.Shape(); s.moveTo(-0.028, 0.2); s.lineTo(0.028, 0.2); s.lineTo(0.036, -0.18); s.lineTo(0, -0.235); s.lineTo(-0.036, -0.18); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }); }), paint('#8f1d33', 'glaze', 0.45), [0, 1.17, 0.375 * B + 0.034], 1, [-0.2, 0, 0]);
  box(p.top, '#8f1d33', [0, 1.375, 0.3 * B], [0.075, 0.06, 0.06], [-0.2, 0, 0], 'glaze', 0.02);
  for (const s of [1, -1]) {
    put(p.top, geo('hlapel', () => { const q = new THREE.Shape(); q.moveTo(0.05, 0.26); q.lineTo(0.17, 0.18); q.lineTo(0.215, 0.08); q.lineTo(0.15, 0.085); q.lineTo(0.0, -0.3); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.022, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }); }), paint('#343d6b', 'glaze', 0.5), [s * 0.012, 1.17, 0.385 * B], [s, 1, 1], [-0.2, s * 0.06, 0]);
    cone(p.top, '#fbf8f0', [s * 0.075, 1.4, 0.235], [0.07, 0.12, 0.035], [0, 0, s * 2.25], 'cloth');
    for (const y of [0.83, 0.72]) sph(p.top, '#e0b24a', [s * 0.075, y, 0.405 * B + 0.02], [0.022, 0.022, 0.012], undefined, 'metal');
  }
  box(p.top, '#fbf8f0', [0.2, 1.13, 0.315], [0.09, 0.05, 0.02], [-0.15, 0.45, 0.06], 'cloth', 0.008);
  // two watches on each arm: he's a busy man
  p.arms.forEach((a, i) => { for (let k = 0; k < 2; k++) { const y = -a.a * (0.62 + k * 0.24); const c = ['#e0b24a', '#d6dbe2', '#e6a07f', '#e0b24a'][i * 2 + k]; put(a.lo, TOR(0.2), paint(c, 'metal', 0.2), [0, y, 0], [0.097, 0.097, 0.13], [Math.PI / 2, 0, 0]); const f = group(a.lo, [a.side * 0.085, y, 0.055], [0, a.side * 1.0, 0]); put(f, geo('wface', () => new THREE.CylinderGeometry(0.052, 0.056, 0.03, 22)), paint(c, 'metal', 0.18), [0, 0, 0], 1, [Math.PI / 2, 0, 0]); put(f, geo('wdial', () => new THREE.CylinderGeometry(0.042, 0.042, 0.032, 22)), paint(k ? '#16324f' : '#fdfbf4', 'glaze', 0.1), [0, 0, 0.004], 1, [Math.PI / 2, 0, 0]); box(f, k ? '#fdfbf4' : '#2b211d', [0.008, 0.008, 0.022], [0.006, 0.03, 0.004], [0, 0, -0.6 - k], 'plain', 0.002); } });
  if (mood === 'wide') { // and he's got some on him
    for (const s of [1, -1]) sph(q, '#ffffff', [s * 0.036, 0.118, 0.336], [0.026, 0.016, 0.014], undefined, 'cloth');
    sph(q, '#ffffff', [0.055, 0.083, 0.325], [0.022, 0.012, 0.012], undefined, 'cloth');
  }
  p.h += lit > 1 ? 0.28 : 0.02;
  return p;
}

export const slowGuests = (lidded: Lids): Record<string, (i: number) => Figure> => ({
  /** he owns the castle, the hill, and the view of the hill */
  oldtortoise: () => {
    const p = person({ cloth: '#7d2340', trim: '#c99a3a', skin: '#b7ab7e', gown: true, tall: 0.92, wide: 1.08, belly: 0.14, boots: '#d9a441', belt: null });
    shell(p, '#8a5f3c', '#6d4629', 1.06);
    tortoiseHead(p, lidded, { skin: '#b7ab7e', dark: '#93865a', old: true, eye: 0.074, rest: 0.6 });
    const t = p.top;
    // a shawl collar, a sash, and a pocket with the bank's name in it
    for (const s of [1, -1]) put(t, TUBE('rlapel', [[0.13, 1.27, 0.15], [0.17, 1.15, 0.32], [0.11, 0.96, 0.415], [0.015, 0.78, 0.43]], 0.052, 22), paint('#c99a3a', 'glaze', 0.5), [0, 0, 0], [s, 1, 1]);
    put(t, SPH(), paint('#e3d5a4', 'cloth'), [0, 1.08, 0.2], [0.15, 0.2, 0.17]);
    put(t, TOR(0.12), paint('#5e1830', 'cloth'), [0, 0.74, 0], [0.45, 0.42, 0.5], [Math.PI / 2, 0, 0]);
    for (const s of [1, -1]) { put(t, CAPS(0.026, 0.2), paint('#c99a3a', 'cloth'), [s * 0.05, 0.6, 0.45], 1, [-0.1, 0, s * 0.16]); sph(t, '#c99a3a', [s * 0.075, 0.47, 0.465], 0.042, undefined, 'fuzz'); }
    return p;
  },
  /** the eldest */
  heir: () => heir(lidded, 1),
  /** ... on business */
  heirlit: () => heir(lidded, 3.4, 'wide'),
  /** ... half way through it */
  heirmid: () => heir(lidded, 1.9, 'wide'),
  /** ... nearly finished */
  heirlow: () => heir(lidded, 0.5, 'wide'),
  /** ... and afterwards */
  heirout: () => heir(lidded, 0, 'out'),
  /** the other five, who can stand still */
  youngtortoise: (i) => {
    const c = ['#3f6b5c', '#a8703a', '#5d4a7d', '#3f6b9a', '#9a4a55'][i % 5];
    const k = [0.8, 0.9, 0.72, 0.84, 0.66][i % 5];
    const p = person({ cloth: c, trim: '#f3e8d2', legs: '#4a4038', boots: '#2b211d', skin: '#a9b27a', tall: k, wide: 0.86, belt: null });
    shell(p, '#86603c', '#5f4028', 0.86 * k ** 0.5);
    tortoiseHead(p, lidded, { skin: i % 2 ? '#a9b27a' : '#b5ad78', dark: '#87905a', eye: 0.082 });
    if (i % 2) for (const s of [1, -1]) cone(p.top, '#a8323c', [s * 0.07, 1.27 * k, 0.26], [0.06, 0.12, 0.04], [0, 0, s * Math.PI / 2], 'cloth');
    return p;
  },
  /** nobody knows where the rest of him is */
  gloves: () => {
    const p = person({ cloth: '#1d1a22', glove: '#fbf8f0', trim: '#fbf8f0', belt: null, tall: 1.1 });
    p.top.children.forEach((c) => { if (!p.arms.some((a) => a.up === c)) c.visible = false; });
    p.legs.forEach((l) => (l.visible = false));
    for (const a of p.arms) for (const o of [a.up, a.lo]) o.children.forEach((c) => { if (c !== a.lo && c !== a.hand) c.visible = false; });
    for (const a of p.arms) { a.hand.scale.setScalar(1.7); cyl(a.hand, '#fbf8f0', [0, 0.06, 0], [0.085, 0.09, 0.085], undefined, 'cloth'); put(a.hand, TOR(0.2), paint('#e0b24a', 'metal', 0.25), [0, 0.11, 0], [0.088, 0.088, 0.08], [Math.PI / 2, 0, 0]); }
    p.h = 1.7;
    return p;
  },
  /** she'd known him for one second */
  mayflywife: () => { const p = mayfly(false, true); return p; },
  /** he's from accounts, and he's retiring at five */
  mayfly: () => mayfly(false),
  /** ... and it's just gone everywhere */
  mayflywhite: () => mayfly(true),
});

function mayfly(white: boolean, wife = false): Figure {
  const w = (c: string) => (white ? '#fdfdff' : c);
  const p = person({ cloth: wife ? '#fbf5ea' : w('#8a7a5c'), trim: w('#f3e8d2'), legs: w('#5b5346'), boots: w('#3a2a24'), skin: w('#c9c08a'), tall: 0.98, wide: 0.78, belt: null });
  const h = p.head;
  const m = paint(w('#c9c08a'), white ? 'cloth' : 'glaze', white ? 1 : 0.4);
  put(h, SPH(), m, [0, 0.34, 0], [0.3, 0.32, 0.28]);
  const R = white ? 0.19 : 0.165; // all eyes, as a family
  const pupils: THREE.Mesh[] = [];
  for (const s of [1, -1]) {
    put(h, SPH(), paint(white ? '#ffffff' : '#fdfbf0', 'glaze', 0.12), [s * 0.2, 0.46, 0.12], [R, R * 1.08, R]);
    pupils.push(put(h, SPH(), paint('#1b1620', 'glaze', 0.05), [s * 0.215, 0.46, 0.12 + R * 0.72], [R * (white ? 0.7 : 0.38), R * (white ? 0.74 : 0.42), R * 0.36]) as THREE.Mesh);
    put(h, SPH(), glow('#ffffff'), [s * 0.215 - 0.03, 0.5, 0.12 + R * 1.05], 0.016);
    put(h, TUBE('gfeeler', [[0, 0, 0], [0.05, 0.14, 0.02], [0.13, 0.24, 0.04]], 0.012), paint(w('#7a6a4a'), 'plain'), [s * 0.09, 0.63, 0.02], [s, 1, 1]);
    // spectacles
    put(h, TOR(0.07), paint(w('#2b2832'), 'glaze', 0.3), [s * 0.2, 0.46, 0.25], [R * 0.98, R * 1.04, 0.16], [0, s * 0.1, 0]);
  }
  box(h, w('#2b2832'), [0, 0.47, 0.28], [0.06, 0.018, 0.018], undefined, 'glaze', 0.006);
  if (wife) {
    put(h, geo('mveil', () => new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), glow('#ffffff', 0.35), [0, 0.42, -0.2], [0.44, 0.44, 0.34]);
    for (let k = 0; k < 7; k++) sph(h, k % 2 ? '#f7c9d4' : '#fff1dc', [Math.cos(k * 0.52) * 0.26, 0.72 + 0.04 * Math.sin(k * 0.52), 0.1], 0.055, undefined, 'cloth');
  } else if (!white) { // a green eyeshade: accounts
    put(h, geo('gvisor', () => new THREE.CylinderGeometry(0.4, 0.31, 0.035, 26, 1, false, -1.25, 2.5)), paint('#3f9a6a', 'glaze', 0.25), [0, 0.64, 0.09], 1, [0.2, 0, 0]);
    put(h, TOR(0.09), paint('#2f6a4a', 'cloth'), [0, 0.62, 0], [0.245, 0.235, 0.3], [Math.PI / 2, 0, 0]);
  }
  const mouth = put(h, TUBE('gmouth', [[-0.06, 0.01, -0.01], [0, -0.012, 0], [0.06, 0.01, -0.01]], 0.012), paint('#6a4a3a'), [0, 0.17, 0.25]);
  for (const s of [1, -1]) cone(p.top, w('#a8323c'), [s * 0.075, 1.3, 0.24], [0.06, 0.13, 0.04], [0, 0, s * Math.PI / 2], 'cloth');
  // four wings that he irons, and a tail in three parts
  const wing = geo('gwing', () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.bezierCurveTo(0.12, 0.5, 0.42, 1.0, 0.74, 1.12); q.bezierCurveTo(0.96, 0.98, 0.72, 0.4, 0.06, -0.08); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.008, bevelEnabled: false }); });
  const film = glow(white ? '#ffffff' : '#dff0ea', white ? 0.75 : 0.42);
  for (const s of [1, -1]) {
    const a = group(p.top, [s * 0.1, 1.12, -0.28], [-0.35, s * 0.35, 0]);
    put(a, wing, film, [0, 0, 0], [s * 0.95, 0.95, 1]); put(a, wing, film, [0, -0.12, -0.03], [s * 0.6, 0.5, 1], [0, 0, -s * 0.5]);
    for (let k = 0; k < 4; k++) put(a, TUBE('gvein' + k, [[0.02, 0, 0], [0.16 + k * 0.05, 0.36 - k * 0.06, 0], [0.5 + k * 0.06, 0.94 - k * 0.16, 0]], 0.007, 12), paint(w('#8a9a8a')), [0, 0, 0.012], [s * 0.95, 0.95, 1]);
  }
  for (const s of [-1, 0, 1]) put(p.top, TUBE('gtail' + s, [[0, 0.6, -0.3], [s * 0.08, 0.5, -0.62], [s * 0.28, 0.62, -1.05], [s * 0.46, 0.92, -1.35]], 0.013, 24), paint(w('#7a6a4a')));
  if (white) for (let k = 0; k < 26; k++) sph(p.top, '#ffffff', [0.46 * Math.sin(k * 2.4) * ((k * 0.37) % 1), 0.4 + 1.0 * ((k * 0.618) % 1), 0.2 + 0.2 * Math.cos(k)], [0.05, 0.03, 0.05], undefined, 'cloth');
  p.face = {
    set: (mo) => { const sad = mo === 'sad' || mo === 'cry' || mo === 'scared'; mouth.scale.set(1, sad ? -1.4 : mo === 'happy' || mo === 'laugh' ? 2.2 : 0.8, 1); p.face!.blink(0); },
    blink: (k) => pupils.forEach((e) => (e.scale.y = R * (white ? 0.74 : 0.42) * (1 - 0.9 * k))),
  };
  p.g.scale.setScalar(0.5);
  p.h += 0.1;
  return p;
}
