import * as THREE from 'three';
import type { Rig } from './rig';

// Things he holds, uses, drops and denies having dropped. They live in his
// own space (the same units as his rest pose) and follow his paws.

export type ItemName =
  | 'screwdriver' | 'wrench' | 'oilcan' | 'roll' | 'bolt' | 'drop' | 'sparks'
  | 'bowl' | 'sticks' | 'noodles' | 'food' | 'crumbs' | 'steam'
  | 'book' | 'needles' | 'tray' | 'flower' | 'rope';

export interface ItemPose {
  n: ItemName;
  /** a paw, or a fixed spot */
  h?: 'soft' | 'bio';
  /** offset from the paw, or the spot itself */
  p?: [number, number, number];
  /** where its long side points (its own +y) */
  d?: [number, number, number];
  /** which way its face (+z) looks, for flat things */
  f?: [number, number, number];
  spin?: number;
  k?: number; // size
  a?: number; // whatever it can do: noodles pulled in, bites taken, pages turned
  /** keep this end at the spot given in `p`: 'tip' = far end */
  end?: 'tip';
}

export interface Item { g: THREE.Group; tip: number; act?: (a: number, t: number) => void }

export class Kit {
  readonly items = {} as Record<ItemName, Item>;
  private trash: { dispose(): void }[] = [];
  private foodSlot = new THREE.Group();
  /** how the food in front of him is eaten */
  style: 'bowl' | 'hand' | 'cup' = 'bowl';

  /** what is on his needles: the row he's on, and the one before it */
  private wool: THREE.MeshStandardMaterial[] = [];
  setWool(now: string, before: string) {
    this.wool[0].color.set(now);
    this.wool[1].color.set(before);
  }

  constructor(rig: Rig) {
    this.build();
    for (const n of Object.keys(this.items) as ItemName[]) {
      this.items[n].g.visible = false;
      this.items[n].g.name = `kit:${n}`;
      rig.root.add(this.items[n].g);
    }
  }

  private mat(color: string, rough = 0.6, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
    this.trash.push(m);
    return m;
  }
  private put(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, at: number[] = [0, 0, 0], r: number[] = [0, 0, 0], s: number | number[] = 1) {
    const o = new THREE.Mesh(g, m);
    o.position.set(at[0], at[1], at[2]);
    o.rotation.set(r[0], r[1], r[2]);
    if (typeof s === 'number') o.scale.setScalar(s);
    else o.scale.set(s[0], s[1], s[2]);
    o.castShadow = true;
    o.frustumCulled = false;
    p.add(o);
    this.trash.push(g);
    return o;
  }
  private item(n: ItemName, tip: number, act?: Item['act']) {
    const g = new THREE.Group();
    this.items[n] = { g, tip, act };
    return g;
  }

  private build() {
    const steel = this.mat('#c3c9d2', 0.24, 0.95);
    const dark = this.mat('#4a4d57', 0.4, 0.8);
    const brass = this.mat('#cf9f4b', 0.28, 0.92);
    const red = this.mat('#c23a3f', 0.32);
    const wood = this.mat('#8d5f3a', 0.7);
    const leather = this.mat('#7a4c31', 0.85);
    const C = (r0: number, r1: number, h: number, s = 18) => new THREE.CylinderGeometry(r1, r0, h, s);
    const S = (r: number, s = 18) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));

    { // screwdriver: handle around the paw, tip forward
      const g = this.item('screwdriver', 0.4);
      this.put(g, new THREE.LatheGeometry([[0, -0.2], [0.03, -0.2], [0.05, -0.17], [0.05, 0.06], [0.034, 0.1], [0.04, 0.125], [0.03, 0.14], [0, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 20), red);
      for (let i = 0; i < 6; i++) this.put(g, new THREE.BoxGeometry(0.012, 0.2, 0.012), this.mat('#8e2329', 0.4), [Math.sin(i * 1.047) * 0.05, -0.06, Math.cos(i * 1.047) * 0.05], [0, i * 1.047, 0]);
      this.put(g, C(0.05, 0.05, 0.014), this.mat('#f2d27a', 0.4), [0, 0.03, 0], [0, 0, 0], [1.03, 1, 1.03]);
      this.put(g, C(0.013, 0.013, 0.24, 10), steel, [0, 0.255, 0]);
      this.put(g, new THREE.BoxGeometry(0.036, 0.045, 0.009), steel, [0, 0.385, 0]);
    }
    { // spanner: held near one end
      const g = this.item('wrench', 0.36);
      const jaw = (at: number, s: number) => {
        const q = new THREE.Shape();
        q.absarc(0, 0, 0.075, Math.PI * 0.72, Math.PI * 2.28, false);
        q.lineTo(0.034, 0.02); q.lineTo(0.034, -0.02); q.lineTo(-0.034, -0.02); q.lineTo(-0.034, 0.02); q.closePath();
        const e = new THREE.ExtrudeGeometry(q, { depth: 0.026, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 20 });
        e.translate(0, 0, -0.013);
        this.put(g, e, steel, [0, at, 0], [0, 0, at > 0 ? 0 : Math.PI], s);
      };
      jaw(0.34, 1);
      jaw(-0.18, 0.72);
      this.put(g, new THREE.BoxGeometry(0.046, 0.42, 0.024), steel, [0, 0.08, 0]);
      this.put(g, new THREE.BoxGeometry(0.02, 0.3, 0.03), dark, [0, 0.08, 0]);
    }
    { // oil can with a long nose
      const g = this.item('oilcan', 0.34);
      this.put(g, new THREE.LatheGeometry([[0, -0.1], [0.088, -0.1], [0.094, -0.08], [0.09, 0.0], [0.06, 0.055], [0.02, 0.085], [0, 0.085]].map(([x, y]) => new THREE.Vector2(x, y)), 26), brass);
      this.put(g, C(0.015, 0.007, 0.25, 10), brass, [0, 0.205, 0]);
      this.put(g, new THREE.TorusGeometry(0.055, 0.01, 8, 20, Math.PI), brass, [0.085, -0.03, 0], [0, 0, -Math.PI / 2]);
      this.put(g, C(0.095, 0.095, 0.03), red, [0, -0.045, 0]);
    }
    { // the tool roll, open on the floor
      const g = this.item('roll', 0);
      this.put(g, new THREE.BoxGeometry(0.62, 0.016, 0.4), leather, [0, 0.008, 0]);
      this.put(g, C(0.036, 0.036, 0.4), leather, [0.32, 0.036, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 4; i++) {
        this.put(g, new THREE.BoxGeometry(0.1, 0.03, 0.17), this.mat('#5f3823', 0.9), [-0.24 + i * 0.14, 0.022, 0.1]);
        this.put(g, C(0.018, 0.018, 0.2, 10), i % 2 ? steel : wood, [-0.24 + i * 0.14, 0.034, -0.04], [Math.PI / 2, 0, 0]);
      }
      for (let i = 0; i < 3; i++) this.put(g, C(0.024, 0.024, 0.02, 6), i % 2 ? steel : brass, [-0.2 + i * 0.17, 0.012, 0.27 + (i % 2) * 0.05]);
    }
    { const g = this.item('bolt', 0); this.put(g, C(0.03, 0.03, 0.024, 6), brass, [0, 0.03, 0]); this.put(g, C(0.014, 0.014, 0.05, 10), steel, [0, 0, 0]); }
    { const g = this.item('drop', 0); const m = this.mat('#d9a02e', 0.1, 0, { transparent: true, opacity: 0.9 }); this.put(g, S(0.018, 10), m, [0, 0, 0], [0, 0, 0], [1, 1.5, 1]); }
    { // sparks: a handful of bright slivers thrown outward
      const g = this.item('sparks', 0, (a) => g.children.forEach((c, i) => {
        const k = (a * 1.7 + i * 0.37) % 1;
        const th = i * 2.4;
        const r = 0.03 + k * 0.2;
        c.position.set(Math.cos(th) * r, Math.sin(th) * r * 0.8 + k * 0.08 - k * k * 0.22, 0.05 + Math.sin(th * 1.7) * r * 0.6);
        c.scale.setScalar(Math.max(0.001, 1 - k) * (i % 2 ? 1 : 0.6));
      }));
      const m = new THREE.MeshBasicMaterial({ color: '#ffd977' });
      this.trash.push(m);
      for (let i = 0; i < 9; i++) this.put(g, S(0.012, 6), m);
    }

    { // his bowl
      const g = this.item('bowl', 0);
      const glaze = this.mat('#b5343b', 0.22, 0, { side: THREE.DoubleSide });
      this.put(g, new THREE.LatheGeometry([[0, -0.075], [0.07, -0.075], [0.075, -0.06], [0.13, -0.02], [0.175, 0.045], [0.185, 0.085], [0.176, 0.085], [0.165, 0.045], [0.12, -0.01], [0, -0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 36), glaze);
      this.put(g, new THREE.TorusGeometry(0.18, 0.006, 6, 40), this.mat('#f6e9cf', 0.4), [0, 0.085, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 10; i++) this.put(g, new THREE.TorusGeometry(0.02, 0.004, 5, 12, 4.6), this.mat('#f6e9cf', 0.4), [Math.sin(i * 0.628) * 0.165, 0.03, Math.cos(i * 0.628) * 0.165], [0.5, i * 0.628, 0]);
      this.put(g, C(0.16, 0.16, 0.004, 30), this.mat('#c98a45', 0.18), [0, 0.045, 0]);
      const nd = this.mat('#f4d88f', 0.5);
      for (let i = 0; i < 9; i++) this.put(g, new THREE.TorusGeometry(0.035 + (i % 4) * 0.022, 0.0085, 6, 26, 4.9), nd, [Math.sin(i * 2.1) * 0.035, 0.05 + (i % 3) * 0.008, Math.cos(i * 2.1) * 0.035], [Math.PI / 2 + 0.14 * Math.sin(i), 0.12 * Math.cos(i * 3), i]);
      this.put(g, S(0.05), this.mat('#fdf8ec', 0.4), [0.085, 0.056, 0.055], [0, 0, 0], [1, 0.42, 0.85]);
      this.put(g, S(0.026), this.mat('#f39d2c', 0.3), [0.085, 0.07, 0.055], [0, 0, 0], [1, 0.5, 1]);
      this.put(g, new THREE.BoxGeometry(0.1, 0.12, 0.006), this.mat('#1f3a2b', 0.8), [-0.02, 0.1, -0.13], [-0.25, 0.2, 0.06]);
      for (let i = 0; i < 8; i++) this.put(g, new THREE.TorusGeometry(0.011, 0.004, 5, 10), this.mat('#7fb559', 0.6), [-0.08 + (i % 3) * 0.035, 0.066, 0.05 + ((i * 7) % 4) * 0.018], [Math.PI / 2 + i, 0, 0]);
    }
    { // chopsticks: held at the thick end; `a` opens and closes them
      const g = this.item('sticks', 0.42, (a) => { one.rotation.z = 0.02 + 0.07 * a; two.rotation.z = -0.02 - 0.07 * a; });
      const one = new THREE.Group();
      const two = new THREE.Group();
      g.add(one, two);
      for (const [q, x] of [[one, -0.016], [two, 0.016]] as [THREE.Group, number][]) {
        this.put(q, C(0.013, 0.007, 0.58, 10), this.mat('#6a2f24', 0.35), [x, 0.13, 0]);
        this.put(q, C(0.0135, 0.0125, 0.05, 10), brass, [x, -0.12, 0]);
      }
    }
    { // a mouthful of noodles, hanging; `a` = how much has been pulled in
      const g = this.item('noodles', 0, (a, t) => {
        g.children.forEach((c, i) => {
          c.scale.set(1, Math.max(0.02, (1 - a) * (0.85 + 0.15 * Math.sin(i * 2))), 1);
          c.rotation.set(0.1 * Math.sin(t * 9 + i), i, 0.12 * Math.sin(t * 11 + i * 1.3) * (a > 0.02 ? 1 : 0.3));
        });
      });
      const nd = this.mat('#f7dc97', 0.45);
      for (let i = 0; i < 7; i++) {
        const pts = Array.from({ length: 7 }, (_, k) => new THREE.Vector3(Math.sin(k * 1.4 + i) * 0.012 + (i - 3) * 0.006, -k * 0.045, Math.cos(k * 1.7 + i) * 0.012));
        this.put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.0085, 6), nd);
      }
    }
    { const g = this.item('food', 0, (a) => this.bite(a)); g.add(this.foodSlot); }
    {
      const g = this.item('crumbs', 0, (a) => g.children.forEach((c, i) => {
        const k = (a + i * 0.13) % 1;
        c.position.set(Math.sin(i * 2.3) * 0.09 * (0.4 + k), -k * k * 0.5, 0.02 + Math.cos(i * 2.3) * 0.05 * k);
        c.scale.setScalar(k < 0.95 ? 1 : 0.001);
      }));
      for (let i = 0; i < 6; i++) this.put(g, S(0.011, 6), this.mat('#c98f4e', 0.9));
    }
    {
      const g = this.item('steam', 0, (_a, t) => g.children.forEach((c, i) => {
        const k = (t * 0.35 + i / 3) % 1;
        c.position.set(0.05 * Math.sin(k * 6 + i * 2), 0.08 + k * 0.3, 0);
        c.scale.setScalar(0.4 + k * 0.9);
        ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 0.28 * Math.sin(k * Math.PI);
      }));
      for (let i = 0; i < 3; i++) this.put(g, S(0.055, 10), this.mat('#ffffff', 1, 0, { transparent: true, opacity: 0.2, depthWrite: false })).castShadow = false;
    }

    { // a proper book: two boards, a block of pages, one page always turning
      const g = this.item('book', 0, (a) => { page.rotation.y = -0.18 - a * 2.75; page.visible = a > 0.01 && a < 0.99; });
      const cover = this.mat('#3f6b5c', 0.7);
      const paper = this.mat('#f7efdc', 0.95, 0, { side: THREE.DoubleSide });
      const ink = this.mat('#7d7160', 1);
      for (const s of [1, -1]) {
        const h = new THREE.Group();
        h.rotation.y = -s * 0.2;
        g.add(h);
        this.put(h, new THREE.BoxGeometry(0.27, 0.36, 0.014), cover, [s * 0.137, 0, -0.012]);
        this.put(h, new THREE.BoxGeometry(0.25, 0.33, 0.03), paper, [s * 0.128, 0, 0.01]);
        for (let i = 0; i < 7; i++) this.put(h, new THREE.BoxGeometry(0.18 - (i % 3) * 0.03, 0.009, 0.002), ink, [s * 0.128 - (i % 3) * 0.012, 0.115 - i * 0.036, 0.026]);
        this.put(h, new THREE.TorusGeometry(0.03, 0.007, 6, 16), brass, [s * 0.137, 0, -0.02]);
      }
      this.put(g, new THREE.BoxGeometry(0.03, 0.36, 0.02), cover, [0, 0, -0.016]);
      const page = new THREE.Group();
      page.position.z = 0.03;
      g.add(page);
      this.put(page, new THREE.PlaneGeometry(0.245, 0.32), paper, [0.123, 0, 0]);
    }
    { // knitting: two needles, a growing scarf, a ball on the floor
      const g = this.item('needles', 0, (a, t) => {
        n1.rotation.set(0, 0.25 + 0.16 * Math.sin(t * 7), -0.95 + 0.12 * Math.sin(t * 7));
        n2.rotation.set(0, -0.25 - 0.16 * Math.sin(t * 7 + 1), 0.95 - 0.12 * Math.sin(t * 7));
      });
      const n1 = new THREE.Group();
      const n2 = new THREE.Group();
      n1.position.set(-0.1, -0.05, 0.02);
      n2.position.set(0.1, -0.05, 0.02);
      g.add(n1, n2);
      for (const q of [n1, n2]) { this.put(q, C(0.012, 0.007, 0.42, 10), wood, [0, 0.14, 0]); this.put(q, S(0.024, 12), red, [0, -0.075, 0]); }
      const A = (this.wool[0] = this.mat('#c8553d', 1));
      const B = (this.wool[1] = this.mat('#f0d9a8', 1));
      for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) this.put(g, new THREE.CapsuleGeometry(0.013, 0.026, 3, 7), r % 4 < 2 ? A : B, [-0.075 + c * 0.03, 0.02 - r * 0.032, 0.02 + 0.03 * Math.sin(r * 0.5)], [0, 0, c % 2 ? 0.45 : -0.45]);
    }
    { // tray for offering things
      const g = this.item('tray', 0);
      this.put(g, C(0.2, 0.215, 0.018, 36), wood);
      this.put(g, new THREE.TorusGeometry(0.21, 0.012, 8, 40), wood, [0, 0.012, 0], [Math.PI / 2, 0, 0]);
    }
    { // one flower, stem down
      const g = this.item('flower', 0.3);
      this.put(g, C(0.009, 0.008, 0.36, 8), this.mat('#5b8f4a', 0.8), [0, 0.11, 0]);
      this.put(g, S(0.04), this.mat('#6da356', 0.8), [0.045, 0.13, 0], [0, 0, 0.9], [1, 0.3, 0.5]);
      const pet = this.mat('#ef8fa6', 0.8);
      for (let i = 0; i < 7; i++) this.put(g, S(0.042, 14), pet, [Math.sin(i * 0.898) * 0.05, 0.3, Math.cos(i * 0.898) * 0.05], [0.35 * Math.cos(i * 0.898), 0, -0.35 * Math.sin(i * 0.898)], [0.8, 0.35, 1]);
      this.put(g, S(0.03, 14), this.mat('#f4c542', 0.9), [0, 0.315, 0], [0, 0, 0], [1, 0.6, 1]);
    }
    { const g = this.item('rope', 0); void g; }
  }

  /** Bite marks: real ones, cut out of whatever it is. */
  private bites = [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, 0, 0));
  private eaten = 0;
  private static AT: [number, number, number, number][] = [[0.0, 0.1, 0.03, 0.062], [-0.055, 0.045, 0.03, 0.062], [0.055, 0.04, 0.03, 0.064], [0.0, 0.01, 0.02, 0.085], [0, -0.06, 0, 0.12]];
  private bite(a: number) {
    this.eaten = a;
    this.foodSlot.visible = a < 0.985;
  }
  /** after everything has moved: where the bites are in the world */
  private cut() {
    const g = this.items.food.g;
    if (!g.visible) return;
    g.updateWorldMatrix(true, false);
    const s = g.getWorldScale(this.a2).x;
    const n = this.eaten * 5;
    this.bites.forEach((b, i) => {
      const [x, y, z, r] = Kit.AT[i];
      this.a1.set(x, y, z).applyMatrix4(g.matrixWorld);
      b.set(this.a1.x, this.a1.y, this.a1.z, Math.min(1, Math.max(0, n - i)) > 0.4 ? r * s : 0);
    });
  }
  private edible(o: THREE.Object3D) {
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      const mm = (m.material as THREE.MeshStandardMaterial).clone();
      mm.side = THREE.DoubleSide;
      mm.onBeforeCompile = (sh) => {
        sh.uniforms.uBites = { value: this.bites };
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vAte;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvAte = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vAte;\nuniform vec4 uBites[5];\nvoid main() {\nfor (int i = 0; i < 5; i++) { vec3 d = vAte - uBites[i].xyz; float w = 1.0 + 0.1 * sin(atan(d.y, d.x) * 9.0); if (length(d) * w < uBites[i].w) discard; }');
      };
      m.material = mm;
      this.trash.push(mm);
    });
  }

  /** The den hands over whatever she gave him. */
  setFood(o: THREE.Object3D | null, style: Kit['style'] = 'hand') {
    this.foodSlot.clear();
    this.style = o ? style : 'bowl';
    if (o) {
      this.edible(o);
      this.foodSlot.add(o);
    }
  }

  private y = new THREE.Vector3(0, 1, 0);
  private a1 = new THREE.Vector3();
  private a2 = new THREE.Vector3();
  private a3 = new THREE.Vector3();
  private mx = new THREE.Matrix4();
  private qs = new THREE.Quaternion();
  /** Put everything where the pose says. */
  place(list: ItemPose[] | undefined, paws: { soft: THREE.Vector3; bio: THREE.Vector3 }, t: number, show: number) {
    for (const n of Object.keys(this.items) as ItemName[]) this.items[n].g.visible = false;
    if (!list) return;
    for (const it of list) {
      const { g, tip, act } = this.items[it.n];
      const k = (it.k ?? 1) * show;
      if (k < 0.02) continue;
      g.visible = true;
      g.scale.setScalar(k);
      const up = this.a1.set(...(it.d ?? [0, 1, 0])).normalize();
      if (it.f) {
        const z = this.a2.set(...it.f).normalize();
        const x = this.a3.crossVectors(up, z).normalize();
        z.crossVectors(x, up).normalize();
        this.mx.makeBasis(x, up, z);
        g.quaternion.setFromRotationMatrix(this.mx);
      } else g.quaternion.setFromUnitVectors(this.y, up);
      if (it.spin) g.quaternion.multiply(this.qs.setFromAxisAngle(this.y, it.spin));
      const p = it.p ?? [0, 0, 0];
      if (it.h) g.position.copy(paws[it.h]).add(this.a2.set(p[0], p[1], p[2]));
      else g.position.set(p[0], p[1], p[2]);
      if (it.end === 'tip') g.position.addScaledVector(up, -tip * k);
      act?.(it.a ?? 0, t);
    }
    this.cut();
  }

  dispose() {
    this.trash.forEach((d) => d.dispose());
  }
}
