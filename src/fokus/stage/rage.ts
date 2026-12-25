import * as THREE from 'three';
import type { RageId } from '../temper';
import { buildArmor, type Armor } from './armor';
import { Cannon } from './cannon';
import type { Den } from './den';
import type { Stage } from './stage';

// Eleven ways to lose his temper. This half moves him, the camera and the arm;
// what lands on the glass between him and her (tape, soot, a bill) is drawn by
// the page, which is told when by a cue.

export type Cue =
  | 'say2' | 'flag' | 'sock' | 'soot' | 'fog' | 'shutter' | 'dark' | 'clank' | 'visor' | 'tape' | 'bill' | 'muffle' | 'after' | 'tap' | 'thud' | 'servo' | 'charge' | 'boom' | 'click' | 'whoosh' | 'end';
type Step = [number, () => void];
interface Cam { p: [number, number, number]; l: [number, number, number]; fov?: number }

const ease = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };

export class Rages {
  private gun?: Cannon;
  private armor?: Armor;
  private cushion?: THREE.Group;
  private steps: Step[] = [];
  private t = 0;
  private on = false;
  private pos?: (t: number) => { x?: number; z?: number; y?: number; ry?: number };
  private view: { from: Cam | null; to: Cam | null; t: number; d: number } = { from: null, to: null, t: 0, d: 0.6 };
  private cur: Cam | null = null;
  private shake = 0;
  private trash: { dispose(): void }[] = [];

  constructor(private st: Stage, private den: () => Den, private reduced: boolean, private cue: (c: Cue) => void) {}
  get busy() { return this.on; }

  start(id: RageId, variant: number) {
    this.on = true;
    this.t = 0;
    this.steps = [];
    this.pos = undefined;
    const den = this.den();
    // whatever he was doing, he comes to the middle of the room for this
    den.goTo('rug', () => this.begin(id, variant), this.reduced);
    this.st.play('walk');
  }
  private begin(id: RageId, variant: number) {
    if (!this.on) return;
    this.t = 0;
    this.steps = this[id](variant).sort((a, b) => a[0] - b[0]);
  }
  private play(c: Parameters<Stage['play']>[0]) { this.st.play(c); }
  private look(to: Cam | null, d = 0.7) { if (this.reduced) return; this.view = { from: this.cur, to, t: 0, d }; }
  private end(t: number): Step[] {
    return [[t, () => { this.look(null, 0.8); this.play('stare'); }], [t + 0.8, () => this.stop()]];
  }

  // ------------------------------------------------------------------ the scenes

  private weapon(): Cannon {
    if (!this.gun) { this.gun = new Cannon(); this.st.rig.grip.add(this.gun.g); }
    return this.gun;
  }
  private ['cannon'](v: number): Step[] {
    const c = this.weapon();
    const kind = (['flag', 'sock', 'jam'] as const)[v % 3];
    const fire: Step[] = kind === 'jam'
      ? [[7.0, () => { c.power = 0; this.cue('click'); }], [7.7, () => this.cue('click')], [8.3, () => { this.play('jammed'); this.look({ p: [0.75, 1.45, 4.7], l: [0.5, 1.22, 0.5], fov: 30 }, 0.5); }], [9.6, () => { c.fire(); this.shake = 0.12; this.st.rig.fur.uDust.value = 1; this.play('startle'); this.cue('soot'); }], [11.2, () => { this.play('stare'); this.cue('say2'); }]]
      : [[7.0, () => { c.fire(); c.power = 0; this.shake = 0.16; if (kind === 'flag') c.showFlag(true); this.cue(kind); }], [8.6, () => { this.play('stare'); this.cue('say2'); }]];
    const done = kind === 'jam' ? 13.6 : 11.4;
    return [
      [0, () => { this.play('shout'); this.look({ p: [0.25, 1.75, 5.4], l: [0.08, 1.15, 0.3] }, 0.8); }],
      [1.5, () => { this.play('arm'); this.look({ p: [1.0, 1.6, 5.3], l: [0.62, 1.12, 0.6], fov: 30 }, 0.9); }],
      [2.0, () => { c.power = 0; c.showFlag(false); c.go(1); if (this.reduced) c.settle(); this.cue('servo'); }],
      [3.4, () => this.cue('servo')],
      [5.2, () => { this.play('aim'); this.look({ p: [0.36, 1.32, 4.15], l: [0.12, 1.08, 0.5], fov: 32 }, 0.55); this.cue('charge'); }],
      ...fire,
      [done, () => { c.showFlag(false); c.go(0); this.cue('servo'); }],
      [done + 0.6, () => { this.st.rig.fur.uDust.value = 0; }],
      ...this.end(done + 0.7),
    ];
  }
  /** right up to the glass, to put it in writing */
  private ['glass'](): Step[] {
    this.pos = (t) => ({ x: 0, z: 0.55 + (3.45 - 0.55) * ease((t - 0.5) / 1.5) * (1 - ease((t - 9.2) / 1.2)), ry: 0 });
    return [
      [0, () => { this.play('walk'); this.look({ p: [0, 1.42, 6.6], l: [0, 1.28, 0], fov: 33 }, 1.2); }],
      [2.1, () => this.play('stare')], [2.7, () => this.play('shout')], [3.0, () => this.cue('fog')], [3.7, () => this.play('point')], [6.2, () => this.play('stare')],
      [9.2, () => this.play('walk')], ...this.end(10.4),
    ];
  }
  private ['shutter'](): Step[] {
    return [[0, () => { this.play('shout'); this.look({ p: [0.1, 1.8, 5.8], l: [0, 1.15, 0.2] }, 0.8); }], [1.7, () => { this.play('point'); this.cue('shutter'); }], [7.6, () => this.play('stare')], ...this.end(8.4)];
  }
  private ['lights'](): Step[] {
    return [[0, () => this.play('shout')], [1.7, () => { this.play('hide'); this.cue('dark'); }], [8.2, () => this.play('stare')], ...this.end(8.8)];
  }
  /** three sizes too big, and still quicker than thinking */
  private ['armour'](): Step[] {
    const a = (this.armor ??= buildArmor(this.st.rig));
    const wear = (on: boolean) => {
      a.show(on); a.setArms(on, on); a.setVisor(0);
      this.st.anim.sword = on ? a.sword : undefined; this.st.anim.shield = on ? a.shield : undefined; this.st.anim.arms.armored = on;
      this.den().setArmorOut(on);
    };
    this.pos = (t) => ({ ry: this.reduced ? 0 : t < 1.7 ? 0 : t < 2.7 ? ease((t - 1.7) / 1) * Math.PI * 6 : t < 9.6 ? 0 : t < 10.4 ? ease((t - 9.6) / 0.8) * Math.PI * 4 : 0 });
    return [
      [0, () => this.play('shout')], [1.7, () => { this.play('idle'); this.cue('whoosh'); this.look({ p: [0.1, 1.9, 6.0], l: [0, 1.25, 0.2] }, 0.8); }], [2.2, () => { wear(true); this.cue('clank'); this.shake = 0.08; }], [2.7, () => this.play('guard')],
      [5.2, () => { a.setVisor(1); this.shake = 0.05; this.cue('visor'); }], [5.9, () => { this.play('swing'); this.cue('say2'); }], [8.2, () => this.play('guard')],
      [9.6, () => { this.play('idle'); this.cue('whoosh'); }], [10.0, () => { wear(false); this.cue('clank'); }], ...this.end(10.5),
    ];
  }
  private ['sulk'](): Step[] {
    this.pos = (t) => ({ ry: t < 1.2 ? 0 : t < 9.2 ? Math.PI * ease((t - 1.2) / 0.7) - 0.75 * ease((t - 5.2) / 0.5) * (1 - ease((t - 6.6) / 0.5)) : Math.PI * (1 - ease((t - 9.2) / 0.7)) });
    return [[0, () => this.play('shout')], [1.2, () => { this.play('sad'); this.look({ p: [0.1, 1.7, 5.4], l: [0, 0.9, 0.3] }, 1); }], [5.2, () => (this.st.anim.gaze.x = 1)], [6.6, () => (this.st.anim.gaze.x = 0)], [9.2, () => this.play('sit')], ...this.end(10.2)];
  }
  private ['tape'](): Step[] {
    this.pos = (t) => ({ x: t < 1.4 || t > 5.6 ? 0 : Math.sin(((t - 1.4) / 4.2) * Math.PI * 2) * 0.95, z: 1.0, ry: t < 1.4 || t > 5.6 ? 0 : Math.cos(((t - 1.4) / 4.2) * Math.PI * 2) > 0 ? 1.45 : -1.45 });
    return [[0, () => this.play('shout')], [1.4, () => { this.play('run'); this.cue('tape'); }], [2.6, () => this.cue('tape')], [3.8, () => this.cue('tape')], [5.0, () => this.cue('tape')], [5.6, () => this.play('brag')], ...this.end(9)];
  }
  private ['bill'](): Step[] {
    return [[0, () => { this.play('read'); this.look({ p: [0.1, 1.7, 5.4], l: [0, 1.1, 0.3] }, 1); }], [3.0, () => { this.play('offer'); this.cue('bill'); }], [5.2, () => this.play('stare')], ...this.end(10)];
  }
  private ['pillow'](): Step[] {
    if (!this.cushion) {
      const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#f3e4ec', roughness: 1 }), s = new THREE.SphereGeometry(1, 28, 18);
      const p = s.attributes.position;
      // four soft corners, thin at the edge
      const sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, sq(x) * (1 - 0.07 * (1 - y * y)), sq(y) * (1 - 0.1 * (1 - x * x)), z); }
      s.computeVertexNormals();
      const b = new THREE.Mesh(s, m); b.scale.set(0.47, 0.32, 0.15); b.castShadow = true; b.frustumCulled = false; g.add(b);
      this.trash.push(m, s);
      this.st.fox.add(g);
      this.cushion = g;
    }
    const w = this.cushion;
    w.visible = false;
    return [
      [0, () => this.play('stare')], [1.6, () => { this.play('smother'); w.visible = true; w.position.set(0, 1.2, 0.72); w.rotation.set(-0.12, 0, 0); this.look({ p: [0.1, 1.6, 4.7], l: [0, 1.15, 0.4] }, 0.5); }],
      [2.0, () => { this.cue('muffle'); this.shake = 0.5; }], [4.0, () => { this.cue('muffle'); this.shake = 0.5; }], [5.9, () => { w.visible = false; this.play('stare'); }], [6.9, () => this.cue('after')], ...this.end(9),
    ];
  }
  /** he has a go at HER things */
  private ['touchback'](): Step[] {
    this.pos = (t) => ({ x: 0.35 * Math.sin(t * 1.5) * ease((t - 1) / 1) * (1 - ease((t - 7) / 1)), z: 0.55 + 2.2 * ease((t - 0.4) / 1) * (1 - ease((t - 7.4) / 1)), ry: 0 });
    const poke: Step[] = [2.0, 2.7, 3.3, 3.9, 4.6, 5.2, 5.8].map((t) => [t, () => { this.play('point'); this.cue('tap'); }]);
    return [[0, () => { this.play('sneak'); this.look({ p: [0, 1.6, 6.4], l: [0, 1.15, 0] }, 1); }], ...poke, [6.8, () => this.play('laugh')], ...this.end(8.6)];
  }
  private ['faint'](): Step[] {
    return [
      [0, () => { this.play('swoon'); this.look({ p: [0.1, 1.7, 5.6], l: [0.1, 0.95, 0.3] }, 1.2); }], [3.2, () => this.play('sleep')], [3.55, () => { this.cue('thud'); this.shake = 0.14; }],
      [6.6, () => { this.play('listen'); this.cue('say2'); }], ...this.end(9.4),
    ];
  }

  // ------------------------------------------------------------------ running it

  /** call after the room has moved and the camera has been placed */
  frame(dt: number) {
    this.gun?.update(dt);
    if (!this.on && !this.cur) return;
    const { st } = this;
    if (this.on && this.steps.length) {
      this.t += dt;
      while (this.steps.length && this.steps[0][0] <= this.t) this.steps.shift()![1]();
      const p = this.pos?.(this.t);
      if (p) {
        if (p.x !== undefined) st.fox.position.x = p.x;
        if (p.z !== undefined) st.fox.position.z = p.z;
        if (p.ry !== undefined) st.fox.rotation.y = p.ry;
      }
      const c = this.gun;
      if (c?.open === 1 && this.st.anim.clip === 'aim') c.power = Math.min(1, c.power + dt / 1.6);
    }
    this.camera(dt);
  }
  private camera(dt: number) {
    const cam = this.st.camera, v = this.view;
    // where the room itself would like the camera
    const home: Cam = { p: [cam.position.x, cam.position.y, cam.position.z], l: this.den().aim.toArray(), fov: 28 };
    v.t += dt;
    const k = ease(v.t / v.d);
    const a = v.from ?? home, b = v.to ?? home;
    if (!v.to && k >= 1) { this.cur = null; if (cam.fov !== 28) { cam.fov = 28; cam.updateProjectionMatrix(); } return; }
    const m = (x: number, y: number) => x + (y - x) * k;
    // a narrow window needs more room
    const far = Math.max(1, 0.92 / cam.aspect);
    const to = (c: Cam): Cam => (c === home ? c : { ...c, p: [c.p[0], c.p[1], c.l[2] + (c.p[2] - c.l[2]) * far] });
    const A = v.from ? a : to(a), B = v.to ? to(b) : b;
    this.cur = { p: [m(A.p[0], B.p[0]), m(A.p[1], B.p[1]), m(A.p[2], B.p[2])], l: [m(A.l[0], B.l[0]), m(A.l[1], B.l[1]), m(A.l[2], B.l[2])], fov: m(A.fov ?? 28, B.fov ?? 28) };
    this.shake = Math.max(0, this.shake - dt * 0.4);
    const s = this.reduced ? 0 : Math.min(0.12, this.shake) * 0.5, c = this.cur;
    cam.position.set(c.p[0] + (Math.random() - 0.5) * s, c.p[1] + (Math.random() - 0.5) * s, c.p[2]);
    cam.lookAt(...c.l);
    if (Math.abs(cam.fov - c.fov!) > 0.01) { cam.fov = c.fov!; cam.updateProjectionMatrix(); }
    this.gun?.face(cam);
  }

  /** over, or cut short: leaves the room as it was */
  stop() {
    if (!this.on) return;
    this.on = false;
    this.steps = [];
    this.pos = undefined;
    const { st } = this;
    if (this.gun) { this.gun.showFlag(false); this.gun.power = 0; this.gun.go(0); if (this.reduced) this.gun.settle(); }
    if (this.armor?.on) { this.armor.show(false); this.armor.setArms(false, false); st.anim.sword = st.anim.shield = undefined; st.anim.arms.armored = false; this.den().setArmorOut(false); }
    if (this.cushion) this.cushion.visible = false;
    st.rig.fur.uDust.value = 0;
    st.anim.gaze.x = 0;
    if (this.view.to) this.look(null, 0.8);
    this.cue('end');
  }
  dispose() {
    this.on = false;
    this.gun?.dispose();
    this.armor?.dispose();
    this.cushion?.removeFromParent();
    this.trash.forEach((t) => t.dispose());
  }
}
