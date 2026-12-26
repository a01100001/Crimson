import * as THREE from 'three';
import { makeProp } from './world';

// What he brings when he comes to sit with her: two cushions at the front of
// the rug, her own blanket over hers, a lantern, and whatever the evening is
// about. It arrives when he sits down.

/** where he sits, and the place next to him that is hers */
export const HIS: [number, number] = [-0.52, 1.5];
const HERS: [number, number] = [0.62, 1.62];
type V = [number, number, number];
/** how tall each thing is in his room, and where he puts it down; two cups are always there */
const THINGS: Record<string, { prop: string; tall: number; at: V; turn?: number }[]> = {
  cups: [],
  chess: [{ prop: 'chess', tall: 0.42, at: [0.08, 0, 2.16], turn: 0.3 }],
  suitcase: [{ prop: 'suitcase', tall: 0.42, at: [-1.32, 0, 1.3], turn: 0.4 }, { prop: 'slipper', tall: 0.14, at: [-1.02, 0, 1.86], turn: 0.5 }],
  yarn: [{ prop: 'yarn', tall: 0.3, at: [0.06, 0, 2.2], turn: 0.2 }],
  flowers: [{ prop: 'bucket', tall: 0.26, at: [0.06, 0, 2.16] }, { prop: 'flowers', tall: 0.4, at: [0.06, 0.1, 2.16], turn: -0.2 }],
  candles: [{ prop: 'candles', tall: 1.0, at: [0.36, 0, 0.82], turn: 0.1 }],
  letter: [{ prop: 'letter', tall: 0.3, at: [0.08, 0, 2.16], turn: 0.2 }],
  chest: [{ prop: 'chest', tall: 0.36, at: [0.08, 0, 2.2], turn: 0.15 }],
  armour: [{ prop: 'swordstone', tall: 0.55, at: [-1.3, 0, 1.25], turn: 0.4 }],
  jar: [{ prop: 'jar', tall: 0.3, at: [0.08, 0, 2.14] }],
};

export class Company {
  readonly group = new THREE.Group();
  private trash: { dispose(): void }[] = [];
  private things = new THREE.Group();
  private stripes: THREE.MeshStandardMaterial[] = [];
  private steam: THREE.Mesh[] = [];
  private glow = new THREE.PointLight('#ffb765', 0, 4.2, 1.5);
  private lantern!: THREE.Group;
  private up = 0;
  private want = 0;
  private time = 0;

  constructor(c: { his: string; hers: string; cup: string; wool: string[] }) {
    this.group.visible = false;
    const soft = (color: string) => this.keep(new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    const ball = this.keep(new THREE.SphereGeometry(1, 28, 18));
    for (const [at, color, turn] of [[HIS, c.his, 0.1], [HERS, c.hers, -0.25]] as const) {
      const g = new THREE.Group();
      g.position.set(at[0], 0, at[1]);
      g.rotation.y = turn;
      this.mesh(ball, soft(color), [0, 0.07, 0], g).scale.set(0.52, 0.085, 0.46);
      this.group.add(g);
    }
    // her blanket, stripe by stripe, turned back so that she can get under it
    const wrap = new THREE.Group();
    wrap.position.set(HERS[0] + 0.02, 0.1, HERS[1] + 0.04);
    wrap.rotation.y = -0.25;
    const roll = this.keep(new THREE.CapsuleGeometry(0.056, 0.56, 6, 14));
    for (let i = 0; i < 11; i++) {
      const m = soft('#fff'), k = (i - 5) / 5;
      this.stripes.push(m);
      this.mesh(roll, m, [k * 0.4, 0.075 - 0.075 * k ** 4, 0], wrap, [Math.PI / 2, 0, 0]).scale.z = 0.62;
      // the half that is turned back lies on top
      if (i < 5) this.mesh(roll, m, [0.02 - i * 0.076, 0.125 - 0.02 * i, 0.01], wrap, [Math.PI / 2, 0, 0]).scale.set(1, 0.97, 0.7);
    }
    this.group.add(wrap);
    this.wool(c.wool);
    // two cups, the nearer one hers
    const glaze = this.keep(new THREE.MeshStandardMaterial({ color: c.cup, roughness: 0.32, side: THREE.DoubleSide })), tea = this.keep(new THREE.MeshStandardMaterial({ color: '#a4541f', roughness: 0.15 }));
    const mug = this.keep(new THREE.LatheGeometry([[0, 0], [0.066, 0], [0.076, 0.03], [0.078, 0.14], [0.07, 0.14], [0.066, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 26)), ear = this.keep(new THREE.TorusGeometry(0.042, 0.012, 8, 18)), top = this.keep(new THREE.CircleGeometry(0.07, 24)), puff = this.keep(new THREE.SphereGeometry(0.035, 10, 8));
    for (const [x, z, s] of [[-1.06, 2.02, -1], [1.16, 2.1, 1]]) {
      const g = new THREE.Group();
      g.position.set(x, 0.012, z);
      this.mesh(mug, glaze, [0, 0, 0], g);
      this.mesh(ear, glaze, [s * 0.095, 0.075, 0], g);
      this.mesh(top, tea, [0, 0.12, 0], g, [-Math.PI / 2, 0, 0]).castShadow = false;
      for (let k = 0; k < 2; k++) {
        const m = this.keep(new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false })), p = this.mesh(puff, m, [0, 0.2, 0], g);
        p.castShadow = false;
        this.steam.push(p);
      }
      this.group.add(g);
    }
    const lantern = (this.lantern = this.fit('lantern', 0.6));
    lantern.position.set(0.32, 0, 0.98);
    this.group.add(lantern, this.things);
    this.glow.position.set(0.1, 0.55, 1.55);
    this.group.add(this.glow);
  }
  private keep<T extends { dispose(): void }>(x: T): T { this.trash.push(x); return x; }
  private mesh(g: THREE.BufferGeometry, m: THREE.Material, p: V, parent: THREE.Object3D, r?: V) {
    const o = new THREE.Mesh(g, m);
    o.position.set(...p);
    if (r) o.rotation.set(...r);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  /** things from his memoirs are made life-size; here they stand on a rug */
  private fit(prop: string, tall: number) {
    const o = makeProp(prop), box = new THREE.Box3().setFromObject(o), k = tall / Math.max(0.01, box.max.y - box.min.y), g = new THREE.Group();
    o.scale.multiplyScalar(k);
    o.position.y -= box.min.y * k;
    g.add(o);
    g.traverse((m) => { m.castShadow = true; });
    return g;
  }

  wool(colors: string[]) { this.stripes.forEach((m, i) => m.color.set(colors[(colors.length - 1 - i + colors.length * 9) % colors.length])); }
  bring(list: string[]) {
    this.things.clear();
    this.lantern.visible = !list.includes('candles');
    const all = list.flatMap((n) => THINGS[n] ?? []);
    for (const t of all) {
      const g = this.fit(t.prop, t.tall);
      g.position.set(...t.at);
      g.rotation.y = t.turn ?? 0;
      this.things.add(g);
    }
  }
  /** out it comes, or away it goes */
  set(on: boolean, now = false) {
    this.want = on ? 1 : 0;
    if (now) this.up = this.want;
    this.show();
  }
  private show() {
    this.group.visible = this.up > 0.001;
    // each thing lands a moment after the one before it
    this.group.children.forEach((o, i) => {
      if (o === this.glow) return;
      const k = Math.min(1, Math.max(0, this.up * 1.9 - i * 0.13)), s = k < 1 ? k * (1 + 0.5 * Math.sin(k * Math.PI)) : 1;
      o.scale.setScalar(Math.max(0.001, s));
    });
    this.glow.intensity = 2.6 * this.up * (1 + 0.05 * Math.sin(this.time * 7) + 0.03 * Math.sin(this.time * 17));
  }
  update(dt: number) {
    if (!this.want && !this.up) return;
    this.time += dt;
    this.up += Math.sign(this.want - this.up) * Math.min(Math.abs(this.want - this.up), dt / 1.1);
    this.show();
    this.steam.forEach((p, i) => {
      const k = (this.time * 0.3 + i * 0.37) % 1;
      p.position.set(0.03 * Math.sin(k * 6 + i), 0.16 + k * 0.26, 0);
      p.scale.setScalar(0.5 + k);
      (p.material as THREE.MeshStandardMaterial).opacity = 0.22 * Math.sin(k * Math.PI);
    });
  }
  dispose() {
    this.group.removeFromParent();
    this.trash.forEach((t) => t.dispose());
    this.glow.dispose();
  }
}
