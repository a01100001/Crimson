// @vitest-environment jsdom
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Den } from '@/fokus/stage/den';
import { thingAt, THINGS, type Thing } from '@/fokus/stage/poke';
import { RecordShelf } from '@/fokus/stage/records';
import type { Stage } from '@/fokus/stage/stage';

/** The room as the page shows it: .fk-room in globals.css. */
const height = (w: number) => Math.min(480, Math.max(320, w * 1.04));
/** three lines of his, the most that he says at once, and the gap above them */
const WORDS = 94;

describe('his home on a phone', () => {
  for (const w of [320, 360, 393, 430, 480]) {
    it(`shows everything on a screen ${w} wide, and can be touched`, () => {
      const h = height(w), camera = new THREE.PerspectiveCamera(28, w / h, 0.1, 60);
      const st = { camera, scene: new THREE.Scene(), fox: new THREE.Group(), rig: { fur: { uDensity: { value: 0 } } }, light() {}, setLook() {}, anim: { kit: { setFood() {} } } } as unknown as Stage;
      const den = new Den(st, 'ada'), shelf = new RecordShelf('#8a5f3c');
      den.place('out'); den.frame(); camera.updateMatrixWorld(true);
      const spot = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(camera); return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }; };
      const inside = (at: number[], half: number[], what: string) => {
        for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
          const p = spot(at[0] + a * half[0], at[1] + b * half[1], at[2] + c * half[2]);
          expect(p.x, what).toBeGreaterThanOrEqual(0); expect(p.x, what).toBeLessThanOrEqual(w);
          expect(p.y, what).toBeGreaterThan(w < 360 ? 84 : WORDS); expect(p.y, what).toBeLessThan(h);
        }
      };
      for (const [n, t] of Object.entries(THINGS)) inside(t.at, t.half, n);
      shelf.set(['a', 'b', 'c', 'd', 'e', 'f'], 'b', true);
      shelf.group.updateMatrixWorld(true);
      const s = new THREE.Box3().setFromObject(shelf.group), mid = s.getCenter(new THREE.Vector3()), half = s.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      inside(mid.toArray(), half.toArray(), 'shelf');
      const ray = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(camera), r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(v.x, v.y), camera); return r.ray; };
      expect(shelf.hit(ray(...(mid.toArray() as [number, number, number])))).toBe(true);
      for (const n of ['lamp', 'poster', 'jars', 'shield', 'stand', 'bowl', 'door'] as Thing[]) {
        expect(thingAt(ray(...THINGS[n].at)), n).toBe(n);
        expect(shelf.hit(ray(...THINGS[n].at)), n).toBe(false);
      }
      // a fingertip is enough
      expect(spot(s.max.x, 0, -1.4).x - spot(s.min.x, 0, -1.4).x).toBeGreaterThan(60);
      den.dispose(); shelf.dispose();
    });
  }
});
