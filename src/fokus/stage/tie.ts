import * as THREE from 'three';
import { patch } from './paint';
import type { Rig } from './rig';

// For days that are worth one.

export function buildTie(rig: Rig) {
  const m = patch(new THREE.MeshStandardMaterial({ color: '#b3202f', roughness: 0.7 }), 'cloth', { grounded: false }), d = patch(new THREE.MeshStandardMaterial({ color: '#7d1420', roughness: 0.8 }), 'cloth', { grounded: false });
  const ball = new THREE.SphereGeometry(1, 20, 14), wing = new THREE.CylinderGeometry(0.115, 0.03, 0.2, 18, 1);
  const g = new THREE.Group();
  g.position.set(0, 1.045 - 0.72, 0.46);
  g.rotation.x = -0.2;
  g.visible = false;
  rig.bones.chest.add(g);
  const add = (q: THREE.BufferGeometry, x: THREE.Material, at: [number, number, number], s: [number, number, number], z = 0) => { const o = new THREE.Mesh(q, x); o.frustumCulled = false; o.castShadow = true; o.position.set(...at); o.scale.set(...s); o.rotation.z = z; g.add(o); };
  for (const s of [1, -1]) { add(wing, m, [s * 0.125, 0, 0], [1, 1, 0.5], -s * Math.PI / 2); add(ball, d, [s * 0.2, 0, 0.02], [0.022, 0.085, 0.03]); }
  add(ball, d, [0, 0, 0.03], [0.05, 0.055, 0.045]);
  return { show: (x: boolean) => { g.visible = x; }, dispose: () => { m.dispose(); d.dispose(); ball.dispose(); wing.dispose(); } };
}
