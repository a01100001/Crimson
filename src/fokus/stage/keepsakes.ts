import * as THREE from 'three';
import type { Rig } from './rig';
import { REST } from './rig';
import { SPH, geo, paint, put, type V } from './paint';

// What he had on him before some of it went its own way: mostly a tail.

const RINGS = 44;
const ROUND = 26;
const LONG = 1.95;
const JOINTS = 6;
/** how thick it is at u, 0 at the end that was sewn on */
const thick = (u: number) => 0.075 + 0.27 * Math.sin(Math.PI * Math.min(1, u ** 0.82)) ** 0.85 * (1 - 0.12 * u) - 0.075 * u ** 6;

function pile(shells: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  const n = (RINGS + 1) * (ROUND + 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), comb = new Float32Array(n * 3), tone = new Float32Array(n * 4);
  const si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
  const idx: number[] = [];
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= ROUND; j++) {
    const k = i * (ROUND + 1) + j, u = i / RINGS, a = (j / ROUND) * Math.PI * 2;
    const r = i === RINGS ? 0.002 : thick(u), slope = (thick(Math.min(1, u + 0.01)) - thick(Math.max(0, u - 0.01))) / (0.02 * LONG);
    pos.set([Math.sin(a) * r, u * LONG, Math.cos(a) * r], k * 3);
    const v = new THREE.Vector3(Math.sin(a), -slope, Math.cos(a)).normalize();
    if (i === RINGS) v.set(0, 1, 0);
    nor.set([v.x, v.y, v.z], k * 3);
    comb.set([0, 1, 0], k * 3);
    // the tip matches his paws; long in the middle, short where it was sewn
    const edge = 0.77 + 0.035 * Math.sin(a * 5) + 0.02 * Math.sin(a * 9 + 1);
    tone.set([THREE.MathUtils.smoothstep(u, edge - 0.03, edge + 0.03), 0.8, 0.35 + 1.05 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7, 0], k * 4);
    const f = Math.min(JOINTS - 1.001, u * JOINTS), b = Math.floor(f);
    si.set([b, Math.min(JOINTS - 1, b + 1), 0, 0], k * 4);
    sw.set([1 - (f - b), f - b, 0, 0], k * 4);
    if (i < RINGS && j < ROUND) idx.push(k, k + 1, k + ROUND + 1, k + 1, k + ROUND + 2, k + ROUND + 1);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('comb', new THREE.BufferAttribute(comb, 3));
  g.setAttribute('tone', new THREE.BufferAttribute(tone, 4));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(idx);
  const s = new Float32Array(shells);
  for (let i = 0; i < shells; i++) s[shells - 1 - i] = (i / Math.max(1, shells - 1)) * 0.97;
  g.setAttribute('shell', new THREE.InstancedBufferAttribute(s, 1));
  g.instanceCount = shells;
  return g;
}

export interface Tail { g: THREE.Group; joints: THREE.Bone[] }
/** His tail. The fur is his own, so whoever puts it on stage lends it his coat (see `coat`). */
export function buildTail(): Tail {
  const g = new THREE.Group();
  const joints: THREE.Bone[] = [];
  for (let i = 0; i < JOINTS; i++) {
    const b = new THREE.Bone();
    b.position.y = i ? LONG / JOINTS : 0;
    (i ? joints[i - 1] : g).add(b);
    joints.push(b);
  }
  g.updateMatrixWorld(true);
  const m = new THREE.SkinnedMesh(geo('tailpile', () => pile(9)), paint('#fbfaff', 'fuzz'));
  m.userData.coat = true;
  m.frustumCulled = false;
  m.castShadow = true;
  g.add(m);
  m.bind(new THREE.Skeleton(joints), new THREE.Matrix4());
  // the stitches that used to hold it on
  for (let k = 0; k < 6; k++) put(joints[0], SPH(), paint('#a8323c', 'cloth'), [Math.sin(k * 1.047) * 0.085, 0.035, Math.cos(k * 1.047) * 0.085], [0.012, 0.03, 0.012], [0, 0, 0.5]);
  return { g, joints };
}
/** everything that was cut from the same cloth as him gets his fur */
export const coat = (o: THREE.Object3D, m: THREE.Material) => o.traverse((x) => { if (x.userData.coat) (x as THREE.Mesh).material = m; });

const s = Math.sin;
/** what a tail does with itself, when there's nobody in front of it */
export function moveTail(j: THREE.Bone[], body: THREE.Object3D, act: string, t: number, p: number) {
  const z = (f: (i: number) => number, x: (i: number) => number = () => 0) => j.forEach((b, i) => b.rotation.set(x(i), 0, f(i)));
  const up = (i: number) => (i < 2 ? 0 : 0.1 * (i - 1)); // the tip looks forward
  switch (act) {
    case 'walk': case 'run': { const w = act === 'run' ? 9 : 5.5; body.position.y = 0.09 * Math.abs(s(t * w)); z((i) => 0.1 * s(t * w - i * 0.8), (i) => up(i) * 0.6 + 0.05 * Math.cos(t * w * 2 - i)); break; }
    case 'cry': case 'sleep': z((i) => 0.05 * s(t * 1.2 + i) + (act === 'sleep' ? 0.4 : 0.12), (i) => (i < 2 ? 0.05 : 0.34 + 0.03 * s(t * 5 + i))); break;
    case 'brag': case 'guard': z((i) => 0.03 * s(t * 1.5 - i * 0.5), (i) => (i === 5 ? 0.25 : -0.04)); break;
    case 'talk': case 'shout': z((i) => 0.1 * s(t * 3.1 - i * 0.6), (i) => up(i) + (i > 3 ? 0.14 * s(t * 7) : 0)); break;
    case 'push': z((i) => (i < 1 ? -0.75 : 0.1) + 0.035 * s(t * 17 + i), () => 0.03); break; // away from him, with everything it's got
    case 'listen': case 'think': case 'peek': z((i) => 0.09 + 0.03 * s(t * 1.4 - i * 0.5), up); break;
    case 'laugh': case 'dance': case 'cheer': { const h = Math.abs(s(t * 5 + p)); body.position.y = 0.1 * h; z((i) => 0.17 * s(t * 5 - i * 0.7), (i) => up(i) * 0.6); break; }
    case 'startle': z((i) => 0.04 * s(t * 24 + i), (i) => -0.06 * i); break;
    case 'sit': z((i) => (i === 0 ? 0.35 : i === 1 ? -0.3 : 0.05 * s(t * 1.5 - i * 0.5)), up); break;
    default: z((i) => 0.06 * s(t * 1.7 - i * 0.6 + p), up);
  }
}

const on = (rig: Rig, b: 'stub', at: V, r: V = [0, 0, 0], k = 1) => {
  const h = new THREE.Group(), c = REST[b];
  h.position.set(at[0] - c[0], at[1] - c[1], at[2] - c[2]);
  h.rotation.set(...r);
  h.scale.setScalar(k);
  rig.bones[b].add(h);
  h.visible = false;
  return h;
};
export interface Before { tail: THREE.Group; joints: THREE.Bone[] }
export function buildBefore(rig: Rig): Before {
  const tail = on(rig, 'stub', [0.02, 0.4, -0.3], [-0.9, 0, -0.9], 1.16);
  const t = buildTail();
  tail.add(t.g);
  coat(t.g, rig.body.material as THREE.Material);
  return { tail, joints: t.joints };
}
