import * as THREE from 'three';
import { patch } from './paint';
import type { Rig } from './rig';

// He's got a hat for this. Tweed, two brims, and flaps for ears that don't fit under it.

export function buildHat(rig: Rig) {
  const trash: { dispose(): void }[] = [];
  const std = (color: string) => { const m = patch(new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide }), 'cloth', { grounded: false }); trash.push(m); return m; };
  const tweed = std('#9c7a52'), dark = std('#6f5437'), ribbon = std('#3d2f2a');
  const g = new THREE.Group();
  g.position.set(0, -1.08, -0.02); // rest-pose coordinates, as in armor.ts
  rig.bones.head.add(g);
  const hat = new THREE.Group();
  hat.position.set(0.02, 1.68, 0.03);
  hat.scale.setScalar(1.12);
  hat.rotation.set(-0.1, 0, -0.1);
  g.add(hat);
  const add = (q: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number], s: [number, number, number] = [1, 1, 1], r: [number, number, number] = [0, 0, 0]) => {
    const o = new THREE.Mesh(q, m);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    o.position.set(...at); o.scale.set(...s); o.rotation.set(...r);
    hat.add(o);
    trash.push(q);
  };
  // six panels, and a button that holds them together
  for (let k = 0; k < 6; k++) add(new THREE.SphereGeometry(0.33, 10, 14, (k * Math.PI) / 3, Math.PI / 3 + 0.02, 0, Math.PI / 2), k % 2 ? tweed : dark, [0, 0.02, 0], [1, 0.92, 1.04]);
  add(new THREE.SphereGeometry(0.034, 12, 8), ribbon, [0, 0.33, 0], [1, 0.6, 1]);
  add(new THREE.TorusGeometry(0.332, 0.024, 8, 40), ribbon, [0, 0.03, 0], [1, 1.04, 1], [Math.PI / 2, 0, 0]);
  // one brim for where he's going, one for where he's been
  for (const s of [1, -1]) add(new THREE.SphereGeometry(0.3, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), tweed, [0, -0.005, s * 0.27], [0.92, 0.16, 0.88], [s * 0.24, 0, 0]);
  // the flaps, tied up on top
  for (const s of [1, -1]) {
    add(new THREE.SphereGeometry(0.16, 18, 12), dark, [s * 0.285, 0.14, 0], [0.34, 1.15, 0.95], [0, 0, s * 0.42]);
    add(new THREE.TorusGeometry(0.06, 0.017, 8, 18), ribbon, [s * 0.065, 0.375, 0.01], [1.1, 0.72, 1], [0, 0, s * 0.35]);
  }
  hat.visible = false;
  return { show: (on: boolean) => { hat.visible = on; }, dispose: () => trash.forEach((t) => t.dispose()) };
}
