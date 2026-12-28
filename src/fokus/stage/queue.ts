import * as THREE from 'three';
import { ANIMALS, type Beast } from './animals';
import { SOCKS } from './left-sock';
import { CAPS, DRAPE, HALF, LATHE, SPH, TOR, TUBE, cone, glow, group, paint, put, sph, type G, type V } from './paint';
import { PEOPLE, helmet, person, type Face, type Figure, type Mood } from './people';
import { spit } from './props-queue';

// Whoever stands in a queue, whoever sits behind the counter, and what they
// look like once somebody has put a cardigan on them.

const BUTTON = '#fff6ea';
/** eyes that don't agree on what they're looking at */
function apart(h: G, at: V, r: number, skin: string, drift: [number, number][]): Face {
  const lids: THREE.Group[] = [];
  [1, -1].forEach((s, i) => {
    const e = group(h, [at[0] * s, at[1], at[2]], [0, 0.3 * s, 0]);
    put(e, SPH(), paint('#fffdf6', 'glaze', 0.12), [0, 0, 0], r);
    put(e, SPH(), paint('#15101a', 'glaze', 0.05), [drift[i][0] * r, drift[i][1] * r, r * 0.74], [r * 0.42, r * 0.42, r * 0.36]);
    put(e, SPH(), glow('#ffffff'), [drift[i][0] * r - r * 0.12, drift[i][1] * r + r * 0.16, r * 1.04], r * 0.1);
    const l = group(e);
    put(l, HALF(), paint(new THREE.Color(skin).multiplyScalar(0.85).getStyle(), 'fuzz'), [0, 0, 0], r * 1.1);
    lids.push(l);
  });
  let base = 0.2;
  const M: Partial<Record<Mood, number>> = { sleep: 1, laugh: 0.8, happy: 0.35, smug: 0.5, cross: 0.46, shout: 0, scared: -0.1, cry: 0.62, sad: 0.5 };
  const f: Face = { set: (m) => { base = M[m] ?? 0.3; f.blink(0); }, blink: (k) => lids.forEach((l, i) => (l.rotation.x = -1.3 + Math.max(base + (i ? 0.08 : -0.04), k) * 1.45)) };
  f.set('calm');
  return f;
}
/** He was calm for years. */
function clerk(): Beast {
  const g = new THREE.Group(), body = group(g), c = '#ea8330', d = '#c4601f';
  put(body, SPH(), paint(c, 'fuzz'), [0, 0.4, 0], [0.4, 0.38, 0.36]);
  put(body, SPH(), paint('#fbe0b0', 'fuzz'), [0, 0.33, 0.12], [0.31, 0.29, 0.27]);
  for (let k = 0; k < 9; k++) sph(body, '#f3c98a', [((k % 3) - 1) * 0.11 + (k > 5 ? 0.04 : 0), 0.4 - Math.floor(k / 3) * 0.085, 0.385 - Math.floor(k / 3) * 0.012 - Math.abs((k % 3) - 1) * 0.025], [0.028, 0.016, 0.01], undefined, 'fuzz');
  const head = group(body, [0, 0.62, 0.05]);
  put(head, SPH(), paint(c, 'fuzz'), [0, 0, -0.01], [0.28, 0.24, 0.26]);
  for (let k = 0; k < 3; k++) put(head, CAPS(0.022, 0.12), paint(d, 'fuzz'), [(k - 1) * 0.045, 0.27, -0.02], 1, [-0.2, 0, -(k - 1) * 0.55]);
  const face = apart(head, [0.115, 0.045, 0.19], 0.085, c, [[0.42, -0.12], [-0.36, 0.3]]);
  cone(head, '#d9531e', [0, -0.045, 0.29], [0.055, 0.13, 0.05], [Math.PI / 2 + 0.25, 0, 0], 'glaze');
  cone(head, '#b23f14', [0, -0.085, 0.265], [0.04, 0.08, 0.03], [Math.PI / 2 + 0.5, 0, 0], 'glaze');
  const wings = [1, -1].map((s) => { const w = group(body, [s * 0.36, 0.5, 0]); for (let k = 0; k < 3; k++) put(w, SPH(), paint(k % 2 ? c : d, 'fuzz'), [s * 0.02, -0.1 - k * 0.035, -0.02 - k * 0.04], [0.05, 0.14 - k * 0.016, 0.11]); return w; });
  put(body, SPH(), paint(d, 'fuzz'), [0, 0.34, -0.36], [0.1, 0.04, 0.17], [0.5, 0, 0]);
  // a clip-on tie: they make him
  cone(body, '#2f5f8a', [0, 0.36, 0.41], [0.06, 0.2, 0.02], [Math.PI - 0.1, 0, 0], 'cloth');
  sph(body, '#2f5f8a', [0, 0.465, 0.395], [0.035, 0.028, 0.025], undefined, 'cloth');
  const legs = [1, -1].map((s) => { const l = group(body, [s * 0.12, 0.06, 0.05]); for (const a of [-0.5, 0, 0.5]) put(l, CAPS(0.018, 0.07), paint('#b5531c', 'skin'), [Math.sin(a) * 0.05, -0.045, 0.05 + Math.cos(a) * 0.03], 1, [Math.PI / 2, 0, -a]); return l; });
  return { g, body, head, legs, wings, face, h: 0.95 };
}
/** He's suing everybody who has ever let go of him. */
function cactus(lidded: (h: G, at: V, r: number, skin: string, turn: number) => Face): Beast {
  const g = new THREE.Group(), body = group(g), c = '#5fa564', d = '#48864f';
  put(body, LATHE('capot', [[0, 0], [0.24, 0], [0.31, 0.3], [0.34, 0.3], [0.34, 0.38], [0.29, 0.38], [0.27, 0.34], [0, 0.34]], 30), paint('#c96f45', 'stone'), [0, 0, 0]);
  const head = group(body, [0, 0.34, 0]);
  put(head, CAPS(0.21, 0.5), paint(c, 'skin'), [0, 0.42, 0]);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; put(head, CAPS(0.03, 0.52), paint(d, 'skin'), [Math.sin(a) * 0.195, 0.42, Math.cos(a) * 0.195], 1); }
  for (let k = 0; k < 60; k++) { const a = k * 2.4, y = 0.12 + 0.68 * ((k * 0.618) % 1); if (Math.cos(a) > 0.8 && y > 0.4 && y < 0.7) continue; cone(head, '#fff3cf', [Math.sin(a) * 0.23, y, Math.cos(a) * 0.23], [0.007, 0.07, 0.007], [Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.5]); }
  const wings = [1, -1].map((s) => { const w = group(head, [s * 0.2, 0.42, 0]); put(w, CAPS(0.085, 0.14), paint(c, 'skin'), [s * 0.12, 0, 0.02], 1, [0, 0, Math.PI / 2]); put(w, CAPS(0.08, 0.2), paint(c, 'skin'), [s * 0.22, 0.13, 0.04]); for (let k = 0; k < 7; k++) cone(w, '#fff3cf', [s * (0.22 + 0.08 * Math.sin(k * 2)), 0.05 + k * 0.035, 0.04 + 0.08 * Math.cos(k * 2)], [0.006, 0.06, 0.006], [Math.cos(k * 2) * 1.4, 0, -Math.sin(k * 2) * 1.4 * s]); return w; });
  for (let k = 0; k < 6; k++) put(head, SPH(), paint('#f08fb0', 'cloth'), [Math.sin(k * 1.05) * 0.06, 0.89, Math.cos(k * 1.05) * 0.06], [0.045, 0.06, 0.03], [Math.cos(k * 1.05) * 0.8, 0, -Math.sin(k * 1.05) * 0.8]);
  const face = lidded(head, [0.075, 0.57, 0.175], 0.058, c, 0.3);
  put(head, TUBE('casmile', [[-0.05, 0.01, 0], [0, -0.012, 0.006], [0.05, 0.01, 0]], 0.011), paint('#2f5a37', 'plain'), [0, 0.45, 0.222]);
  // feathers. There are always feathers
  for (let k = 0; k < 9; k++) { const a = k * 2.1; put(head, SPH(), paint('#fbf8f0', 'fuzz'), [Math.sin(a) * 0.25, 0.14 + 0.62 * ((k * 0.37) % 1), Math.cos(a) * 0.25], [0.022, 0.075, 0.012], [0.4, a, 0.8 * Math.sin(k * 3)]); }
  return { g, body, head, legs: [], wings, face, h: 1.35 };
}
/** a small one, round a small somebody */
const wrap = (g: G, c: string, y: number, r: number, h: number, sleeve = true, z = 0) => {
  const q = group(g, [0, y, z]), m = paint(c, 'cloth');
  put(q, DRAPE(`wrap${Math.round(h * 100)}`, [[0.86, h], [1, h * 0.8], [1.06, h * 0.35], [1.1, 0]], 7, 0.035, 0.16, Math.PI * 2 - 0.32), m, [0, 0, 0], [r, 1, r]);
  put(q, TOR(0.09), paint(c, 'cloth'), [0, h, 0], [r * 0.88, r * 0.88, r], [Math.PI / 2, 0, 0]);
  if (sleeve) for (const s of [1, -1]) put(q, CAPS(0.3, 0.7), m, [s * r * 1.12, h * 0.42, r * 0.1], [r * 0.32, h * 0.36, r * 0.32], [0, 0, s * 0.35]);
  for (let k = 0; k < 3; k++) sph(q, BUTTON, [r * 0.2, h * (0.76 - k * 0.27), r * 1.06], r * 0.075, undefined, 'glaze');
};
const TINY = '#e8b04a';
const cardisock = (napkin: boolean): Beast => {
  const a = SOCKS.leftsock(0);
  wrap(a.body, TINY, 0.17, 0.142, 0.2);
  if (napkin) { const n = group(a.body, [0, 0.36, 0.13], [0.28, 0, 0]); cone(n, '#fdfaf4', [0, -0.07, 0.03], [0.12, 0.2, 0.02], [Math.PI, 0, 0], 'cloth'); for (const s of [1, -1]) cone(a.body, '#fdfaf4', [s * 0.05, 0.4, -0.15], [0.03, 0.09, 0.02], [0, 0, -s * 1.1], 'cloth'); }
  return a;
};
/** one arm in. He's very brave about it */
function halfIn(robot: Figure): Figure {
  const p = robot, c = '#ff9ad5', m = paint(c, 'cloth'), w = p.wide, t = p.tall;
  put(p.top, DRAPE('halfcardi', [[0.36, 1.36], [0.46, 1.24], [0.5, 1.02], [0.46, 0.8], [0.45, 0.62]], 8, 0.03, Math.PI * 0.2, Math.PI * 0.98), m, [0, 0, 0], [w, t, w * 0.92]);
  const a = p.arms[0].side > 0 ? p.arms[0] : p.arms[1];
  put(a.up, CAPS(0.3, 0.26), m, [0.02, -0.16, 0], 1);
  put(a.lo, CAPS(0.21, 0.24), m, [0, -0.16, 0], 1);
  put(a.lo, TOR(0.2), paint('#e67fc0', 'cloth'), [0, -0.33, 0], [0.2, 0.2, 0.2], [Math.PI / 2, 0, 0]);
  // the other sleeve hangs down and waits
  const s = group(p.top, [-0.5 * w, 1.14 * t, -0.34 * w], [0.25, 0, -0.12]);
  put(s, CAPS(0.12, 0.5), m, [0, -0.32, 0], [1, 1, 0.45]);
  for (let k = 0; k < 4; k++) sph(p.top, BUTTON, [0.17 * w, (1.2 - k * 0.13) * t, (0.42 - 0.01 * k) * w], 0.035, undefined, 'glaze');
  return p;
}
/** As a sock, he'd like the lamb. */
function woolly(): Figure {
  const c = '#a8323c', d = '#8c2531', p = person({ cloth: c, trim: d, legs: '#8b93a2', boots: '#8b93a2', glove: '#a9b0bb', sleeve: 'steel', tall: 1.02, wide: 0.92, belt: null }), h = p.head;
  p.face = helmet(h, 0, '#b4bbc7', '#7fb2dd', true);
  // a sock to the knees, with a hole for the visor
  put(p.top, LATHE('bigsock', [[0.52, 0.3], [0.5, 0.36], [0.49, 0.7], [0.47, 1.05], [0.4, 1.26]], 40), paint(c, 'cloth'), [0, 0, 0], [1.02, 1, 0.92]);
  for (let k = 0; k < 7; k++) put(p.top, TOR(0.05), paint(k % 2 ? c : d, 'cloth'), [0, 0.38 + k * 0.12, 0], [0.505, 0.46, 0.5], [Math.PI / 2, 0, 0]);
  put(h, LATHE('sockhood', [[0.4, -0.12], [0.47, 0.06], [0.49, 0.32], [0.46, 0.6], [0.44, 0.96], [0.43, 1.02], [0.36, 1.0]], 40), paint(c, 'cloth'), [0, 0, -0.1], [1, 1, 0.96]);
  for (let k = 0; k < 4; k++) put(h, TOR(0.09), paint(k % 2 ? c : d, 'cloth'), [0, 0.78 + k * 0.07, -0.1], [0.445, 0.43, 0.44], [Math.PI / 2, 0, 0]);
  // a white heel, for the look of it, held on with a pin
  put(p.top, SPH(), paint('#fbf4ea', 'cloth'), [0, 0.52, -0.33], [0.3, 0.26, 0.2]);
  sph(p.top, '#d9dde4', [0.2, 0.62, -0.49], 0.03, undefined, 'metal');
  p.h += 0.22;
  return p;
}

/** what a cardigan does for a scorpion */
function woolScorpion(): Beast {
  const a = ANIMALS.scorpion(0);
  const m = paint('#7fb0a4', 'cloth');
  for (let k = 0; k < 4; k++) put(a.body, TOR(0.2), k % 2 ? m : paint('#a9d0c6', 'cloth'), [0, 0.2, -0.13 + k * 0.085], [0.17 - 0.012 * Math.abs(k - 1.5), 0.12, 0.3]);
  for (const s of [1, -1]) sph(a.body, '#ffffff', [s * 0.03, 0.335, -0.1 + (s > 0 ? 0 : 0.12)], 0.02, undefined, 'glaze');
  return a;
}

export const queue = (lidded: (h: G, at: V, r: number, skin: string, turn: number) => Face, robot: () => Figure): Record<string, (i: number) => Figure> => ({
  robotcardi: () => halfIn(robot()),
  dentwool: () => woolly(),
  /** as big as a barn, with somebody else's knife */
  giantcarver: () => carver(PEOPLE.giant(0)),
});
/** ... and those who are no people */
export const waiting = (lidded: (h: G, at: V, r: number, skin: string, turn: number) => Face): Record<string, (i: number) => Beast> => ({
  clerk: () => clerk(),
  cactus: () => cactus(lidded),
  cardisock: () => cardisock(false),
  sockguest: () => cardisock(true),
  scorpioncardi: () => woolScorpion(),
  /** a good year */
  goatwool: () => {
    const a = ANIMALS.goat(0);
    for (const [k, x] of [[0, -0.03], [1, 0.03], [2, 0]] as const) put(a.head!, TUBE(`chew${k}`, [[0, 0, 0], [0.02, -0.06, 0.05], [-0.03, -0.15, 0.04], [0.02 + 0.02 * k, -0.24 - 0.05 * k, 0.06]], 0.014), paint('#b3202f', 'cloth'), [x, -0.13, 0.27]);
    put(a.head!, SPH(), paint('#b3202f', 'cloth'), [0.0, -0.12, 0.29], [0.07, 0.035, 0.05]);
    return a;
  },
});
/** what he holds at a family party */
function carver(p: Figure): Figure {
  const o = new THREE.Group();
  spit.knife(o);
  p.weapon = { o, kind: 'sword' };
  return p;
}
