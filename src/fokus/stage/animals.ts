import * as THREE from 'three';
import { CAPS, CONE4, HALF, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, sph, type G, type Stuff, type V } from './paint';
import type { Face, Mood } from './people';

// Everybody with paws, hooves, wings or a shell.

export interface Beast {
  g: THREE.Group;
  body: THREE.Group;
  head?: THREE.Group;
  legs: THREE.Group[]; // front left, front right, back left, back right (or two)
  wings: THREE.Group[];
  tail?: THREE.Group;
  face?: Face;
  move?: (act: string, t: number, p: number) => void;
  h: number;
}

/** glossy eyes with lids; `at` is his left eye, the other is mirrored */
function eyes(h: G, at: V, r: number, skin: string, st: Stuff, o: { iris?: string; brow?: string; turn?: number; cross?: boolean } = {}): Face {
  const lids: THREE.Group[] = [];
  const brows: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const e = group(h, [at[0] * s, at[1], at[2]], [0, (o.turn ?? 0.35) * s, 0]);
    if (o.iris) {
      put(e, SPH(), paint('#fdfbf6', 'glaze', 0.2), [0, 0, 0], [r, r * 1.08, r * 0.9]);
      put(e, SPH(), paint(o.iris, 'glaze', 0.1), [0, 0, r * 0.35], [r * 0.72, r * 0.78, r * 0.62]);
      put(e, SPH(), paint('#120d12', 'glaze', 0.06), [0, 0, r * 0.55], [r * 0.42, r * 0.5, r * 0.46]);
    } else put(e, SPH(), paint('#17121a', 'glaze', 0.06), [0, 0, 0], [r, r * 1.08, r * 0.95]);
    put(e, SPH(), glow('#ffffff'), [-r * 0.3, r * 0.42, r * 0.86], r * 0.2);
    const l = group(e);
    put(l, HALF(), paint(new THREE.Color(skin).multiplyScalar(0.84).getStyle(), st), [0, 0, 0], [r * 1.12, r * 1.2, r * 1.06]);
    lids.push(l);
    const b = group(h, [at[0] * s, at[1] + r * 1.55, at[2] + r * 0.55], [0, (o.turn ?? 0.35) * s, 0]);
    put(b, CAPS(0.2, 1), paint(o.brow ?? new THREE.Color(skin).multiplyScalar(0.45).getStyle(), 'fuzz'), [0, 0, 0], [r * 0.75, r * 0.95, r * 0.7], [0, 0, Math.PI / 2]);
    brows.push(b);
  }
  let lid = 0.15;
  const y = brows.map((b) => b.position.y);
  const M: Partial<Record<Mood, [number, number, number]>> = { calm: [0.18, 0, 0], happy: [0.3, 0.3, 0.15], laugh: [0.85, 0.3, 0.2], sad: [0.35, 0, 0.5], cry: [0.8, 0.1, 0.55], cross: [0.32, -0.35, -0.5], scared: [0, 0.6, 0.3], shout: [0.15, -0.3, -0.5], sleep: [1, 0, 0], smug: [0.5, 0.1, -0.15] };
  const f: Face = {
    set(m) {
      const [l, up, tilt] = o.cross ? [0.34, -0.35, -0.55] : M[m] ?? [0.18, 0, 0];
      lid = l;
      brows.forEach((b, i) => { b.position.y = y[i] + up * r; b.rotation.z = (i ? 1 : -1) * tilt; });
      f.blink(0);
    },
    blink: (k) => lids.forEach((x) => (x.rotation.x = -1.35 + Math.max(lid, k) * 1.5)),
  };
  f.set('calm');
  return f;
}

interface Quad { c: string; belly?: string; size: number; long?: number; fat?: number; leg?: string; foot?: string; hoof?: boolean; tall?: number; neck?: number; snout?: string; muzzle?: V; ear?: 'round' | 'tall' | 'drop' | 'none'; tail?: 'thin' | 'tuft' | 'bob' | 'curl' | 'bush' | 'none'; st?: Stuff; eye?: number; iris?: string; headSize?: number }
function quad(o: Quad): Beast & { head: THREE.Group } {
  const g = new THREE.Group();
  const body = group(g);
  const st = o.st ?? 'fuzz';
  const L = o.long ?? 1;
  const T = o.tall ?? 1;
  const F = o.fat ?? 1;
  const m = paint(o.c, st);
  const y = 0.4 * T;
  // barrel, shoulders, rump
  put(body, SPH(), m, [0, y + 0.24, 0], [0.31 * F, 0.3 * F, 0.46 * L]);
  put(body, SPH(), m, [0, y + 0.27, 0.27 * L], [0.27 * F, 0.29 * F, 0.27]);
  put(body, SPH(), m, [0, y + 0.25, -0.3 * L], [0.29 * F, 0.29 * F, 0.27]);
  if (o.belly) put(body, SPH(), paint(o.belly, st), [0, y + 0.17, 0.04], [0.28 * F, 0.26 * F, 0.44 * L]);
  const legs: THREE.Group[] = [];
  for (const z of [1, -1]) for (const x of [1, -1]) {
    const l = group(body, [x * 0.17 * F, y + 0.12, z * 0.29 * L]);
    put(l, SPH(), m, [0, -0.02, 0], [0.115, 0.17, 0.13]);
    put(l, CAPS(0.07, 0.16), paint(o.leg ?? o.c, st), [0, -(y + 0.12) * 0.55, 0], [1, (y + 0.05) / 0.42, 1]);
    if (o.hoof) put(l, geo('hoof', () => new THREE.CylinderGeometry(0.07, 0.092, 0.1, 16)), paint(o.foot ?? '#3a2e2a', 'plain', 0.5), [0, -(y + 0.12) + 0.05, 0.012]);
    else {
      sph(l, o.foot ?? o.leg ?? o.c, [0, -(y + 0.12) + 0.05, 0.05], [0.09, 0.055, 0.12], undefined, st);
      for (const k of [-1, 0, 1]) sph(l, o.foot ?? o.leg ?? o.c, [k * 0.045, -(y + 0.12) + 0.04, 0.145], [0.032, 0.036, 0.036], undefined, st);
    }
    legs.push(l);
  }
  const n = o.neck ?? 0;
  const hx: V = [0, y + 0.52 + n * 0.62, 0.42 * L + 0.05 + n * 0.16];
  if (n) for (let i = 0; i < 4; i++) { const k = i / 3; put(body, SPH(), m, [0, y + 0.36 + k * (0.1 + n * 0.58), 0.3 * L + k * (0.1 + n * 0.16)], [0.2 - 0.03 * k, 0.2 + n * 0.12, 0.2 - 0.02 * k]); }
  const H = o.headSize ?? 1;
  const head = group(body, hx, [0, 0, 0], H);
  put(head, SPH(), m, [0, 0.03, 0], [0.25, 0.24, 0.25]);
  const [mx, my, mz] = o.muzzle ?? [0.14, 0.12, 0.17];
  put(head, SPH(), paint(o.snout ?? o.c, st), [0, -0.055, 0.2], [mx, my, mz]);
  for (const s of [1, -1]) put(head, SPH(), paint(o.snout ?? o.c, st), [s * mx * 0.5, -0.075, 0.2 + mz * 0.55], [mx * 0.62, my * 0.72, mz * 0.55]);
  put(head, SPH(), paint('#1d1720', 'glaze', 0.2), [0, -0.02 + my * 0.25, 0.2 + mz * 0.98], [mx * 0.42, mx * 0.32, 0.035]);
  put(head, TUBE('bmouth', [[-0.06, 0.014, -0.02], [-0.03, -0.012, 0], [0, 0.006, 0.006], [0.03, -0.012, 0], [0.06, 0.014, -0.02]], 0.0075), paint('#3a2228', 'plain'), [0, -0.075 - my * 0.32, 0.2 + mz * 0.93], [mx / 0.14, 1, 1]);
  const f = eyes(head, [0.115, 0.085, 0.185], 0.048 * (o.eye ?? 1), o.c, st, { iris: o.iris });
  const inner = new THREE.Color(o.c).lerp(new THREE.Color('#e9a9a0'), 0.55).getStyle();
  for (const s of [1, -1]) {
    if (o.ear === 'round') { sph(head, o.c, [s * 0.18, 0.23, -0.03], [0.095, 0.095, 0.045], [0, 0, 0], st); sph(head, inner, [s * 0.18, 0.225, 0.008], [0.06, 0.06, 0.02], undefined, st); }
    if (o.ear === 'tall') { const e = group(head, [s * 0.13, 0.19, -0.04], [0, 0, -s * 0.22]); put(e, geo('ear3', () => new THREE.ConeGeometry(0.075, 0.24, 14)), m, [0, 0.1, 0], [1, 1, 0.5]); put(e, geo('ear4', () => new THREE.ConeGeometry(0.045, 0.17, 12)), paint(inner, st), [0, 0.085, 0.022], [1, 1, 0.4]); }
    if (o.ear === 'drop') { const e = group(head, [s * 0.21, 0.13, -0.03], [0, 0, s * -1.15]); sph(e, o.c, [0, 0.1, 0], [0.065, 0.14, 0.035], undefined, st); sph(e, inner, [0, 0.1, 0.02], [0.04, 0.1, 0.02], undefined, st); }
  }
  const tail = group(body, [0, y + 0.36, -0.3 * L - 0.24 * (o.fat ?? 1)]);
  const tm = paint(o.leg && o.tail === 'tuft' ? o.leg : o.c, st);
  if (o.tail === 'thin') put(tail, TUBE('tthin', [[0, 0, 0], [0, -0.06, -0.16], [0.03, 0.0, -0.34], [0.02, 0.12, -0.46]], 0.02), paint(inner, 'skin'));
  if (o.tail === 'curl') put(tail, TUBE('tcurl', [[0, 0, 0], [0.05, 0.05, -0.05], [0, 0.1, -0.08], [-0.05, 0.05, -0.1], [0, 0.0, -0.13], [0.05, 0.05, -0.15]], 0.02), m);
  if (o.tail === 'bob') sph(tail, o.belly ?? o.c, [0, 0.0, -0.02], 0.085, undefined, st);
  if (o.tail === 'tuft') { put(tail, TUBE('ttuft', [[0, 0, 0], [0, -0.1, -0.1], [0, -0.28, -0.13]], 0.022), m); put(tail, SPH(), tm, [0, -0.36, -0.13], [0.05, 0.12, 0.05]); }
  if (o.tail === 'bush') put(tail, TUBE('tbush', [[0, 0, 0], [0, 0.06, -0.18], [0.03, 0.26, -0.27], [0.0, 0.46, -0.2]], 0.045), m);
  g.scale.setScalar(o.size);
  return { g, body, head, legs, wings: [], tail, face: f, h: (hx[1] + 0.3 * H) * o.size };
}

interface Bird { c: string; belly?: string; wing?: string; beak: string; size: number; neck: number; crest?: string; bill?: 'flat' | 'point'; cross?: boolean; tail?: string }
function bird(o: Bird): Beast {
  const g = new THREE.Group();
  const body = group(g);
  const m = paint(o.c, 'fuzz');
  put(body, SPH(), m, [0, 0.5, 0], [0.33, 0.31, 0.43]);
  put(body, SPH(), paint(o.belly ?? o.c, 'fuzz'), [0, 0.46, 0.08], [0.3, 0.27, 0.39]);
  // tail feathers
  for (let i = -2; i <= 2; i++) put(body, SPH(), paint(o.tail ?? o.c, 'fuzz'), [i * 0.055, 0.63 - Math.abs(i) * 0.02, -0.45], [0.05, 0.022, 0.19], [0.5, i * 0.16, 0]);
  if (o.neck) for (let i = 0; i < 6; i++) { const k = i / 5; put(body, SPH(), m, [0, 0.66 + k * o.neck * 0.92, 0.27 + 0.09 * Math.sin(k * 3)], [0.135 - 0.03 * k, 0.12, 0.135 - 0.03 * k]); }
  const head = group(body, [0, 0.82 + o.neck * 0.92, 0.33 + o.neck * 0.02]);
  put(head, SPH(), m, [0, 0, 0], [0.175, 0.175, 0.19]);
  const bk = paint(o.beak, 'plain', 0.45);
  if (o.bill === 'point') { put(head, geo('beak1', () => new THREE.ConeGeometry(0.06, 0.2, 12)), bk, [0, -0.01, 0.25], [1, 1, 0.75], [Math.PI / 2, 0, 0]); }
  else {
    put(head, SPH(), bk, [0, -0.012, 0.225], [0.078, 0.032, 0.125], [0.08, 0, 0]);
    put(head, SPH(), bk, [0, -0.05, 0.2], [0.062, 0.022, 0.095], [0.18, 0, 0]);
    for (const s of [1, -1]) sph(head, '#7a4a20', [s * 0.025, 0.014, 0.26], [0.008, 0.005, 0.012]);
  }
  const f = eyes(head, [0.105, 0.05, 0.115], 0.036, o.c, 'fuzz', { turn: 0.7, cross: o.cross });
  if (o.crest) for (let i = 0; i < 4; i++) sph(head, o.crest, [0, 0.19 - Math.abs(i - 1.2) * 0.015, 0.09 - i * 0.07], [0.028, 0.07, 0.045], undefined, 'skin');
  if (o.crest) sph(head, o.crest, [0, -0.12, 0.15], [0.03, 0.06, 0.03], undefined, 'skin');
  const legs = [1, -1].map((s) => {
    const l = group(body, [s * 0.12, 0.27, 0.01]);
    cyl(l, o.beak, [0, -0.12, 0], [0.02, 0.24, 0.02], undefined, 'skin');
    if (o.bill === 'point') for (const a of [-0.5, 0, 0.5]) put(l, CAPS(0.014, 0.09), paint(o.beak, 'skin'), [Math.sin(a) * 0.06, -0.255, Math.cos(a) * 0.06], 1, [Math.PI / 2, 0, -a]);
    else put(l, geo('webfoot', () => { const q = new THREE.Shape(); q.moveTo(0, -0.03); q.lineTo(-0.085, 0.13); q.quadraticCurveTo(-0.045, 0.1, 0, 0.155); q.quadraticCurveTo(0.045, 0.1, 0.085, 0.13); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.014, bevelEnabled: false }); }), paint(o.beak, 'skin'), [0, -0.25, 0], 1, [Math.PI / 2, 0, 0]);
    return l;
  });
  const wings = [1, -1].map((s) => {
    const w = group(body, [s * 0.27, 0.62, 0.08]);
    const wc = o.wing ?? o.c;
    put(w, SPH(), paint(wc, 'fuzz'), [s * 0.035, -0.09, -0.06], [0.055, 0.17, 0.24]);
    for (let i = 0; i < 4; i++) put(w, SPH(), paint(i % 2 ? wc : (o.belly ?? wc), 'fuzz'), [s * 0.045, -0.12 + i * 0.03, -0.24 - i * 0.025], [0.022, 0.05, 0.14], [0.25, 0, 0]);
    return w;
  });
  g.scale.setScalar(o.size);
  return { g, body, head, legs, wings, face: f, h: (1.05 + o.neck * 0.92) * o.size };
}

export const ANIMALS: Record<string, (i: number) => Beast> = {
  goose: () => bird({ c: '#fbf7ee', wing: '#e9e2d3', beak: '#e8933a', size: 0.98, neck: 0.42, cross: true }),
  duck: (i) => bird(i % 2 ? { c: '#8a6b4a', belly: '#b08a5e', wing: '#6f5338', beak: '#d98a2e', size: 0.64, neck: 0.06 } : { c: '#e2bd4c', belly: '#f0d273', wing: '#cfa53a', beak: '#e07a2e', size: 0.62, neck: 0.05 }),
  hen: () => bird({ c: '#b9693d', belly: '#d08a55', wing: '#9a5230', beak: '#e8b23a', size: 0.7, neck: 0.12, crest: '#d2333c', bill: 'point', tail: '#6b3a26' }),
  crow: () => bird({ c: '#26242e', wing: '#33303d', beak: '#55505c', size: 0.62, neck: 0.03, bill: 'point' }),
  sheep: () => {
    const a = quad({ c: '#4a4144', size: 0.98, ear: 'drop', hoof: true, leg: '#3d3638', tail: 'none', neck: 0.1, muzzle: [0.12, 0.11, 0.16] });
    const w = paint('#f6f1e7', 'fuzz');
    for (let k = 0; k < 34; k++) { const u = ((k + 0.5) / 34) * 2 - 1; const th = k * 2.4; const r = Math.sqrt(1 - u * u); put(a.body, SPH(), w, [r * Math.cos(th) * 0.32, 0.66 + r * Math.sin(th) * 0.27, u * 0.5], 0.13 + 0.03 * Math.sin(k * 5)); }
    for (let k = 0; k < 6; k++) put(a.head, SPH(), w, [Math.sin(k * 1.05) * 0.11, 0.24, -0.03 + Math.cos(k * 1.05) * 0.1], 0.09);
    return a;
  },
  goat: () => {
    const a = quad({ c: '#d8cdba', belly: '#efe7d8', size: 0.98, ear: 'drop', hoof: true, leg: '#8c8070', tail: 'bob', neck: 0.3, iris: '#d9a53a', muzzle: [0.115, 0.105, 0.17] });
    for (const s of [1, -1]) put(a.head, TUBE('horn', [[0.08, 0.22, -0.02], [0.13, 0.4, -0.1], [0.19, 0.46, -0.26], [0.23, 0.36, -0.38]], 0.032), paint('#7a6a55', 'wood'), [0, 0, 0], [s, 1, 1]);
    put(a.head, geo('goatee', () => new THREE.ConeGeometry(0.055, 0.22, 12)), paint('#efe7d8', 'fuzz'), [0, -0.25, 0.25], [1, 1, 0.8], [Math.PI, 0, 0]);
    return a;
  },
  horse: () => {
    const a = quad({ c: '#8a5b3c', size: 1.5, long: 1.2, tall: 1.5, ear: 'tall', snout: '#6d452c', hoof: true, leg: '#6d452c', neck: 0.72, tail: 'none', muzzle: [0.125, 0.12, 0.24] });
    const mane = paint('#3a2620', 'fuzz');
    for (let k = 0; k < 9; k++) put(a.body, SPH(), mane, [0, 1.62 - k * 0.075, 0.44 - k * 0.045], [0.05, 0.1, 0.09], [0.4, 0, 0.15 * (k % 2 ? 1 : -1)]);
    put(a.head, SPH(), mane, [0, 0.24, 0.1], [0.07, 0.07, 0.13], [0.6, 0, 0]);
    const t = group(a.body, [0, 0.98, -0.62]);
    for (let k = 0; k < 6; k++) put(t, SPH(), mane, [0, -0.03 - k * 0.1, -0.04 - 0.07 * Math.sin(k * 0.6)], [0.075 - k * 0.004, 0.1, 0.075]);
    a.tail = t;
    box(a.body, '#3f6b9a', [0, 0.92, -0.02], [0.66, 0.06, 0.46], undefined, 'cloth');
    for (const s of [1, -1]) box(a.body, '#3f6b9a', [s * 0.33, 0.76, -0.02], [0.03, 0.34, 0.46], undefined, 'cloth', 0.012);
    put(a.body, SPH(), paint('#5d3b28', 'fuzz', 0.55), [0, 0.98, -0.02], [0.2, 0.06, 0.24]);
    put(a.head, TOR(0.07), paint('#5d3b28', 'fuzz'), [0, -0.05, 0.24], [0.14, 0.14, 0.16]);
    return a;
  },
  pig: () => {
    const a = quad({ c: '#eda9a2', size: 0.92, fat: 1.2, ear: 'drop', hoof: true, tail: 'curl', st: 'skin', foot: '#b06a68', muzzle: [0.1, 0.09, 0.12] });
    cyl(a.head, '#d9827e', [0, -0.05, 0.36], [0.088, 0.05, 0.078], [Math.PI / 2, 0, 0], 'skin');
    for (const s of [1, -1]) sph(a.head, '#8a4a4c', [s * 0.03, -0.05, 0.388], [0.014, 0.024, 0.008]);
    return a;
  },
  cow: () => {
    const a = quad({ c: '#f4efe6', size: 1.32, long: 1.15, fat: 1.12, tall: 1.1, ear: 'drop', hoof: true, leg: '#5a4840', tail: 'tuft', snout: '#e5b0a2', neck: 0.12, muzzle: [0.165, 0.125, 0.15], eye: 1.25 });
    const sp = paint('#4a3a34', 'fuzz');
    for (const [x, y, z, r] of [[0.26, 0.8, 0.2, 0.17], [-0.26, 0.72, -0.2, 0.2], [0.18, 0.9, -0.32, 0.16], [-0.18, 0.88, 0.28, 0.13]] as [number, number, number, number][]) put(a.body, SPH(), sp, [x, y, z], [r * 0.75, r, r * 1.2]);
    put(a.head, SPH(), sp, [0.12, 0.13, 0.08], [0.13, 0.14, 0.16]);
    for (const s of [1, -1]) { put(a.head, TUBE('cowhorn', [[0.13, 0.22, -0.02], [0.23, 0.27, -0.02], [0.27, 0.38, 0.02]], 0.028), paint('#efe2c4', 'glaze'), [0, 0, 0], [s, 1, 1]); sph(a.head, '#8a5a52', [s * 0.06, -0.03, 0.34], [0.02, 0.014, 0.01]); }
    put(a.head, TOR(0.2), paint('#8a6238', 'fuzz'), [0, -0.26, 0.0], [0.17, 0.17, 0.2], [Math.PI / 2 - 0.4, 0, 0]);
    sph(a.head, '#cf9f4b', [0, -0.34, 0.15], [0.06, 0.075, 0.06], undefined, 'metal');
    return a;
  },
  cat: (i) => {
    const c = ['#4b4550', '#d99a5b', '#efe6da', '#8a8590'][i % 4];
    const a = quad({ c, belly: i % 4 === 1 ? '#f3dcc0' : undefined, size: 0.62, fat: 0.86, ear: 'tall', tail: 'bush', iris: ['#c9d45a', '#6fb06a', '#6aa8d9', '#e0b23f'][i % 4], eye: 1.35, muzzle: [0.09, 0.07, 0.08] });
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) cyl(a.head, '#fbf7f0', [s * 0.17, -0.06 + (k - 1) * 0.02, 0.24], [0.0035, 0.2, 0.0035], [0, s * -0.3, Math.PI / 2 + (k - 1) * 0.14]);
    return a;
  },
  badger: () => {
    const a = quad({ c: '#5f5b66', belly: '#2c2a32', size: 0.88, fat: 1.12, tall: 0.75, ear: 'round', snout: '#f2ede4', leg: '#2c2a32', tail: 'bob' });
    put(a.head, SPH(), paint('#f2ede4', 'fuzz'), [0, 0.11, 0.09], [0.085, 0.17, 0.19]);
    for (const s of [1, -1]) put(a.head, SPH(), paint('#2c2a32', 'fuzz'), [s * 0.115, 0.08, 0.1], [0.07, 0.15, 0.14]);
    return a;
  },
  bear: () => quad({ c: '#7a5138', belly: '#8f6448', size: 1.72, fat: 1.28, ear: 'round', snout: '#b8946f', tail: 'bob', muzzle: [0.15, 0.12, 0.16], headSize: 1.1 }),
  hedgehog: () => {
    const a = quad({ c: '#c9a884', size: 0.6, fat: 1.05, tall: 0.6, ear: 'round', tail: 'none', headSize: 0.95, muzzle: [0.1, 0.085, 0.18], eye: 1.2 });
    const sp = geo('spine', () => new THREE.ConeGeometry(0.04, 0.26, 7));
    const c1 = paint('#5b4636', 'fuzz');
    const c2 = paint('#8a6f55', 'fuzz');
    const n = new THREE.Vector3();
    const q = new THREE.Quaternion();
    for (let k = 0; k < 90; k++) {
      const u = 1 - (k / 90) * 1.25;
      const th = k * 2.39996;
      const r = Math.sqrt(Math.max(0, 1 - u * u));
      n.set(Math.cos(th) * r, u, Math.sin(th) * r * 1.0 - 0.12);
      if (n.z > 0.72) continue;
      n.normalize();
      const o = put(a.body, sp, k % 3 ? c1 : c2, [n.x * 0.34, 0.5 + n.y * 0.31, n.z * 0.48 - 0.04]);
      n.z -= 0.45;
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.normalize());
      o.quaternion.copy(q);
    }
    return a;
  },
  mole: () => {
    const a = quad({ c: '#4a4048', size: 0.72, fat: 1.12, tall: 0.55, ear: 'none', tail: 'thin', snout: '#e2a3a0', foot: '#e2a3a0', eye: 0.55, muzzle: [0.075, 0.07, 0.17] });
    for (const s of [1, -1]) put(a.head, TOR(0.12), paint('#cf9f4b', 'metal'), [s * 0.1, 0.09, 0.22], 0.07, [0, s * 0.3, 0]);
    return a;
  },
  mouse: () => {
    const a = quad({ c: '#a99fa4', belly: '#d9cfd0', size: 0.46, ear: 'none', tail: 'thin', snout: '#d9cfd0', foot: '#e2b3ae', eye: 1.3, headSize: 1.1, muzzle: [0.09, 0.08, 0.15] });
    for (const s of [1, -1]) { sph(a.head, '#a99fa4', [s * 0.21, 0.25, -0.03], [0.15, 0.15, 0.035], undefined, 'fuzz'); sph(a.head, '#e8b8b2', [s * 0.21, 0.245, -0.002], [0.105, 0.105, 0.02], undefined, 'skin'); }
    return a;
  },
  owl: () => {
    const g = new THREE.Group();
    const body = group(g);
    put(body, SPH(), paint('#8a6b4d', 'fuzz'), [0, 0.45, 0], [0.33, 0.42, 0.29]);
    put(body, SPH(), paint('#dfcaa6', 'fuzz'), [0, 0.37, 0.12], [0.24, 0.29, 0.2]);
    for (let r = 0; r < 4; r++) for (let k = -2; k <= 2; k++) sph(body, '#a3805c', [k * 0.07 + (r % 2) * 0.035, 0.5 - r * 0.075, 0.305 - Math.abs(k) * 0.03 - Math.abs(r - 1.2) * 0.015], [0.022, 0.028, 0.012], undefined, 'fuzz');
    const head = group(body, [0, 0.72, 0.03]);
    put(head, SPH(), paint('#8a6b4d', 'fuzz'), [0, 0.02, -0.02], [0.29, 0.23, 0.25]);
    for (const s of [1, -1]) { put(head, SPH(), paint('#f0e2c8', 'fuzz'), [s * 0.115, 0.01, 0.15], [0.14, 0.145, 0.09], [0, s * 0.3, 0]); put(head, geo('tuft', () => new THREE.ConeGeometry(0.06, 0.2, 12)), paint('#6f5338', 'fuzz'), [s * 0.17, 0.25, 0], [1, 1, 0.6], [0, 0, -s * 0.45]); }
    const f = eyes(head, [0.115, 0.015, 0.215], 0.07, '#8a6b4d', 'fuzz', { iris: '#e8a52e', turn: 0.25 });
    cone(head, '#d98f2e', [0, -0.05, 0.265], [0.032, 0.095, 0.032], [Math.PI - 0.25, 0, 0]);
    const wings = [1, -1].map((s) => { const w = group(body, [s * 0.29, 0.62, 0]); for (let i = 0; i < 4; i++) put(w, SPH(), paint(i % 2 ? '#6f5338' : '#7d5f43', 'fuzz'), [s * 0.02, -0.16 - i * 0.045, -0.01 - i * 0.04], [0.05, 0.2 - i * 0.02, 0.13 - i * 0.015]); return w; });
    const legs = [1, -1].map((s) => { const l = group(body, [s * 0.11, 0.07, 0.1]); for (const a of [-0.45, 0, 0.45]) put(l, CAPS(0.018, 0.06), paint('#d98f2e', 'skin'), [Math.sin(a) * 0.045, -0.045, 0.045 + Math.cos(a) * 0.03], 1, [Math.PI / 2, 0, -a]); return l; });
    return { g, body, head, legs, wings, face: f, h: 1.05 };
  },
  /** a sheep who has given everything */
  baldsheep: () => {
    const a = quad({ c: '#efc9b8', belly: '#f4d8cb', size: 0.94, fat: 0.8, ear: 'drop', hoof: true, leg: '#3d3638', tail: 'bob', neck: 0.12, muzzle: [0.12, 0.11, 0.16], st: 'skin' });
    const w = paint('#f6f1e7', 'fuzz');
    for (let k = 0; k < 5; k++) put(a.head, SPH(), w, [Math.sin(k * 1.26) * 0.07, 0.25, -0.03 + Math.cos(k * 1.26) * 0.06], 0.065);
    put(a.body, SPH(), w, [0, 0.72, -0.44], 0.1);
    return a;
  },
  /** the dragon, in his jumper */
  dragonknit: () => {
    const a = ANIMALS.dragon(0);
    const knit = (c: string, y: number, z: number, rx: number, ry: number, tilt: number) => put(a.body, TOR(0.2), paint(c, 'cloth'), [0, y, z], [rx, ry, 0.42], [tilt, 0, 0]);
    put(a.body, SPH(), paint('#d2454c', 'cloth'), [0, 0.68, 0.06], [0.35, 0.33, 0.56]);
    for (let k = 0; k < 9; k++) knit(k % 3 === 1 ? '#fff1dc' : '#d2454c', 0.66, 0.5 - k * 0.115, 0.32 - 0.02 * Math.abs(k - 4), 0.31 - 0.016 * Math.abs(k - 4), 0);
    for (let k = 0; k < 4; k++) knit(k % 2 ? '#fff1dc' : '#d2454c', 0.92 + k * 0.1, 0.4 + k * 0.045, 0.17 - k * 0.012, 0.17 - k * 0.012, Math.PI / 2 - 0.35);
    return a;
  },
  scorpion: () => {
    const g = new THREE.Group();
    const body = group(g);
    const c = '#8a4a2c';
    const m = paint(c, 'glaze', 0.35);
    for (let k = 0; k < 5; k++) put(body, SPH(), m, [0, 0.2, 0.2 - k * 0.13], [0.2 - Math.abs(k - 1.5) * 0.02, 0.12, 0.1]);
    const head = group(body, [0, 0.24, 0.32]);
    put(head, SPH(), m, [0, 0, 0], [0.19, 0.14, 0.16]);
    const f = eyes(head, [0.075, 0.12, 0.09], 0.06, c, 'glaze', { turn: 0.15, iris: '#e8b23a' });
    put(head, TUBE('scmouth', [[-0.05, -0.02, 0.155], [0, -0.035, 0.165], [0.05, -0.02, 0.155]], 0.008), paint('#3a1c12'));
    for (const s of [1, -1]) {
      put(body, TUBE(`scarm${s}`, [[s * 0.14, 0.22, 0.32], [s * 0.36, 0.25, 0.42], [s * 0.34, 0.27, 0.62]], 0.04), m);
      put(body, SPH(), m, [s * 0.34, 0.28, 0.7], [0.1, 0.08, 0.13]);
      for (const q of [1, -1]) put(body, SPH(), m, [s * 0.34 + q * 0.055, 0.28, 0.84], [0.032, 0.05, 0.1], [0, q * 0.35, 0]);
      for (let k = 0; k < 4; k++) put(body, TUBE(`scleg${s}${k}`, [[s * 0.14, 0.2, 0.16 - k * 0.13], [s * 0.34, 0.3, 0.2 - k * 0.16], [s * 0.44, 0.01, 0.22 - k * 0.19]], 0.022), m);
    }
    const tail = group(body, [0, 0.2, -0.36]);
    for (let k = 0; k < 13; k++) { const t = k / 12; put(tail, SPH(), m, [0, 0.62 * Math.sin(t * 2.3) + t * 0.05, -0.02 - 0.3 * Math.sin(t * 3.1) + t * t * 0.3], 0.1 - k * 0.0035); }
    put(tail, CONE4(), paint('#3a1c12', 'glaze', 0.2), [0, 0.45, 0.33], [0.045, 0.2, 0.045], [2.6, 0, 0]);
    return { g, body, head, legs: [], wings: [], tail, face: f, h: 0.85 };
  },
  snail: () => {
    const g = new THREE.Group();
    const body = group(g);
    const sk = '#cdb48f';
    put(body, SPH(), paint(sk, 'glaze', 0.35), [0, 0.1, 0.1], [0.15, 0.11, 0.55]);
    const head = group(body, [0, 0.12, 0.5]);
    put(head, TUBE('sneck', [[0, 0, -0.05], [0, 0.12, 0.06], [0, 0.26, 0.09]], 0.115), paint(sk, 'glaze', 0.35));
    put(head, SPH(), paint(sk, 'glaze', 0.35), [0, 0.3, 0.1], [0.135, 0.13, 0.14]);
    // the shell, a real spiral
    const sh = group(body, [0, 0.44, -0.05]);
    for (let i = 0; i < 34; i++) { const k = i / 33; const a = -k * 11.5; const r = 0.29 * (1 - k) ** 1.15; put(sh, SPH(), paint(i % 4 < 2 ? '#a5623f' : '#c98a5c', 'glaze', 0.3), [k * 0.02, Math.sin(a) * r, Math.cos(a) * r], [0.17 - 0.1 * k + 0.05 * k, 0.135 * (1 - k) + 0.035, 0.135 * (1 - k) + 0.035]); }
    const st: THREE.Group[] = [];
    for (const s of [1, -1]) { const e = group(head, [s * 0.06, 0.4, 0.13], [0.2, 0, -s * 0.28]); cyl(e, sk, [0, 0.1, 0], [0.016, 0.22, 0.016]); st.push(e); }
    const f = eyes(head, [0.115, 0.63, 0.18], 0.045, sk, 'plain', { turn: 0.1 });
    put(head, TUBE('smouth', [[-0.05, 0.27, 0.225], [0, 0.255, 0.24], [0.05, 0.275, 0.225]], 0.007), paint('#6a4a34'));
    return { g, body, head, legs: [], wings: [], face: f, h: 0.85 };
  },
  frog: () => {
    const g = new THREE.Group();
    const body = group(g);
    const c = '#6fa355';
    put(body, SPH(), paint(c, 'glaze', 0.4), [0, 0.24, -0.02], [0.3, 0.21, 0.32], [-0.18, 0, 0]);
    put(body, SPH(), paint('#dbe8b4', 'glaze', 0.45), [0, 0.17, 0.09], [0.245, 0.15, 0.24]);
    for (const [x, y, z] of [[0.12, 0.42, -0.08], [-0.1, 0.43, -0.16], [0.02, 0.45, -0.02], [-0.17, 0.38, 0.0]] as V[]) sph(body, '#568a41', [x, y, z], [0.045, 0.018, 0.045], undefined, 'glaze', 0.4);
    const head = group(body, [0, 0.36, 0.13]);
    put(head, SPH(), paint(c, 'glaze', 0.4), [0, 0, 0.0], [0.27, 0.15, 0.21]);
    put(head, TUBE('fmouth', [[-0.23, 0.03, 0.08], [-0.13, -0.035, 0.19], [0, -0.05, 0.225], [0.13, -0.035, 0.19], [0.23, 0.03, 0.08]], 0.0095), paint('#3d5a2c'));
    for (const s of [1, -1]) sph(head, c, [s * 0.145, 0.12, 0.05], 0.09, undefined, 'glaze', 0.4);
    const f = eyes(head, [0.15, 0.135, 0.095], 0.07, c, 'glaze', { iris: '#d9b13a', turn: 0.3 });
    const legs = [1, -1].map((s) => {
      const l = group(body, [s * 0.25, 0.16, -0.1]);
      put(l, SPH(), paint('#5f9348', 'glaze', 0.4), [s * 0.04, -0.03, 0.02], [0.095, 0.11, 0.21], [0.2, s * 0.35, 0]);
      for (const a of [-0.4, 0, 0.4]) put(l, CAPS(0.018, 0.1), paint(c, 'glaze'), [s * 0.1 + Math.sin(a) * 0.05, -0.14, 0.17 + Math.cos(a) * 0.04], 1, [Math.PI / 2, 0, -a]);
      return l;
    });
    for (const s of [1, -1]) { put(body, CAPS(0.04, 0.1), paint(c, 'glaze', 0.4), [s * 0.19, 0.1, 0.23], 1, [-0.3, 0, s * 0.3]); for (const a of [-0.4, 0, 0.4]) put(body, CAPS(0.013, 0.05), paint(c, 'glaze'), [s * 0.215 + Math.sin(a) * 0.03, 0.016, 0.29], 1, [Math.PI / 2, 0, -a]); }
    return { g, body, head, legs, wings: [], face: f, h: 0.68 };
  },
  dragon: () => {
    const a = quad({ c: '#5f9a78', belly: '#efdfa4', size: 1.42, long: 1.25, fat: 1.1, ear: 'none', neck: 0.62, tail: 'none', st: 'leaf', iris: '#e8a52e', eye: 1.5, muzzle: [0.14, 0.115, 0.2], foot: '#4a7d60' });
    for (const s of [1, -1]) {
      put(a.head, TUBE('dhorn', [[0.11, 0.2, -0.04], [0.17, 0.34, -0.14], [0.17, 0.42, -0.28]], 0.03), paint('#f1e4bf', 'glaze'), [0, 0, 0], [s, 1, 1]);
      put(a.head, geo('fin', () => new THREE.ConeGeometry(0.09, 0.22, 3)), paint('#e29a6a', 'skin'), [s * 0.26, 0.08, -0.08], [1, 1, 0.3], [0, 0, -s * 1.2]);
      sph(a.head, '#2c4a3a', [s * 0.05, 0.02, 0.38], [0.02, 0.016, 0.012]);
    }
    const w = geo('dwing', () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(0.85, 0.62); q.quadraticCurveTo(0.84, 0.36, 0.98, 0.1); q.quadraticCurveTo(0.74, 0.18, 0.68, -0.08); q.quadraticCurveTo(0.52, 0.06, 0.4, -0.2); q.quadraticCurveTo(0.22, -0.05, 0, -0.18); q.closePath(); const g = new THREE.ShapeGeometry(q, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.06 * Math.sin(p.getX(i) * 9)); g.computeVertexNormals(); return g; });
    a.wings = [1, -1].map((s) => {
      const q = group(a.body, [s * 0.24, 0.92, 0.0], [0, s * 0.35, 0]);
      put(q, w, paint('#e29a6a', 'skin'), [0, 0, 0], [s, 1, 1]);
      for (const [x, y] of [[0.85, 0.62], [0.98, 0.1], [0.68, -0.08], [0.4, -0.2]]) { const l = Math.hypot(x, y); put(q, geo('bone', () => new THREE.CylinderGeometry(0.008, 0.02, 1, 8).translate(0, 0.5, 0)), paint('#4a7d60', 'leaf'), [0, 0, 0.012], [1, l, 1], [0, 0, Math.atan2(y, x * s) - Math.PI / 2]); }
      return q;
    });
    for (let k = 0; k < 9; k++) put(a.body, CONE4(), paint('#e8a06a', 'leaf'), [0, 1.0 - Math.abs(k - 3) * 0.045 + (k < 2 ? 0.35 - k * 0.16 : 0), 0.42 - k * 0.12], [0.03, 0.15, 0.06]);
    const t = group(a.body, [0, 0.68, -0.5]);
    const tp = paint('#5f9a78', 'leaf');
    for (let k = 0; k < 12; k++) put(t, SPH(), tp, [0.09 * Math.sin(k * 0.45), -0.03 * k + 0.0022 * k * k, -0.09 * k], [0.2 - k * 0.0145, 0.19 - k * 0.0138, 0.12]);
    put(t, CONE4(), paint('#e8a06a', 'leaf'), [0.09 * Math.sin(5), 0.0, -1.14], [0.1, 0.22, 0.03], [-1.5, 0, 0]);
    a.tail = t;
    for (let k = 0; k < 6; k++) put(a.body, SPH(), paint('#e3cf8a', 'leaf'), [0, 0.5 + k * 0.095, 0.5 + 0.09 * Math.sin(k * 0.8)], [0.15 - k * 0.012, 0.045, 0.07]);
    return a;
  },
  butterfly: () => { // extremely cross
    const g = new THREE.Group();
    const body = group(g);
    put(body, CAPS(0.045, 0.26), paint('#3a2a35', 'fuzz'), [0, 0, 0]);
    const head = group(body, [0, 0.24, 0.02]);
    put(head, SPH(), paint('#4a3644', 'fuzz'), [0, 0, 0], 0.095);
    const f = eyes(head, [0.042, 0.012, 0.075], 0.032, '#4a3644', 'fuzz', { iris: '#3a2a35', turn: 0.2, cross: true, brow: '#1a1218' });
    put(head, TUBE('bfmouth', [[-0.028, -0.052, 0.078], [0, -0.04, 0.084], [0.028, -0.052, 0.078]], 0.006), paint('#e8b8a0'));
    for (const s of [1, -1]) { put(head, TUBE('bfa', [[0.02, 0.08, 0], [0.05, 0.18, 0.01], [0.11, 0.24, 0]], 0.007), paint('#3a2a35'), [0, 0, 0], [s, 1, 1]); sph(head, '#3a2a35', [s * 0.112, 0.245, 0], 0.016); }
    const up = geo('bfw', () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.bezierCurveTo(0.12, 0.42, 0.52, 0.5, 0.56, 0.3); q.bezierCurveTo(0.6, 0.1, 0.34, -0.02, 0, -0.02); return new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false, curveSegments: 14 }); });
    const dn = geo('bfw2', () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.bezierCurveTo(0.2, 0.02, 0.44, -0.08, 0.36, -0.28); q.bezierCurveTo(0.26, -0.46, 0.08, -0.3, 0, -0.04); return new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false, curveSegments: 14 }); });
    const wings = [1, -1].map((s) => {
      const w = group(body, [s * 0.03, 0.04, -0.02]);
      put(w, up, paint('#e08a35', 'cloth'), [0, 0, 0], [s, 1, 1]);
      put(w, dn, paint('#f0c04a', 'cloth'), [0, 0, 0], [s, 1, 1]);
      for (const [x, y, r, c] of [[0.42, 0.3, 0.07, '#3a2a35'], [0.42, 0.3, 0.032, '#fbf3e0'], [0.24, 0.24, 0.04, '#3a2a35'], [0.24, -0.2, 0.055, '#a8432c'], [0.24, -0.2, 0.024, '#fbf3e0']] as [number, number, number, string][]) sph(w, c, [s * x, y, 0.014], [r, r, 0.008 + (r < 0.035 ? 0.006 : 0)], undefined, 'cloth');
      return w;
    });
    g.scale.setScalar(1.35);
    return { g, body, head, legs: [], wings, face: f, h: 0.75 };
  },
  ghost: () => {
    const g = new THREE.Group();
    const body = group(g);
    const m = new THREE.MeshStandardMaterial({ color: '#e9eef8', roughness: 0.5, transparent: true, opacity: 0.88, emissive: '#8fa8d9', emissiveIntensity: 0.22 });
    const sheet = geo('sheet', () => { const l = new THREE.LatheGeometry([[0.52, 0.0], [0.49, 0.14], [0.44, 0.6], [0.4, 0.95], [0.34, 1.2], [0.2, 1.38], [0, 1.44]].map(([x, y]) => new THREE.Vector2(x, y)), 64); const p = l.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const a = Math.atan2(p.getX(i), p.getZ(i)); const k = Math.max(0, 1 - y / 0.9); const f = 1 + 0.12 * k * Math.sin(a * 7); p.setXYZ(i, p.getX(i) * f, y + 0.07 * k * k * Math.sin(a * 7 + 1), p.getZ(i) * f); } l.computeVertexNormals(); return l; });
    put(body, sheet, m, [0, 0.18, 0]);
    const head = group(body, [0, 1.2, 0]);
    const f = eyes(head, [0.13, 0.0, 0.31], 0.06, '#e9eef8', 'plain', { turn: 0.3 });
    put(head, SPH(), paint('#3a3552'), [0, -0.19, 0.385], [0.05, 0.07, 0.03]);
    for (const s of [1, -1]) put(head, SPH(), glow('#e88aa2', 0.35), [s * 0.2, -0.1, 0.31], [0.055, 0.035, 0.015], [0, s * 0.5, 0]);
    const wings = [1, -1].map((s) => { const w = group(body, [s * 0.36, 0.95, 0.08]); put(w, SPH(), m, [s * 0.08, -0.05, 0.05], [0.13, 0.1, 0.1]); return w; });
    return { g, body, head, legs: [], wings, face: f, h: 1.8 };
  },
};
