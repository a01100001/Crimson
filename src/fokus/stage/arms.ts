import * as THREE from 'three';
import { BONES, PARENT, REST, type BoneName, type Rig } from './rig';

// Keeps his paws outside of him. After a pose has been set, each arm is
// treated as two sticks with a few round pads on them; the pads are pushed out
// of the head, the belly, the legs and the other arm, and the bones follow.
// It also reaches: a pose can simply name the spot a paw should be at.

type V3 = [number, number, number];
const v = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);

interface Blob { b: BoneName; a: THREE.Vector3; r: THREE.Vector3; armor?: boolean }
interface Stick { b: BoneName; a: THREE.Vector3; c: THREE.Vector3; r0: number; r1: number; armor?: boolean }
const blob = (b: BoneName, a: V3, r: V3, armor?: boolean): Blob => ({ b, a: v(a), r: v(r), armor });
const stick = (b: BoneName, a: V3, c: V3, r0: number, r1: number, armor?: boolean): Stick => ({ b, a: v(a), c: v(c), r0, r1, armor });

const BLOBS: Blob[] = [
  blob('chest', [0, 0.72, -0.01], [0.325, 0.4, 0.285]),
  blob('hips', [0, 0.46, 0.03], [0.385, 0.33, 0.35]),
  blob('chest', [0, 0.86, 0.17], [0.2, 0.25, 0.155]),
  blob('head', [0, 1.46, -0.02], [0.5, 0.41, 0.42]),
  blob('head', [0.25, 1.29, 0.07], [0.27, 0.23, 0.28]),
  blob('head', [-0.25, 1.29, 0.07], [0.27, 0.23, 0.28]),
  // in armour: the helmet, the breastplate, the skirt
  blob('head', [0, 1.66, -0.03], [0.67, 0.62, 0.65], true),
  blob('chest', [0, 0.8, 0], [0.5, 0.42, 0.49], true),
  blob('hips', [0, 0.48, 0], [0.6, 0.27, 0.58], true),
];
const STICKS: Stick[] = [
  stick('head', [0, 1.295, 0.28], [0, 1.262, 0.655], 0.2, 0.1),
  stick('head', [0, 1.2, 0.25], [0, 1.17, 0.5], 0.13, 0.08),
  stick('head', [0.36, 1.33, 0], [0.64, 1.245, -0.075], 0.175, 0.06),
  stick('head', [-0.36, 1.33, 0], [-0.64, 1.245, -0.075], 0.175, 0.06),
  stick('head', [0.33, 1.23, 0.02], [0.57, 1.075, -0.045], 0.155, 0.055),
  stick('head', [-0.33, 1.23, 0.02], [-0.57, 1.075, -0.045], 0.155, 0.055),
  stick('legL', [0.2, 0.36, 0.03], [0.24, 0.12, 0.08], 0.185, 0.15),
  stick('legR', [-0.2, 0.36, 0.03], [-0.24, 0.12, 0.08], 0.185, 0.15),
  stick('footL', [0.245, 0.105, 0.05], [0.245, 0.1, 0.28], 0.13, 0.12),
  stick('footR', [-0.245, 0.105, 0.05], [-0.245, 0.1, 0.28], 0.13, 0.12),
  stick('legL', [0.23, 0.26, 0.1], [0.23, 0.2, 0.12], 0.19, 0.17, true),
  stick('legR', [-0.23, 0.26, 0.1], [-0.23, 0.2, 0.12], 0.19, 0.17, true),
];

export interface ArmSpec { up: BoneName; lo: BoneName; S: V3; E: V3; H: V3; rE: number; rM: number; rH: number; side: 1 | -1 }
export const ARMS: Record<'soft' | 'bio', ArmSpec> = {
  soft: { up: 'armU', lo: 'armL', S: REST.armU, E: REST.armL, H: [-0.537, 0.465, 0.235], rE: 0.105, rM: 0.115, rH: 0.145, side: -1 },
  bio: { up: 'bioU', lo: 'bioL', S: REST.bioU, E: REST.bioL, H: [0.578, 0.43, 0.235], rE: 0.085, rM: 0.1, rH: 0.13, side: 1 },
};
export type Hand = keyof typeof ARMS;

const M4 = () => new THREE.Matrix4();

export class ArmSolver {
  /** bone → root space, taking rest-pose coordinates */
  readonly m = {} as Record<BoneName, THREE.Matrix4>;
  private inv = {} as Record<BoneName, THREE.Matrix4>;
  private q = {} as Record<BoneName, THREE.Quaternion>;
  private raw = {} as Record<BoneName, THREE.Matrix4>;
  /** where each paw and elbow ended up, in root space */
  readonly at = { soft: { S: v([0, 0, 0]), E: v([0, 0, 0]), H: v([0, 0, 0]) }, bio: { S: v([0, 0, 0]), E: v([0, 0, 0]), H: v([0, 0, 0]) } };
  armored = false;

  constructor(private rig: Rig) {
    for (const b of BONES) {
      this.m[b] = M4();
      this.inv[b] = M4();
      this.raw[b] = M4();
      this.q[b] = new THREE.Quaternion();
    }
  }

  refresh() {
    const t = M4();
    const one = new THREE.Vector3();
    for (const b of BONES) {
      const bone = this.rig.bones[b];
      const par = PARENT[b];
      t.compose(bone.position, bone.quaternion, bone.scale);
      if (par) this.raw[b].multiplyMatrices(this.raw[par], t);
      else this.raw[b].copy(t);
      const r = REST[b];
      this.m[b].copy(this.raw[b]).multiply(t.makeTranslation(-r[0], -r[1], -r[2]));
      this.inv[b].copy(this.m[b]).invert();
      this.raw[b].decompose(one, this.q[b], one);
      if (par) this.q[b].copy(this.q[par]).multiply(bone.quaternion);
      else this.q[b].copy(bone.quaternion);
    }
  }

  /** Push a ball out of him. Returns how far it had to move. */
  private tmp = new THREE.Vector3();
  private n = new THREE.Vector3();
  push(p: THREE.Vector3, r: number, skip: 'none' | 'legs' = 'none', soft = 1): number {
    let moved = 0;
    const { tmp, n } = this;
    for (const c of BLOBS) {
      if (c.armor && !this.armored) continue;
      tmp.copy(p).applyMatrix4(this.inv[c.b]);
      n.copy(tmp).sub(c.a);
      const rx = c.r.x + r, ry = c.r.y + r, rz = c.r.z + r;
      const k = Math.hypot(n.x / rx, n.y / ry, n.z / rz);
      if (k >= 1) continue;
      // along the surface normal, not the radius, so a paw slides off sideways
      const g = this.g.set(n.x / (rx * rx), n.y / (ry * ry), n.z / (rz * rz));
      const gl = g.length();
      if (gl < 1e-6) continue;
      const d = ((1 - k) * k) / gl + 1e-4;
      tmp.addScaledVector(g, (d / gl) * soft);
      tmp.applyMatrix4(this.m[c.b]);
      moved = Math.max(moved, tmp.distanceTo(p));
      p.copy(tmp);
    }
    for (const s of STICKS) {
      if (s.armor && !this.armored) continue;
      if (skip === 'legs' && (s.b.startsWith('leg') || s.b.startsWith('foot'))) continue;
      tmp.copy(p).applyMatrix4(this.inv[s.b]);
      const ax = this.g.copy(s.c).sub(s.a);
      const t = Math.min(1, Math.max(0, n.copy(tmp).sub(s.a).dot(ax) / ax.lengthSq()));
      n.copy(s.a).addScaledVector(ax, t);
      const R = s.r0 + (s.r1 - s.r0) * t + r;
      const d = n.distanceTo(tmp);
      if (d >= R || d < 1e-6) continue;
      tmp.sub(n).multiplyScalar(1 + ((R - d) / d) * soft).add(n).applyMatrix4(this.m[s.b]);
      moved = Math.max(moved, tmp.distanceTo(p));
      p.copy(tmp);
    }
    return moved;
  }
  private g = new THREE.Vector3();

  /**
   * goals: a spot for the paw in root space and how strongly it is wanted;
   * pole: which way the elbow should point.
   */
  solve(goals: Record<Hand, { w: number; p: THREE.Vector3; pole?: THREE.Vector3 } | null>) {
    this.refresh();
    const L = {} as Record<Hand, { a: number; b: number }>;
    const want = {} as Record<Hand, THREE.Vector3>;
    const fkE = {} as Record<Hand, THREE.Vector3>;
    const fkH = {} as Record<Hand, THREE.Vector3>;
    for (const h of ['soft', 'bio'] as Hand[]) {
      const A = ARMS[h];
      const at = this.at[h];
      at.S.copy(v(A.S)).applyMatrix4(this.m[A.up]);
      at.E.copy(v(A.E)).applyMatrix4(this.m[A.lo]);
      at.H.copy(v(A.H)).applyMatrix4(this.m[A.lo]);
      fkE[h] = at.E.clone();
      fkH[h] = at.H.clone();
      L[h] = { a: v(A.S).distanceTo(v(A.E)), b: v(A.E).distanceTo(v(A.H)) };
      const g = goals[h];
      want[h] = at.H.clone();
      if (g && g.w > 0.001) {
        want[h].lerp(g.p, g.w);
        // two-bone reach
        const d = want[h].clone().sub(at.S);
        // too far? the upper arm gives a little (plush does, and so do pistons)
        const grow = Math.min(1.5, Math.max(1, (d.length() * 1.03 - L[h].b) / L[h].a));
        if (grow > 1) {
          L[h].a *= grow;
          this.rig.stretch(h, grow);
        }
        const { a, b } = L[h];
        const D = Math.min(a + b - 0.002, Math.max(Math.abs(a - b) + 0.02, d.length()));
        d.normalize();
        want[h].copy(at.S).addScaledVector(d, D);
        const x = (a * a - b * b + D * D) / (2 * D);
        const y = Math.sqrt(Math.max(0, a * a - x * x));
        const pole = (g.pole ?? new THREE.Vector3(A.side * 0.9, -0.6, -0.1)).clone();
        pole.addScaledVector(d, -pole.dot(d)).normalize();
        const E = at.S.clone().addScaledVector(d, x).addScaledVector(pole, y);
        at.E.lerp(E, Math.min(1, g.w * 1.2));
        at.H.copy(want[h]);
      }
    }
    // relax: bones keep their length, pads stay outside
    const mid = new THREE.Vector3();
    const mid0 = new THREE.Vector3();
    const d = new THREE.Vector3();
    for (let it = 0; it < 14; it++) {
      for (const h of ['soft', 'bio'] as Hand[]) {
        const A = ARMS[h];
        const at = this.at[h];
        const g = goals[h];
        const legs = 'none';
        this.push(at.E, A.rE, legs);
        this.push(at.H, A.rH, legs);
        for (const f of [0.35, 0.68]) {
          mid0.lerpVectors(at.E, at.H, f);
          mid.copy(mid0);
          this.push(mid, A.rM, legs);
          d.subVectors(mid, mid0);
          at.E.addScaledVector(d, 1 - f);
          at.H.addScaledVector(d, f);
        }
        // lower half of the upper arm as well
        mid0.lerpVectors(at.S, at.E, 0.72);
        mid.copy(mid0);
        this.push(mid, A.rE * 0.8, legs);
        at.E.add(mid.sub(mid0));
        if (g && g.w > 0.001) at.H.lerp(want[h], 0.35 * g.w);
      }
      // one arm out of the other
      this.apart(goals);
      for (const h of ['soft', 'bio'] as Hand[]) {
        const at = this.at[h];
        const { a, b } = L[h];
        for (let k = 0; k < 3; k++) {
          d.subVectors(at.E, at.S);
          at.E.copy(at.S).addScaledVector(d.normalize(), a);
          d.subVectors(at.H, at.E);
          const l = d.length() || 1;
          const e = (l - b) / l;
          at.E.addScaledVector(d, e * 0.35);
          at.H.addScaledVector(d, -e * 0.65);
        }
        d.subVectors(at.E, at.S);
        at.E.copy(at.S).addScaledVector(d.normalize(), a);
        d.subVectors(at.H, at.E);
        at.H.copy(at.E).addScaledVector(d.normalize(), b);
      }
    }
    // turn the bones, with as little twist as possible
    for (const h of ['soft', 'bio'] as Hand[]) {
      const A = ARMS[h];
      const at = this.at[h];
      const qU = new THREE.Quaternion().setFromUnitVectors(fkE[h].clone().sub(at.S).normalize(), at.E.clone().sub(at.S).normalize()).multiply(this.q[A.up]);
      const qL = new THREE.Quaternion().setFromUnitVectors(fkH[h].clone().sub(fkE[h]).normalize(), at.H.clone().sub(at.E).normalize()).multiply(this.q[A.lo]);
      this.rig.bones[A.up].quaternion.copy(this.q.chest).invert().multiply(qU);
      this.rig.bones[A.lo].quaternion.copy(qU).invert().multiply(qL);
      this.q[A.up].copy(qU);
      this.q[A.lo].copy(qL);
    }
  }

  private p1 = new THREE.Vector3();
  private p2 = new THREE.Vector3();
  private apart(goals: Record<Hand, { w: number } | null>) {
    const A = this.at.soft;
    const B = this.at.bio;
    const ws = goals.soft && goals.soft.w > 0.5 ? 0.25 : 0.5;
    const wb = goals.bio && goals.bio.w > 0.5 ? 0.25 : 0.5;
    const sum = ws + wb;
    for (const [i, ri] of [[0, 0.1], [0.5, 0.1], [1, 0.115]] as const)
      for (const [j, rj] of [[0, 0.085], [0.5, 0.09], [1, 0.105]] as const) {
        this.p1.lerpVectors(A.E, A.H, i);
        this.p2.lerpVectors(B.E, B.H, j);
        const d = this.p1.distanceTo(this.p2);
        const R = ri + rj;
        if (d >= R || d < 1e-5) continue;
        const n = this.p1.sub(this.p2).multiplyScalar((R - d) / d);
        A.E.addScaledVector(n, (ws / sum) * (1 - i));
        A.H.addScaledVector(n, (ws / sum) * i);
        B.E.addScaledVector(n, (-wb / sum) * (1 - j));
        B.H.addScaledVector(n, (-wb / sum) * j);
      }
  }
}
