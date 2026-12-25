import * as THREE from 'three';
import { box, cyl, disposePaint, geo, glow, group, LATHE, paint, patch, put, SPH, sph, TOR, TUBE } from './paint';
import type { Rig } from './rig';
import type { Look, Stage } from './stage';
import { makeActor, moveActor, type Actor } from './world';

// A press conference. A lectern, too many microphones, a suit with one sleeve,
// and the backs of some heads. It takes a quarter of a minute and says nothing.

export type Beat = 'paper' | 'tap' | 'breath' | 'fart' | 'hush' | 'noise' | 'turn' | 'say' | 'done';
/** when things happen, in seconds. The silence is the joke, so it is the longest part. */
export const BEATS: [number, Beat][] = [[0.5, 'paper'], [1.7, 'paper'], [3.3, 'tap'], [4.6, 'breath'], [6.5, 'fart'], [7.7, 'hush'], [10, 'noise'], [11.3, 'turn'], [13.2, 'say'], [15.4, 'done']];
export const at = (b: Beat) => BEATS.find((x) => x[1] === b)![0];

/** the audience, from the left: who, where, how high the top of it comes, how big */
const HEADS: [string, number, number, number][] = [['king', -0.66, 0.62, 0.5], ['cat', -0.33, 0.4, 0.75], ['hen', -0.04, 0.5, 0.8], ['goose', 0.27, 0.62, 0.72], ['dent', 0.66, 0.6, 0.5]];
const HALL: Look = { key: '#ffe9c8', keyPower: 0.78, sky: '#8f86b8', ground: '#5c4658', rim: '#ffd9a0', rimPower: 0.5, env: 0.32 };

/** The suit. The tailor did one sleeve, saw the other arm and went home. */
export function buildSuit(rig: Rig): { parts: THREE.Object3D[]; dispose(): void } {
  const trash: { dispose(): void }[] = [], parts: THREE.Object3D[] = [];
  const mat = (color: string, stuff: Parameters<typeof patch>[1] = 'cloth') => { const m = patch(new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide }), stuff, { grounded: false }); trash.push(m); return m; };
  const navy = mat('#2b3352'), dark = mat('#1f2540'), white = mat('#f7f3ea'), red = mat('#b3303d'), gold = mat('#d9b04a', 'metal');
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, a: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0]) => {
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false; o.castShadow = o.receiveShadow = true;
    o.position.set(...a); o.rotation.set(...r); p.add(o); trash.push(g);
    return o;
  };
  const holder = (b: THREE.Object3D, at_: [number, number, number]) => { const g = new THREE.Group(); g.position.set(-at_[0], -at_[1], -at_[2]); b.add(g); parts.push(g); return g; };
  const lathe = (pts: number[][], a0: number, a1: number) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48, a0, a1);
  const c = holder(rig.bones.chest, [0, 0.72, 0]);
  // shirt, then the jacket over it with a gap down the front
  mesh(lathe([[0.29, 1.1], [0.36, 1.04], [0.42, 0.94], [0.455, 0.8], [0.46, 0.55]], -0.62, 1.24), white, c);
  mesh(lathe([[0.3, 1.11], [0.375, 1.05], [0.44, 0.95], [0.485, 0.8], [0.5, 0.62], [0.5, 0.46]], 0.36, Math.PI * 2 - 0.72), navy, c);
  const flap = (s: 1 | -1) => {
    const q = new THREE.Shape();
    q.moveTo(0, 0); q.lineTo(0.15, -0.05); q.lineTo(0.125, -0.12); q.lineTo(0.17, -0.15); q.lineTo(0.03, -0.42); q.closePath();
    const o = mesh(new THREE.ExtrudeGeometry(q, { depth: 0.014, bevelEnabled: false }), dark, c, [s * 0.09, 1.07, 0.35], [0.3, s * 0.36, 0]);
    o.scale.x = s;
  };
  flap(1); flap(-1);
  for (const s of [1, -1]) { const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(0.14, 0.03); q.lineTo(0.05, -0.1); q.closePath(); mesh(new THREE.ShapeGeometry(q), white, c, [s * 0.012, 1.085, 0.385], [0.2, s * 0.3, 0]).scale.x = s; }
  const tie = new THREE.Shape();
  tie.moveTo(-0.03, 0); tie.lineTo(0.03, 0); tie.lineTo(0.062, -0.36); tie.lineTo(0, -0.44); tie.lineTo(-0.062, -0.36); tie.closePath();
  mesh(new THREE.ExtrudeGeometry(tie, { depth: 0.012, bevelEnabled: false }), red, c, [0, 1.03, 0.405], [-0.13, 0, 0.05]);
  mesh(new THREE.SphereGeometry(0.045, 14, 10), red, c, [0, 1.05, 0.405]).scale.set(1, 0.85, 0.6);
  mesh(new THREE.BoxGeometry(0.1, 0.05, 0.012), white, c, [0.27, 0.86, 0.405], [-0.1, 0.62, 0.05]);
  // one sleeve
  const arm = (b: THREE.Object3D, from: number[], to: number[], r0: number, r1: number, m: THREE.Material) => {
    const g = holder(b, from as [number, number, number]), a = new THREE.Vector3(...from), z = new THREE.Vector3(...to), d = z.clone().sub(a);
    const o = mesh(new THREE.CylinderGeometry(r1, r0, d.length() * 1.12, 22, 1, true), m, g);
    o.position.copy(a.lerp(z, 0.5)); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return g;
  };
  arm(rig.bones.armU, [-0.3, 0.92, 0.02], [-0.455, 0.715, 0.09], 0.17, 0.15, navy);
  arm(rig.bones.armL, [-0.455, 0.715, 0.09], [-0.51, 0.55, 0.18], 0.15, 0.145, navy);
  // ... and what's left of the other: a cuff, because standards
  const cuff = arm(rig.bones.bioL, [0.53, 0.55, 0.17], [0.558, 0.49, 0.205], 0.115, 0.12, white);
  mesh(new THREE.SphereGeometry(0.022, 10, 8), gold, cuff, [0.62, 0.52, 0.27]);
  const s2 = holder(rig.bones.bioU, [0.31, 0.91, 0.02]);
  mesh(new THREE.SphereGeometry(0.17, 20, 10, 0, Math.PI * 2, 0, 1.35), navy, s2, [0.33, 0.9, 0.02], [0, 0, -0.75]);
  return { parts, dispose: () => { parts.forEach((p) => p.removeFromParent()); trash.forEach((t) => t.dispose()); } };
}

function lectern(sheet: THREE.Group): THREE.Group {
  const g = new THREE.Group();
  box(g, '#6b4432', [0, 0.33, 0], [0.98, 0.66, 0.4], undefined, 'wood', 0.03);
  box(g, '#8a5a40', [0, 0.36, 0.21], [0.8, 0.46, 0.03], undefined, 'wood', 0.02);
  box(g, '#7a4f3a', [0, 0.69, -0.02], [1.12, 0.06, 0.52], [0.16, 0, 0], 'wood', 0.02);
  const paw = group(g, [0, 0.35, 0.235]);
  sph(paw, '#d9b04a', [0, -0.04, 0], [0.085, 0.068, 0.02], undefined, 'metal');
  for (const [x, y] of [[-0.1, 0.045], [-0.037, 0.095], [0.037, 0.095], [0.1, 0.045]]) sph(paw, '#d9b04a', [x, y, 0], [0.034, 0.042, 0.018], undefined, 'metal');
  // as many microphones as would fit, and one more
  ([[-0.36, 0.26, 0.07, '#2a2733', 0.075], [-0.2, 0.2, 0.03, '#a8323c', 0.062], [0.17, 0.21, -0.03, '#3b6f8a', 0.066], [0.33, 0.29, -0.06, '#2a2733', 0.08], [0.47, 0.14, -0.05, '#d9a53a', 0.055]] as const).forEach(([x, h, lean, c, r], i) => {
    put(g, TUBE(`mic${i}`, [[x, 0.68, 0.16], [x + lean * 0.3, 0.68 + h * 0.6, 0.2], [x + lean, 0.7 + h, 0.1]], 0.012), paint('#4b4957', 'metal'));
    sph(g, c, [x + lean, 0.72 + h, 0.07], [r * 0.85, r, r * 0.85], [0.5, 0, 0], 'fuzz');
    put(g, TOR(0.2), paint('#b4bbc7', 'metal'), [x + lean, 0.7 + h - r * 0.55, 0.1], r * 0.62, [Math.PI / 2 + 0.5, 0, 0]);
  });
  sheet.position.set(0, 0.745, -0.06);
  sheet.rotation.x = 0.16;
  for (let i = 0; i < 3; i++) box(sheet, '#fbf6e9', [0.02 * i - 0.02, 0.008 * i, 0], [0.42, 0.006, 0.3], [0, 0.05 * (i - 1), 0], 'plain', 0.002);
  g.add(sheet);
  return g;
}

type Set3 = Pick<Stage, 'scene' | 'camera' | 'rig' | 'anim' | 'fox' | 'setLook'>;

export class Podium {
  t = 0;
  private n = 0;
  private heads: Actor[] = [];
  private homes: THREE.Vector3[] = [];
  private sheet = new THREE.Group();
  private suit: ReturnType<typeof buildSuit>;
  private room = new THREE.Group();
  private puff: THREE.Mesh[] = [];
  private black = new THREE.MeshBasicMaterial({ color: '#0d0913', side: THREE.DoubleSide });

  constructor(private st: Set3, private o: { reduced?: boolean; on: (b: Beat) => void }) {
    const { scene, fox, rig, anim } = st;
    st.setLook(HALL);
    this.suit = buildSuit(rig);
    scene.background = new THREE.Color('#1a1120');
    scene.add(this.room);
    fox.position.set(0, 0.06, 0);
    fox.rotation.y = 0;
    anim.gaze.x = anim.gaze.y = 0;
    const g = this.room;
    cyl(g, '#4a3040', [0, -0.05, 0], [3.4, 0.2, 2.2], undefined, 'wood');
    // a curtain in folds, and the light on it
    for (let i = 0; i < 30; i++) cyl(g, i % 3 ? '#6d2230' : '#5a1b29', [-3.1 + i * 0.214, 1.8, -1.3 - 0.07 * (i % 2)], [0.13, 4.6, 0.13], undefined, 'cloth');
    put(g, SPH(), glow('#ffdfae', 0.13), [0, 1.35, -1.12], [1.45, 1.5, 0.02]);
    for (const s of [1, -1]) {
      cyl(g, '#d9b04a', [s * 1.28, 1.15, -0.75], [0.02, 2.3, 0.02], undefined, 'metal');
      sph(g, '#d9b04a', [s * 1.28, 2.34, -0.75], 0.05, undefined, 'metal');
      put(g, LATHE('presser', [[0.05, 2.2], [0.2, 1.7], [0.17, 1.1], [0.24, 0.55]], 14), paint(s > 0 ? '#3b4a7a' : '#d8cdb8', 'cloth'), [s * 1.28, 0, -0.75], [1, 1, 0.45]);
    }
    const desk = lectern(this.sheet);
    desk.position.set(0, 0.05, 0.74);
    g.add(desk);
    for (let i = 0; i < 5; i++) { const p = put(g, geo('puff', () => new THREE.SphereGeometry(1, 14, 10)), new THREE.MeshBasicMaterial({ color: '#cfe0a8', transparent: true, opacity: 0, depthWrite: false }), [0, 0.5, -0.4], 0.1); p.visible = false; this.puff.push(p); }
    HEADS.forEach(([k, x, top, s], i) => {
      const a = makeActor(k, i), y = top - a.h * s;
      a.g.traverse((m) => { if ((m as THREE.Mesh).isMesh) { (m as THREE.Mesh).material = this.black; m.castShadow = false; } });
      a.g.position.set(x, y, 3 + 0.18 * (i % 2));
      a.g.rotation.y = Math.PI + (i - 2) * 0.12;
      a.g.scale.multiplyScalar(s);
      g.add(a.g);
      this.heads.push(a);
      this.homes.push(new THREE.Vector3(x, y, a.g.rotation.y));
    });
    anim.hold('announce', 0);
    this.frame();
  }

  /** him, the lectern and the backs of the heads, on any phone */
  frame() {
    const c = this.st.camera, v = 2 * Math.tan((c.fov * Math.PI) / 360), d = Math.max(2.5 / (v * c.aspect), 2.75 / v);
    c.position.set(0, 1.12, d + 0.55);
    c.up.set(0, 1, 0);
    c.lookAt(0, 1.02, 0);
  }

  update(dt: number) {
    this.t += dt;
    while (this.n < BEATS.length && this.t >= BEATS[this.n][0]) this.o.on(BEATS[this.n++][1]);
    const { t } = this, s = Math.sin, k = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
    // he squares the papers, and squares them again
    const tidy = k(0.4, 0.8) * (1 - k(2.6, 2.9)) + k(14.1, 14.4) * (1 - k(15.4, 15.7));
    this.sheet.rotation.y = 0.16 * s(t * 5) * tidy;
    this.sheet.position.y = 0.745 + 0.03 * Math.abs(s(t * 7)) * tidy;
    // everybody leans in when he breathes in, and stays there
    const lean = k(4.8, 6.3) * (1 - k(8.6, 11)), jump = k(6.5, 6.62) * (1 - k(6.62, 7.1));
    this.heads.forEach((a, i) => {
      if (!this.o.reduced) moveActor(a, t > 6.5 && t < 11 ? 6.5 : t); // for a moment nobody even breathes
      const h = this.homes[i];
      a.g.position.y = h.y + 0.05 * lean + 0.07 * jump * (i % 2 ? 1 : 0.6);
      a.g.position.z = 3 + 0.18 * (i % 2) - 0.1 * lean;
      // the hen looks at the goose. The goose knows
      a.g.rotation.y = h.z + (i === 2 ? -1.15 : i === 3 ? 0.55 : 0) * k(11.3, 12) * (1 - k(13, 13.6));
    });
    this.puff.forEach((p, i) => {
      const q = (t - 6.5 - i * 0.12) / 2.4;
      p.visible = q > 0 && q < 1;
      if (!p.visible) return;
      p.position.set((i % 2 ? 1 : -1) * (0.42 + 0.5 * q + 0.05 * i), 0.42 + 0.55 * q, -0.35);
      p.scale.setScalar(0.09 + 0.2 * q);
      (p.material as THREE.MeshBasicMaterial).opacity = 0.32 * Math.sin(q * Math.PI);
    });
    this.frame();
    // the camera leans in with them, and has to live with it
    this.st.camera.position.z -= this.o.reduced ? 0 : 0.42 * k(4.6, 6.4);
  }

  dispose() {
    this.suit.dispose();
    this.black.dispose();
    this.puff.forEach((p) => (p.material as THREE.Material).dispose());
    this.room.removeFromParent();
    disposePaint();
  }
}
