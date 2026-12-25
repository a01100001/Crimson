import * as THREE from 'three';
import { RBOX } from './paint';

// What else the metal arm can be. Forty-one moving parts, most of them
// unnecessary, one of them a teapot. It is built round his fist and folds away
// again. What comes out of it is never what he had in mind.

type V = [number, number, number];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** lands a little too hard, like machinery */
const slam = (x: number) => { const u = clamp(x); return u < 0.72 ? (u / 0.72) ** 2 * 1.14 : 1.14 - 0.14 * clamp((u - 0.72) / 0.28); };

export class Cannon {
  /** hangs in his metal paw; +y runs along the forearm and away from him */
  readonly g = new THREE.Group();
  private trash: { dispose(): void }[] = [];
  private parts: { o: THREE.Object3D; a: number; d: number; from: V; turn: V; at: THREE.Vector3; rot: THREE.Euler }[] = [];
  private core: THREE.MeshStandardMaterial;
  private lamps: THREE.MeshStandardMaterial[] = [];
  private rings: THREE.Object3D[] = [];
  private barrel = new THREE.Group();
  private flag = new THREE.Group();
  private cloth!: THREE.Mesh;
  private steam: THREE.Mesh[] = [];
  /** 0 folded away .. 1 everything out */
  open = 0;
  /** 0 .. 1 */
  power = 0;
  private kick = 0;
  private flagOut = 0;
  private want = 0;
  private time = 0;
  static readonly BUILD = 3.1;

  constructor() {
    const M = (color: string, rough: number, metal: number, extra: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }); this.trash.push(m); return m; };
    const shell = M('#eceef2', 0.32, 0.15), steel = M('#aeb4bd', 0.28, 0.95), dark = M('#2b2c33', 0.42, 0.7, { side: THREE.DoubleSide }), red = M('#b8323d', 0.35, 0.2), brass = M('#c89b4a', 0.3, 0.95), blue = M('#5b86a8', 0.4, 0.1);
    this.core = M('#0e3a38', 0.4, 0, { emissive: '#4fe3d2', emissiveIntensity: 0.4 });
    const G = <T extends THREE.BufferGeometry>(x: T) => { this.trash.push(x); return x; };
    const mesh = (p: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, at: V = [0, 0, 0], r: V = [0, 0, 0], s: V | number = 1) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(...at); o.rotation.set(...r);
      if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s);
      o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
      p.add(o);
      return o;
    };
    /** a piece that arrives at time `a` from somewhere else */
    const part = (a: number, d: number, from: V, turn: V, at: V = [0, 0, 0], rot: V = [0, 0, 0], into: THREE.Object3D = this.g) => {
      const o = new THREE.Group();
      o.position.set(...at); o.rotation.set(...rot);
      into.add(o);
      this.parts.push({ o, a, d, from, turn, at: o.position.clone(), rot: o.rotation.clone() });
      return o;
    };
    const cyl = (r0: number, r1: number, h: number, s = 28, openEnd = false) => G(new THREE.CylinderGeometry(r1, r0, h, s, 1, openEnd));
    const box = (w: number, h: number, d: number, r = 0.012) => RBOX(w, h, d, r);

    // a collar closes round the wrist
    const collar = part(0.0, 0.4, [0, -0.2, 0], [0, 3, 0], [0, -0.04, -0.03]);
    mesh(collar, cyl(0.15, 0.17, 0.1), shell);
    mesh(collar, G(new THREE.TorusGeometry(0.165, 0.016, 10, 40)), brass, [0, 0.05, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) mesh(collar, G(new THREE.SphereGeometry(0.016, 10, 8)), steel, [Math.cos(i * 0.785) * 0.168, 0, Math.sin(i * 0.785) * 0.168]);
    // eight petals fold up and become the housing
    for (let i = 0; i < 8; i++) {
      const a = i * (Math.PI / 4);
      const p = part(0.3 + i * 0.07, 0.42, [Math.cos(a) * 0.34, -0.06, Math.sin(a) * 0.34], [0, 0, 0], [Math.cos(a) * 0.185, 0.15, Math.sin(a) * 0.185], [0, -a, 0]);
      mesh(p, box(0.045, 0.3, 0.15), i % 2 ? shell : red);
      mesh(p, box(0.02, 0.18, 0.05), dark, [0.022, 0, 0]);
      mesh(p, G(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6)), brass, [0.028, 0.12, 0.05], [0, 0, Math.PI / 2]);
      mesh(p, G(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6)), brass, [0.028, -0.12, -0.05], [0, 0, Math.PI / 2]);
    }
    // the barrel slides out in three goes
    this.g.add(this.barrel);
    const b1 = part(0.95, 0.35, [0, -0.3, 0], [0, 0, 0], [0, 0.36, 0], [0, 0, 0], this.barrel);
    mesh(b1, cyl(0.15, 0.15, 0.26, 32, true), dark); mesh(b1, cyl(0.158, 0.158, 0.04), steel, [0, 0.1, 0]).material = steel;
    const b2 = part(1.2, 0.3, [0, -0.3, 0], [0, 0, 0], [0, 0.56, 0], [0, 0, 0], this.barrel);
    mesh(b2, cyl(0.128, 0.128, 0.24, 32, true), steel);
    for (let i = 0; i < 3; i++) this.rings.push(mesh(b2, G(new THREE.TorusGeometry(0.138, 0.012, 8, 36)), this.core, [0, -0.07 + i * 0.07, 0], [Math.PI / 2, 0, 0]));
    const b3 = part(1.45, 0.3, [0, -0.35, 0], [0, 2.4, 0], [0, 0.74, 0], [0, 0, 0], this.barrel);
    mesh(b3, cyl(0.135, 0.2, 0.17, 32, true), dark);
    mesh(b3, G(new THREE.TorusGeometry(0.2, 0.022, 12, 40)), brass, [0, 0.085, 0], [Math.PI / 2, 0, 0]);
    mesh(b3, G(new THREE.CircleGeometry(0.125, 28)), this.core, [0, -0.04, 0], [-Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) mesh(b3, box(0.03, 0.12, 0.05, 0.008), red, [Math.cos(i * 1.047) * 0.185, 0.0, Math.sin(i * 1.047) * 0.185], [0, -i * 1.047, 0.36]);
    // two boxes of rockets nobody asked for
    for (const s of [1, -1]) {
      const p = part(1.7 + (s > 0 ? 0 : 0.14), 0.36, [s * 0.4, -0.1, 0], [0, 0, s * 1.4], [s * 0.3, 0.27, 0]);
      mesh(p, box(0.15, 0.26, 0.2), shell); mesh(p, box(0.1, 0.05, 0.04), steel, [-s * 0.1, 0, 0]);
      for (const [x, z] of [[-0.035, -0.05], [0.035, -0.05], [-0.035, 0.05], [0.035, 0.05]]) { mesh(p, G(new THREE.CylinderGeometry(0.027, 0.027, 0.05, 14)), dark, [x, 0.12, z]); mesh(p, G(new THREE.ConeGeometry(0.022, 0.06, 12)), red, [x, 0.165, z]); }
    }
    // a dish, which looks for something and never finds it
    const dish = part(2.05, 0.3, [0, -0.1, 0.3], [2.6, 0, 0], [0, 0.18, 0.27], [0.5, 0, 0]);
    mesh(dish, G(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8)), steel, [0, -0.04, 0]);
    const plate = new THREE.Group(); plate.position.set(0, 0.05, 0); dish.add(plate); this.rings.push(plate);
    mesh(plate, G(new THREE.SphereGeometry(0.1, 22, 10, 0, Math.PI * 2, 0, 1.1)), shell, [0, -0.045, 0.02], [Math.PI, 0, 0]).material = dark; mesh(plate, G(new THREE.SphereGeometry(0.018, 10, 8)), red, [0, 0.05, 0.02]);
    // fairy lights
    const lights = part(2.25, 0.25, [0, 0.1, 0], [0, 1, 0], [0, 0.29, 0]);
    for (let i = 0; i < 10; i++) { const m = M(['#ff6b6b', '#ffd166', '#6be6a8', '#6bb8ff', '#d79bff'][i % 5], 0.5, 0, { emissive: ['#ff3b3b', '#ffb703', '#2ed88a', '#2f9bff', '#b45cff'][i % 5], emissiveIntensity: 0.2 }); this.lamps.push(m); mesh(lights, G(new THREE.SphereGeometry(0.02, 10, 8)), m, [Math.cos(i * 0.628) * 0.215, 0.02 * Math.sin(i * 1.9), Math.sin(i * 0.628) * 0.215]); }
    // it runs on tea
    const pot = part(2.45, 0.32, [0.0, 0.3, -0.3], [0, 0, 2], [-0.02, 0.1, -0.3], [-1.57, 0, 0]);
    mesh(pot, G(new THREE.SphereGeometry(0.095, 22, 16)), blue, [0, 0, 0], [0, 0, 0], [1, 0.86, 1]); mesh(pot, G(new THREE.SphereGeometry(0.05, 16, 8)), blue, [0, 0.075, 0], [0, 0, 0], [1, 0.4, 1]); mesh(pot, G(new THREE.SphereGeometry(0.014, 10, 8)), brass, [0, 0.105, 0]);
    mesh(pot, G(new THREE.CylinderGeometry(0.012, 0.022, 0.13, 10)), blue, [0.115, 0.025, 0], [0, 0, -0.9]); mesh(pot, G(new THREE.TorusGeometry(0.05, 0.011, 8, 20, Math.PI)), blue, [-0.09, 0.0, 0], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 3; i++) this.steam.push(mesh(pot, G(new THREE.SphereGeometry(0.03, 8, 6)), M('#ffffff', 1, 0, { transparent: true, opacity: 0.4, depthWrite: false }), [0.18, 0.1, 0]));
    // and a cup holder. With a cup.
    const cup = part(2.75, 0.3, [0.3, 0, 0.1], [0, 0, -2], [0.17, 0.0, 0.2], [0.9, 0, 0]);
    mesh(cup, G(new THREE.TorusGeometry(0.055, 0.008, 8, 24)), steel, [0, 0, 0], [Math.PI / 2, 0, 0]); mesh(cup, cyl(0.036, 0.052, 0.1, 18, true), M('#fff6e6', 0.4, 0, { side: THREE.DoubleSide }), [0, 0.01, 0]); mesh(cup, G(new THREE.CircleGeometry(0.045, 18)), M('#8a4a26', 0.3, 0), [0, 0.04, 0], [-Math.PI / 2, 0, 0]);

    // the surprise
    this.g.add(this.flag);
    mesh(this.flag, G(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 8)), brass, [0, 0.1, 0]);
    const cloth = (this.cloth = mesh(this.flag, G(new THREE.PlaneGeometry(0.58, 0.343)), M('#ffffff', 0.9, 0, { side: THREE.DoubleSide }), [0, 0.32, 0]));
    const paint = cloth.material as THREE.MeshStandardMaterial;
    const cv = typeof document === 'undefined' ? null : document.createElement('canvas');
    const c = cv?.getContext?.('2d');
    if (cv && c) {
      cv.width = 660; cv.height = 390; c.scale(3, 3);
      c.fillStyle = '#fff6e2'; c.fillRect(0, 0, 220, 130); c.strokeStyle = '#b8323d'; c.lineWidth = 9; c.strokeRect(5, 5, 210, 120);
      c.fillStyle = '#3a2b2f'; c.textAlign = 'center'; c.font = '700 54px Georgia, "Noto Serif", serif'; c.fillText('PLEASE', 110, 64, 192); c.font = 'italic 700 43px Georgia, "Noto Serif", serif'; c.fillText('stop that', 110, 107, 192);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; paint.map = t; this.trash.push(t);
    }
    this.flag.visible = false;
    this.g.visible = false;
  }

  /** start folding out (1) or away (0) */
  go(open: 0 | 1) { this.want = open; if (open) this.g.visible = true; }
  fire() { this.kick = 1; }
  showFlag(on: boolean) { this.flag.visible = on; this.flagOut = 0; }
  /** the flag is polite: it turns to whoever is reading it */
  face(cam: THREE.Camera) {
    if (!this.flag.visible) return;
    this.flag.updateWorldMatrix(true, false);
    const q = this.flag.getWorldQuaternion(new THREE.Quaternion()).invert();
    this.cloth.quaternion.copy(q.multiply(cam.quaternion)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.06 + 0.05 * Math.sin(this.time * 3)));
  }
  /** jump to the end of whatever it is doing */
  settle() { this.open = this.want; this.update(0); }

  update(dt: number) {
    this.time += dt;
    const total = Cannon.BUILD;
    this.open = this.want ? Math.min(1, this.open + dt / total) : Math.max(0, this.open - dt / 0.9);
    if (!this.open && !this.want) { this.g.visible = false; return; }
    const now = this.open * total;
    for (const p of this.parts) {
      const k = slam((now - p.a) / p.d);
      p.o.visible = k > 0.01;
      p.o.position.set(p.at.x + p.from[0] * (1 - k), p.at.y + p.from[1] * (1 - k), p.at.z + p.from[2] * (1 - k));
      p.o.rotation.set(p.rot.x + p.turn[0] * (1 - k), p.rot.y + p.turn[1] * (1 - k), p.rot.z + p.turn[2] * (1 - k));
      p.o.scale.setScalar(Math.max(0.01, Math.min(1.05, 0.25 + 0.75 * k)));
    }
    this.kick *= Math.exp(-dt * 7);
    this.barrel.position.y = -0.16 * this.kick;
    this.g.position.set(0, -0.06 - 0.05 * this.kick, -0.09);
    this.core.emissiveIntensity = 0.4 + this.power * (3.4 + 0.8 * Math.sin(this.time * 38));
    this.rings.forEach((r, i) => { if (r instanceof THREE.Mesh) { const s = 1 + 0.07 * this.power * Math.sin(this.time * 24 - i * 1.4); r.scale.set(s, s, 1); } else r.rotation.y = Math.sin(this.time * 2.2) * 1.4; });
    this.lamps.forEach((m, i) => (m.emissiveIntensity = Math.floor(this.time * 5 + i) % 2 ? 1.7 : 0.25));
    this.steam.forEach((s, i) => { const k = (this.time * 0.9 + i / 3) % 1; s.position.set(0.17 + k * 0.05, 0.08 + k * 0.2, 0); s.scale.setScalar(0.5 + k); (s.material as THREE.MeshStandardMaterial).opacity = 0.45 * Math.sin(k * Math.PI); });
    if (this.flag.visible) { this.flagOut = Math.min(1, this.flagOut + dt * 5); this.flag.position.y = 0.62 + 0.3 * slam(this.flagOut); this.flag.rotation.y = 0; }
  }
  dispose() { this.g.removeFromParent(); this.trash.forEach((t) => t.dispose()); }
}
