import * as THREE from 'three';
import anchors from './anchors.json';
import { furGeometry, furMaterial, furUniforms, type FurUniforms, type ModelData } from './fur';

// Foküs himself: a skeleton, the fur, and everything that is sewn, glued or
// bolted onto it. Built in code; the only file is the mesh made by
// scripts/fokus/build-model.mjs.

export const BONES = ['hips', 'chest', 'head', 'earL', 'earR', 'armU', 'armL', 'bioU', 'bioL', 'legL', 'legR', 'footL', 'footR', 'stub'] as const;
export type BoneName = (typeof BONES)[number];
export const REST: Record<BoneName, [number, number, number]> = {
  hips: [0, 0.4, 0],
  chest: [0, 0.72, 0],
  head: [0, 1.08, 0.02],
  earL: [0.31, 1.74, -0.05],
  earR: [-0.31, 1.74, -0.05],
  armU: [-0.3, 0.92, 0.02],
  armL: [-0.455, 0.715, 0.09],
  bioU: [0.31, 0.91, 0.02],
  bioL: [0.47, 0.71, 0.09],
  legL: [0.2, 0.36, 0.03],
  legR: [-0.2, 0.36, 0.03],
  footL: [0.24, 0.14, 0.05],
  footR: [-0.24, 0.14, 0.05],
  stub: [0, 0.43, -0.3],
};
export const PARENT: Partial<Record<BoneName, BoneName>> = {
  chest: 'hips', head: 'chest', earL: 'head', earR: 'head', armU: 'chest', armL: 'armU', bioU: 'chest', bioL: 'bioU',
  legL: 'hips', legR: 'hips', footL: 'legL', footR: 'legR', stub: 'hips',
};

export interface Eye {
  group: THREE.Group;
  ball: THREE.Group;
  upper: THREE.Object3D;
  lower: THREE.Object3D;
}

export interface Rig {
  root: THREE.Group;
  bones: Record<BoneName, THREE.Bone>;
  rest: Record<BoneName, THREE.Vector3>;
  eyes: [Eye, Eye]; // his left (+x), his right (-x)
  mouth: THREE.Object3D;
  mouthLine: THREE.Object3D;
  led: THREE.MeshStandardMaterial;
  whiskers: THREE.Object3D[];
  /** all six of them, from before */
  fresh: THREE.Group;
  fingers: THREE.Object3D[];
  fur: FurUniforms;
  body: THREE.SkinnedMesh;
  grip: THREE.Object3D; // things held in the metal paw
  gripSoft: THREE.Object3D; // things held in the soft paw
  hatch: THREE.Object3D; // flap on the metal forearm
  /** lets the upper arm grow a little to reach something */
  stretch(h: 'soft' | 'bio', k: number): void;
  dispose(): void;
}

const v3 = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]);

function tube(points: THREE.Vector3[], r0: number, r1: number, mat: THREE.Material, seg = 14, rad = 6): THREE.Mesh {
  const curve = points.length > 2 ? new THREE.CatmullRomCurve3(points) : new THREE.LineCurve3(points[0], points[1]);
  const g = new THREE.TubeGeometry(curve as THREE.Curve<THREE.Vector3>, seg, 1, rad, false);
  // taper: pull each ring toward its centre
  const pos = g.attributes.position;
  const c = new THREE.Vector3();
  const q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const r = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= rad; j++) {
      const k = i * (rad + 1) + j;
      q.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, q.x, q.y, q.z);
    }
  }
  return new THREE.Mesh(g, mat);
}

function between(a: THREE.Vector3, b: THREE.Vector3, geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  // geometry is built along +y, unit length, base at the origin
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(a);
  const d = b.clone().sub(a);
  m.scale.y = d.length();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
const rod = (r: number, r2 = r, seg = 14) => new THREE.CylinderGeometry(r2, r, 1, seg).translate(0, 0.5, 0);

export function buildRig(data: ModelData, shells = 14): Rig {
  const trash: { dispose(): void }[] = [];
  const root = new THREE.Group();
  root.name = 'fokus';
  const bones = {} as Record<BoneName, THREE.Bone>;
  const rest = {} as Record<BoneName, THREE.Vector3>;
  for (const n of BONES) {
    const b = new THREE.Bone();
    b.name = n;
    const par = PARENT[n];
    const at = v3(REST[n]);
    b.position.copy(par ? at.clone().sub(v3(REST[par])) : at);
    rest[n] = b.position.clone();
    bones[n] = b;
    (par ? bones[par] : root).add(b);
  }
  root.updateMatrixWorld(true);

  // ---- fur
  const u = furUniforms();
  const geo = furGeometry(data, shells);
  const furMat = furMaterial(u);
  const body = new THREE.SkinnedMesh(geo, furMat);
  body.frustumCulled = false;
  root.add(body);
  body.bind(new THREE.Skeleton(BONES.map((n) => bones[n])), new THREE.Matrix4());
  trash.push(geo, furMat);

  // ---- materials
  const std = (o: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(o);
    trash.push(m);
    return m;
  };
  const M = {
    thread: std({ color: '#2a2530', roughness: 0.85 }),
    threadRed: std({ color: '#a8323c', roughness: 0.8 }),
    glass: std({ color: '#0c090d', roughness: 0.06, metalness: 0, envMapIntensity: 1.3 }),
    iris: std({ color: '#7d3a1e', roughness: 0.12, envMapIntensity: 1.1 }),
    glint: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    lid: std({ color: '#d9d5e2', roughness: 1 }),
    nose: std({ color: '#17131a', roughness: 0.38 }),
    whisker: std({ color: '#4a4452', roughness: 0.5 }),
    mouth: std({ color: '#4a1a24', roughness: 0.9 }),
    tongue: std({ color: '#e08a92', roughness: 0.8 }),
    pad: std({ color: '#5b5260', roughness: 0.55 }),
    steel: std({ color: '#aeb4bd', roughness: 0.28, metalness: 0.95 }),
    dark: std({ color: '#2b2c33', roughness: 0.42, metalness: 0.7 }),
    shellW: std({ color: '#eceef2', roughness: 0.32, metalness: 0.15 }),
    rubber: std({ color: '#17161b', roughness: 0.62, metalness: 0.1 }),
    brass: std({ color: '#c89b4a', roughness: 0.3, metalness: 0.95 }),
    leather: std({ color: '#6b4630', roughness: 0.75 }),
    led: std({ color: '#0e3a38', emissive: '#4fe3d2', emissiveIntensity: 1.6, roughness: 0.4 }),
  };
  trash.push(M.glint);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);
  const sph = (r: number, s = 24) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));
  const group = (b: BoneName) => {
    const g = new THREE.Group();
    g.position.copy(v3(REST[b])).negate();
    bones[b].add(g);
    return g; // children use rest-pose coordinates
  };

  const headG = group('head');

  // ---- eyes: glass safety eyes behind heavy, sewn-on lids
  const eyes = [1, -1].map((s) => {
    const g = new THREE.Group();
    g.position.set(0.205 * s, 1.452, 0.33);
    g.rotation.set(-0.04, 0.3 * s, 0);
    headG.add(g);
    const R = 0.102;
    const ball = new THREE.Group();
    g.add(ball);
    ball.add(mesh(sph(R, 32), M.glass));
    const iris = mesh(new THREE.SphereGeometry(R * 1.004, 32, 10, 0, Math.PI * 2, 0, 0.86), M.iris);
    iris.rotation.x = Math.PI / 2;
    const pupil = mesh(new THREE.SphereGeometry(R * 1.01, 32, 10, 0, Math.PI * 2, 0, 0.56), M.glass);
    pupil.rotation.x = Math.PI / 2;
    ball.add(iris, pupil);
    const gl = mesh(sph(0.017, 12), M.glint);
    gl.position.set(-0.03, 0.018, R * 0.965);
    gl.scale.z = 0.35;
    const gl2 = mesh(sph(0.009, 10), M.glint);
    gl2.position.set(0.032, -0.034, R * 0.925);
    gl2.scale.z = 0.35;
    g.add(gl, gl2);
    const lidGeo = new THREE.SphereGeometry(R * 1.1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const mkLid = (flip: boolean) => {
      const h = new THREE.Group(); // tilt holder
      const l = new THREE.Group();
      l.add(mesh(lidGeo, M.lid));
      const lash = mesh(new THREE.TorusGeometry(R * 1.1, 0.0075, 8, 36, Math.PI), M.thread);
      lash.rotation.x = Math.PI / 2;
      l.add(lash);
      if (flip) l.rotation.z = Math.PI;
      h.add(l);
      g.add(h);
      return h;
    };
    const upper = mkLid(false);
    const lower = mkLid(true);
    return { group: g, ball, upper, lower } as Eye;
  }) as [Eye, Eye];

  // ---- nose, mouth, whiskers
  const nose = mesh(sph(0.062, 28), M.nose);
  nose.position.copy(v3(anchors.nose.p)).add(new THREE.Vector3(0, 0.004, -0.004));
  nose.scale.set(1.12, 0.8, 0.72);
  nose.rotation.x = -0.35;
  headG.add(nose);
  const mouthLine = new THREE.Group();
  for (const l of anchors.mouth) mouthLine.add(tube(l.map((p) => v3(p).add(new THREE.Vector3(0, 0, 0.013))), 0.0085, 0.0065, M.thread, 16));
  headG.add(mouthLine);
  const mouth = new THREE.Group();
  mouth.position.copy(v3(anchors.mouthOpen.p)).add(new THREE.Vector3(0, 0.012, -0.012));
  const hole = mesh(sph(0.052, 20), M.mouth);
  hole.scale.set(1, 1, 0.55);
  hole.position.y = -0.042;
  const tongue = mesh(sph(0.032, 16), M.tongue);
  tongue.position.set(0, -0.066, 0.012);
  tongue.scale.set(1, 0.6, 0.6);
  mouth.add(hole, tongue);
  mouth.scale.set(1, 0.001, 1);
  mouth.rotation.x = 0.35;
  headG.add(mouth);

  // left/right, top to bottom. 1 = whole, below 1 = chewed that short, 0 = gone
  const whiskers: THREE.Object3D[] = [];
  const fresh = new THREE.Group();
  fresh.visible = false;
  headG.add(fresh);
  const chewed = [0.42, 1, 0, 1, 0.55, 0.9];
  anchors.whiskers.forEach((w, i) => {
    const s = i < 3 ? -1 : 1;
    const row = i % 3;
    const p = v3(w.p);
    const dot = mesh(sph(0.0085, 10), M.thread);
    dot.position.copy(p);
    headG.add(dot);
    const L = chewed[i];
    const old = new THREE.Vector3(s, 0.26 - row * 0.26, 0.12).normalize();
    const hair = tube([0, 0.4, 0.75, 1].map((t) => old.clone().multiplyScalar(0.5 * t).add(new THREE.Vector3(0, -0.07 * t * t, -0.1 * t * t))), 0.0068, 0.0016, M.whisker, 16, 5);
    hair.position.copy(p);
    fresh.add(hair);
    if (!L) return;
    const g = new THREE.Group();
    g.position.copy(p);
    const dir = new THREE.Vector3(s * 1, 0.26 - row * 0.26, 0.12).normalize();
    const full = 0.46 * L;
    const pts = [0, 0.4, 0.75, 1].map((t) => dir.clone().multiplyScalar(full * t).add(new THREE.Vector3(0, -0.07 * t * t * L, -0.1 * t * t)));
    if (L < 0.95) {
      // the chewed ones: kinked, with a frayed end
      pts[2].y += 0.022;
      pts[3].y -= 0.02;
    }
    g.add(tube(pts, 0.0062, L < 0.95 ? 0.005 : 0.0014, M.whisker, 16, 5));
    if (L < 0.95) {
      const end = pts[3];
      for (const a of [0.5, -0.6]) g.add(tube([end, end.clone().add(new THREE.Vector3(s * 0.026, a * 0.03, 0.006))], 0.003, 0.001, M.whisker, 3, 4));
    }
    headG.add(g);
    whiskers.push(g);
  });

  // ---- toes and soles
  const feet = { L: group('footL'), R: group('footR') };
  anchors.toes.forEach((l, i) => (i < 2 ? feet.L : feet.R).add(tube(l.map((p) => v3(p).add(new THREE.Vector3(0, 0, 0.012))), 0.006, 0.006, M.pad, 8, 5)));
  for (const s of [1, -1]) {
    const f = s > 0 ? feet.L : feet.R;
    const big = mesh(sph(0.07, 20), M.pad);
    big.position.set(0.245 * s, -0.002, 0.1);
    big.scale.set(1, 0.16, 0.85);
    f.add(big);
    for (const [x, z] of [[-0.075, 0.225], [0, 0.262], [0.075, 0.225]]) {
      const t = mesh(sph(0.03, 14), M.pad);
      t.position.set((0.245 + x) * s, 0.0, z);
      t.scale.y = 0.3;
      f.add(t);
    }
  }

  // ---- where the tail was: a patch, a row of angry stitches, some stuffing
  const st = group('stub');
  const cap = new THREE.Group();
  cap.position.set(0, 0.503, -0.548);
  cap.lookAt(new THREE.Vector3(0, 0.503 + 0.34, -0.548 - 0.94));
  const patch = mesh(new THREE.CircleGeometry(0.106, 28), std({ color: '#d9d2dc', roughness: 1 }));
  patch.position.z = 0.002;
  cap.add(patch);
  const seam = [-0.085, -0.045, 0.0, 0.045, 0.085];
  cap.add(tube([new THREE.Vector3(-0.1, 0.012, 0.007), new THREE.Vector3(-0.03, -0.006, 0.009), new THREE.Vector3(0.04, 0.01, 0.009), new THREE.Vector3(0.1, -0.006, 0.007)], 0.0055, 0.0055, M.threadRed, 16, 5));
  seam.forEach((x, i) => {
    const t = 0.036 + (i % 2) * 0.012;
    const a = i === 3 ? 0.7 : (i % 2 ? 0.25 : -0.2);
    cap.add(tube([new THREE.Vector3(x - a * 0.03, -t, 0.007), new THREE.Vector3(x, 0, 0.018), new THREE.Vector3(x + a * 0.03, t, 0.007)], 0.0055, 0.0055, M.threadRed, 6, 5));
  });
  for (let i = 0; i < 5; i++) {
    const f = mesh(sph(0.016 + (i % 3) * 0.006, 8), M.lid);
    f.position.set(0.075 + (i % 2) * 0.03, 0.028 - i * 0.013, 0.004);
    cap.add(f);
  }
  st.add(cap);

  // ---- the arm the war took, and the one that replaced it
  const ch = group('chest');
  const ring = anchors.shoulder;
  ring.forEach((a, i) => {
    // big uneven stitches around the seam
    const n = v3(a.n);
    const out = new THREE.Vector3(0.62, -0.77, 0.15).normalize();
    out.addScaledVector(n, -out.dot(n)).normalize(); // lie flat on the shoulder
    const p = v3(a.p).addScaledVector(n, 0.016).addScaledVector(out, -0.035);
    const L = 0.034 + (i % 3) * 0.007;
    ch.add(tube([p.clone().addScaledVector(out, L), p.clone().addScaledVector(n, 0.016), p.clone().addScaledVector(out, -L)], 0.0062, 0.0062, M.threadRed, 6, 5));
  });
  const S = v3([0.335, 0.885, 0.025]);
  const E = v3([0.485, 0.695, 0.09]);
  const H = v3([0.56, 0.48, 0.2]);
  const up = group('bioU');
  const axisU = E.clone().sub(S).normalize();
  const cup = mesh(
    new THREE.LatheGeometry([[0.0, -0.035], [0.098, -0.035], [0.124, -0.012], [0.127, 0.03], [0.108, 0.062], [0.075, 0.08], [0, 0.084]].map(([x, y]) => new THREE.Vector2(x, y)), 36),
    M.shellW,
  );
  cup.position.copy(S);
  cup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisU);
  up.add(cup);
  const band = mesh(new THREE.TorusGeometry(0.1265, 0.0085, 10, 40), M.brass);
  band.position.copy(S).addScaledVector(axisU, 0.018);
  band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axisU);
  up.add(band);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const r = mesh(sph(0.0105, 10), M.steel);
    r.position.set(Math.cos(a) * 0.119, 0.046, Math.sin(a) * 0.119);
    cup.add(r);
  }
  // (rods, pistons and cable can slide out a little when he reaches)
  const slide = new THREE.Group();
  up.add(slide);
  slide.add(between(S.clone().addScaledVector(axisU, 0.06), E, rod(0.034, 0.03), M.dark));
  // two pistons and a cable that does not quite match
  const side = new THREE.Vector3(0, 0, 1).cross(axisU).normalize();
  const fwd = axisU.clone().cross(side).normalize();
  for (const k of [1, -1]) {
    const a = S.clone().addScaledVector(axisU, 0.07).addScaledVector(side, 0.055 * k).addScaledVector(fwd, 0.012);
    const b = E.clone().addScaledVector(side, 0.045 * k);
    const mid = a.clone().lerp(b, 0.55);
    slide.add(between(a, mid, rod(0.0185), M.steel), between(mid, b, rod(0.0105), M.brass));
  }
  slide.add(tube([S.clone().addScaledVector(axisU, 0.06).addScaledVector(fwd, 0.06), S.clone().lerp(E, 0.55).addScaledVector(fwd, 0.105), E.clone().addScaledVector(fwd, 0.055)], 0.0095, 0.0095, M.threadRed, 14, 7));

  const lo = group('bioL');
  const hub = mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.115, 28), M.dark);
  hub.position.copy(E);
  hub.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), side);
  lo.add(hub);
  for (const k of [1, -1]) {
    const plate = mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.014, 28), M.steel);
    plate.position.y = 0.063 * k;
    const bolt = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 6), M.brass);
    bolt.position.y = 0.074 * k;
    hub.add(plate, bolt);
  }
  const axisL = H.clone().sub(E).normalize();
  const fore = new THREE.Group();
  fore.position.copy(E);
  fore.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisL);
  lo.add(fore);
  const fl = E.distanceTo(H);
  const shellG = new THREE.LatheGeometry([[0.045, 0.045], [0.078, 0.05], [0.092, 0.085], [0.09, 0.13], [0.074, fl - 0.045], [0.05, fl - 0.035]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  fore.add(mesh(shellG, M.shellW));
  const strip = mesh(new THREE.TorusGeometry(0.0915, 0.007, 8, 40, Math.PI * 1.25), M.led);
  strip.rotation.x = Math.PI / 2;
  strip.rotation.z = -Math.PI * 0.1;
  strip.position.y = 0.108;
  fore.add(strip);
  // field repair: a leather strap with a buckle
  const strap = mesh(new THREE.CylinderGeometry(0.0885, 0.0945, 0.034, 32, 1, true), M.leather);
  strap.material.side = THREE.DoubleSide;
  strap.position.y = 0.155;
  fore.add(strap);
  const buckle = mesh(new THREE.TorusGeometry(0.017, 0.0045, 6, 4), M.brass);
  buckle.position.set(0.02, 0.155, 0.092);
  buckle.rotation.z = Math.PI / 4;
  fore.add(buckle);
  // a flap over the works: wires, a cell that glows, and the screw that always comes loose
  const bay = new THREE.Group();
  bay.position.set(-0.052, 0.1, 0.071);
  bay.rotation.set(0.06, -0.62, 0);
  fore.add(bay);
  const pit = mesh(new THREE.BoxGeometry(0.066, 0.084, 0.01), M.rubber);
  bay.add(pit);
  for (const [x, c] of [[-0.018, '#d4524a'], [0, '#e0b23f'], [0.018, '#4fa3d8']] as [number, string][]) bay.add(tube([new THREE.Vector3(x, -0.034, 0.008), new THREE.Vector3(x + 0.008, -0.01, 0.016), new THREE.Vector3(x - 0.008, 0.012, 0.014), new THREE.Vector3(x, 0.034, 0.008)], 0.0042, 0.0042, std({ color: c, roughness: 0.5 }), 12, 6));
  const cell = mesh(new THREE.CapsuleGeometry(0.008, 0.02, 4, 10), M.led);
  cell.position.set(0.022, 0.0, 0.012);
  bay.add(cell);
  const hatch = new THREE.Group();
  hatch.position.set(0, 0.046, 0.014);
  bay.add(hatch);
  const flap = mesh(new THREE.BoxGeometry(0.078, 0.094, 0.009), M.shellW);
  flap.position.set(0, -0.046, 0);
  hatch.add(flap);
  for (const [x, y] of [[-0.03, -0.082], [0.03, -0.082]]) {
    const r = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 8), M.brass);
    r.position.set(x, y, 0.006);
    r.rotation.x = Math.PI / 2;
    hatch.add(r);
  }
  const hinge = mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.074, 10), M.brass);
  hinge.rotation.z = Math.PI / 2;
  hatch.add(hinge);
  const wrist = mesh(new THREE.TorusGeometry(0.052, 0.014, 10, 28), M.brass);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.y = fl - 0.03;
  fore.add(wrist);

  // the paw stays black, he insisted
  const palm = mesh(sph(0.098, 28), M.rubber);
  palm.position.y = fl + 0.045;
  palm.scale.set(1, 0.92, 0.86);
  fore.add(palm);
  const palmPlate = mesh(new THREE.SphereGeometry(0.1, 28, 12, 0, Math.PI * 2, 0, 0.95), M.dark);
  palmPlate.position.copy(palm.position);
  palmPlate.scale.set(0.95, 0.9, 0.9);
  palmPlate.rotation.x = Math.PI / 2;
  fore.add(palmPlate);
  const fingers: THREE.Object3D[] = [];
  const mkFinger = (x: number, z: number, rx: number, rz: number, l: number) => {
    const g = new THREE.Group();
    g.position.set(x, fl + 0.045 + (l > 0.05 ? 0.062 : 0.01), z);
    g.rotation.set(rx, 0, rz);
    const k = mesh(sph(0.03, 14), M.steel);
    const a = mesh(new THREE.CapsuleGeometry(0.031, l, 6, 14), M.rubber);
    a.position.y = l * 0.75;
    const tip = mesh(sph(0.0205, 12), M.pad);
    tip.position.set(0, l * 1.25, 0.017);
    g.add(k, a, tip);
    fore.add(g);
    fingers.push(g);
  };
  mkFinger(-0.058, 0.012, 0.22, 0.26, 0.052);
  mkFinger(0, 0.018, 0.22, 0, 0.056);
  mkFinger(0.058, 0.012, 0.22, -0.26, 0.052);
  mkFinger(-0.085, 0.045, 0.65, 0.95, 0.04); // thumb
  const grip = new THREE.Group();
  grip.position.set(0, fl + 0.1, 0.09);
  fore.add(grip);

  const gripSoft = new THREE.Group();
  gripSoft.position.set(-0.53, 0.45, 0.37);
  group('armL').add(gripSoft);

  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m !== body) {
      m.frustumCulled = false;
      trash.push(m.geometry);
    }
  });

  const eU = v3(REST.bioL).sub(v3(REST.bioU));
  const stretch = (h: 'soft' | 'bio', k: number) => {
    if (h === 'soft') bones.armL.position.copy(rest.armL).multiplyScalar(k);
    else {
      bones.bioL.position.copy(rest.bioL).multiplyScalar(k);
      // slide the rods out along the arm by the same amount
      const add = eU.length() * (k - 1);
      const len = E.distanceTo(S);
      const f = (len + add) / len;
      slide.matrixAutoUpdate = false;
      slide.matrix.makeTranslation(S.x, S.y, S.z);
      const q = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisU));
      slide.matrix.multiply(q).multiply(new THREE.Matrix4().makeScale(1, f, 1)).multiply(q.clone().invert()).multiply(new THREE.Matrix4().makeTranslation(-S.x, -S.y, -S.z));
    }
  };

  return {
    hatch, stretch,
    root, bones, rest, eyes, mouth, mouthLine, led: M.led, whiskers, fresh, fingers, fur: u, body, grip, gripSoft,
    dispose: () => trash.forEach((t) => t.dispose()),
  };
}
