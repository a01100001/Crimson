import * as THREE from 'three';
import { RED, drawers } from './left-sock';
import { TUBE, paint, put, sph } from './paint';
import { boot, handUp, knot, tag } from './props-case';
import { line } from './props-laundry';
import { family, ledger, napkin } from './props-queue';
import { makeActor, makeProp, moveActor } from './world';
import { PAPER } from './shades';

// What a story leaves behind in his room: a suitcase by the door, a drawer
// with somebody in it (or nobody), a hand that has been up for days, evidence,
// and whoever passes the window once.

export type Trace = 'case' | 'drawer' | 'parcel' | 'hand' | 'tag' | 'boot' | 'knot' | 'register' | 'napkin' | 'photo' | 'basket' | 'sockline' | 'strand' | 'shelf';
export const TRACES: Record<Trace, { at: [number, number, number]; half: [number, number, number] }> = {
  case: { at: [1.13, 0.26, -0.72], half: [0.34, 0.28, 0.2] },
  parcel: { at: [-0.62, 0.3, 0.86], half: [0.42, 0.32, 0.3] },
  drawer: { at: [1.98, 0.28, 0.2], half: [0.4, 0.3, 0.34] },
  hand: { at: [-1.32, 0.34, 1.02], half: [0.34, 0.36, 0.32] },
  tag: { at: [-2.16, 0.42, 0.62], half: [0.2, 0.2, 0.16] },
  boot: { at: [1.12, 0.22, -0.92], half: [0.2, 0.26, 0.22] },
  knot: { at: [2.14, 0.7, -1.38], half: [0.16, 0.26, 0.14] },
  register: { at: [-1.42, 0.14, 1.3], half: [0.46, 0.2, 0.36] },
  napkin: { at: [1.98, 0.8, 0.3], half: [0.2, 0.2, 0.18] },
  photo: { at: [-2.52, 2.78, -1.5], half: [0.36, 0.3, 0.12] },
  basket: { at: [-1.36, 0.3, 1.16], half: [0.5, 0.34, 0.36] },
  sockline: { at: [-0.35, 3.04, -1.4], half: [2.35, 0.28, 0.14] },
  strand: { at: [0.85, 0.1, 1.5], half: [0.46, 0.2, 0.36] }, // the first end of it; it moves on
  shelf: { at: [2.25, 1.72, -1.5], half: [0.6, 0.38, 0.22] }, // where her book goes
};
/** where the leaf of his door has its handle */
const KNOB: [number, number, number] = [1.02, 0.85, 0.075];
type Zone = (typeof TRACES)[Trace];
/** what she pulls at: in under the rug, across the floor and into the pot, up to the jar, and what was in there */
const STRAND: Zone[][] = [
  [TRACES.strand],
  [{ at: [-0.62, 0.5, -1.18], half: [0.42, 0.5, 0.36] }, { at: [-1.12, 0.08, -0.1], half: [0.3, 0.16, 0.7] }],
  [{ at: [1.68, 0.86, 0.06], half: [0.3, 0.34, 0.3] }],
  [{ at: [1.7, 0.92, 0.1], half: [0.3, 0.32, 0.3] }],
];
/** the drawer: all the way, an inch, or the way somebody leaves it who has gone */
const WIDE = 0.8, INCH = 0.2, LEFT = 0.42;
/** the first one is out of breath, the second one has time */
const PASS = 11.1;

/** a small sock with a heel, walking to the right; feet at 92 like the others */
const SOCK = 'M44 50Q51 47 59 50L59 73Q70 74 75 80Q79 88 72 92L49 92Q40 91 41 82Q42 77 44 73Z';

export class Traces {
  private group = new THREE.Group();
  private items: Partial<Record<Trace, THREE.Object3D>> = {};
  private slide?: THREE.Object3D;
  private on = new Set<string>();
  private want = 0;
  private open = 0;
  private hold = 0;
  private next = 24;
  private glass?: { mesh: THREE.Mesh; g: CanvasRenderingContext2D; map: THREE.CanvasTexture; t: number; then?: () => void };

  constructor(private room: THREE.Object3D, private win: THREE.Object3D, private leaf: () => THREE.Object3D, private wood: string, private wood2: string) { room.add(this.group); }

  /** how far she has pulled */
  private get step() { return Math.min(3, Number([...this.on].find((x) => /^trail\d$/.test(x))?.slice(5) ?? -1)); }
  zones(t: Trace): Zone[] { return t === 'strand' ? STRAND[Math.max(0, this.step)] : [TRACES[t]]; }
  has(t: Trace) { return t === 'strand' ? this.step >= 0 : t !== 'drawer' ? this.on.has(t) : ['drawer', 'open', 'empty'].some((x) => this.on.has(x)); }
  set(list: string[]) {
    const grey = this.on.has('grey');
    const was = this.step;
    this.on = new Set(list);
    if (was !== this.step && this.items.strand) { this.items.strand.removeFromParent(); delete this.items.strand; }
    if (grey !== this.on.has('grey') && this.items.parcel) { this.items.parcel.removeFromParent(); delete this.items.parcel; }
    for (const t of Object.keys(TRACES) as Trace[]) {
      if (this.has(t) && !this.items[t]) (t === 'knot' ? this.leaf() : this.group).add((this.items[t] = this.build(t)));
      if (this.items[t]) this.items[t]!.visible = this.has(t);
    }
    this.want = this.rest();
    if (this.hold <= 0) this.open = this.want;
  }
  private rest() { return this.on.has('open') ? WIDE : this.on.has('empty') ? LEFT : 0; }
  private build(t: Trace) {
    const g = new THREE.Group();
    if (t === 'case') {
      g.add(makeProp('suitcase'));
      g.scale.setScalar(0.62);
      g.position.set(TRACES.case.at[0], 0, TRACES.case.at[2]);
      g.rotation.y = -0.28;
    } else if (t === 'parcel') {
      const grey = this.on.has('grey');
      g.add(makeProp(grey ? 'dusty=parcel' : 'parcel'));
      if (grey) { // and somebody has made himself comfortable on it
        const a = makeActor('dust');
        a.act = 'sleep';
        moveActor(a, 0.4);
        a.g.position.y = 0.92;
        a.g.scale.multiplyScalar(1.25);
        g.add(a.g);
      }
      g.scale.setScalar(0.48);
      g.position.set(TRACES.parcel.at[0], 0, TRACES.parcel.at[2]);
      g.rotation.y = 0.16;
    } else if (t === 'hand') {
      handUp(g);
      g.scale.setScalar(0.62);
      g.position.set(-1.32, 0, 1.02);
      g.rotation.y = 0.3;
    } else if (t === 'tag') {
      tag(g, [0, 0.42, 0.06]);
      g.position.set(-2.2, 0, 0.55);
    } else if (t === 'boot') {
      boot(g, [0, 0, 0], [0, -0.75, 0], 0.62);
      g.position.set(1.12, 0, -0.92);
    } else if (t === 'knot') {
      knot(g, KNOB, 0.62);
    } else if (t === 'register') {
      ledger(g, true);
      g.scale.setScalar(0.58);
      g.position.set(-1.42, 0, 1.3);
      g.rotation.set(0, 0.34, 0);
    } else if (t === 'napkin') {
      napkin(g, 0.8);
      g.position.set(1.98, 0.655, 0.3);
    } else if (t === 'photo') {
      family(g, true);
      g.scale.setScalar(0.38);
      g.position.set(-2.52, 2.78, -1.5);
      g.rotation.z = 0.03;
    } else if (t === 'basket') {
      g.add(makeProp('washbasket'));
      g.scale.setScalar(0.56);
      g.position.set(-1.36, 0, 1.16);
      g.rotation.y = 0.24;
    } else if (t === 'sockline') {
      line(g, 4.7, 0, 23, false, 0.16);
      g.position.set(-0.35, 3.3, -1.4);
    } else if (t === 'shelf') {
      g.add(makeProp('shelfribbon'));
      g.scale.setScalar(0.95);
      g.position.set(2.25, 1.72 - 1.1 * 0.95, -1.5);
    } else if (t === 'strand') {
      const n = this.step, wool = paint(RED, 'cloth'), s = 0.02;
      put(g, TUBE('strand0', [[1.36, 0.025, 1.8], [1.18, 0.025, 1.56], [1.0, 0.03, 1.78], [0.86, 0.025, 1.52], [0.72, 0.04, 1.46], [0.6, 0.012, 1.26]], s, 50), wool);
      sph(g, RED, [1.36, 0.035, 1.8], 0.036, undefined, 'cloth');
      if (n === 0) return g;
      put(g, TUBE('strand1', [[-0.94, 0.012, 0.5], [-1.1, 0.035, 0.42], [-1.02, 0.03, 0.16], [-1.24, 0.03, -0.06], [-1.02, 0.03, -0.34], [-1.0, 0.03, -0.62], [-0.9, 0.1, -0.86], [-0.78, 0.44, -0.92], [-0.72, 0.52, -1.02], [-0.7, 0.42, -1.1]], s, 80), wool);
      if (n === 1) return g;
      put(g, TUBE('strand2', [[-0.5, 0.42, -1.1], [-0.42, 0.52, -0.98], [-0.26, 0.1, -0.84], [0.3, 0.03, -0.66], [0.8, 0.03, -0.4], [1.2, 0.03, 0.2], [1.42, 0.05, 0.42], [1.56, 0.5, 0.36], [1.62, 0.86, 0.22], [1.68, 0.98, 0.12], [1.71, 0.9, 0.04]], s, 100), wool);
      if (n < 3) return g;
      const p = new THREE.Group(); // she got there first
      p.add(new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.15), Object.assign(paint('#ffe3a8', 'plain').clone(), { side: THREE.DoubleSide })));
      p.position.set(1.74, 1.02, 0.1);
      p.rotation.set(-0.25, -0.2, 0.3);
      g.add(p);
    } else {
      this.slide = drawers(g, 0, this.wood, this.wood2);
      g.scale.setScalar(0.86);
      g.position.set(2.0, 0, 0.16);
      g.rotation.y = -0.5;
    }
    return g;
  }
  /** Somebody opens it an inch, and thinks better of it. */
  peep() { if (!this.rest()) { this.want = INCH; this.hold = 1.7; } }

  /** Two of them, on the other side of the glass. */
  pass(then?: () => void) {
    if (!this.glass) {
      const g = Object.assign(document.createElement('canvas'), { width: 288, height: 288 }).getContext('2d');
      if (!g || typeof Path2D === 'undefined') return then?.();
      const map = new THREE.CanvasTexture(g.canvas), mesh = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
      map.colorSpace = THREE.SRGBColorSpace;
      mesh.position.z = 0.043;
      this.win.add(mesh);
      this.glass = { mesh, g, map, t: 0 };
    }
    Object.assign(this.glass, { t: 0, then });
    this.glass.mesh.visible = true;
  }
  get passing() { return !!this.glass?.mesh.visible; }
  /** where they are, `t` seconds in */
  private paint(g: CanvasRenderingContext2D, t: number) {
    const ease = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
    const light = Math.min(ease(0, 1), 1 - ease(PASS - 1.2, PASS));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 288, 288);
    const moon = g.createRadialGradient(144, 120, 20, 144, 140, 170);
    moon.addColorStop(0, `rgba(255,244,214,${0.95 * light})`);
    moon.addColorStop(1, `rgba(150,160,226,${0.62 * light})`);
    g.fillStyle = moon;
    g.fillRect(0, 0, 288, 288);
    g.fillStyle = '#130c18';
    g.globalAlpha = Math.min(1, light * 1.4);
    const figure = (d: string, x: number, y: number, turn: number, k: number, sq = 1) => { g.save(); g.translate(x, 268 + y); g.rotate(turn); g.scale(k, k * sq); g.translate(-52, -92); g.fill(new Path2D(d)); g.restore(); };
    // she's in a hurry: small quick hops, right across
    if (t < 4.6) {
      const p = (t - 0.7) / 3.2, hop = Math.abs(Math.sin(p * 15));
      figure(SOCK, -40 + 380 * p, -hop * 20, 0.16 * Math.sin(p * 30), 2.15, 0.92 + hop * 0.14);
      // the loose thread comes a little later
      g.lineWidth = 3; g.strokeStyle = '#130c18'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-54 + 380 * p, 180 - hop * 20); g.quadraticCurveTo(-88 + 380 * p, 170 + 14 * Math.sin(t * 13), -104 + 380 * p, 206 + 8 * Math.sin(t * 11)); g.stroke();
    }
    // he takes his time, he stops, and he waves; the one inside has his back to all this
    const x = -90 + 234 * ease(4.2, 5.9) + 260 * ease(8.8, 10.3), walks = t < 5.9 || t > 8.8, step = walks ? Math.abs(Math.sin(t * 7)) * 5 : 0;
    figure(PAPER[4], x, -step, walks ? 0.05 * Math.sin(t * 7) : 0, 2.35);
    const up = ease(6, 6.4) * (1 - ease(8.4, 8.8));
    if (up > 0.01) {
      g.save(); g.translate(x + 32, 268 - 96); g.rotate(1.1 - 1.8 * up + 0.34 * Math.sin(t * 9) * up);
      g.beginPath(); g.ellipse(34, 0, 38, 11, 0, 0, 7); g.fill(); g.beginPath(); g.arc(70, 0, 15, 0, 7); g.fill(); g.restore();
    }
    g.globalAlpha = 1;
  }

  update(dt: number, still = false) {
    if (this.slide) {
      if (this.hold > 0 && (this.hold -= dt) <= 0) this.want = this.rest();
      // now and then, when nobody has touched it
      if (this.on.has('drawer') && !still && (this.next -= dt) < 0) { this.next = 38 + 30 * Math.random(); this.peep(); }
      this.open += (this.want - this.open) * (still ? 1 : 1 - Math.exp(-dt * 6));
      this.slide.position.z = this.open * 0.34;
    }
    const w = this.glass;
    if (!w?.mesh.visible) return;
    w.t = still ? 7.4 : w.t + dt;
    this.paint(w.g, w.t);
    w.map.needsUpdate = true;
    if (still) return void setTimeout(() => { w.mesh.visible = false; w.then?.(); }, 4000);
    if (w.t >= PASS) { w.mesh.visible = false; w.then?.(); }
  }
  dispose() {
    this.group.removeFromParent();
    this.items.knot?.removeFromParent();
    if (!this.glass) return;
    this.glass.mesh.removeFromParent();
    this.glass.mesh.geometry.dispose();
    (this.glass.mesh.material as THREE.Material).dispose();
    this.glass.map.dispose();
  }
}
export function traceAt(ray: THREE.Ray, has: (t: Trace) => boolean, where: (t: Trace) => Zone[] = (t) => [TRACES[t]]): Trace | null {
  const box = new THREE.Box3(), hit = new THREE.Vector3();
  for (const n of Object.keys(TRACES) as Trace[]) {
    if (has(n)) for (const z of where(n)) {
      box.min.set(z.at[0] - z.half[0], z.at[1] - z.half[1], z.at[2] - z.half[2]);
      box.max.set(z.at[0] + z.half[0], z.at[1] + z.half[1], z.at[2] + z.half[2]);
      if (ray.intersectBox(box.expandByScalar(0.04), hit)) return n;
    }
  }
  return null;
}
