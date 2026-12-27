import * as THREE from 'three';
import type { Ctx, Pose } from './anim';
import type { Stage } from './stage';

// His sport and his grooming: a square wheel (clockwise, it clunks at every
// corner), a barbell, the comb, and what comes off him after the rain.
// The wheel and the bar come out when he trains and go away after.

type Move = (t: number, c: Ctx) => Pose;
type V3 = [number, number, number];
const { sin, cos, abs, max, min, PI } = Math;
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const ramp = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const pulse = (t: number, a: number, b: number, e = 0.15) => ease((t - a) / e) * (1 - ease((t - b) / e));
const HANG = { armU: [0, 0, 0.12] as V3, armL: [-0.1, 0, 0] as V3, bioU: [0, 0, -0.1] as V3, bioL: [-0.15, 0, 0] as V3 };

export const LIFT_CYCLE = 3.8;
/** 0 standing .. 1 down at the bar, and whether his paws are on it */
export function liftPhase(t: number): { down: number; grip: number; strain: number } {
  const u = t % LIFT_CYCLE;
  const hinge = ramp(u, 0, 0.8);
  const up = ramp(u, 1.1, 2.15) * (1 - ramp(u, 2.8, 3.45));
  const grip = ramp(u, 0.7, 0.95) * (1 - ramp(u, 3.4, 3.65));
  const down = hinge * (1 - up) * (1 - ramp(u, 3.45, 3.75));
  return { down, grip, strain: pulse(u, 1.05, 2.9, 0.2) };
}

/** a few frames of his body in a deadlift; the bar itself is in Gym */
const lift: Move = (t) => {
  const { down: s, grip, strain } = liftPhase(t);
  const top = pulse(t % LIFT_CYCLE, 2.1, 2.8, 0.12);
  const quiver = strain * 0.006 * sin(t * 61);
  return {
    y: -0.16 * s, x: quiver, turn: [0.12 * s, 0, 0],
    hips: [0.2 * s, 0, 0], chest: [0.55 * s - 0.08 * top, 0, 0], head: [-0.5 * s + 0.05 * strain, 0, 0.02 * sin(t * 37) * strain],
    legL: [-0.75 * s, 0.22 * s, 0], legR: [-0.75 * s, -0.22 * s, 0], footL: [0.75 * s, 0, 0], footR: [0.75 * s, 0, 0],
    soft: { p: [-0.2, 0.42, 0.44], w: grip, pole: [-0.9, 0.2, 0.3] }, bio: { p: [0.2, 0.42, 0.44], w: grip, pole: [0.9, 0.2, 0.3] }, grip: 0.4 + 0.6 * grip,
    lid: 0.3 + 0.35 * strain + 0.2 * top, under: 0.2 * top, mood: 0.75 * strain, mouth: 0.1 + 0.2 * top, cheek: [0.55 * top, 0.55 * top],
    earL: [-0.35 * strain, 0, 0], earR: [-0.35 * strain, 0, 0], stub: [0, 0.4 * top * sin(t * 18), 0],
  };
};

/** she combs him: he leans into it, eyes shut, the tail goes */
const groom: Move = (t) => {
  const lean = 0.14 + 0.04 * sin(t * 1.9);
  return {
    ...HANG, lid: 0.95, under: 0.6, mood: -0.15, chest: [0.04, 0, -lean * 0.6], head: [0.08, -0.12, -lean], hips: [0, 0, 0.03 * sin(t * 1.9)],
    earL: [0.1, 0, -0.5], earR: [0.15, 0, 0.35], stub: [0, 0.55 * sin(t * 15), 0], mouth: 0.06, grip: 0.3,
  };
};

export const SHAKE_LENGTH = 2.4;
/** the shake after the rain, nose to stub, the way a dog does it */
const shakeoff: Move = (t) => {
  const k = pulse(t, 0.15, 1.9, 0.2);
  const w = t * 26;
  return {
    ...HANG, lid: 1 - 0.6 * ramp(t, 2.0, 2.3), under: 0.3 * ramp(t, 2.0, 2.3), mood: -0.3 * k,
    head: [0.05, 0.55 * k * sin(w), 0.2 * k * sin(w)], chest: [0.05, -0.32 * k * sin(w - 0.9), -0.08 * k * sin(w - 0.9)], hips: [0, 0.3 * k * sin(w - 1.8), 0],
    earL: [0, 0, 0.6 * k * sin(w + 0.4)], earR: [0, 0, -0.6 * k * sin(w + 0.4)], stub: [0, 0.7 * k * sin(w - 2.4), 0], squash: -0.03 * k, grip: 0.5,
  };
};

export const GYM_CLIPS = { lift, groom, shakeoff };
export const GYM_LENGTH = { lift: 0, groom: 0, shakeoff: SHAKE_LENGTH };

// ---------------------------------------------------------------- the things

const SIDE = 2.12;
const AXLE = SIDE / Math.SQRT2 + 0.06;

export class Gym {
  readonly group = new THREE.Group();
  /** what he is doing in here, if anything */
  mode: 'none' | 'wheel' | 'lift' | 'comb' = 'none';
  private trash: { dispose(): void }[] = [];
  private wheel = new THREE.Group();
  private cage = new THREE.Group();
  private bar = new THREE.Group();
  private plates: THREE.Mesh[] = [];
  private comb = new THREE.Group();
  private drops: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
  private dropGeo = new THREE.SphereGeometry(0.022, 6, 4);
  private dropMat = new THREE.MeshStandardMaterial({ color: '#cfe6ff', roughness: 0.05, transparent: true, opacity: 0.85 });
  private phi = 0;
  private show = { wheel: 0, bar: 0, comb: 0 };
  private t = 0;
  private dripAt = 0;
  private clunk = 0;
  /** 0..1, how heavy the plates look */
  strength = 0;
  /** 0..1 */
  wet = 0;
  /** where in the room his kit stands */
  at = new THREE.Vector3(0, 0, 0.42);
  /** called once per corner of the wheel */
  onClunk?: () => void;

  constructor(private stage: Stage, wood = '#8a5f3c') {
    this.trash.push(this.dropGeo, this.dropMat);
    const std = (color: string, rough = 0.8, metal = 0) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
      this.trash.push(m);
      return m;
    };
    const W = std(wood, 0.75), W2 = std(new THREE.Color(wood).multiplyScalar(0.72).getStyle(), 0.8), steel = std('#b3b8c2', 0.3, 0.9), red = std('#a8323c', 0.55), black = std('#1d1a22', 0.6);
    const box = (w: number, h: number, d: number, m: THREE.Material, p: V3, parent: THREE.Object3D, r: V3 = [0, 0, 0]) => {
      const g = new THREE.BoxGeometry(w, h, d);
      this.trash.push(g);
      const o = new THREE.Mesh(g, m);
      o.position.set(...p);
      o.rotation.set(...r);
      o.castShadow = o.receiveShadow = true;
      parent.add(o);
      return o;
    };
    // the wheel: a square cage on an axle, the axle on two A-frames
    const D = 0.95, h = SIDE / 2;
    for (const z of [-D / 2, D / 2]) for (const [x, y, w, hh] of [[0, h, SIDE + 0.08, 0.08], [0, -h, SIDE + 0.08, 0.08], [h, 0, 0.08, SIDE + 0.08], [-h, 0, 0.08, SIDE + 0.08]] as const) box(w, hh, 0.07, W, [x, y, z], this.cage);
    for (let side = 0; side < 4; side++) {
      const holder = new THREE.Group();
      holder.rotation.z = (side * PI) / 2;
      this.cage.add(holder);
      for (let i = 0; i < 9; i++) box(0.1, 0.04, D, i % 2 ? W2 : W, [-h + 0.12 + (i * (SIDE - 0.24)) / 8, -h + 0.02, 0], holder);
    }
    for (const z of [-D / 2, D / 2]) box(0.05, 0.05, 0.05, steel, [0, 0, z], this.cage);
    this.cage.position.y = AXLE;
    this.wheel.add(this.cage);
    const axle = new THREE.CylinderGeometry(0.035, 0.035, D + 0.5, 10);
    this.trash.push(axle);
    const ax = new THREE.Mesh(axle, steel);
    ax.rotation.x = PI / 2;
    ax.position.y = AXLE;
    this.wheel.add(ax);
    for (const z of [-D / 2 - 0.18, D / 2 + 0.18]) for (const s of [-1, 1]) box(0.08, AXLE / cos(0.33) + 0.05, 0.08, W2, [s * AXLE * 0.33 * 0.98, AXLE / 2, z], this.wheel, [0, 0, -s * 0.33]);
    this.group.add(this.wheel);
    // the barbell: a bar, and two crimson plates that grow with him
    const barG = new THREE.CylinderGeometry(0.018, 0.018, 1.25, 10);
    this.trash.push(barG);
    const bar = new THREE.Mesh(barG, steel);
    bar.rotation.z = PI / 2;
    bar.castShadow = true;
    this.bar.add(bar);
    const plateG = new THREE.CylinderGeometry(1, 1, 1, 28);
    this.trash.push(plateG);
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(plateG, s < 0 ? red : red);
      p.rotation.z = PI / 2;
      p.castShadow = p.receiveShadow = true;
      this.bar.add(p);
      this.plates.push(p);
      const hub = box(0.05, 0.05, 0.05, black, [s * 0.5, 0, 0], this.bar);
      hub.scale.set(1.4, 1.6, 1.6);
    }
    this.group.add(this.bar);
    // the comb: wood, with a row of teeth
    const pale = std('#d9a066', 0.6);
    box(0.34, 0.06, 0.02, pale, [0, 0.03, 0], this.comb);
    for (let i = 0; i < 12; i++) box(0.012, 0.07, 0.016, pale, [-0.155 + i * 0.028, -0.035, 0], this.comb);
    this.stage.scene.add(this.group, this.comb);
    // so the tilt in the wheel is about the axle and not about his own nose (with no tilt it changes nothing)
    stage.fox.rotation.order = 'ZYX';
    this.comb.scale.setScalar(1.8);
    this.wheel.visible = this.bar.visible = this.comb.visible = false;
  }

  /** the plate's radius, so the bar rests on the floor */
  private get plateR() {
    return 0.2 + 0.08 * this.strength;
  }

  /** set after the den has moved him for this frame */
  update(dt: number) {
    this.t += dt;
    const fox = this.stage.fox;
    const k = 1 - Math.exp(-dt * 5);
    this.show.wheel += ((this.mode === 'wheel' ? 1 : 0) - this.show.wheel) * k;
    this.show.bar += ((this.mode === 'lift' ? 1 : 0) - this.show.bar) * k;
    this.show.comb += ((this.mode === 'comb' ? 1 : 0) - this.show.comb) * k;
    // the wheel
    this.wheel.visible = this.show.wheel > 0.01;
    if (this.wheel.visible) {
      const s = ease(this.show.wheel);
      this.wheel.position.copy(this.at);
      this.wheel.scale.set(s, s, s);
      const was = Math.floor((this.phi + PI / 4) / (PI / 2));
      if (this.mode === 'wheel') this.phi -= dt * 2.1; // clockwise, seen from her side
      const now = Math.floor((this.phi + PI / 4) / (PI / 2));
      if (now !== was) {
        this.clunk = 1;
        this.onClunk?.();
      }
      this.clunk = max(0, this.clunk - dt * 6);
      this.cage.rotation.z = this.phi;
      if (this.mode === 'wheel') {
        const q = PI / 2;
        const th = ((((this.phi + PI / 4) % q) + q) % q) - PI / 4; // tilt of the side under him
        // he stands on whatever is under the axle; at a corner he hops over it and keeps his balance
        const corner = (abs(th) / (PI / 4)) ** 4;
        fox.position.set(this.at.x, this.at.y + AXLE - (SIDE / 2) / cos(th) * s + 0.14 * corner + 0.03 * this.clunk, this.at.z);
        fox.rotation.set(0, PI / 2, th * 0.55);
      }
    }
    if (this.mode !== 'wheel' && abs(fox.rotation.z) > 0.001) fox.rotation.z *= 1 - k;
    // the bar
    this.bar.visible = this.show.bar > 0.01;
    if (this.bar.visible) {
      const r = this.plateR;
      this.plates.forEach((p, i) => {
        p.scale.set(r, 0.06 + 0.05 * this.strength, r);
        p.position.x = (i ? 1 : -1) * 0.5;
      });
      // the bar lies on the floor in front of him until his paws are on it, then it goes where they go
      const { grip } = this.mode === 'lift' ? liftPhase(this.stage.anim.t) : { grip: 0 };
      const rest = new THREE.Vector3(0, r, 0.44 * fox.scale.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), fox.rotation.y).add(fox.position);
      rest.y = r;
      const hands = this.stage.rig.grip.getWorldPosition(new THREE.Vector3()).add(this.stage.rig.gripSoft.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
      hands.y = max(r, hands.y);
      this.bar.position.lerpVectors(rest, hands, ease(grip));
      this.bar.rotation.y = fox.rotation.y;
      this.bar.scale.setScalar(0.4 + 0.6 * ease(this.show.bar));
    }
    // the comb strokes down his side, over and over
    this.comb.visible = this.show.comb > 0.01;
    if (this.comb.visible) {
      const u = (this.t * 0.9) % 1;
      const along = ease(min(1, u / 0.8));
      const p = new THREE.Vector3(0.5 + 0.04 * sin(along * PI), 1.05 - 0.55 * along, 0.22 + 0.12 * sin(along * PI)).multiplyScalar(fox.scale.x);
      p.applyAxisAngle(new THREE.Vector3(0, 1, 0), fox.rotation.y).add(fox.position);
      this.comb.position.copy(p);
      this.comb.rotation.set(0, fox.rotation.y + 0.3, -0.25);
      const s = 1.8 * ease(this.show.comb) * (u < 0.85 ? 1 : 0.6);
      this.comb.scale.setScalar(s);
    }
    // water: drips while he is wet, a spray while he shakes
    const anim = this.stage.anim;
    if (anim.clip === 'shakeoff' && anim.t > 0.15 && anim.t < 1.9) for (let i = 0; i < 3; i++) this.drop(true);
    else if (this.wet > 0.25 && this.t > this.dripAt) {
      this.dripAt = this.t + 0.5 / this.wet;
      this.drop(false);
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.life -= dt;
      d.v.y -= 9 * dt;
      d.m.position.addScaledVector(d.v, dt);
      if (d.m.position.y < 0.01) {
        d.m.position.y = 0.01;
        d.m.scale.set(1.8, 0.2, 1.8);
        d.v.set(0, 0, 0);
      }
      if (d.life <= 0) {
        this.group.remove(d.m);
        this.drops.splice(i, 1);
      }
    }
  }

  private drop(spray: boolean) {
    if (this.drops.length > 140) return;
    const fox = this.stage.fox;
    const m = new THREE.Mesh(this.dropGeo, this.dropMat);
    const a = Math.random() * PI * 2;
    const y = (spray ? 0.4 + Math.random() * 0.9 : 0.35 + Math.random() * 0.3) * fox.scale.y;
    m.position.set(fox.position.x + cos(a) * 0.3, y, fox.position.z + sin(a) * 0.3);
    const v = spray ? new THREE.Vector3(cos(a) * 2.6, 0.8 + Math.random(), sin(a) * 2.6) : new THREE.Vector3(0, -0.3, 0);
    this.group.add(m);
    this.drops.push({ m, v, life: spray ? 0.9 : 1.2 });
  }

  dispose() {
    this.stage.scene.remove(this.group, this.comb);
    for (const t of this.trash) t.dispose();
  }
}
