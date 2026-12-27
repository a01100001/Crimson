import * as THREE from 'three';
import { ANIMALS } from './animals';
import { CYL, RBOX, SPH, disposePaint, glow, paint, put } from './paint';
import { GUESTS, STRAYS } from './guests';
import { PEOPLE, type Arm, type Face, type Mood } from './people';

// The cast of his memories and what they can do. People reach for things the
// way he does: an act names the spot a hand should be at.

import { hair } from './props-hair';
import { forgotten } from './props-spring';
export { makeProp, PROP_NAMES, isProp } from './props';
export { makeSet, SET_NAMES, type SetInfo } from './sets';
export const disposeWorld = disposePaint;

export const ACTS = ['idle', 'walk', 'run', 'fall', 'jump', 'shake', 'sleep', 'cheer', 'bow', 'spin', 'fly', 'hide', 'cry', 'laugh', 'push', 'dizzy', 'point', 'sit', 'eat', 'sneak', 'charge', 'brag', 'read', 'knit', 'guard', 'wave', 'shout', 'shrug', 'hug', 'startle', 'listen', 'swing', 'offer', 'dance', 'peek', 'think', 'talk', 'phone', 'taste', 'nibble', 'hush', 'nap'] as const;
export type Act = (typeof ACTS)[number];

export interface Actor {
  g: THREE.Group;
  body: THREE.Group;
  top: THREE.Group;
  arms: Arm[];
  legs: THREE.Group[];
  wings: THREE.Group[];
  head?: THREE.Group;
  tail?: THREE.Group;
  face?: Face;
  weapon?: { o: THREE.Object3D; kind: 'sword' | 'spear' };
  off?: { o: THREE.Object3D; kind: 'shield' | 'plate' | 'stick' };
  person: boolean;
  tall: number;
  wide: number;
  gown: boolean;
  belly: number;
  act: Act;
  mood?: Mood;
  phase: number;
  h: number;
  held?: THREE.Object3D;
  heldFor?: Act;
  /** somebody who isn't built like anybody else */
  move?: (act: string, t: number, p: number) => void;
  /** keeps feet on the ground when this is false */
  flying?: boolean;
  /** grey, and very still; `now` until he has been put the way he was */
  grey?: 'now' | 'done';
}
export const CAST_NAMES = [...Object.keys(PEOPLE), ...Object.keys(GUESTS), ...Object.keys(ANIMALS), ...Object.keys(STRAYS)];

export const isCast = (k: string) => CAST_NAMES.includes(k.replace(/^dusty=/, ''));
export function makeActor(kind: string, i = 0): Actor {
  if (kind.startsWith('dusty=')) return { ...makeActor(kind.slice(6), i), grey: 'now' };
  const P = PEOPLE[kind] ?? GUESTS[kind];
  if (P) {
    const r = P(i);
    if (r.weapon) r.top.add(r.weapon.o);
    if (r.off) r.top.add(r.off.o);
    return { g: r.g, body: r.body, top: r.top, arms: r.arms, legs: r.legs, wings: [], head: r.head, face: r.face, weapon: r.weapon, off: r.off, person: true, tall: r.tall, wide: r.wide, gown: r.gown, belly: r.belly, act: 'idle', phase: i * 1.7 + kind.length, h: r.h };
  }
  const A = ANIMALS[kind] ?? STRAYS[kind];
  if (!A) throw new Error(`unknown actor ${kind}`);
  const r = A(i);
  return { g: r.g, body: r.body, top: r.body, arms: [], legs: r.legs, wings: r.wings, head: r.head, tail: r.tail, move: r.move, face: r.face, person: false, tall: 1, wide: 1, gown: false, belly: 1, act: 'idle', phase: i * 1.7 + kind.length, h: r.h };
}

const MOODS: Partial<Record<Act, Mood>> = {
  run: 'scared', fall: 'scared', shake: 'scared', startle: 'scared', hide: 'scared', sleep: 'sleep', cheer: 'happy', dance: 'happy', jump: 'happy', laugh: 'laugh', cry: 'cry', push: 'cross', point: 'shout', charge: 'shout', shout: 'shout',
  guard: 'cross', swing: 'cross', brag: 'smug', shrug: 'smug', dizzy: 'sad', bow: 'calm', wave: 'happy', eat: 'happy', hug: 'tender', offer: 'calm', read: 'smug', knit: 'calm', sneak: 'smug', listen: 'calm', think: 'smug', talk: 'calm', phone: 'happy', taste: 'smug', nibble: 'smug', hush: 'scared', nap: 'sleep',
};

/** what somebody needs in their hands to read, knit or eat */
function handy(act: Act): THREE.Object3D | null {
  const g = new THREE.Group();
  if (act === 'read') {
    for (const k of [1, -1]) {
      const h = new THREE.Group();
      h.rotation.y = -k * 0.24;
      g.add(h);
      put(h, RBOX(0.3, 0.4, 0.03, 0.012), paint('#7a2f3a', 'cloth'), [k * 0.15, 0, -0.02]);
      put(h, RBOX(0.27, 0.36, 0.04, 0.01), paint('#f7efdc'), [k * 0.14, 0, 0.008]);
      for (let i = 0; i < 7; i++) put(h, RBOX(0.19, 0.01, 0.004, 0.002), paint('#8a7a68'), [k * 0.14, 0.13 - i * 0.04, 0.031]);
    }
    g.rotation.set(-2.2, 0, 0);
    g.rotation.order = 'YXZ';
    g.rotation.set(0.75, Math.PI, 0);
  } else if (act === 'knit') {
    for (const k of [1, -1]) { put(g, CYL(), paint('#d9b98a', 'wood'), [k * 0.05, 0.1, 0.02], [0.011, 0.46, 0.011], [0.2, 0, k * 0.8]); put(g, SPH(), paint('#c8553d', 'glaze'), [k * -0.12, -0.06, 0.02], 0.026); }
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) put(g, SPH(), paint(r % 4 < 2 ? '#4d8f8a' : '#f0d9a8', 'cloth'), [-0.08 + c * 0.032, 0.02 - r * 0.036, 0.05 + 0.02 * Math.sin(r * 0.7)], [0.013, 0.022, 0.012], [0, 0, c % 2 ? 0.5 : -0.5]);
  } else if (act === 'eat') {
    put(g, RBOX(0.2, 0.15, 0.09, 0.04), paint('#f3dcb4', 'skin'), [0, 0.02, 0]);
    put(g, RBOX(0.205, 0.03, 0.095, 0.014), paint('#e88aa2', 'cloth'), [0, 0.025, 0]);
    put(g, SPH(), paint('#c9333b', 'glaze'), [0, 0.115, 0], 0.036);
  } else if (act === 'taste') {
    put(g, CYL(), paint('#cfd5dd', 'metal', 0.2), [0, 0.02, 0], [0.014, 0.26, 0.014], [0, 0, 0.5]);
    put(g, SPH(), paint('#cfd5dd', 'metal', 0.2), [-0.09, 0.15, 0], [0.065, 0.03, 0.05]);
    put(g, SPH(), paint('#1c1f4d', 'glaze', 0.08), [-0.09, 0.175, 0], [0.05, 0.035, 0.04]);
  } else if (act === 'nibble') {
    hair(g, [0, 0.05, 0.02], 0.3, [0, 0, 0.5]);
  } else if (act === 'phone') {
    put(g, RBOX(0.13, 0.25, 0.03, 0.02), paint('#1f2230', 'plain', 0.3), [0, 0, 0]);
    put(g, RBOX(0.105, 0.215, 0.01, 0.008), glow('#bfe6ff'), [0, 0, -0.016]);
    for (let i = 0; i < 2; i++) put(g, SPH(), paint('#4d5468', 'metal'), [0.035, 0.085 - i * 0.045, 0.016], 0.013);
    g.rotation.set(0.1, 1.25, 0.12);
  } else return null;
  return g;
}

const s = Math.sin;
const S = new THREE.Vector3();
const T = new THREE.Vector3();
const E = new THREE.Vector3();
const D = new THREE.Vector3();
const POLE = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const Q = new THREE.Quaternion();
/** bend one arm so its hand is at (x, y, z); x counts outward from the middle */
function reach(a: Arm, x: number, y: number, z: number, out = 1, back = -0.35) {
  S.set(...a.S);
  T.set(x * a.side, y, z);
  D.subVectors(T, S);
  const L = a.a + a.b;
  const d = Math.min(L - 0.004, Math.max(0.12, D.length()));
  D.normalize();
  T.copy(S).addScaledVector(D, d);
  const u = (a.a * a.a - a.b * a.b + d * d) / (2 * d);
  const v = Math.sqrt(Math.max(0, a.a * a.a - u * u));
  POLE.set(a.side * out, -0.6, back);
  POLE.addScaledVector(D, -POLE.dot(D)).normalize();
  E.copy(S).addScaledVector(D, u).addScaledVector(POLE, v);
  a.up.quaternion.setFromUnitVectors(DOWN, D.subVectors(E, S).normalize());
  Q.copy(a.up.quaternion).invert();
  D.subVectors(T, E).normalize().applyQuaternion(Q);
  a.lo.quaternion.setFromUnitVectors(DOWN, D);
}
const hand = (a: Actor, i: number, out: THREE.Vector3) => {
  const m = a.arms[i];
  out.set(0, -m.b + 0.0, 0).applyQuaternion(m.lo.quaternion);
  out.y -= m.a;
  return out.applyQuaternion(m.up.quaternion).add(S.set(...m.S));
};
const Y = new THREE.Vector3(0, 1, 0);
const W = new THREE.Vector3();

export function moveActor(a: Actor, t: number) {
  if (a.grey === 'done') return;
  if (a.grey) {
    a.grey = undefined;
    moveActor(a, 0.9);
    a.grey = 'done';
    forgotten(a.g);
    return;
  }
  const { body: b, top, phase: p, act } = a;
  b.position.set(0, 0, 0);
  b.rotation.set(0, 0, 0);
  b.scale.set(1, 1, 1);
  if (a.person) { top.rotation.set(0, 0, 0); top.position.set(0, 0, 0); }
  a.head?.rotation.set(0, 0, 0);
  a.face?.set(a.mood ?? MOODS[act] ?? 'calm');
  const blink = (t + p * 1.3) % 3.7;
  if (act !== 'sleep' && act !== 'nap' && blink < 0.16) a.face?.blink(s((blink / 0.16) * Math.PI));
  const breath = s(t * 2 + p);
  const stride = (f: number, big: number) => a.legs.forEach((l, i) => (l.rotation.x = big * s(t * f + p + ((a.legs.length === 4 ? (i === 0 || i === 3) : i === 0) ? 0 : Math.PI))));
  a.legs.forEach((l) => l.rotation.set(0, 0, 0));
  if (a.tail) a.tail.rotation.set(0, 0.25 * s(t * 2.2 + p), 0);
  a.wings.forEach((q, i) => q.rotation.set(0, a.h < 0.8 && a.legs.length === 0 ? 0 : q.rotation.y, 0 * i));
  const flap = (f: number, big: number, up = 0.5) => a.wings.forEach((q, i) => (q.rotation.z = (i ? -1 : 1) * (up + big * s(t * f + p))));

  if (a.move) a.move(act, t, p);
  else if (a.person) people(a, t, breath, stride);
  else beasts(a, t, breath, stride, flap);

}

function people(a: Actor, t: number, breath: number, stride: (f: number, big: number) => void) {
  const { body: b, top, act, phase: p, tall: k, wide: w } = a;
  const [L, R] = a.arms;
  const H = a.head!;
  const both = (x: number, y: number, z: number, out?: number, back?: number) => { reach(L, x, y * k, z, out, back); reach(R, x, y * k, z, out, back); };
  const belly = 0.46 * w * a.belly + 0.04;
  let blade: [number, number, number] | null = [0.16, 1, 0.12]; // direction of whatever is in the weapon hand (his right, -x)
  let armed = !!a.weapon;
  const hold = () => reach(R, 0.52 * w + 0.12, 0.92 * k, 0.32);
  top.scale.y = 1 + 0.006 * breath;
  // resting: hands at the sides, clear of the skirts
  reach(L, 0.55 * w + 0.06, 0.68 * k, 0.12);
  if (armed) hold();
  else reach(R, 0.55 * w + 0.06, 0.68 * k, 0.12);
  switch (act) {
    case 'idle': case 'listen': H.rotation.set(0.02 * breath, 0.12 * s(t * 0.7 + p), act === 'listen' ? 0.16 : 0.03 * s(t * 0.9 + p)); top.rotation.z = 0.012 * s(t * 1.2 + p); break;
    case 'talk': { H.rotation.set(0.05 * s(t * 5 + p), 0.1 * s(t * 1.3), 0.05 * s(t * 2.1)); reach(L, 0.42, (1.0 + 0.1 * s(t * 3.1)) * k, belly + 0.12); a.face?.set(s(t * 9) > 0 ? 'happy' : 'calm'); break; }
    case 'phone': { reach(L, 0.47, 1.47 * k, 0.33, 1.4, 0.1); H.rotation.set(0.05 + 0.03 * s(t * 1.1 + p), 0.1 * s(t * 0.6 + p), -0.14); a.face?.set(s(t * 0.9 + p) > 0.2 ? 'laugh' : 'happy'); break; }
    case 'hush': { both(0.05, 1.5, 0.45); armed = false; H.rotation.set(0.04, 0.16 * s(t * 5), 0); break; } // both hands over the mouth
    case 'nap': { reach(R, 0.95, 1.2 * k, 0.42); reach(L, -0.5, 1.0 * k, belly + 0.16, 0.5); armed = false; H.rotation.set(0.1 + 0.015 * breath, -0.12, 0.3); break; } // asleep on one's feet, one arm round a neighbour
    case 'think': { reach(L, 0.09, 1.34 * k, belly + 0.02); H.rotation.set(-0.08, 0.15, 0.1); break; }
    case 'walk': { stride(6.5, 0.5); b.position.y = 0.03 * Math.abs(s(t * 6.5 + p)); top.rotation.set(0.04, 0.08 * s(t * 6.5 + p), 0.03 * s(t * 6.5 + p)); reach(L, 0.55 * w + 0.06, 0.74 * k, 0.12 - 0.24 * s(t * 6.5 + p)); if (!armed) reach(R, 0.55 * w + 0.06, 0.74 * k, 0.12 + 0.24 * s(t * 6.5 + p)); break; }
    case 'sneak': { stride(3, 0.32); top.rotation.x = 0.2; both(0.24, 1.08, 0.55); armed = false; H.rotation.set(-0.12, 0.3 * s(t * 1.4), 0); break; }
    case 'run': case 'charge': {
      const c = act === 'charge';
      stride(12, 0.85); b.position.y = 0.09 * Math.abs(s(t * 12 + p)); top.rotation.set(0.2, 0.1 * s(t * 12 + p), 0); H.rotation.x = -0.14;
      if (c && a.weapon) { reach(R, 0.62 * w + 0.12, 1.42 * k, 0.32); blade = a.weapon.kind === 'spear' ? [0.0, 0.28, 1] : [0.1, 1, 0.5]; reach(L, 0.42, 1.0 * k, belly + 0.12); }
      else { reach(L, 0.7, (1.62 + 0.12 * s(t * 14)) * k, 0.2); if (!armed) reach(R, 0.7, (1.62 - 0.12 * s(t * 14)) * k, 0.2); else blade = [0.35, 1, -0.5]; }
      break;
    }
    case 'fall': { b.rotation.set(-1.42, 0, 0.12 * s(p)); b.position.set(0, 0.36, 0.5); a.legs.forEach((l, i) => (l.rotation.x = -0.7 + 0.3 * s(t * 8 + i * 2))); reach(L, 0.85, 1.35 * k, 0.25 + 0.1 * s(t * 8)); if (!armed) reach(R, 0.85, 1.35 * k, 0.25 - 0.1 * s(t * 8)); else { reach(R, 0.9, 1.0 * k, 0.12); blade = [1, 0.1, 0.05]; } break; }
    case 'jump': case 'cheer': case 'dance': {
      const h = Math.abs(s(t * (act === 'jump' ? 4.5 : 6) + p));
      b.position.y = (act === 'jump' ? 0.4 : 0.09) * h;
      reach(L, 0.7 * w, (1.86 + 0.08 * h) * k, 0.18); if (armed) { reach(R, 0.72 * w, (1.8 + 0.08 * h) * k, 0.2); blade = [0.18, 1, 0]; } else reach(R, 0.7 * w, (1.86 + 0.08 * h) * k, 0.18);
      H.rotation.set(-0.1, 0, 0.1 * s(t * 5 + p));
      if (act === 'dance') { top.rotation.z = 0.12 * s(t * 6 + p); a.legs.forEach((l, i) => (l.rotation.x = -0.5 * Math.max(0, s(t * 6 + p + i * Math.PI)))); reach(L, 0.72, (1.3 + 0.3 * s(t * 6 + p)) * k, 0.3); if (!armed) reach(R, 0.72, (1.3 - 0.3 * s(t * 6 + p)) * k, 0.3); }
      break;
    }
    case 'shake': { b.position.x = 0.018 * s(t * 38 + p); both(0.09, 1.02, belly + 0.14); armed = false; top.rotation.x = 0.06; a.legs.forEach((l, i) => (l.rotation.z = (i ? -1 : 1) * -0.1)); break; }
    case 'startle': { b.position.y = 0.05; top.rotation.x = -0.1; reach(L, 0.74, 1.52 * k, 0.3); if (!armed) reach(R, 0.74, 1.52 * k, 0.3); else blade = [0.7, 1, 0]; break; }
    case 'sleep': { b.rotation.set(-1.5, 0, 0); b.position.set(0, 0.42 * Math.max(1, w * 0.95), 0.9 * k); reach(L, 0.1, 0.92 * k, belly + 0.05); reach(R, 0.12, 0.8 * k, belly + 0.05); armed = false; top.scale.z = 1 + 0.03 * s(t * 1.3 + p); break; }
    case 'bow': { top.rotation.x = 0.55 + 0.04 * s(t * 1.6); top.position.set(0, 0.02, -0.28 * Math.sin(0.55)); reach(L, 0.02, 0.98 * k, belly + 0.06); if (!armed) reach(R, 0.72, 0.95 * k, -0.25); else { reach(R, 0.72, 0.95 * k, -0.2); blade = [0.5, -0.5, -0.6]; } H.rotation.x = -0.12; break; }
    case 'spin': { b.rotation.y = t * 5 + p; both(0.92, 1.24, 0.05); break; }
    case 'fly': { b.position.y = 1.2 + 0.1 * s(t * 3 + p); b.rotation.x = 0.22; both(0.95, 1.4 + 0.12 * s(t * 9), 0.0); a.legs.forEach((l, i) => (l.rotation.x = 0.4 + 0.12 * s(t * 6 + i))); break; }
    case 'hide': { b.scale.y = 0.72; top.rotation.x = 0.16; both(0.2, 1.62, 0.5); armed = false; H.rotation.x = 0.1; b.position.x = 0.01 * s(t * 26); break; }
    case 'cry': { top.rotation.x = 0.12 + 0.04 * s(t * 6); reach(L, 0.2, 1.62 * k, 0.5); if (!armed) reach(R, 0.2, 1.62 * k, 0.5); H.rotation.x = 0.14; break; }
    case 'laugh': { const h = Math.abs(s(t * 10 + p)); top.rotation.x = -0.12 + 0.05 * h; b.position.y = 0.03 * h; H.rotation.x = -0.16; reach(L, 0.08, 0.92 * k, belly + 0.08); if (!armed) reach(R, 0.16, 0.82 * k, belly + 0.08); break; }
    case 'push': { top.rotation.x = 0.26 + 0.03 * s(t * 5 + p); both(0.26, 1.02 + 0.02 * s(t * 5), 0.78); armed = false; stride(5, 0.32); break; }
    case 'dizzy': { b.rotation.z = 0.13 * s(t * 3 + p); b.rotation.x = 0.08 * Math.cos(t * 3 + p); both(0.72, 1.1, 0.25); H.rotation.z = 0.25 * s(t * 3 + p + 1); if (armed) blade = [0.9, 0.3, 0.2]; break; }
    case 'point': { reach(L, 0.22, 1.3 * k + 0.02 * s(t * 4), 0.95, 0.6); top.rotation.set(0.05, -0.12, 0); break; }
    case 'shout': { reach(L, 0.26, 1.52 * k, 0.55); H.rotation.x = -0.1; top.rotation.x = 0.06; break; }
    case 'sit': { b.position.y = a.gown ? -0.3 * k : -0.42 * k; a.legs.forEach((l, i) => l.rotation.set(-1.42, (i ? -1 : 1) * 0.16, 0)); reach(L, 0.3, 0.66 * k, belly + 0.1); if (!armed) reach(R, 0.3, 0.66 * k, belly + 0.1); H.rotation.y = 0.12 * s(t * 0.7 + p); break; }
    case 'eat': case 'taste': case 'nibble': { const h = Math.max(0, s(t * 3.4 + p)); reach(L, 0.13, (1.02 + 0.46 * h) * k, belly + 0.12); reach(R, 0.18, 0.98 * k, belly + 0.12); armed = false; H.rotation.x = 0.1; a.face?.set(h > 0.7 && act !== 'taste' ? 'happy' : 'smug'); break; }
    case 'read': { both(0.2, 1.04, belly + 0.14); armed = false; H.rotation.set(0.2, 0.08 * s(t), 0); break; }
    case 'knit': { reach(L, 0.12, (1.0 + 0.02 * s(t * 8)) * k, belly + 0.12); reach(R, 0.12, (1.0 - 0.02 * s(t * 8)) * k, belly + 0.12); armed = false; H.rotation.x = 0.16; break; }
    case 'guard': { reach(L, 0.3, 1.05 * k, belly + 0.16); if (!armed) reach(R, 0.3, 1.16 * k, belly + 0.14); else { reach(R, 0.46 * w + 0.1, 1.04 * k, 0.48); blade = a.weapon!.kind === 'spear' ? [0.05, 1, 0.02] : [0.05, 1, 0.55]; } a.legs.forEach((l, i) => (l.rotation.x = i ? 0.2 : -0.2)); break; }
    case 'swing': { const f = 0.5 + 0.5 * s(t * 5 + p); reach(R, 0.6 - 0.4 * f, 1.2 * k, 0.45 + 0.3 * f); reach(L, 0.35, 1.0 * k, belly + 0.2); blade = [0.9 - 1.9 * f, 0.55, 0.7]; top.rotation.y = -0.3 + 0.6 * f; a.legs.forEach((l, i) => (l.rotation.x = i ? 0.25 : -0.25)); break; }
    case 'brag': { reach(L, 0.46 * w + 0.02, 0.86 * k, 0.05, 1.6, 0.2); if (!armed) reach(R, 0.46 * w + 0.02, 0.86 * k, 0.05, 1.6, 0.2); else { reach(R, 0.7 * w, 1.62 * k, 0.24); blade = [0.12, 1, 0]; } H.rotation.set(-0.14, 0.12, 0.04); top.rotation.x = -0.06; break; }
    case 'shrug': { both(0.78, 1.16, 0.32, 0.5, -0.1); if (armed) blade = [0.5, 1, 0.1]; H.rotation.z = 0.16; break; }
    case 'wave': { reach(L, 0.72 + 0.1 * s(t * 9), 1.82 * k, 0.24); H.rotation.z = -0.08; break; }
    case 'hug': { both(0.14, 1.12, belly + 0.3); armed = false; H.rotation.z = 0.12; top.rotation.x = 0.06; break; }
    case 'offer': { both(0.2, 1.04, belly + 0.26); armed = false; top.rotation.x = 0.06; break; }
    case 'peek': { top.rotation.set(0.1, 0, 0.16); reach(L, 0.42, 1.34 * k, 0.5); H.rotation.z = 0.1; break; }
  }
  // whatever they carry goes where the hand went, or is put away
  if (a.weapon) {
    const o = a.weapon.o;
    if (armed && blade) {
      hand(a, 1, W);
      o.position.copy(W);
      o.quaternion.setFromUnitVectors(Y, D.set(-blade[0], blade[1], blade[2]).normalize());
    } else {
      // on the back
      o.position.set(0.3 * w, 1.35 * k, -0.42 * w - 0.1);
      o.quaternion.setFromUnitVectors(Y, D.set(-0.5, -1, 0).normalize());
      if (a.weapon.kind === 'spear') { o.position.set(-0.34 * w, 0.72 * k, -0.42 * w - 0.08); o.quaternion.setFromUnitVectors(Y, D.set(0.12, 1, 0).normalize()); }
    }
  }
  if (a.heldFor !== act) {
    a.held?.removeFromParent();
    a.held = handy(act) ?? undefined;
    a.heldFor = act;
    if (a.held) top.add(a.held);
  }
  if (a.held) {
    hand(a, 0, W);
    const y = W.y;
    const z = W.z;
    if (act === 'phone') a.held.position.copy(W).add(S.set(0.0, 0.1, 0.03));
    else if (act === 'eat' || act === 'taste' || act === 'nibble') a.held.position.copy(W).add(S.set(-0.05, 0.06, 0.08));
    else { hand(a, 1, W); a.held.position.set(0, (y + W.y) / 2 + (act === 'read' ? 0.08 : 0.04), (z + W.z) / 2 + 0.1); }
    if (a.off) a.off.o.visible = false;
  }
  if (a.off) {
    hand(a, 0, W);
    const o = a.off.o;
    if (a.off.kind === 'plate') {
      const flat = ['idle', 'walk', 'listen', 'talk', 'offer', 'brag', 'bow'].includes(act);
      const lute = a.legs.length === 2 && !flat;
      if (!lute && act !== 'bow') { if (act !== 'offer') reach(L, 0.42 * w + 0.06, 1.04 * k, belly + 0.16); hand(a, 0, W); }
      o.visible = !['fall', 'sleep', 'cheer', 'jump', 'run', 'cry', 'hide', 'shake', 'startle', 'push', 'dance', 'fly', 'hug', 'wave', 'laugh'].includes(act);
      o.position.set(W.x, W.y + 0.06, W.z + 0.06);
      o.rotation.set(0, 0, 0);
    } else if (a.off.kind === 'stick') {
      const up = ['idle', 'walk', 'listen', 'talk', 'guard', 'sit'].includes(act);
      if (up) { reach(L, 0.52 * w + 0.12, 0.92 * k, 0.34); hand(a, 0, W); }
      o.position.set(W.x, W.y - (up ? 0.44 * k : 0), W.z);
      o.rotation.set(up ? 0 : 1.0, 0, 0);
    }
  }
}

function beasts(a: Actor, t: number, breath: number, stride: (f: number, big: number) => void, flap: (f: number, big: number, up?: number) => void) {
  const { body: b, act, phase: p } = a;
  const H = a.head;
  const small = a.h < 0.8;
  b.scale.y = 1 + 0.012 * breath;
  flap(0, 0, 0);
  if (H) H.rotation.set(0.03 * breath, 0.14 * s(t * 0.8 + p), 0.04 * s(t * 1.1 + p));
  const floaty = a.legs.length === 0 && a.wings.length === 2; // butterflies and ghosts
  if (floaty) { b.position.y = (a.h < 1 ? 1.25 : 0.12) + 0.07 * s(t * 2.4 + p); flap(a.h < 1 ? 13 : 2, a.h < 1 ? 0.55 : 0.15, 0); }
  switch (act) {
    case 'walk': case 'sneak': stride(act === 'walk' ? 7 : 3.4, 0.45); b.position.y += 0.025 * Math.abs(s(t * 7 + p)); b.rotation.z = 0.04 * s(t * 7 + p); break;
    case 'run': case 'charge': stride(14, 0.85); b.position.y += 0.1 * Math.abs(s(t * 14 + p)); b.rotation.x = 0.07 * s(t * 14 + p + 1); flap(16, 0.4, 0.8); if (H && act === 'charge') H.rotation.x = 0.5; break;
    case 'fall': b.rotation.z = Math.PI - 0.25; b.position.y = a.h * 0.78; a.legs.forEach((l, i) => (l.rotation.x = 0.5 * s(t * 9 + i * 1.6))); flap(9, 0.5, 0.9); break;
    case 'jump': case 'cheer': case 'dance': { const h = Math.abs(s(t * (act === 'jump' ? 4.6 : 6.4) + p)); b.position.y += (act === 'jump' ? 0.42 : 0.13) * h; flap(15, 0.5, 0.9); a.legs.forEach((l, i) => (l.rotation.x = (i < 2 ? -0.5 : 0.5) * h)); if (H) H.rotation.x = -0.22; if (act === 'dance') b.rotation.y = 0.5 * s(t * 3 + p); break; }
    case 'shake': b.position.x = 0.014 * s(t * 40 + p); if (H) H.rotation.x = 0.16; break;
    case 'startle': b.position.y += 0.14; flap(0, 0, 1.0); a.legs.forEach((l, i) => (l.rotation.x = i < 2 ? -0.5 : 0.5)); break;
    case 'sleep': { b.position.y -= a.legs.length === 4 ? 0.26 : 0.14; a.legs.forEach((l, i) => (l.rotation.x = (i < 2 ? -1.35 : 1.35))); if (H) H.rotation.set(0.42 + 0.02 * breath, 0.2, 0.18); b.scale.y = 1 + 0.03 * s(t * 1.3 + p); break; }
    case 'bow': b.rotation.x = 0.26; if (H) H.rotation.x = 0.3; if (a.legs.length === 4) { b.position.y -= 0.05; a.legs[0].rotation.x = -0.6; } break;
    case 'spin': b.rotation.y = t * 5 + p; flap(14, 0.4, 0.9); break;
    case 'fly': if (!floaty) { b.position.y = 1.3 + 0.12 * s(t * 3 + p); flap(12, 0.6, 0.75); a.legs.forEach((l) => (l.rotation.x = 0.7)); b.rotation.x = 0.06; } break;
    case 'hide': b.position.y -= a.h * 0.22; b.scale.y = 0.8; if (H) H.rotation.x = 0.3; break;
    case 'cry': if (H) H.rotation.x = 0.32 + 0.06 * s(t * 6); break;
    case 'laugh': { const h = Math.abs(s(t * 11 + p)); b.position.y += 0.035 * h; if (H) H.rotation.x = -0.28 + 0.12 * h; break; }
    case 'push': b.rotation.x = 0.1; stride(5, 0.35); if (H) H.rotation.x = 0.35; break;
    case 'dizzy': b.rotation.z = 0.15 * s(t * 3 + p); if (H) H.rotation.z = 0.35 * s(t * 3 + p + 1); break;
    case 'point': case 'shout': case 'guard': if (H) H.rotation.set(-0.06 + 0.06 * s(t * 5), 0, 0); if (a.legs.length === 4) a.legs[0].rotation.x = act === 'point' ? -1.1 : 0; else flap(0, 0, act === 'point' ? 0.9 : 0.25); if (small) b.position.y += 0.04 * Math.abs(s(t * 5)); break;
    case 'eat': if (H) H.rotation.x = 0.55 + 0.16 * s(t * 8 + p); break;
    case 'sit': if (a.legs.length === 4) { b.rotation.x = -0.42; b.position.set(0, -0.12, 0.06); a.legs.forEach((l, i) => (l.rotation.x = i < 2 ? 0.42 : -0.95)); if (H) H.rotation.x = 0.34; } else { b.position.y -= 0.16; a.legs.forEach((l) => (l.rotation.x = -1.2)); } break;
    case 'brag': b.rotation.x = -0.12; if (H) H.rotation.x = -0.12; flap(0, 0, 0.35); break;
    case 'hug': case 'offer': flap(0, 0, 0.7); if (H) H.rotation.z = 0.2; break;
    case 'wave': flap(0, 0, 0); if (a.wings[0]) a.wings[0].rotation.z = 1.4 + 0.4 * s(t * 9); else if (a.legs.length === 4) a.legs[0].rotation.x = -1.3 + 0.3 * s(t * 9); break;
    case 'talk': if (H) H.rotation.x = 0.08 * s(t * 8 + p); break;
    case 'listen': case 'think': case 'read': case 'peek': if (H) H.rotation.z = 0.22; break;
    default: break;
  }
}
