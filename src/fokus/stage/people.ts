import * as THREE from 'three';
import { CAPS, CONE4, CYL, DRAPE, HALF, LATHE, SPH, TOR, TUBE, box, cone, cyl, geo, glow, group, paint, put, sph, type G, type V } from './paint';

// The two-legged cast of his memories: round heads, real hands, clothes that
// hang, faces that change with what they are doing.

export interface Face {
  set(m: Mood): void;
  blink(k: number): void;
}
export type Mood = 'calm' | 'happy' | 'laugh' | 'sad' | 'cry' | 'cross' | 'scared' | 'shout' | 'sleep' | 'smug' | 'tender';
export interface Arm { up: THREE.Group; lo: THREE.Group; hand: THREE.Group; S: V; a: number; b: number; side: 1 | -1 }
export interface Figure {
  g: THREE.Group;
  body: THREE.Group; // everything above the ground
  top: THREE.Group; // torso, arms, head: leans over the legs
  arms: Arm[];
  legs: THREE.Group[];
  head: THREE.Group;
  face?: Face;
  weapon?: { o: THREE.Object3D; kind: 'sword' | 'spear' };
  off?: { o: THREE.Object3D; kind: 'shield' | 'plate' | 'stick' };
  h: number;
  wide: number;
  tall: number;
  gown: boolean;
  belly: number;
}

export interface Look {
  skin?: string;
  cloth: string;
  trim?: string;
  legs?: string;
  boots?: string;
  tall?: number;
  wide?: number;
  belly?: number;
  gown?: boolean; // to the floor
  sleeve?: 'plain' | 'puff' | 'wide' | 'steel';
  glove?: string;
  belt?: string | null;
  headScale?: number;
}

const FLOOR = 0.62; // hip height

export function person(o: Look): Figure {
  const g = new THREE.Group();
  const body = group(g);
  const t = o.tall ?? 1;
  const w = o.wide ?? 1;
  const skin = o.skin ?? '#e6b893';
  const trim = o.trim ?? '#d9c08a';
  const cloth = paint(o.cloth, 'cloth');
  const gown = !!o.gown;
  // legs
  const legs = [1, -1].map((s) => {
    const l = group(body, [s * 0.165 * w, FLOOR * t, 0]);
    if (!gown) {
      put(l, CAPS(0.115, 0.34), paint(o.legs ?? '#5b4a42', 'cloth'), [0, -0.26 * t, 0], [w, t, w]);
      cyl(l, o.boots ?? '#4a3226', [0, -0.45 * t, 0], [0.125 * w, 0.24 * t, 0.125 * w], undefined, 'fuzz', 0.7);
      put(l, TOR(0.18), paint(o.boots ?? '#4a3226', 'fuzz', 0.7), [0, -0.335 * t, 0], [0.128 * w, 0.128 * w, 0.14], [Math.PI / 2, 0, 0]);
    }
    sph(l, o.boots ?? '#4a3226', [0, -(FLOOR - 0.075) * t, 0.07], [0.125, 0.09, 0.2], undefined, 'fuzz', 0.7);
    box(l, '#2b211d', [0, -(FLOOR - 0.018) * t, 0.065], [0.22, 0.036, 0.38], undefined, 'plain', 0.016);
    return l;
  });
  const top = group(body, [0, 0, 0]);
  // torso and skirts
  const B = 1 + (o.belly ?? 0);
  const torso = LATHE('torso', [[0, 0.52], [0.3, 0.54], [0.385, 0.66], [0.4, 0.8], [0.375, 0.97], [0.355, 1.12], [0.3, 1.26], [0.19, 1.36], [0.12, 1.42], [0, 1.43]], 34);
  put(top, torso, cloth, [0, 0, 0], [w * (1 + (B - 1) * 0.7), t, w * 0.86 * B]);
  const hem = gown ? 0.035 : 0.36;
  const kind = gown ? 'gown' : 'tunic';
  put(top, DRAPE(kind, gown ? [[0.36, 0.86], [0.41, 0.7], [0.45, 0.5], [0.5, 0.26], [0.555, 0.05], [0.56, 0.03]] : [[0.365, 0.88], [0.41, 0.72], [0.45, 0.55], [0.485, 0.38], [0.488, 0.36]], gown ? 10 : 8, gown ? 0.075 : 0.06), cloth, [0, 0, 0], [w * (1 + (B - 1) * 0.6), t, w * 0.9 * B]);
  put(top, DRAPE(kind + 'trim', gown ? [[0.538, 0.115], [0.562, 0.045], [0.566, 0.028]] : [[0.476, 0.43], [0.492, 0.365], [0.494, 0.352]], gown ? 10 : 8, 0.075), paint(trim, 'cloth'), [0, 0, 0], [w * (1 + (B - 1) * 0.6) * 1.008, t, w * 0.9 * B * 1.008]);
  void hem;
  if (o.belt !== null) {
    const bc = o.belt ?? '#5d3b28';
    put(top, TOR(0.1), paint(bc, 'fuzz', 0.6), [0, 0.8 * t, 0], [0.372 * w * (1 + (B - 1) * 0.68), 0.334 * w * B, 0.62], [Math.PI / 2, 0, 0]);
    box(top, '#cf9f4b', [0, 0.8 * t, 0.352 * w * B], [0.13, 0.11, 0.035], undefined, 'metal', 0.02);
    box(top, bc, [0.02, 0.8 * t, 0.367 * w * B], [0.05, 0.06, 0.03], undefined, 'fuzz', 0.01);
  }
  // collar
  put(top, TOR(0.2), paint(trim, 'cloth'), [0, 1.345 * t, 0], [0.19 * w, 0.17 * w, 0.24], [Math.PI / 2 + 0.05, 0, 0]);
  // arms with an elbow
  const a = 0.34 * t;
  const b = 0.34 * t;
  const arms = ([1, -1] as const).map((s) => {
    const S: V = [s * 0.355 * w, 1.19 * t, 0];
    const up = group(top, S);
    const sl = o.sleeve ?? 'plain';
    const sm = sl === 'steel' ? paint('#9aa1ac', 'metal') : cloth;
    put(up, CAPS(0.1, 0.24), sm, [0, -a / 2, 0], [1, t, 1]);
    if (sl === 'puff') sph(up, o.cloth, [0, -0.08, 0], [0.17, 0.18, 0.17], undefined, 'cloth');
    const lo = group(up, [0, -a, 0]);
    if (sl === 'wide') put(lo, DRAPE('sleeve', [[0.105, 0.02], [0.13, -0.1], [0.185, -0.24], [0.225, -0.31]], 5, 0.08), cloth, [0, 0, 0], [1, t, 1]);
    else put(lo, CAPS(0.09, 0.2), sm, [0, -b * 0.42, 0], [1, t, 1]);
    put(lo, TOR(0.28), paint(sl === 'steel' ? '#cf9f4b' : trim, sl === 'steel' ? 'metal' : 'cloth'), [0, -b * 0.8, 0], [0.092, 0.092, 0.1], [Math.PI / 2, 0, 0]);
    const hand = group(lo, [0, -b, 0]);
    const hc = o.glove ?? skin;
    const hs = o.glove === undefined ? 'skin' : sl === 'steel' ? 'metal' : 'cloth';
    sph(hand, hc, [0, -0.03, 0], [0.09, 0.1, 0.075], undefined, hs);
    for (let i = 0; i < 3; i++) put(hand, CAPS(0.03, 0.05), paint(hc, hs), [(i - 1) * 0.052, -0.105, 0.02], 1, [-0.55, 0, 0]);
    put(hand, CAPS(0.03, 0.04), paint(hc, hs), [-s * 0.085, -0.03, 0.045], 1, [-0.5, 0, s * 0.8]);
    return { up, lo, hand, S, a, b: b + 0.04, side: s } as Arm;
  });
  const head = group(top, [0, 1.4 * t, 0], [0, 0, 0], o.headScale ?? 1);
  cyl(head, skin, [0, 0.0, 0], [0.12, 0.16, 0.12], undefined, 'skin');
  return { g, body, top, arms, legs, head, h: 1.4 * t + 0.82 * (o.headScale ?? 1), wide: w, tall: t, gown, belly: 1 + (o.belly ?? 0) };
}

/** a face on the front of a head; origin at the chin line, head centre 0.36 up */
export function face(h: G, o: { skin: string; brow?: string; iris?: string; beard?: string; moustache?: string; nose?: number; lash?: boolean; cheeks?: string; shape?: V; ears?: boolean; eye?: number; skinStuff?: 'skin' | 'fuzz' }): Face {
  const [sx, sy, sz] = o.shape ?? [0.37, 0.39, 0.35];
  const st = o.skinStuff ?? 'skin';
  const skin = paint(o.skin, st);
  const C = 0.36;
  put(h, SPH(), skin, [0, C, 0], [sx, sy, sz]);
  put(h, SPH(), skin, [0, C - 0.17, 0.05], [sx * 0.84, sy * 0.62, sz * 0.84]);
  if (o.ears !== false) for (const s of [1, -1]) { sph(h, o.skin, [s * sx * 0.98, C - 0.01, -0.02], [0.055, 0.095, 0.05], [0, 0, -s * 0.15], st); sph(h, new THREE.Color(o.skin).multiplyScalar(0.82).getStyle(), [s * (sx + 0.028), C - 0.01, 0.005], [0.022, 0.055, 0.03], undefined, st); }
  // where a point of the face plane sits on the head
  const on = (x: number, y: number, out = 0): V => {
    const k = 1 - (x * x) / (sx * sx) - (y * y) / (sy * sy);
    const c = 1 - (x * x) / (sx * sx * 0.7) - ((y + 0.17) * (y + 0.17)) / (sy * sy * 0.384);
    return [x, C + y, Math.max(sz * Math.sqrt(Math.max(0.02, k)), c > 0 ? 0.05 + sz * 0.84 * Math.sqrt(c) : 0) + out];
  };
  const E = o.eye ?? 1;
  const ey = 0.045;
  const ex = 0.135;
  const lids: THREE.Group[] = [];
  const balls: THREE.Group[] = [];
  const brows: THREE.Group[] = [];
  const dark = new THREE.Color(o.skin).multiplyScalar(0.86).getStyle();
  for (const s of [1, -1]) {
    const p = on(s * ex, ey, -0.035);
    const eye = group(h, p, [0, s * 0.32, 0], E);
    put(eye, SPH(), paint('#fdfbf6', 'glaze', 0.2), [0, 0, 0], [0.078, 0.092, 0.07]);
    const ball = group(eye);
    put(ball, geo('iris', () => new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, 0.62)), paint(o.iris ?? '#5a3b28', 'glaze', 0.12), [0, 0, 0], [0.079, 0.071, 0.0935], [Math.PI / 2, 0, 0]);
    put(ball, geo('pupil', () => new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, 0, 0.36)), paint('#120d12', 'glaze', 0.08), [0, 0, 0], [0.08, 0.072, 0.0945], [Math.PI / 2, 0, 0]);
    put(eye, SPH(), glow('#ffffff'), [-0.022, 0.032, 0.068], [0.013, 0.015, 0.006]);
    balls.push(ball);
    const lid = group(eye);
    put(lid, HALF(), paint(dark, st), [0, 0, 0], [0.085, 0.1, 0.078]);
    if (o.lash) put(lid, TOR(0.09, Math.PI), paint('#1a1216', 'plain'), [0, 0.002, 0], [0.086, 0.079, 0.1], [Math.PI / 2, 0, 0]);
    lids.push(lid);
    const br = group(h, on(s * ex, ey + 0.135, 0.012), [0, s * 0.3, 0]);
    put(br, geo('brow', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.075, -0.008, 0), new THREE.Vector3(-0.02, 0.014, 0.004), new THREE.Vector3(0.035, 0.012, 0.003), new THREE.Vector3(0.078, -0.012, -0.008)]), 14, 0.0175, 7)), paint(o.brow ?? '#4a3226', 'fuzz'), [0, 0, 0], [s, 1, 1]);
    brows.push(br);
    const ck = on(s * 0.205, -0.075, 0.0);
    put(h, SPH(), glow(o.cheeks ?? '#e8745f', 0.26), ck, [0.062, 0.045, 0.014], [0, s * 0.62, 0]);
  }
  const n = o.nose ?? 1;
  sph(h, o.skin, on(0, -0.035, 0.03), [0.052 * n, 0.05 * n, 0.062 * n], undefined, st);
  for (const s of [1, -1]) sph(h, o.skin, on(s * 0.036 * n, -0.05, 0.02), [0.03 * n, 0.028 * n, 0.03 * n], undefined, st);
  if (o.beard) {
    const m = paint(o.beard, 'fuzz');
    put(h, SPH(), m, [0, C - 0.25, 0.1], [0.27, 0.23, 0.22]);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 15 - r * 2; i++) { const n2 = 14 - r * 2; const a2 = (i - n2 / 2) * (2.5 / n2); put(h, SPH(), m, [Math.sin(a2) * (0.31 - r * 0.045), C - 0.15 - r * 0.095 - 0.05 * Math.cos(a2), Math.cos(a2) * (0.27 - r * 0.02) + 0.02], [0.05, 0.1, 0.05], [0.15, 0, a2 * 0.35 + 0.12 * Math.sin(i * 2 + r)]); }
  }
  if (o.moustache ?? o.beard) {
    const m = paint((o.moustache ?? o.beard)!, 'fuzz');
    for (const s of [1, -1]) put(h, geo('tache', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.07, -0.022, 0.004), new THREE.Vector3(0.135, -0.006, -0.03), new THREE.Vector3(0.175, 0.04, -0.06)]), 14, 0.028, 8)), m, on(s * 0.004, -0.108, 0.035), [s, 1, 1]);
  }
  // mouths: one is shown at a time
  const my = o.moustache || o.beard ? -0.2 : -0.158;
  const line = (k: string, pts: V[]) => put(h, TUBE('m' + k, pts, 0.0125), paint('#5e2430', 'plain'), on(0, my, 0.012));
  const openMouth = (sxx: number, syy: number, teeth: boolean) => {
    const q = group(h, on(0, my, -0.012), [0.22, 0, 0]);
    put(q, SPH(), paint('#4a121d', 'plain'), [0, 0, 0], [sxx, syy, 0.035]);
    put(q, SPH(), paint('#d9727a', 'skin'), [0, -syy * 0.5, 0.012], [sxx * 0.62, syy * 0.42, 0.03]);
    if (teeth) put(q, SPH(), paint('#fffaf0', 'glaze'), [0, syy * 0.62, 0.012], [sxx * 0.72, syy * 0.26, 0.026]);
    return q;
  };
  const mouths: Record<string, THREE.Object3D> = {
    smile: line('smile', [[-0.075, 0.02, -0.012], [-0.03, -0.008, 0], [0.03, -0.008, 0], [0.075, 0.02, -0.012]]),
    smirk: line('smirk', [[-0.06, -0.005, -0.008], [0, -0.004, 0], [0.05, 0.012, -0.006], [0.08, 0.034, -0.016]]),
    frown: line('frown', [[-0.07, -0.022, -0.012], [-0.03, 0.004, 0], [0.03, 0.004, 0], [0.07, -0.022, -0.012]]),
    flat: line('flat', [[-0.055, 0, -0.006], [0, 0.002, 0], [0.055, -0.002, -0.006]]),
    grin: openMouth(0.095, 0.068, true),
    o: openMouth(0.045, 0.055, false),
    yell: openMouth(0.085, 0.095, true),
  };
  const tears = group(h);
  for (const s of [1, -1]) for (const [dy, r] of [[-0.075, 0.024], [-0.15, 0.03]] as const) { const p = on(s * 0.165, ey + dy, 0.02); put(tears, SPH(), paint('#a9dcf2', 'glaze', 0.05), p, [r * 0.8, r * 1.25, r * 0.6]); }
  const MOOD: Record<Mood, { m: string; lid: number; brow: [number, number]; look?: number; tears?: boolean }> = {
    calm: { m: 'smile', lid: 0.22, brow: [0, 0] }, happy: { m: 'grin', lid: 0.3, brow: [0.02, 0.1] }, laugh: { m: 'grin', lid: 0.82, brow: [0.035, 0.15] },
    sad: { m: 'frown', lid: 0.36, brow: [0.012, 0.42] }, cry: { m: 'yell', lid: 0.86, brow: [0.02, 0.5], tears: true }, cross: { m: 'frown', lid: 0.34, brow: [-0.03, -0.42] },
    scared: { m: 'o', lid: 0.0, brow: [0.055, 0.3] }, shout: { m: 'yell', lid: 0.16, brow: [-0.018, -0.42] }, sleep: { m: 'flat', lid: 1, brow: [0, 0.1] }, smug: { m: 'smirk', lid: 0.46, brow: [0.012, -0.14] }, tender: { m: 'smile', lid: 0.94, brow: [0.03, 0.14] },
  };
  let mood = MOOD.calm;
  const browY = brows.map((b) => b.position.y);
  const apply = (extra: number) => {
    const l = Math.max(mood.lid, extra);
    // the lid swings down from the back of the eye
    lids.forEach((x) => (x.rotation.x = -1.25 + l * 1.42));
  };
  const f: Face = {
    set(m) {
      mood = MOOD[m];
      for (const k of Object.keys(mouths)) mouths[k].visible = k === mood.m;
      tears.visible = !!mood.tears;
      brows.forEach((b, i) => { b.position.y = browY[i] + mood.brow[0]; b.rotation.z = (i ? 1 : -1) * mood.brow[1]; });
      apply(0);
    },
    blink: (k) => apply(k),
  };
  f.set('calm');
  return f;
}

// ---- things they wear and carry

export function hairCap(h: G, c: string, s: V = [0.41, 0.4, 0.4]) {
  put(h, HALF(), paint(c, 'fuzz', 0.7), [0, 0.4, -0.035], s, [-0.3, 0, 0]);
}
function hairLong(h: G) { // hers
  const c = '#2e1d18';
  const m = paint(c, 'fuzz', 0.55);
  hairCap(h, c, [0.425, 0.42, 0.415]);
  put(h, SPH(), m, [0, 0.1, -0.24], [0.4, 0.56, 0.2]);
  for (const s of [1, -1]) {
    put(h, SPH(), m, [s * 0.36, 0.12, -0.03], [0.1, 0.4, 0.15], [0, 0, s * 0.08]);
    put(h, SPH(), m, [s * 0.34, -0.2, 0.02], [0.085, 0.2, 0.1], [0.2, 0, s * -0.12]);
    put(h, SPH(), m, [s * 0.19, 0.67, 0.2], [0.21, 0.075, 0.1], [0.55, 0, -s * 0.5]);
  }
}
const steel = (c = '#9aa1ac') => paint(c, 'metal');
export function swordProp(s = 1): THREE.Group {
  const g = new THREE.Group();
  const bl = geo('blade', () => { const q = new THREE.Shape(); q.moveTo(-0.045, 0); q.lineTo(-0.036, 0.95); q.lineTo(0, 1.08); q.lineTo(0.036, 0.95); q.lineTo(0.045, 0); q.closePath(); const e = new THREE.ExtrudeGeometry(q, { depth: 0.008, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.009, bevelSegments: 1 }); e.translate(0, 0.12, -0.004); return e; });
  put(g, bl, paint('#d3d9e1', 'metal', 0.2));
  box(g, '#8b919c', [0, 0.52, 0], [0.018, 0.74, 0.034], undefined, 'metal', 0.006);
  box(g, '#cf9f4b', [0, 0.1, 0], [0.34, 0.05, 0.06], undefined, 'metal', 0.02);
  for (const k of [1, -1]) sph(g, '#cf9f4b', [k * 0.17, 0.1, 0], 0.034, undefined, 'metal');
  cyl(g, '#5d3b28', [0, -0.02, 0], [0.026, 0.2, 0.026], undefined, 'fuzz');
  sph(g, '#cf9f4b', [0, -0.14, 0], 0.042, undefined, 'metal');
  g.scale.setScalar(s);
  return g;
}
function spearProp(c: string): THREE.Group {
  const g = new THREE.Group();
  cyl(g, '#8a6238', [0, 0.42, 0], [0.024, 2.2, 0.024], undefined, 'wood');
  put(g, CONE4(), paint('#d3d9e1', 'metal', 0.22), [0, 1.68, 0], [0.075, 0.32, 0.035]);
  put(g, CYL(), paint('#8b919c', 'metal'), [0, 1.5, 0], [0.036, 0.1, 0.036]);
  put(g, geo('pennant', () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(0.5, -0.1); q.lineTo(0.36, -0.17); q.lineTo(0.5, -0.24); q.lineTo(0, -0.34); q.closePath(); return new THREE.ShapeGeometry(q); }), paint(c, 'cloth'), [0.02, 1.44, 0]);
  return g;
}
function plume(h: G, c: string, at: V, droop = false) {
  const m = paint(c, 'fuzz');
  const g = group(h, at);
  cyl(g, '#cf9f4b', [0, 0.02, 0], [0.028, 0.09, 0.028], undefined, 'metal');
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    put(g, SPH(), m, [droop ? 0.26 * k * k : 0, 0.08 + 0.3 * k - (droop ? 0.36 : 0.16) * k * k, -0.04 - 0.4 * k * k], [0.05 + 0.02 * Math.sin(k * 3), 0.085, 0.09], [-0.6 - k * 1.2, 0, droop ? -0.8 * k : 0.1 * (i % 2 ? 1 : -1)]);
  }
}
/** plate over the clothes: chest, shoulders, shins */
export function plates(p: Figure, c = '#9aa1ac', emblem?: { cloth: string; mark: 'chevron' | 'dots' | 'paw' | 'turnip'; ink: string }) {
  const w = p.wide;
  const t = p.tall;
  put(p.top, LATHE('cuirass', [[0.435, 0.7], [0.425, 0.78], [0.415, 0.92], [0.4, 1.08], [0.345, 1.25], [0.235, 1.36]], 34), steel(c), [0, 0, 0], [w, t, w * 0.92]);
  put(p.top, TOR(0.09), steel('#c8a052'), [0, 1.355 * t, 0], [0.235 * w, 0.215 * w, 0.3], [Math.PI / 2, 0, 0]);
  p.arms.forEach((a) => {
    for (let i = 0; i < 3; i++) put(a.up, HALF(), steel(i % 2 ? '#7b818c' : c), [a.side * 0.012 * i, 0.03 - i * 0.07, 0], [0.175 - i * 0.012, 0.13, 0.175 - i * 0.012], [0, 0, -a.side * (0.35 + i * 0.12)]);
    sph(a.up, '#c8a052', [a.side * 0.1, 0.11, 0.08], 0.02, undefined, 'metal');
    put(a.lo, geo('elbow', () => new THREE.SphereGeometry(0.115, 16, 10)), steel('#7b818c'), [0, 0.0, -0.01], [1, 0.8, 1]);
  });
  p.legs.forEach((l) => {
    put(l, geo('knee', () => new THREE.SphereGeometry(0.115, 16, 10)), steel(c), [0, -0.27 * t, 0.055], [1, 1, 0.85]);
    put(l, CYL(), steel('#8b919c'), [0, -0.42 * t, 0.012], [0.137, 0.24, 0.137]);
    sph(l, '#8b919c', [0, -0.54 * t, 0.075], [0.135, 0.1, 0.21], undefined, 'metal');
  });
  if (emblem) {
    // tabard: a strip of cloth front and back with the house sign
    const z = 0.402 * w;
    for (const s of [1, -1]) box(p.top, emblem.cloth, [0, 0.83 * t, s * z], [0.4 * w, 0.82 * t, 0.025], [s * -0.045, 0, 0], 'cloth', 0.012);
    const e = group(p.top, [0, 0.98 * t, z + 0.016], [-0.045, 0, 0]);
    const ink = paint(emblem.ink, 'cloth');
    if (emblem.mark === 'chevron') for (const y of [0.05, -0.09]) for (const s of [1, -1]) put(e, geo('bar', () => new THREE.BoxGeometry(0.18, 0.05, 0.012)), ink, [s * 0.062, y, 0.004], 1, [0, 0, s * -0.7]);
    if (emblem.mark === 'dots') for (const [x, y] of [[0, 0.09], [-0.09, -0.02], [0.09, -0.02], [0, -0.13]]) put(e, SPH(), ink, [x, y, 0.004], [0.042, 0.042, 0.01]);
    if (emblem.mark === 'turnip') { put(e, SPH(), ink, [0, -0.03, 0.004], [0.095, 0.08, 0.012]); put(e, geo('root', () => new THREE.ConeGeometry(0.03, 0.12, 10)), ink, [0, -0.14, 0.004], 1, [Math.PI, 0, 0]); for (const a of [-0.5, 0, 0.5]) put(e, SPH(), paint('#5b8f4a', 'leaf'), [a * 0.09, 0.09, 0.006], [0.02, 0.065, 0.01], [0, 0, -a]); }
    put(p.top, TOR(0.12), paint('#5d3b28', 'fuzz', 0.6), [0, 0.8 * t, 0], [0.412 * w, 0.385 * w, 0.4], [Math.PI / 2, 0, 0]);
    box(p.top, '#cf9f4b', [0, 0.8 * t, z + 0.03], [0.13, 0.1, 0.03], undefined, 'metal', 0.02);
  }
}
/** three kinds of helmet, one with an owner's face in it */
export function helmet(h: G, kind: 0 | 1 | 2, c: string, crest: string, dented = false): Face | undefined {
  if (kind === 0) { // great helm: a bucket with opinions
    put(h, LATHE('bucket', [[0.4, 0.0], [0.41, 0.06], [0.405, 0.42], [0.385, 0.58], [0.3, 0.72], [0.14, 0.785], [0, 0.8]], 34), steel(c));
    box(h, '#0f0c12', [0, 0.41, 0.375], [0.52, 0.05, 0.06], undefined, 'plain', 0.02);
    box(h, '#c8a052', [0, 0.27, 0.405], [0.05, 0.42, 0.035], undefined, 'metal', 0.012);
    box(h, '#c8a052', [0, 0.41, 0.402], [0.6, 0.02, 0.03], undefined, 'metal', 0.006).position.y = 0.45;
    for (const s of [1, -1]) { for (let i = 0; i < 6; i++) sph(h, '#0f0c12', [s * (0.1 + (i % 3) * 0.055), 0.2 - Math.floor(i / 3) * 0.06, 0.4 - (i % 3) * 0.022], [0.014, 0.014, 0.01]); put(h, SPH(), glow('#fff3d0'), [s * 0.1, 0.412, 0.398], [0.026, 0.02, 0.012]); }
    for (let i = 0; i < 12; i++) sph(h, '#c8a052', [Math.sin(i * 0.5236) * 0.415, 0.045, Math.cos(i * 0.5236) * 0.415], 0.014, undefined, 'metal');
    plume(h, crest, [0, 0.78, -0.02], dented);
    if (dented) { sph(h, '#555b66', [0.24, 0.62, 0.22], [0.13, 0.1, 0.07], [0.5, 0.6, 0.2], 'metal'); put(h, TOR(0.12), steel('#c9ced6'), [0.25, 0.63, 0.235], [0.115, 0.09, 0.06], [0.3, 0.75, 0.2]); }
    return;
  }
  const f = face(h, { skin: ['#e9b795', '#c98d66', '#f0c6a6'][kind], brow: ['#6b4026', '#2a1c16', '#b9853f'][kind], moustache: kind === 1 ? '#6b4026' : undefined, nose: kind === 2 ? 1.5 : 1.15, cheeks: '#d8584a' });
  if (kind === 1) { // open helmet with cheek plates
    put(h, LATHE('sallet', [[0.44, 0.42], [0.445, 0.5], [0.42, 0.62], [0.33, 0.74], [0.16, 0.81], [0, 0.82]], 34), steel(c));
    put(h, LATHE('sback', [[0.44, 0.44], [0.45, 0.2], [0.5, 0.06]], 24, Math.PI * 0.42, Math.PI * 1.16), steel(c));
    put(h, TOR(0.05), steel('#c8a052'), [0, 0.44, 0], [0.445, 0.445, 0.6], [Math.PI / 2, 0, 0]);
    box(h, c, [0, 0.38, 0.44], [0.055, 0.2, 0.03], [0.05, 0, 0], 'metal', 0.012);
    plume(h, crest, [0, 0.8, -0.04]);
  } else { // kettle hat, one size too big
    put(h, LATHE('kettle', [[0.62, 0.47], [0.6, 0.5], [0.42, 0.56], [0.4, 0.64], [0.3, 0.76], [0.14, 0.82], [0, 0.83]], 34), steel(c));
    put(h, TOR(0.035), steel('#7b818c'), [0, 0.475, 0], [0.62, 0.62, 0.6], [Math.PI / 2, 0, 0]);
    put(h, TOR(0.04), paint('#5d3b28', 'fuzz'), [0, 0.2, 0.0], [0.385, 0.42, 0.5], [0, 0, 0]);
    sph(h, '#c8a052', [0, 0.84, 0], 0.035, undefined, 'metal');
  }
  return f;
}
function crownOn(h: G, y: number, r: number, c = '#e0b24a') {
  put(h, LATHE('crownband' + r, [[r, 0], [r * 1.02, 0.02], [r * 1.03, 0.11], [r, 0.13]], 30), paint(c, 'metal', 0.25), [0, y, 0]);
  for (let k = 0; k < 7; k++) {
    const a = k * 0.8976;
    put(h, CONE4(), paint(c, 'metal', 0.25), [Math.sin(a) * r, y + 0.19, Math.cos(a) * r], [0.075, 0.17, 0.035], [0, a, 0]);
    sph(h, c, [Math.sin(a) * r, y + 0.285, Math.cos(a) * r], 0.026, undefined, 'metal');
    sph(h, k % 2 ? '#b5343b' : '#3f8f9a', [Math.sin(a + 0.45) * r * 1.04, y + 0.065, Math.cos(a + 0.45) * r * 1.04], [0.03, 0.03, 0.02], [0, a + 0.45, 0], 'glaze');
  }
}
export function cape(p: Figure, c: string, lining: string, long = 0.05) {
  const w = p.wide;
  const prof = [[0.27, 1.33], [0.42, 1.2], [0.47, 0.95], [0.52, 0.6], [0.6, long]];
  put(p.top, DRAPE('cape' + long, prof, 9, 0.08, Math.PI * 0.6, Math.PI * 0.8), paint(c, 'cloth'), [0, 0, -0.02], [w, p.tall, w]);
  put(p.top, DRAPE('capein' + long, prof.map(([x, y]) => [x - 0.014, y + 0.004]), 9, 0.08, Math.PI * 0.61, Math.PI * 0.78), paint(lining, 'cloth'), [0, 0, -0.02], [w, p.tall, w]);
}

const HOUSE = ['#3f6b9a', '#7a9a4e', '#8a5a9e', '#c98a35', '#4d8f8a', '#a8553d'];
export type Made = Figure;
/** a chain with an eye in it. Each of them wears the other one's. */
function bangle(p: Figure, arm: 0 | 1, chain: string, iris: string) {
  const h = p.arms[arm].hand;
  put(h, TOR(0.2), paint(chain, 'metal', 0.25), [0, 0.05, 0], [0.1, 0.1, 0.12], [Math.PI / 2, 0, 0]);
  const e = group(h, [0, 0.05, 0.115]);
  put(e, SPH(), paint(chain, 'metal', 0.25), [0, 0, 0], [0.062, 0.062, 0.03]);
  put(e, SPH(), paint(iris, 'glaze', 0.1), [0, 0, 0.018], [0.047, 0.047, 0.024]);
  put(e, SPH(), paint('#120d12', 'glaze', 0.06), [0, 0, 0.034], [0.018, 0.018, 0.012]);
}
/** her. In a strawberry nightdress, unless it's an evening for something else */
export function her(o?: Partial<Look>): Made {
  const p = person({ cloth: '#f7ecd8', trim: '#e7c9b0', legs: '#f7ecd8', boots: '#d98a92', wide: 0.9, skin: '#dfa982', belt: null, ...o });
  p.face = face(p.head, { skin: '#dfa982', brow: '#2b1a15', iris: '#5b3420', lash: true, cheeks: '#e07a70' });
  const m = paint('#33211b', 'fuzz', 0.6); const m2 = paint('#452d23', 'fuzz', 0.6);
  hairCap(p.head, '#33211b', [0.425, 0.44, 0.41]);
  put(p.head, SPH(), m, [0, 0.1, -0.26], [0.5, 0.6, 0.24]);
  for (let i = 0; i < 230; i++) { // curls, all of them
    const k = i / 229; const a = i * 2.39996; const y = 0.78 - k * 1.2; const r = 0.4 + 0.2 * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.62);
    const x = Math.cos(a) * r; const z = Math.sin(a) * r * 0.8 - 0.08;
    if (z > 0.1 && Math.abs(x) < 0.36 && y < 0.72) continue; // not in front of her face
    put(p.head, SPH(), i % 3 ? m : m2, [x, y + 0.03 * Math.sin(i * 3), z], 0.072 + 0.018 * Math.sin(i * 7));
  }
  for (const q of [1, -1]) for (let k = 0; k < 22; k++) put(p.head, SPH(), k % 2 ? m : m2, [q * (0.43 + 0.07 * Math.sin(k * 2.1)), 0.58 - k * 0.046, 0.09 + 0.06 * Math.cos(k * 2.1)], 0.062 + 0.012 * Math.sin(k));
  put(p.head, TOR(0.17), paint('#fff6ea', 'cloth'), [0, 0.6, -0.06], [0.45, 0.42, 0.5], [Math.PI / 2 - 0.78, 0, 0]);
  for (const q of [1, -1]) put(p.head, SPH(), paint('#fff6ea', 'cloth'), [q * 0.11, 0.95, 0.24], [0.13, 0.055, 0.05], [0, 0, q * 0.5]);
  if (!o) {
  // strawberries, sewn onto whatever the nightdress is doing
  p.g.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const berries: [THREE.Vector3, number][] = [];
  for (let i = 0; i < 34; i++) { const a = i * 2.39996 + 1.3 * Math.sin(i * 12.9); const y = 0.5 + 0.36 * (1 + Math.sin(i * 78.2)); ray.set(new THREE.Vector3(Math.sin(a) * 3, y, Math.cos(a) * 3), new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a))); const hit = ray.intersectObjects(p.top.children.filter((o) => o instanceof THREE.Mesh), false)[0]; if (hit) berries.push([p.top.worldToLocal(hit.point), a]); }
  berries.forEach(([v, a], i) => put(p.top, SPH(), paint(i % 4 ? '#d9404f' : '#c9876a', 'cloth'), [v.x, v.y, v.z], [0.034, 0.04, 0.014], [0, a, 0]));
  }
  bangle(p, 0, '#e3b94a', '#7fb4d6');
  return p;
}
/** ... and him, with the hoodie */
export function him(o?: Partial<Look>): Made {
  const p = person({ cloth: '#e9a524', trim: '#d18f17', legs: '#3b4352', boots: '#e9e4dc', skin: '#ecc0a0', tall: 1.06, wide: 1.06, belt: null, ...o });
  p.face = face(p.head, { skin: '#ecc0a0', brow: '#4a3024', iris: '#7d9fb8', moustache: '#5a3c2c', nose: 1.2, cheeks: '#e08a72' });
  const m = paint('#4a3024', 'fuzz', 0.7); const m2 = paint('#5c3e2e', 'fuzz', 0.7);
  // a short beard, kept off his mouth
  put(p.head, SPH(), m, [0, 0.075, 0.06], [0.265, 0.135, 0.27]);
  for (const q of [1, -1]) { put(p.head, SPH(), m, [q * 0.225, 0.16, 0.11], [0.1, 0.13, 0.2], [0, q * 0.25, q * 0.35]); put(p.head, SPH(), m, [q * 0.325, 0.3, 0.02], [0.045, 0.14, 0.1], [0, 0, q * 0.06]); }
  for (let i = 0; i < 46; i++) { const a = -1.25 + 2.5 * ((i * 0.618) % 1); const y = 0.16 - 0.19 * ((i * 0.37) % 1); const x = Math.sin(a) * 0.27; if (Math.abs(x) < 0.12 && y > 0.09) continue; put(p.head, SPH(), i % 2 ? m2 : m, [x, y, 0.055 + Math.cos(a) * 0.255], [0.045, 0.05, 0.035], [0, a, 0]); }
  hairCap(p.head, '#4a3024', [0.4, 0.4, 0.39]);
  for (let i = 0; i < 40; i++) { const k = i / 39; const a = i * 2.39996; const r = 0.36 * Math.sqrt(k); const x = Math.cos(a) * r; const z = Math.sin(a) * r * 0.9 + 0.02; put(p.head, SPH(), i % 3 ? m : m2, [x, 0.84 - r * r * 1.25 + 0.03 * Math.sin(i * 5), z], 0.085 + 0.02 * Math.sin(i * 3)); }
  if (!o) {
  put(p.top, TOR(0.42), paint('#e9a524', 'cloth'), [0, 1.3, -0.03], [0.24, 0.2, 0.2], [Math.PI / 2 + 0.25, 0, 0]);
  put(p.top, SPH(), paint('#dc9a1d', 'cloth'), [0, 1.22, -0.26], [0.27, 0.2, 0.14]);
  for (const q of [1, -1]) cyl(p.top, '#fff6ea', [q * 0.075, 1.1, 0.24], [0.011, 0.2, 0.011], [-0.12, 0, q * 0.06]);
  put(p.top, SPH(), paint('#d18f17', 'cloth'), [0, 0.8, 0.22], [0.19, 0.1, 0.06]);
  }
  bangle(p, 1, '#cfd5dd', '#7a4426');
  return p;
}
export const PEOPLE: Record<string, (i: number) => Made> = {
  knight: (i) => {
    const c = HOUSE[i % HOUSE.length];
    const p = person({ cloth: '#5a5f6b', trim: '#8b919c', legs: '#4a4d57', boots: '#6d727c', sleeve: 'steel', glove: '#7b818c', tall: 1 + (i % 3) * 0.05, wide: 1 + ((i * 2) % 3) * 0.08, belt: null });
    plates(p, i % 2 ? '#a7adb8' : '#8f959f', { cloth: c, mark: i % 2 ? 'dots' : 'chevron', ink: '#f3e8d2' });
    p.face = helmet(p.head, ((i + 1) % 3) as 0 | 1 | 2, i % 2 ? '#a7adb8' : '#8f959f', HOUSE[(i + 2) % HOUSE.length]);
    if (i % 2) p.weapon = { o: spearProp(c), kind: 'spear' };
    else p.weapon = { o: swordProp(), kind: 'sword' };
    return p;
  },
  giant: () => {
    const p = person({ cloth: '#3a3d4c', trim: '#23242e', legs: '#2f313c', boots: '#23242e', sleeve: 'steel', glove: '#4b4f5b', tall: 1.32, wide: 1.45, belt: null, headScale: 1.12 });
    plates(p, '#555a68', { cloth: '#23242e', mark: 'dots', ink: '#8b919c' });
    p.face = helmet(p.head, 0, '#555a68', '#23242e');
    p.weapon = { o: swordProp(1.55), kind: 'sword' };
    return p;
  },
  dent: () => { // the rival: always polishes, always dented
    const p = person({ cloth: '#3f6b9a', trim: '#f3e8d2', legs: '#45506b', boots: '#8b93a2', sleeve: 'steel', glove: '#a9b0bb', tall: 1.06, wide: 0.92, belt: null });
    plates(p, '#b4bbc7', { cloth: '#3f6b9a', mark: 'chevron', ink: '#f3e8d2' });
    p.face = helmet(p.head, 0, '#b4bbc7', '#7fb2dd', true);
    p.weapon = { o: swordProp(1.05), kind: 'sword' };
    return p;
  },
  king: () => {
    const p = person({ cloth: '#8a2f3d', trim: '#f4ead8', gown: true, wide: 1.22, belly: 0.3, sleeve: 'wide', belt: '#cf9f4b', glove: '#f3e8d2' });
    p.face = face(p.head, { skin: '#eebf9c', brow: '#c08a45', beard: '#d9a15a', nose: 1.45, cheeks: '#e0584a' });
    crownOn(p.head, 0.62, 0.31);
    cape(p, '#6d2030', '#f4ead8');
    put(p.top, TOR(0.34), paint('#f7f1e6', 'fuzz'), [0, 1.27, 0.0], [0.31 * 1.2, 0.29 * 1.2, 0.32], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 11; k++) sph(p.top, '#2c2430', [Math.sin(k * 0.571) * 0.43, 1.28, Math.cos(k * 0.571) * 0.41], [0.018, 0.034, 0.018]);
    return p;
  },
  queen: () => { // dramatic, right about most things
    const p = person({ cloth: '#4a2f6e', trim: '#e0b24a', gown: true, sleeve: 'wide', skin: '#dda985', belt: '#e0b24a', glove: '#2b1d40' });
    p.face = face(p.head, { skin: '#dda985', brow: '#241722', iris: '#7a3f8f', lash: true, cheeks: '#c9485e' });
    const m = paint('#241722', 'fuzz', 0.5);
    hairCap(p.head, '#241722', [0.42, 0.42, 0.41]);
    for (const s of [1, -1]) { put(p.head, SPH(), m, [s * 0.36, 0.5, -0.1], [0.2, 0.24, 0.2]); put(p.head, TUBE('qcurl', [[0.33, 0.35, 0.02], [0.43, 0.18, 0.06], [0.36, 0.02, 0.08], [0.42, -0.12, 0.08]], 0.045), m, [0, 0, 0], [s, 1, 1]); }
    crownOn(p.head, 0.66, 0.27, '#cdb4f0');
    cape(p, '#2b1d40', '#b5343b');
    put(p.top, geo('ruff', () => { const g = new THREE.CircleGeometry(0.62, 40, Math.PI * 0.02, Math.PI * 0.96); const q = g.attributes.position; for (let i = 1; i < q.count; i++) q.setZ(i, 0.05 * Math.sin(i * 1.5)); g.computeVertexNormals(); return g; }), paint('#b5343b', 'cloth'), [0, 1.36, -0.17], 1, [-0.25, 0, 0]);
    return p;
  },
  lord: () => { // plans in nine steps, all of them long
    const p = person({ cloth: '#2f4a3f', trim: '#cf9f4b', legs: '#2a2430', boots: '#1f1a20', skin: '#e2b08c', tall: 1.04, wide: 0.88, sleeve: 'puff', glove: '#1f1a20', belt: '#1f1a20' });
    p.face = face(p.head, { skin: '#e2b08c', brow: '#1f1518', iris: '#39694f', moustache: '#1f1518', nose: 1.2, cheeks: '#c86a58' });
    hairCap(p.head, '#1f1518', [0.41, 0.41, 0.4]);
    sph(p.head, '#1f1518', [0.1, 0.72, 0.16], [0.24, 0.1, 0.17], [0.3, 0, -0.35], 'fuzz');
    cape(p, '#1f1a28', '#8a2f3d');
    put(p.top, geo('vcollar', () => new THREE.CylinderGeometry(0.46, 0.24, 0.4, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76)), paint('#1f1a28', 'cloth'), [0, 1.45, -0.02]);
    put(p.top, geo('vcollarin', () => new THREE.CylinderGeometry(0.45, 0.232, 0.39, 24, 1, true, Math.PI * 0.63, Math.PI * 0.74)), paint('#8a2f3d', 'cloth'), [0, 1.45, -0.018]);
    return p;
  },
  potato: () => { // his squire: potato-shaped, helmet two sizes up
    const p = person({ cloth: '#b78f5a', trim: '#7a5a34', legs: '#8a6a44', boots: '#5d3b28', skin: '#d8ab72', tall: 0.72, wide: 1.12, belly: 0.35, belt: '#5d3b28', headScale: 0.98 });
    p.face = face(p.head, { skin: '#d8ab72', brow: '#6b4a2c', nose: 1.35, cheeks: '#d9825a', shape: [0.4, 0.37, 0.36] });
    for (const [x, y, z] of [[0.24, 0.16, 0.24], [-0.27, 0.27, 0.2], [-0.1, 0.62, 0.22]] as V[]) sph(p.head, '#a57c48', [x, y, z], [0.022, 0.014, 0.012], undefined, 'skin');
    put(p.head, LATHE('pot', [[0.47, 0.44], [0.475, 0.5], [0.46, 0.7], [0.4, 0.8], [0, 0.82]], 32), steel('#7b818c'), [0, 0.03, -0.02], 1, [-0.08, 0, 0.1]);
    put(p.head, TOR(0.05), steel('#5d626d'), [0, 0.47, -0.02], [0.475, 0.475, 0.5], [Math.PI / 2 - 0.08, 0.1, 0]);
    cyl(p.head, '#5d3b28', [0.62, 0.66, -0.05], [0.028, 0.34, 0.028], [0, 0, Math.PI / 2 - 0.1], 'wood');
    p.weapon = { o: (() => { const g = new THREE.Group(); cyl(g, '#a57b4b', [0, 0.25, 0], [0.022, 0.8, 0.022], undefined, 'wood'); sph(g, '#a57b4b', [0, 0.72, 0.01], [0.09, 0.13, 0.035], undefined, 'wood'); return g; })(), kind: 'sword' };
    return p;
  },
  cook: () => {
    const p = person({ cloth: '#f3efe6', trim: '#b0474f', legs: '#5b5f6b', wide: 1.16, belly: 0.28, skin: '#e6a988', belt: null });
    p.face = face(p.head, { skin: '#e6a988', brow: '#5a3a28', moustache: '#5a3a28', nose: 1.5, cheeks: '#e0584a' });
    cyl(p.head, '#ffffff', [0, 0.72, 0], [0.33, 0.18, 0.33], undefined, 'cloth');
    for (let k = 0; k < 7; k++) sph(p.head, '#ffffff', [Math.sin(k * 0.9) * 0.23, 0.94 + 0.03 * Math.sin(k * 2), Math.cos(k * 0.9) * 0.23], [0.2, 0.17, 0.2], undefined, 'cloth');
    sph(p.head, '#ffffff', [0, 1.0, 0], [0.26, 0.16, 0.26], undefined, 'cloth');
    put(p.top, DRAPE('apron', [[0.42, 1.12], [0.46, 0.85], [0.5, 0.55], [0.53, 0.3]], 7, 0.05, -0.85, 1.7), paint('#b0474f', 'cloth'), [0, 0, 0.0], [1.16, 1, 1.16 * 1.12]);
    put(p.top, TOR(0.2), paint('#b0474f', 'cloth'), [0, 1.33, 0.04], [0.22, 0.2, 0.3], [Math.PI / 2 - 0.1, 0, 0]);
    return p;
  },
  monk: () => {
    const p = person({ cloth: '#7a5438', trim: '#5d3b28', gown: true, wide: 1.08, belly: 0.22, sleeve: 'wide', belt: '#e2d2a8' });
    p.face = face(p.head, { skin: '#eab997', brow: '#7a5030', nose: 1.3 });
    put(p.head, TOR(0.34), paint('#7a5030', 'fuzz'), [0, 0.5, -0.02], [0.31, 0.31, 0.42], [Math.PI / 2, 0, 0]);
    put(p.top, TOR(0.42), paint('#7a5438', 'cloth'), [0, 1.33, -0.06], [0.25, 0.25, 0.3], [Math.PI / 2 - 0.25, 0, 0]);
    put(p.top, TUBE('cord', [[0.12, 0.8, 0.44], [0.14, 0.6, 0.48], [0.12, 0.42, 0.52]], 0.018), paint('#e2d2a8', 'cloth'));
    return p;
  },
  scribe: () => {
    const p = person({ cloth: '#3c4560', trim: '#c8b48a', gown: true, wide: 0.86, skin: '#c98d66', sleeve: 'wide' });
    p.face = face(p.head, { skin: '#c98d66', brow: '#2a1c16', lash: true });
    hairCap(p.head, '#2a1c16');
    sph(p.head, '#2a1c16', [0, 0.72, -0.22], 0.17, undefined, 'fuzz');
    cyl(p.head, '#e8d9a0', [0.12, 0.74, -0.18], [0.012, 0.42, 0.012], [0.3, 0, 1.0], 'fuzz');
    for (const s of [1, -1]) put(p.head, TOR(0.1), paint('#cf9f4b', 'metal'), [s * 0.135, 0.405, 0.355], 0.1);
    cyl(p.head, '#cf9f4b', [0, 0.41, 0.37], [0.01, 0.07, 0.01], [0, 0, Math.PI / 2], 'metal');
    return p;
  },
  bard: () => {
    const p = person({ cloth: '#4d8f5a', trim: '#e0b24a', legs: '#a8323c', boots: '#7a5638', wide: 0.9, sleeve: 'puff' });
    p.face = face(p.head, { skin: '#f0c6a6', brow: '#a85a26', iris: '#4a7a9a', cheeks: '#e8745f' });
    hairCap(p.head, '#c0733a');
    for (const s of [1, -1]) sph(p.head, '#c0733a', [s * 0.35, 0.18, -0.02], [0.1, 0.2, 0.14], undefined, 'fuzz');
    put(p.head, SPH(), paint('#a8323c', 'cloth'), [0.06, 0.74, -0.02], [0.44, 0.15, 0.42], [0, 0, -0.16]);
    put(p.head, TUBE('feather', [[0.32, 0.78, 0.08], [0.46, 0.98, 0], [0.5, 1.16, -0.16], [0.42, 1.26, -0.34]], 0.04), paint('#f3e8d2', 'fuzz'));
    const lute = new THREE.Group();
    put(lute, SPH(), paint('#a8683a', 'wood'), [0, 0, 0], [0.2, 0.26, 0.1]);
    cyl(lute, '#2a1c16', [0, 0.02, 0.095], [0.06, 0.012, 0.06], [Math.PI / 2, 0, 0]);
    box(lute, '#5d3b28', [0, 0.44, 0.03], [0.055, 0.5, 0.04], undefined, 'wood', 0.01);
    for (let i = 0; i < 4; i++) cyl(lute, '#f3e8d2', [(i - 1.5) * 0.012, 0.25, 0.108], [0.0025, 0.75, 0.0025]);
    p.off = { o: lute, kind: 'plate' };
    return p;
  },
  farmer: () => {
    const p = person({ cloth: '#a07a48', trim: '#7a5a34', legs: '#6b5a4a', skin: '#d99f78', belly: 0.08 });
    p.face = face(p.head, { skin: '#d99f78', brow: '#9a948a', beard: '#a8a297', nose: 1.4 });
    put(p.head, LATHE('straw', [[0.66, 0.5], [0.6, 0.545], [0.4, 0.58], [0.37, 0.66], [0.32, 0.8], [0.16, 0.86], [0, 0.87]], 34), paint('#ddb968', 'straw'));
    put(p.head, TOR(0.09), paint('#a8323c', 'cloth'), [0, 0.61, 0], [0.385, 0.385, 0.4], [Math.PI / 2, 0, 0]);
    return p;
  },
  granny: () => {
    const p = person({ cloth: '#8a4f62', trim: '#f0dfe4', gown: true, tall: 0.8, wide: 1.02, belly: 0.12, skin: '#e8c2a6', belt: null });
    p.face = face(p.head, { skin: '#e8c2a6', brow: '#d8d2dc', nose: 1.2, cheeks: '#e07a78' });
    hairCap(p.head, '#e8e4ea');
    sph(p.head, '#e8e4ea', [0, 0.8, -0.16], 0.18, undefined, 'fuzz');
    for (const s of [1, -1]) put(p.head, TOR(0.1), paint('#5b5260', 'metal'), [s * 0.135, 0.405, 0.355], 0.1);
    put(p.top, DRAPE('shawl', [[0.2, 1.38], [0.38, 1.24], [0.46, 1.02], [0.5, 0.88]], 12, 0.06), paint('#4d8f8a', 'cloth'), [0, 0, 0], [1.05, 0.8, 1.0]);
    const st = new THREE.Group();
    cyl(st, '#8a6238', [0, 0.0, 0], [0.024, 1.0, 0.024], undefined, 'wood');
    put(st, TOR(0.2, Math.PI), paint('#8a6238', 'wood'), [0.07, 0.5, 0], [0.07, 0.07, 0.12]);
    p.off = { o: st, kind: 'stick' };
    return p;
  },
  mage: () => { // her, the way she'd have dressed for it
    const p = person({ cloth: '#4b3f8f', trim: '#f0cf6a', gown: true, wide: 0.92, skin: '#e2ab86', sleeve: 'wide', belt: '#f0cf6a' });
    p.face = face(p.head, { skin: '#e2ab86', brow: '#2e1d18', lash: true, cheeks: '#e07a70' });
    hairLong(p.head);
    put(p.head, LATHE('witch', [[0.66, 0.6], [0.6, 0.635], [0.4, 0.655], [0.36, 0.72], [0.25, 1.0], [0.13, 1.3], [0.03, 1.5], [0, 1.51]], 30), paint('#4b3f8f', 'cloth'), [0, 0, -0.02], 1, [-0.1, 0, -0.06]);
    put(p.head, TOR(0.12), paint('#f0cf6a', 'cloth'), [0.0, 0.7, -0.05], [0.375, 0.375, 0.4], [Math.PI / 2 - 0.1, 0.06, 0]);
    const star = geo('star', () => { const q = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1; const a = i * 0.6283; if (i) q.lineTo(Math.sin(a) * r, Math.cos(a) * r); else q.moveTo(0, r); } q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.2, bevelEnabled: false }); });
    for (const [x, y, z, s] of [[-0.24, 0.42, 0.44, 0.035], [0.2, 0.56, 0.42, 0.028], [0.02, 0.28, 0.49, 0.032], [-0.1, 0.66, 0.38, 0.022]] as [number, number, number, number][]) put(p.top, star, paint('#f0cf6a', 'metal'), [x, y, z], s, [-0.12, x * 1.4, 0.3]);
    const st = new THREE.Group();
    put(st, TUBE('staff', [[0, -0.85, 0], [0.02, -0.2, 0], [-0.02, 0.5, 0], [0.06, 0.86, 0], [-0.04, 1.0, 0]], 0.028, 28), paint('#8a6238', 'wood'));
    put(st, SPH(), new THREE.MeshStandardMaterial({ color: '#8fe3d8', emissive: '#4fd8c8', emissiveIntensity: 0.8, roughness: 0.1 }), [0.02, 1.08, 0], 0.1);
    put(st, SPH(), glow('#8fe3d8', 0.18), [0.02, 1.08, 0], 0.2);
    p.weapon = { o: st, kind: 'spear' };
    return p;
  },
  lady: () => { // her, in armour that actually fits
    const p = person({ cloth: '#8f4a63', trim: '#f0cf6a', legs: '#5a5f6b', boots: '#8b919c', wide: 0.94, skin: '#e2ab86', sleeve: 'steel', glove: '#a7adb8', belt: null });
    p.face = face(p.head, { skin: '#e2ab86', brow: '#2e1d18', lash: true, cheeks: '#e07a70' });
    hairLong(p.head);
    put(p.head, TOR(0.07), paint('#cdd3dc', 'metal', 0.22), [0, 0.6, 0], [0.4, 0.39, 0.6], [Math.PI / 2 - 0.18, 0, 0]);
    sph(p.head, '#b5343b', [0, 0.53, 0.385], [0.035, 0.045, 0.02], undefined, 'glaze');
    plates(p, '#c0c6d0');
    p.weapon = { o: swordProp(1.1), kind: 'sword' };
    return p;
  },
  /** two guests who always get the good table: her, with the hair */
  curls: () => her(),
  hoodie: () => him(),

  troll: () => {
    const p = person({ cloth: '#6d5a40', trim: '#4a3a28', legs: '#93a878', boots: '#6d7f5c', skin: '#93a878', tall: 1.2, wide: 1.45, belly: 0.25, headScale: 1.3 });
    p.face = face(p.head, { skin: '#93a878', brow: '#3d4a30', iris: '#b8862f', nose: 2.1, cheeks: '#6f8a4c', ears: false });
    for (const s of [1, -1]) {
      put(p.head, SPH(), paint('#93a878', 'skin'), [s * 0.46, 0.42, -0.03], [0.17, 0.09, 0.05], [0, 0, s * 0.45]);
      cone(p.head, '#fbf3e0', [s * 0.09, 0.255, 0.33], [0.024, 0.1, 0.024], undefined, 'glaze');
      put(p.head, SPH(), paint('#7f9566', 'skin'), [s * 0.2, 0.68, 0.12], [0.05, 0.035, 0.04]);
    }
    for (let k = 0; k < 7; k++) sph(p.head, '#4a5a34', [(k - 3) * 0.075, 0.74, -0.05 + 0.03 * (k % 2)], [0.05, 0.13, 0.05], [0, 0, (3 - k) * 0.16], 'fuzz');
    return p;
  },
  moth: () => butler(false),
  warlock: () => butler(true),
};

/** Poopy Butt-ler: a moth in a tailcoat. Spotless service. Also a warlock, but it would be rude to mention it. */
function butler(dark: boolean): Made {
  const p = person({ cloth: dark ? '#1b1728' : '#2b2c34', trim: dark ? '#7dff93' : '#f4efe6', legs: dark ? '#1b1728' : '#3a3b44', boots: '#17151b', wide: 0.8, tall: 1.04, glove: '#fbfaf6', skin: dark ? '#7d7893' : '#d6cdc2', belt: null });
  const fur = dark ? '#8a84a0' : '#efe8de';
  const h = p.head;
  put(h, SPH(), paint(dark ? '#7d7893' : '#d6cdc2', 'fuzz'), [0, 0.36, 0], [0.35, 0.37, 0.33]);
  for (let k = 0; k < 14; k++) sph(h, fur, [Math.sin(k * 0.449) * 0.24, 0.02 + 0.03 * (k % 2), Math.cos(k * 0.449) * 0.21], [0.1, 0.13, 0.1], [0.2, 0, 0], 'fuzz');
  const lids: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const e = group(h, [s * 0.155, 0.41, 0.235], [0, s * 0.35, 0]);
    if (dark) { put(e, SPH(), glow('#8dff9a'), [0, 0, 0], [0.105, 0.11, 0.09]); put(e, SPH(), glow('#8dff9a', 0.22), [0, 0, 0.02], 0.17); }
    else {
      put(e, SPH(), paint('#1f1a26', 'glaze', 0.06), [0, 0, 0], [0.115, 0.13, 0.1]);
      put(e, SPH(), glow('#ffffff'), [-0.035, 0.05, 0.085], [0.022, 0.026, 0.01]);
      put(e, SPH(), glow('#c9c4ff', 0.7), [0.03, -0.04, 0.09], [0.012, 0.014, 0.006]);
    }
    const l = group(e);
    put(l, HALF(), paint(dark ? '#6d6880' : '#c4b9ac', 'fuzz'), [0, 0, 0], [0.122, 0.137, 0.108]);
    lids.push(l);
    // feathered antennae
    const an = group(h, [s * 0.1, 0.68, 0.06], [0.15, 0, -s * 0.5]);
    put(an, TUBE('anten', [[0, 0, 0], [0.02, 0.2, 0], [0.09, 0.38, 0], [0.2, 0.47, 0]], 0.012), paint(fur, 'fuzz'), [0, 0, 0], [s, 1, 1]);
    for (let k = 0; k < 9; k++) for (const q of [1, -1]) cyl(an, fur, [s * (0.01 + 0.0028 * k * k) + q * 0.035, 0.09 + k * 0.042, 0], [0.006, 0.085 - k * 0.004, 0.006], [0, 0, q * 1.1 - s * 0.05 * k], 'fuzz');
    // folded wings instead of coat-tails
    const wing = geo('mothwing2', () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.bezierCurveTo(0.3, 0.12, 0.62, -0.1, 0.6, -0.5); q.bezierCurveTo(0.58, -0.78, 0.42, -0.98, 0.26, -1.16); q.bezierCurveTo(0.12, -1.02, 0.04, -0.6, 0, 0); return new THREE.ExtrudeGeometry(q, { depth: 0.012, bevelEnabled: false, curveSegments: 16 }); });
    const wg = group(p.top, [s * 0.03, 1.28, -0.35], [0.06, s * -0.28, 0]);
    put(wg, wing, paint(dark ? '#3b3557' : '#a8998a', 'fuzz'), [0, 0, 0], [s, 1, 1]);
    for (const [x, y, r, c] of [[0.34, -0.45, 0.12, dark ? '#8dff9a' : '#5f5348'], [0.34, -0.45, 0.065, dark ? '#1b1728' : '#efe3cf'], [0.27, -0.88, 0.07, dark ? '#6a629a' : '#7d6d5e']] as [number, number, number, string][]) put(wg, SPH(), paint(c, 'fuzz'), [s * x, y, -0.004 - 0.004 * (r < 0.1 ? 1 : 0)], [r, r * 1.15, 0.012]);
  }
  put(h, TUBE('mm', [[-0.05, 0.205, 0.315], [0, 0.198, 0.325], [0.05, 0.21, 0.313]], 0.011), paint('#5a4450', 'plain'));
  if (!dark) {
    put(p.top, DRAPE('shirt', [[0.24, 1.33], [0.36, 1.12], [0.375, 0.9], [0.385, 0.76]], 3, 0.02, -0.36, 0.72), paint('#fbf8f0', 'cloth'), [0, 0, 0.012], [0.82, 1.04, 0.86]);
    for (const y of [1.08, 0.96, 0.84]) sph(p.top, '#cf9f4b', [0, y * 1.04, 0.325 - (y - 0.84) * 0.03], 0.017, undefined, 'metal');
    for (const s of [1, -1]) cone(p.top, '#a8323c', [s * 0.07, 1.32, 0.255], [0.06, 0.13, 0.035], [0, 0, s * Math.PI / 2], 'cloth');
    sph(p.top, '#8c2733', [0, 1.32, 0.268], [0.03, 0.035, 0.025], undefined, 'cloth');
    const tray = new THREE.Group();
    cyl(tray, '#d5dae2', [0, 0, 0], [0.26, 0.014, 0.26], undefined, 'metal', 0.16);
    put(tray, TOR(0.05), paint('#d5dae2', 'metal', 0.16), [0, 0.012, 0], [0.26, 0.26, 0.3], [Math.PI / 2, 0, 0]);
    put(tray, HALF(), paint('#e4e8ee', 'metal', 0.12), [0, 0.012, 0], [0.18, 0.15, 0.18]);
    sph(tray, '#cf9f4b', [0, 0.18, 0], 0.024, undefined, 'metal');
    p.off = { o: tray, kind: 'plate' };
  } else {
    const ring = glow('#8dff9a');
    put(p.g, TOR(0.02), ring, [0, 0.03, 0], [0.95, 0.95, 1], [Math.PI / 2, 0, 0]);
    put(p.g, TOR(0.02), ring, [0, 0.03, 0], [0.72, 0.72, 1], [Math.PI / 2, 0, 0]);
    put(p.g, geo('hex', () => new THREE.TorusGeometry(1, 0.025, 4, 3)), ring, [0, 0.03, 0], [0.92, 0.92, 1], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 7; k++) put(p.g, SPH(), glow('#8dff9a', 0.7), [Math.sin(k * 0.9) * 0.8, 0.4 + k * 0.24, Math.cos(k * 0.9) * 0.6], 0.03).name = 'mote';
  }
  p.h = 2.5;
  let base = 0.2;
  p.face = {
    set: (m) => { base = m === 'sleep' ? 1 : m === 'scared' ? 0 : m === 'smug' || m === 'calm' ? 0.32 : 0.2; lids.forEach((l) => (l.rotation.x = -1.3 + base * 1.45)); },
    blink: (k) => lids.forEach((l) => (l.rotation.x = -1.3 + Math.max(base, k) * 1.45)),
  };
  p.face.set('calm');
  return p;
}
