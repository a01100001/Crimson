import * as THREE from 'three';
import { ANIMALS, type Beast } from './animals';
import { buildTail, moveTail } from './keepsakes';
import { DRAPE, RBOX, SPH, TOR, TUBE, cyl, group, paint, put, sph } from './paint';
import type { Figure } from './people';

// A few more who had something to do with it.

/** the same small girl, with something on her face */
export const witness = (p: Figure): Figure => {
  put(p.head, TUBE('chinhair', [[-0.02, 0.02, -0.02], [0.03, -0.03, 0.03], [0.1, -0.07, 0.05], [0.2, -0.05, 0.05], [0.29, -0.1, 0.03]], 0.012), paint('#3d3743', 'plain'), [0.02, 0.07, 0.3]);
  return p;
};

export const LATE_STRAYS: Record<string, (i: number) => Beast> = {
  /** his tail, on its own */
  tail: () => {
    const g = new THREE.Group();
    const body = group(g);
    const t = buildTail();
    t.g.scale.setScalar(0.72);
    body.add(t.g);
    return { g, body, legs: [], wings: [], h: 1.4, move: (act, time, p) => moveTail(t.joints, body, act, time, p) };
  },
  /** he understands about distance */
  counsellor: () => {
    const a = ANIMALS.hedgehog(0);
    for (const s of [1, -1]) put(a.head!, TOR(0.12), paint('#a8323c', 'metal'), [s * 0.112, 0.055, 0.245], 0.095, [0, s * 0.32, 0]);
    const n = group(a.body, [0.2, 0.2, 0.42], [-0.5, -0.3, 0]);
    put(n, RBOX(0.24, 0.3, 0.03, 0.01), paint('#4d8f8a', 'cloth')); put(n, RBOX(0.2, 0.26, 0.015, 0.006), paint('#fbf6e8', 'plain'), [0, 0, 0.018]);
    for (let k = 0; k < 4; k++) put(n, RBOX(0.13 - 0.03 * (k % 2), 0.008, 0.003, 0.001), paint('#8a7a68', 'plain'), [-0.01, 0.08 - k * 0.045, 0.028]);
    return a;
  },
  /** a mouse who wants to show you something */
  mousegums: () => {
    const a = ANIMALS.mouse(0);
    const h = a.head!;
    const q = group(h, [0, -0.115, 0.235], [0.1, 0, 0]);
    put(q, SPH(), paint('#a99fa4', 'fuzz'), [0, 0, -0.045], [0.135, 0.145, 0.08]);
    put(q, SPH(), paint('#4a1420', 'plain'), [0, 0, 0], [0.108, 0.115, 0.05]);
    // gums, all the way round, and nothing in them
    put(q, TOR(0.24), paint('#ee9aa6', 'glaze', 0.22), [0, 0, 0.025], [0.09, 0.098, 0.12]);
    sph(q, '#d9606f', [0, -0.045, 0.04], [0.05, 0.03, 0.03], undefined, 'glaze', 0.3);
    return a;
  },
  /** it dusts */
  duster: () => {
    const g = new THREE.Group();
    const body = group(g);
    cyl(body, '#8a5a3a', [0, 0.24, 0], [0.03, 0.5, 0.03], undefined, 'wood');
    sph(body, '#d9b04a', [0, 0.0, 0], [0.05, 0.05, 0.05], undefined, 'metal');
    cyl(body, '#d9b04a', [0, 0.5, 0], [0.048, 0.09, 0.048], undefined, 'metal');
    const c = ['#e88aa2', '#f2b5c2', '#d9707f'];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) { const a = k * 0.571 + r * 0.3; const y = 0.62 + r * 0.13; const w = [0.17, 0.2, 0.16, 0.08][r]; put(body, SPH(), paint(c[(k + r) % 3], 'fuzz'), [Math.sin(a) * w, y + 0.02 * Math.sin(k * 5), Math.cos(a) * w], [0.05, 0.14, 0.028], [Math.cos(a) * 0.55, -a * 0.0, -Math.sin(a) * 0.55]); }
    put(body, DRAPE('dusterbow', [[0.05, 0.56], [0.1, 0.5], [0.13, 0.42]], 7, 0.14), paint('#7fb4d6', 'cloth'));
    return { g, body, legs: [], wings: [], h: 1.1, move: (act, t, p) => {
      const h = Math.abs(Math.sin(t * 5 + p));
      body.position.y = 0.05 + (act === 'dance' || act === 'laugh' ? 0.1 * h : 0);
      body.rotation.z = 0.16 * Math.sin(t * (act === 'dance' ? 5 : 1.8) + p) - 0.08;
      body.rotation.y = act === 'dance' ? 0.6 * Math.sin(t * 2.5) : 0;
    } };
  },
};
