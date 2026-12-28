import * as THREE from 'three';
import type { Beast } from './animals';
import { SOCKS } from './left-sock';
import { CAPS, DRAPE, LATHE, SPH, TOR, TUBE, glow, group, paint, put, type G, type V } from './paint';
import { helmet, type Face, type Figure } from './people';
import { boot } from './props-case';
import { FUR, badge, hollowArm } from './props-laundry';

// Whoever goes into a house as something else, and whoever is found in there.

type Lids = (h: G, at: V, r: number, skin: string, turn: number) => Face;
const LINEN = '#f4efe6', STRIPE = '#7fa6c9';

/** He's a pillowcase. He'd fooled himself for a moment */
function pillowcase(lidded: Lids): Beast {
  const g = new THREE.Group(), body = group(g);
  put(body, DRAPE('pcase', [[0.02, 1.02], [0.24, 1.0], [0.36, 0.88], [0.4, 0.62], [0.41, 0.34], [0.43, 0.04]], 9, 0.045), paint(LINEN, 'cloth'), [0, 0, 0], [1, 1, 0.86]);
  for (const y of [0.16, 0.24]) put(body, TOR(0.035), paint(STRIPE, 'cloth'), [0, y, 0], [0.425, 0.366, 0.4], [Math.PI / 2, 0, 0]);
  const head = group(body, [0, 0.66, 0]);
  // two ears that nobody has thought about
  for (const s of [1, -1]) {
    const e = group(head, [s * 0.215, 0.27, -0.02], [-0.05, 0, -s * 0.24]);
    put(e, LATHE('pcear', [[0.15, 0], [0.125, 0.12], [0.07, 0.29], [0.022, 0.39], [0, 0.4]], 22), paint(LINEN, 'cloth'), [0, 0, 0], [1, 1, 0.55]);
    put(e, TUBE('pcfold', [[0, 0.03, 0.082], [0.012, 0.16, 0.062], [0, 0.29, 0.034]], 0.008), paint('#d8d0c4', 'cloth'));
  }
  // holes: he cut them himself
  for (const s of [1, -1]) put(head, SPH(), paint('#cfc6b8', 'cloth'), [s * 0.135, 0.055, 0.292], [0.108, 0.112, 0.03], [0, s * 0.36, s * 0.1]);
  const face = lidded(head, [0.133, 0.055, 0.262], 0.088, FUR, 0.3);
  // ... and one for the nose
  put(head, SPH(), paint(LINEN, 'cloth'), [0, -0.085, 0.31], [0.135, 0.095, 0.12]);
  put(head, SPH(), paint('#241a22', 'glaze', 0.15), [0, -0.052, 0.432], [0.045, 0.035, 0.032]);
  put(head, TUBE('pcseam', [[-0.3, 0.0, 0.1], [-0.33, -0.2, 0.09], [-0.34, -0.45, 0.08]], 0.009), paint('#d8d0c4', 'cloth'));
  return { g, body, head, legs: [], wings: [], face, h: 1.42 };
}
/** a luxury towel */
function towel(): Beast {
  const g = new THREE.Group(), body = group(g), c = '#7fb0c9', d = '#f6f1e6';
  put(body, DRAPE('ltowel', [[0.2, 0.86], [0.34, 0.8], [0.41, 0.62], [0.42, 0.34], [0.44, 0.03]], 8, 0.05), paint(c, 'cloth'), [0, 0, 0], [1, 1, 0.88]);
  for (const y of [0.18, 0.28, 0.38]) put(body, TOR(0.045), paint(d, 'cloth'), [0, y, 0], [0.435, 0.382, 0.42], [Math.PI / 2, 0, 0]);
  const head = group(body, [0, 0.72, 0.02]), h = group(head, [0, -0.06, 0], [0, 0, 0], 0.8);
  const f = helmet(h, 1, '#a9b0bb', '#7fb2dd')!;
  // over the helmet, and round under the beard
  put(head, LATHE('towelhood', [[0.44, 0.02], [0.45, 0.24], [0.43, 0.44], [0.33, 0.6], [0.14, 0.7], [0, 0.71]], 36, Math.PI * 0.27, Math.PI * 1.46), Object.assign(paint(c, 'cloth').clone(), { side: THREE.DoubleSide }), [0, -0.05, -0.02]);
  for (const s of [1, -1]) put(head, TUBE('towelrim' + s, [[s * 0.12, 0.62, 0.16], [s * 0.3, 0.5, 0.29], [s * 0.36, 0.24, 0.31], [s * 0.33, 0.0, 0.28], [s * 0.12, -0.14, 0.33]], 0.045, 30), paint(d, 'cloth'));
  for (let k = 0; k < 9; k++) put(head, CAPS(0.05, 0.13), paint(k % 2 ? '#6b4026' : '#7d4d30', 'fuzz'), [(k - 4) * 0.052, -0.05 - 0.035 * Math.cos((k - 4) * 0.42), 0.33 - 0.012 * Math.abs(k - 4)], 1, [0.15, 0, (k - 4) * 0.09]);
  return { g, body, head, legs: [], wings: [], face: f, h: 1.42 };
}
/** the same cardigan, with something on it */
function working(): Beast {
  const a = WOOL.cardisock();
  badge(a.body, [-0.045, 0.31, 0.155], 0.3);
  return a;
}
/** ... and with nothing left hanging out of it. Nearly nothing */
function mended(): Beast {
  const a = WOOL.cardisock();
  a.body.children.filter((o) => o.position.x === -0.1 && o.position.y === 0.63).forEach((o) => { o.scale.setScalar(0.42); });
  return a;
}
/** the cardigan is knitted next door (queue.ts) */
const WOOL: { cardisock: () => Beast } = { cardisock: () => SOCKS.leftsock(0) };

const LEG = 0.62; // where a person's begin (people.ts)
/** He isn't here. He's got legs, and no more than two boots */
function fish(p: Figure, boots: number): Figure {
  const skin = paint('#8fb4c9', 'glaze', 0.28), up = 0.34, t = p.tall, foot = -(LEG + 0.0) * t - up;
  // longer legs than anybody expects of a fish
  const mid = group(p.g, [0, up, 0]);
  mid.add(p.body);
  p.legs.forEach((l, i) => {
    l.clear();
    put(l, CAPS(0.07, 0.7), skin, [0, -0.42, 0]);
    if (i < boots) boot(l, [0, foot, 0], [0, 0, 0], 0.72);
    else for (const s of [-1, 0, 1]) put(l, SPH(), skin, [s * 0.07, foot + 0.03, 0.13], [0.05, 0.028, 0.15], [0, s * 0.4, 0]);
  });
  p.h += up;
  return p;
}
/** eyes shut; or one of them */
function asleep(p: Figure, one: boolean): Figure {
  const f = p.face!;
  p.face = { set: () => f.blink(1), blink: () => f.blink(1) };
  f.blink(1);
  if (one) {
    const e = group(p.head, [-0.2, 0.572, 0.262], [0, -0.42, 0]);
    put(e, SPH(), paint('#fdf6d8', 'glaze', 0.1), [0, 0, 0], [0.108, 0.112, 0.085]);
    put(e, SPH(), paint('#1a1410', 'glaze', 0.05), [0.02, -0.01, 0.062], [0.045, 0.052, 0.034]);
    put(e, SPH(), glow('#ffffff'), [0.0, 0.022, 0.094], 0.013);
    for (const y of [0.105, -0.105]) put(e, TUBE('oelid' + y, [[-0.1, y * 0.5, 0.02], [0, y, 0.05], [0.1, y * 0.5, 0.02]], 0.02), paint('#93865a', 'skin'));
  }
  return p;
}
/** It lives in a castle, and it opens doors */
function shadow(): Beast {
  const g = new THREE.Group(), body = group(g), m = paint('#120d1c', 'cloth'), rim = glow('#6f63b5', 0.35);
  put(body, LATHE('shbody', [[0, 0.1], [0.24, 0.12], [0.33, 0.34], [0.3, 0.62], [0.2, 0.84], [0, 0.9]], 30), m);
  const legs = [1, -1].map((s) => { const l = group(body, [s * 0.13, 0.2, 0]); put(l, CAPS(0.075, 0.12), m, [0, -0.08, 0]); put(l, SPH(), m, [0, -0.17, 0.05], [0.085, 0.05, 0.13]); return l; });
  const head = group(body, [0, 0.98, 0.03]);
  put(head, SPH(), m, [0, 0.03, 0], [0.31, 0.27, 0.27]); put(head, SPH(), m, [0, -0.05, 0.24], [0.13, 0.095, 0.16]);
  for (const s of [1, -1]) { put(head, LATHE('shear', [[0.14, 0], [0.09, 0.17], [0.03, 0.33], [0, 0.36]], 20), m, [s * 0.18, 0.19, 0], [1, 1, 0.5], [0, 0, -s * 0.22]); put(head, SPH(), glow('#efe6ff'), [s * 0.115, 0.05, 0.245], [0.03, 0.042, 0.014]); }
  const wings = [1, -1].map((s) => { const w = group(body, [s * 0.27, 0.68, 0.02]); put(w, CAPS(0.062, 0.3), m, [s * 0.14, -0.1, 0.03], 1, [0, 0, s * 0.9]); put(w, SPH(), m, [s * 0.29, -0.2, 0.04], 0.08); return w; });
  put(body, SPH(), rim, [0, 0.62, -0.14], [0.46, 0.75, 0.04]);
  return { g, body, head, legs, wings, h: 1.55 };
}
/** What was in there. It has had company */
function arm(): Beast {
  const g = new THREE.Group(), body = group(g), head = group(body, [0, 0.42, 0]);
  hollowArm(body, head);
  return { g, body, head, legs: [], wings: [], h: 1.15 };
}

export const laundryPeople = (fishguest: () => Figure, old: () => Figure): Record<string, (i: number) => Figure> => ({
  fishboot: () => fish(fishguest(), 1),
  fishboots: () => fish(fishguest(), 2),
  napping: () => asleep(old(), false),
  oneeye: () => asleep(old(), true),
});
export const laundryStrays = (lidded: Lids, cardisock: () => Beast, goosewig: () => Beast): Record<string, (i: number) => Beast> => {
  WOOL.cardisock = cardisock;
  return {
    laundryfox: () => pillowcase(lidded),
    laundryknight: () => towel(),
    cardibadge: () => working(),
    cardineat: () => mended(),
    shadowfox: () => shadow(),
    tinyarm: () => arm(),
    /** she's thought of everything */
    goosemitt: () => {
      const a = goosewig();
      a.wings.forEach((w, i) => {
        const s = i ? -1 : 1, q = group(w, [s * 0.02, -0.12, 0.14], [0.2, 0, s * 0.35], 1.15);
        put(q, CAPS(0.085, 0.12), paint('#d2604f', 'cloth'), [0, 0, 0], [1, 1, 0.6]);
        put(q, CAPS(0.036, 0.06), paint('#d2604f', 'cloth'), [-s * 0.095, -0.01, 0.01], 1, [0, 0, s * 0.7]);
        put(q, TOR(0.2), paint('#fbf6ea', 'cloth'), [0, 0.13, 0], [0.085, 0.085, 0.09], [Math.PI / 2, 0, 0]);
      });
      return a;
    },
  };
};
