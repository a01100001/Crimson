import * as THREE from 'three';
import { patch } from './paint';
import type { Rig } from './rig';

// He's made of wool. She says that wool gets cold as well.

export function buildKnit(rig: Rig) {
  const trash: { dispose(): void }[] = [], parts: THREE.Object3D[] = [];
  const std = (color: string) => { const m = patch(new THREE.MeshStandardMaterial({ color, roughness: 0.95, side: THREE.DoubleSide }), 'cloth', { grounded: false }); trash.push(m); return m; };
  const wool = std('#7fb0a4'), rib = std('#5f9286'), pearl = std('#fff6ea');
  const on = (bone: THREE.Object3D, rest: [number, number, number]) => { const g = new THREE.Group(); g.position.set(-rest[0], -rest[1], -rest[2]); g.visible = false; bone.add(g); parts.push(g); return g; };
  const add = (p: THREE.Object3D, q: THREE.BufferGeometry, m: THREE.Material, at: [number, number, number], s: [number, number, number] = [1, 1, 1], r: [number, number, number] = [0, 0, 0]) => {
    const o = new THREE.Mesh(q, m);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    o.position.set(...at); o.scale.set(...s); o.rotation.set(...r);
    p.add(o);
    trash.push(q);
  };
  const lathe = (pts: number[][], a0 = 0, a1 = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 46, a0, a1);
  // open at the front, by the width of what he's eaten
  const gap = 0.2, c = on(rig.bones.chest, [0, 0.72, 0]);
  add(c, lathe([[0.33, 1.1], [0.42, 1.05], [0.49, 0.95], [0.54, 0.8], [0.56, 0.66], [0.55, 0.52]], gap, Math.PI * 2 - gap * 2), wool, [0, 0, 0.01]);
  add(c, lathe([[0.555, 0.54], [0.58, 0.5], [0.575, 0.44], [0.55, 0.42]], gap, Math.PI * 2 - gap * 2), rib, [0, 0, 0.01]);
  add(c, new THREE.TorusGeometry(0.36, 0.045, 10, 40, Math.PI * 2 - 0.9), rib, [0, 1.08, 0.01], [1, 1, 1], [Math.PI / 2, 0, -Math.PI / 2 + 0.45 + Math.PI]);
  for (let k = 0; k < 4; k++) { const y = 0.96 - k * 0.13, r = [0.5, 0.55, 0.57, 0.565][k]; add(c, new THREE.SphereGeometry(0.028, 12, 8), pearl, [Math.sin(gap + 0.09) * r, y, Math.cos(gap + 0.09) * r + 0.02], [1, 1, 0.5]); }
  for (const [bone, x] of [[rig.bones.armU, -0.3], [rig.bones.bioU, 0.31]] as const) {
    const a = on(bone, [x, 0.92, 0.02]);
    add(a, new THREE.SphereGeometry(0.17, 24, 16), wool, [x * 1.12, 0.86, 0.02], [1, 1.12, 1]);
    add(a, new THREE.TorusGeometry(0.13, 0.036, 10, 30), rib, [x * 1.22, 0.71, 0.03], [1, 1, 1], [Math.PI / 2, x * -0.6, 0]);
  }
  return { show: (x: boolean) => parts.forEach((p) => { p.visible = x; }), dispose: () => trash.forEach((t) => t.dispose()) };
}
