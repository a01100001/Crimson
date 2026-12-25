import * as THREE from 'three';
import { sleeve } from '@/lib/vinyl';

// A shelf on his wall, over the door and next to the poster, with Ata's records on it. The one that's
// on sticks out of its sleeve and turns. A tap anywhere near the shelf counts.

const AT: [number, number, number] = [2.0, 2.12, -1.4];
const WIDE = 0.98, SIZE = 0.47, SHOWN = 4; // the poster hangs to the left of it
const AREA = new THREE.Box3(new THREE.Vector3(AT[0] - 0.5, AT[1] - 0.14, -1.6), new THREE.Vector3(AT[0] + 0.62, AT[1] + 0.9, -1.1));

export class RecordShelf {
  readonly group = new THREE.Group();
  private trash: { dispose(): void }[] = [];
  private row = new THREE.Group();
  private rowTrash: { dispose(): void }[] = [];
  private disc = new THREE.Group();
  private key = '';
  private ids: string[] = [];
  private on?: string;
  private turning = false;
  private up = 0;

  constructor(wood: string) {
    this.group.position.set(...AT);
    const m = this.keep(new THREE.MeshStandardMaterial({ color: wood, roughness: 0.75 }));
    const dark = this.keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(wood).multiplyScalar(0.72), roughness: 0.8 }));
    this.mesh(new THREE.BoxGeometry(WIDE, 0.05, 0.28), m, [0, 0, 0], this.group);
    this.mesh(new THREE.BoxGeometry(WIDE, 0.045, 0.02), dark, [0, 0.045, 0.13], this.group);
    for (const x of [-0.36, 0.36]) this.mesh(new THREE.BoxGeometry(0.05, 0.13, 0.2), dark, [x, -0.085, -0.03], this.group);
    this.group.add(this.row);
    const black = this.keep(new THREE.MeshStandardMaterial({ color: '#1b181b', roughness: 0.32 }));
    const label = this.keep(new THREE.MeshStandardMaterial({ color: '#c65345', roughness: 0.8 }));
    const shine = this.keep(new THREE.MeshStandardMaterial({ color: '#4c454b', roughness: 0.3 }));
    const flat: [number, number, number] = [Math.PI / 2, 0, 0], r = SIZE * 0.47;
    this.mesh(new THREE.CylinderGeometry(r, r, 0.012, 40), black, [0, 0, 0], this.disc, flat);
    this.mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.34, 0.016, 28), label, [0, 0, 0], this.disc, flat);
    // light on the grooves, so that it can be seen turning
    for (const s of [1, -1]) this.mesh(new THREE.CircleGeometry(r * 0.95, 8, s > 0 ? 1.1 : 1.1 + Math.PI, 0.5), shine, [0, 0, 0.0075], this.disc);
    this.disc.visible = false;
    this.group.add(this.disc);
  }

  private keep<T extends { dispose(): void }>(x: T): T { this.trash.push(x); return x; }
  private mesh(g: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], to: THREE.Object3D, r?: [number, number, number], trash = this.trash) {
    const o = new THREE.Mesh(g, m);
    o.position.set(...p);
    if (r) o.rotation.set(...r);
    o.castShadow = o.receiveShadow = true;
    trash.push(g);
    to.add(o);
    return o;
  }

  private x = (i: number) => (i - (this.ids.length - 1) / 2) * Math.min(0.24, (WIDE - SIZE) / Math.max(1, this.ids.length - 1));

  /** Which records there are, and which one is on. No records and `show` off: no shelf. */
  set(all: string[], on: string | undefined, turning: boolean, show = true) {
    this.group.visible = show || all.length > 0;
    // the newest ones stand in front, but the one that's on always gets a place
    let ids = all.slice(-SHOWN);
    if (on && all.includes(on) && !ids.includes(on)) ids = [on, ...ids.slice(1)];
    if (ids.join() !== this.key) {
      this.key = ids.join();
      this.ids = ids;
      this.clear();
      ids.forEach((id, i) => {
        const { colors: [a, b, c], drawing } = sleeve(id);
        const g = new THREE.Group();
        g.position.set(this.x(i), 0.025 + SIZE / 2, -0.05 + i * 0.022);
        g.rotation.set(-0.12, 0, ((i * 37) % 5 - 2) * 0.012);
        const mat = (col: string) => { const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }); this.rowTrash.push(m); return m; };
        this.mesh(new THREE.BoxGeometry(SIZE, SIZE, 0.018), mat(a), [0, 0, 0], g, undefined, this.rowTrash);
        const big = SIZE * 0.32;
        if (drawing % 3 === 0) { this.mesh(new THREE.CircleGeometry(big, 28), mat(b), [0, -0.02, 0.011], g, undefined, this.rowTrash); this.mesh(new THREE.CircleGeometry(big * 0.5, 24), mat(c), [0, -0.02, 0.013], g, undefined, this.rowTrash); }
        else if (drawing % 3 === 1) for (const k of [0, 1, 2]) this.mesh(new THREE.PlaneGeometry(SIZE * 0.98, SIZE * 0.13), mat(k % 2 ? c : b), [0, (k - 1) * SIZE * 0.24, 0.011], g, undefined, this.rowTrash);
        else { this.mesh(new THREE.CircleGeometry(big, 3, Math.PI / 2), mat(b), [0, -0.03, 0.011], g, undefined, this.rowTrash); this.mesh(new THREE.CircleGeometry(big * 0.3, 20), mat(c), [SIZE * 0.26, SIZE * 0.27, 0.011], g, undefined, this.rowTrash); }
        this.row.add(g);
      });
    }
    if (on !== this.on) this.up = 0;
    this.on = on && ids.includes(on) ? on : undefined;
    this.turning = turning;
    this.pose();
  }

  private pose() {
    const i = this.on ? this.ids.indexOf(this.on) : -1;
    this.disc.visible = i >= 0;
    if (i >= 0) this.disc.position.set(this.x(i), 0.025 + SIZE / 2 + SIZE * 0.42 * this.up, -0.05 + i * 0.022 - 0.014);
  }

  /** `still`: a phone that asks for less motion */
  update(dt: number, still = false) {
    if (!this.on) return;
    if (this.up < 1) { this.up = still ? 1 : Math.min(1, this.up + dt * 2.4); this.pose(); }
    if (this.turning && !still) this.disc.rotation.z -= dt * 3.5;
  }

  hit(ray: THREE.Ray): boolean {
    return this.group.visible && ray.intersectsBox(AREA);
  }

  private clear() { this.row.clear(); for (const x of this.rowTrash) x.dispose(); this.rowTrash = []; }
  dispose() { this.clear(); for (const x of this.trash) x.dispose(); this.group.removeFromParent(); }
}
