import * as THREE from 'three';
import { patch, type Stuff } from './paint';
import type { Rig } from './rig';

// A full suit of grey plate made for somebody four times his size. He says it
// was the last one in the shop. The visor has a will of its own.

export interface Armor {
  show(on: boolean): void;
  readonly on: boolean;
  visor: THREE.Object3D;
  sword: THREE.Object3D;
  shield: THREE.Object3D;
  setVisor(v: number): void; // 0 up .. 1 slipped over his eyes
  setArms(sword: boolean, shield: boolean): void;
  dispose(): void;
}

export function buildArmor(rig: Rig): Armor {
  const trash: { dispose(): void }[] = [];
  const std = (o: THREE.MeshStandardMaterialParameters, stuff: Stuff = 'metal') => {
    const m = patch(new THREE.MeshStandardMaterial(o), stuff, { grounded: false });
    trash.push(m);
    return m;
  };
  const steel = std({ color: '#9aa0aa', roughness: 0.34, metalness: 0.82, side: THREE.DoubleSide });
  const steelD = std({ color: '#6c727c', roughness: 0.42, metalness: 0.85, side: THREE.DoubleSide });
  const brass = std({ color: '#c79a4b', roughness: 0.32, metalness: 0.9 });
  const cloth = std({ color: '#a8323c', roughness: 0.95, side: THREE.DoubleSide }, 'cloth');
  const cream = std({ color: '#f3e8d2', roughness: 0.9 }, 'cloth');
  const leather = std({ color: '#5d3b28', roughness: 0.8 }, 'fuzz');
  const black = std({ color: '#14121a', roughness: 1 }, 'plain');
  const parts: THREE.Object3D[] = [];
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, at: [number, number, number] = [0, 0, 0], rot: [number, number, number] = [0, 0, 0]) => {
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    o.position.set(...at);
    o.rotation.set(...rot);
    p.add(o);
    trash.push(g);
    return o;
  };
  const lathe = (pts: number[][], seg = 40, a0 = 0, a1 = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, a0, a1);
  const holder = (bone: THREE.Object3D, rest: [number, number, number]) => {
    const g = new THREE.Group();
    g.position.set(-rest[0], -rest[1], -rest[2]);
    bone.add(g);
    parts.push(g);
    return g; // children in rest-pose coordinates
  };
  const B = rig.bones;

  // helmet: a dome, a brim that lands on his brow, a crest and a sorry plume
  const h = holder(B.head, [0, 1.08, 0.02]);
  const helm = new THREE.Group();
  helm.position.set(0, 1.6, -0.03);
  helm.rotation.set(-0.06, 0, 0.07);
  h.add(helm);
  const dome = mesh(lathe([[0.625, -0.02], [0.632, 0.03], [0.618, 0.12], [0.575, 0.25], [0.48, 0.39], [0.33, 0.49], [0.15, 0.545], [0, 0.555]], 44), steel, helm);
  dome.scale.z = 0.95;
  const brim = mesh(new THREE.TorusGeometry(0.632, 0.028, 10, 48), steelD, helm, [0, 0.0, 0], [Math.PI / 2, 0, 0]);
  brim.scale.y = 0.95;
  // back skirt of the helmet
  const skirt = mesh(lathe([[0.63, 0], [0.66, -0.12], [0.7, -0.26], [0.72, -0.27]], 30, Math.PI * 0.62, Math.PI * 0.76), steel, helm);
  skirt.scale.z = 0.95;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.05 + i * 0.1125);
    mesh(new THREE.SphereGeometry(0.018, 10, 8), brass, helm, [Math.cos(a) * 0.642, 0.045, Math.sin(a) * 0.61]);
  }
  mesh(new THREE.TorusGeometry(0.545, 0.022, 8, 30, Math.PI * 0.86), steelD, helm, [0, 0.03, 0], [0, Math.PI / 2, 0.22]);
  // plume: a few soft feathers, one of them given up
  const plume = new THREE.Group();
  plume.position.set(0, 0.55, -0.05);
  helm.add(plume);
  mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.09, 12), brass, plume, [0, 0.02, 0]);
  for (let i = 0; i < 16; i++) {
    // a proper ostrich feather, once
    const k = i / 15;
    for (const w of [-1, 0, 1]) {
      const f = mesh(new THREE.SphereGeometry(0.1, 10, 8), i > 12 ? cream : cloth, plume, [w * (0.045 + 0.02 * Math.sin(k * 3)) + 0.05 * k, 0.09 + 0.36 * Math.sin(k * 1.9), -0.03 - 0.62 * k * k]);
      f.scale.set(0.34, 0.62 - 0.2 * k, 0.75);
      f.rotation.set(-0.5 - 1.5 * k, 0, w * -0.55);
    }
  }
  // visor on a hinge
  const visor = new THREE.Group();
  visor.position.set(0, 0.03, -0.02);
  helm.add(visor);
  const vz = lathe([[0.655, -0.3], [0.675, -0.2], [0.672, -0.05], [0.655, 0.05]], 34, -Math.PI * 0.3, Math.PI * 0.6);
  mesh(vz, steel, visor);
  for (const y of [-0.12, -0.19]) mesh(new THREE.TorusGeometry(0.679, 0.013, 6, 30, Math.PI * 0.42), black, visor, [0, y, 0], [Math.PI / 2, 0, Math.PI * 0.29]);
  for (const s of [1, -1]) mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 18), brass, helm, [s * 0.66, 0.04, 0.05], [0, 0, Math.PI / 2]);

  // breastplate, dented, with the coat of arms: one paw
  const c = holder(B.chest, [0, 0.72, 0]);
  const plate = mesh(lathe([[0.3, 1.1], [0.36, 1.06], [0.43, 0.97], [0.475, 0.82], [0.485, 0.68], [0.47, 0.6]], 44), steel, c);
  plate.scale.z = 0.98;
  mesh(new THREE.TorusGeometry(0.315, 0.032, 10, 36), brass, c, [0, 1.1, 0], [Math.PI / 2, 0, 0]);
  mesh(new THREE.TorusGeometry(0.476, 0.017, 8, 44), steelD, c, [0, 0.605, 0], [Math.PI / 2, 0, 0]);
  const paw = new THREE.Group();
  paw.position.set(0, 0.8, 0.472);
  paw.rotation.x = -0.1;
  c.add(paw);
  mesh(new THREE.SphereGeometry(0.066, 18, 12), cloth, paw, [0, -0.02, 0]).scale.set(1.15, 0.9, 0.25);
  for (const [x, y] of [[-0.082, 0.05], [-0.03, 0.09], [0.03, 0.09], [0.082, 0.05]]) mesh(new THREE.SphereGeometry(0.03, 12, 10), cloth, paw, [x, y, 0]).scale.z = 0.3;
  for (const s of [1, -1]) mesh(new THREE.BoxGeometry(0.05, 0.02, 0.3), leather, c, [s * 0.47, 0.75, -0.02], [0, 0, s * 0.1]);

  // mail at the neck, buckles at the sides, rivets, and every dent he has a story for
  for (let r = 0; r < 3; r++) for (let i = 0; i < 34; i++) mesh(new THREE.TorusGeometry(0.021, 0.0055, 5, 9), r % 2 ? steelD : steel, c, [Math.sin((i + (r % 2) * 0.5) * 0.1848) * (0.3 + r * 0.022), 1.085 - r * 0.034, Math.cos((i + (r % 2) * 0.5) * 0.1848) * (0.3 + r * 0.022)], [1.1, (i + (r % 2) * 0.5) * 0.1848, r % 2 ? 0.7 : -0.7]);
  for (let i = 0; i < 18; i++) mesh(new THREE.SphereGeometry(0.0125, 8, 6), brass, c, [Math.sin(i * 0.349) * 0.487, 0.645, Math.cos(i * 0.349) * 0.478]);
  mesh(new THREE.TorusGeometry(0.437, 0.0085, 6, 44), brass, c, [0, 0.96, 0], [Math.PI / 2, 0, 0]);
  for (const s of [1, -1]) mesh(new THREE.TorusGeometry(0.028, 0.007, 5, 4), brass, c, [s * 0.495, 0.75, 0.05], [0, s * 1.4, Math.PI / 4]);
  for (const [x, y, z, k] of [[0.24, 0.72, 0.41, 0.05], [-0.31, 0.9, 0.3, 0.035], [0.1, 0.64, 0.475, 0.028]]) mesh(new THREE.SphereGeometry(k, 12, 8), steelD, c, [x, y, z], [0, x * 2, 0]).scale.set(1, 0.7, 0.2);

  // skirt of plates on the hips
  const k = holder(B.hips, [0, 0.4, 0]);
  [[0.5, 0.62, 0.53, 0.5], [0.535, 0.52, 0.565, 0.4], [0.565, 0.42, 0.59, 0.31]].forEach(([r1, y1, r2, y2], i) => {
    const m = mesh(lathe([[r1, y1], [(r1 + r2) / 2 + 0.008, (y1 + y2) / 2], [r2, y2]], 44), i % 2 ? steelD : steel, k);
    m.scale.z = 0.97;
  });
  mesh(new THREE.TorusGeometry(0.512, 0.024, 8, 44), leather, k, [0, 0.6, 0], [Math.PI / 2, 0, 0]);
  mesh(new THREE.BoxGeometry(0.11, 0.085, 0.03), brass, k, [0, 0.6, 0.51]);

  // shoulders
  const pauldron = (g: THREE.Group, x: number) => {
    const s = Math.sign(x);
    for (let i = 0; i < 3; i++) {
      const p = mesh(new THREE.SphereGeometry(0.215 - i * 0.012, 26, 12, 0, Math.PI * 2, 0, 1.25), i % 2 ? steelD : steel, g, [x + s * i * 0.055, 0.945 - i * 0.075, 0.02 + i * 0.012], [0, 0, -s * (0.55 + i * 0.22)]);
      p.scale.set(1, 0.9, 1.05);
    }
    mesh(new THREE.SphereGeometry(0.028, 12, 10), brass, g, [x + s * 0.13, 1.1, 0.02]);
  };
  pauldron(holder(B.armU, [-0.3, 0.92, 0.02]), -0.36);
  pauldron(holder(B.bioU, [0.31, 0.91, 0.02]), 0.37);
  // knees
  for (const [b, s] of [[B.legL, 1], [B.legR, -1]] as [THREE.Object3D, number][]) {
    const g = holder(b, [0.2 * s, 0.36, 0.03]);
    mesh(new THREE.SphereGeometry(0.135, 20, 12, 0, Math.PI * 2, 0, 1.3), steel, g, [0.23 * s, 0.24, 0.16], [Math.PI / 2 - 0.2, 0, 0]).scale.set(1, 0.7, 1.1);
    mesh(new THREE.SphereGeometry(0.022, 10, 8), brass, g, [0.23 * s, 0.24, 0.258]);
    for (const a of [-0.5, 0.5]) mesh(new THREE.SphereGeometry(0.011, 8, 6), brass, g, [0.23 * s + 0.1 * a, 0.29, 0.235]);
  }

  // sword: two-handed, and longer than he is tall
  const sword = new THREE.Group();
  const blade = new THREE.Shape();
  blade.moveTo(-0.075, 0); blade.lineTo(-0.06, 1.42); blade.lineTo(0, 1.6); blade.lineTo(0.06, 1.42); blade.lineTo(0.075, 0); blade.closePath();
  const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.022, bevelSegments: 1 });
  bg.translate(0, 0.2, -0.006);
  mesh(bg, std({ color: '#d7dce4', roughness: 0.2, metalness: 0.92 }), sword);
  mesh(new THREE.BoxGeometry(0.028, 1.15, 0.05), steelD, sword, [0, 0.8, 0]);
  mesh(new THREE.BoxGeometry(0.6, 0.06, 0.075), brass, sword, [0, 0.18, 0]);
  for (const s of [1, -1]) mesh(new THREE.SphereGeometry(0.05, 14, 10), brass, sword, [s * 0.3, 0.18, 0]);
  mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.46, 14), leather, sword, [0, -0.06, 0]);
  for (let i = 0; i < 5; i++) mesh(new THREE.TorusGeometry(0.037, 0.007, 6, 16), brass, sword, [0, -0.24 + i * 0.09, 0], [Math.PI / 2, 0, 0]);
  mesh(new THREE.SphereGeometry(0.066, 16, 12), brass, sword, [0, -0.32, 0]);
  rig.root.add(sword); // the animator puts it in his paw or on his back
  parts.push(sword);

  // shield
  const shield = new THREE.Group();
  const sh = (k0: number) => {
    const s = new THREE.Shape();
    s.moveTo(-0.42 * k0, 0.42 * k0); s.quadraticCurveTo(0, 0.52 * k0, 0.42 * k0, 0.42 * k0); s.lineTo(0.42 * k0, 0);
    s.quadraticCurveTo(0.38 * k0, -0.4 * k0, 0, -0.66 * k0); s.quadraticCurveTo(-0.38 * k0, -0.4 * k0, -0.42 * k0, 0); s.closePath();
    return s;
  };
  mesh(new THREE.ExtrudeGeometry(sh(1), { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 16 }), steelD, shield);
  mesh(new THREE.ExtrudeGeometry(sh(0.86), { depth: 0.03, bevelEnabled: false, curveSegments: 16 }), cloth, shield, [0, 0, 0.05]);
  mesh(new THREE.SphereGeometry(0.13, 20, 12), cream, shield, [0, -0.08, 0.08]).scale.set(1.15, 0.9, 0.2);
  for (const [x, y] of [[-0.17, 0.07], [-0.062, 0.15], [0.062, 0.15], [0.17, 0.07]]) mesh(new THREE.SphereGeometry(0.058, 14, 10), cream, shield, [x, y, 0.08]).scale.z = 0.25;
  rig.root.add(shield);
  parts.push(shield);

  let on = false;
  const a: Armor = {
    visor, sword, shield,
    get on() { return on; },
    show(v) {
      on = v;
      parts.forEach((p) => (p.visible = v));
    },
    setVisor(v) {
      visor.rotation.x = -1.25 + v * 1.25;
    },
    setArms(sw, shd) {
      sword.visible = on && sw;
      shield.visible = on && shd;
    },
    dispose: () => trash.forEach((t) => t.dispose()),
  };
  a.show(false);
  a.setVisor(0);
  return a;
}
