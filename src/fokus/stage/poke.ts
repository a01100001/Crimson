import * as THREE from 'three';
import type { PaperId } from './papers';

// What in his room can be touched, and where it stands. Each thing is a
// box in the room; a tap goes to the one it passes closest to the middle of.
// (The round window is left alone on purpose.)

export type Thing = 'lamp' | 'bed' | 'yarn' | 'shield' | 'jars' | 'pot' | 'stand' | 'scorpion' | 'bench' | 'bowl' | 'sill' | 'poster' | 'door' | 'rug';
type V = [number, number, number];
export const THINGS: Record<Thing, { at: V; half: V; swing?: number }> = {
  lamp: { at: [-2.2, 0.95, 0.55], half: [0.32, 0.92, 0.32], swing: 0.09 },
  bed: { at: [-1.62, 0.32, -0.62], half: [1.08, 0.42, 0.64], swing: 0.02 },
  yarn: { at: [-0.9, 0.16, 0.7], half: [0.3, 0.24, 0.26], swing: 0.2 },
  shield: { at: [-1.72, 2.42, -1.45], half: [0.52, 0.42, 0.14], swing: 0.16 },
  jars: { at: [-1.74, 1.76, -1.42], half: [0.6, 0.3, 0.16], swing: 0.06 },
  pot: { at: [-0.62, 0.45, -1.18], half: [0.3, 0.46, 0.3], swing: 0.12 },
  stand: { at: [0.78, 0.66, -1.22], half: [0.32, 0.7, 0.3], swing: 0.1 },
  scorpion: { at: [1.72, 0.78, 0.02], half: [0.17, 0.17, 0.17], swing: 0.22 },
  bench: { at: [2.0, 0.52, 0.1], half: [0.56, 0.32, 0.4], swing: 0.025 },
  bowl: { at: [1.18, 0.1, 0.98], half: [0.27, 0.16, 0.27], swing: 0.2 },
  sill: { at: [-0.1, 1.42, -1.42], half: [0.5, 0.1, 0.16], swing: 0.05 },
  poster: { at: [1.06, 2.48, -1.52], half: [0.43, 0.54, 0.1], swing: 0.14 },
  door: { at: [1.7, 0.95, -1.5], half: [0.62, 0.95, 0.12] },
  rug: { at: [0, 0.02, 0.55], half: [1.0, 0.03, 1.0] },
};
/** big flat things lose against anything standing on or in front of them */
const LAST: Thing[] = ['rug', 'door', 'bed'];

export function thingAt(ray: THREE.Ray): Thing | null {
  const box = new THREE.Box3(), hit = new THREE.Vector3(), mid = new THREE.Vector3(), near = new THREE.Vector3();
  let best: Thing | null = null, score = Infinity;
  for (const [n, z] of Object.entries(THINGS) as [Thing, (typeof THINGS)[Thing]][]) {
    box.min.set(z.at[0] - z.half[0], z.at[1] - z.half[1], z.at[2] - z.half[2]);
    box.max.set(z.at[0] + z.half[0], z.at[1] + z.half[1], z.at[2] + z.half[2]);
    // fingers are thicker than pixels
    if (!ray.intersectBox(box.expandByScalar(0.05), hit)) continue;
    ray.closestPointToPoint(mid.set(...z.at), near);
    const s = Math.hypot((near.x - z.at[0]) / z.half[0], (near.y - z.at[1]) / z.half[1]) + (LAST.includes(n) ? 10 + LAST.indexOf(n) * -1 : 0);
    if (s < score) { score = s; best = n; }
  }
  return best;
}

/** The paper under a finger. A small one counts as at least a fingertip. */
export function paperAt(ray: THREE.Ray, on: Partial<Record<PaperId, THREE.Object3D>>): PaperId | null {
  const box = new THREE.Box3(), hit = new THREE.Vector3();
  let best: PaperId | null = null, near = Infinity;
  for (const [id, o] of Object.entries(on) as [PaperId, THREE.Object3D][]) {
    if (!o.visible) continue;
    o.updateWorldMatrix(true, false);
    box.setFromObject(o).expandByScalar(0.06);
    if (!ray.intersectBox(box, hit)) continue;
    const d = hit.distanceTo(ray.origin);
    if (d < near) { near = d; best = id; }
  }
  return best;
}

/** Everything in the room that belongs to a thing, so it can wobble. */
export function partsOf(room: THREE.Object3D, n: Thing): THREE.Object3D[] {
  const z = THINGS[n];
  if (!z.swing) return [];
  return room.children.filter((c) => {
    if (!c.visible || c instanceof THREE.Light || (c as THREE.InstancedMesh).isInstancedMesh || c instanceof THREE.Sprite) return false;
    const p = c.position;
    if (!p.x && !p.y && !p.z) return false;
    return Math.abs(p.x - z.at[0]) < z.half[0] + 0.02 && Math.abs(p.z - z.at[2]) < z.half[2] + 0.08 && p.y > z.at[1] - z.half[1] - 0.12 && p.y < z.at[1] + z.half[1] + 0.05;
  });
}

export class Wobble {
  private list: { o: THREE.Object3D; z: number; y: number; t: number; k: number }[] = [];
  start(room: THREE.Object3D, n: Thing) {
    for (const o of partsOf(room, n)) {
      const old = this.list.find((x) => x.o === o);
      if (old) old.t = 0;
      else this.list.push({ o, z: o.rotation.z, y: o.position.y, t: 0, k: THINGS[n].swing! });
    }
  }
  update(dt: number) {
    this.list = this.list.filter((w) => {
      w.t += dt;
      const e = Math.exp(-w.t * 3.4);
      w.o.rotation.z = w.z + Math.sin(w.t * 19) * w.k * e;
      w.o.position.y = w.y + Math.abs(Math.sin(w.t * 11)) * w.k * 0.22 * e;
      if (w.t < 1.4) return true;
      w.o.rotation.z = w.z;
      w.o.position.y = w.y;
      return false;
    });
  }
  /** put everything back where it was (the room is about to go) */
  stop() { for (const w of this.list) { w.o.rotation.z = w.z; w.o.position.y = w.y; } this.list = []; }
}
