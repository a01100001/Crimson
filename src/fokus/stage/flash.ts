import { HALF_WIDTH } from './props-more';
import { TALL as SLOW_TALL } from './props-slow';
import { SMALL_TALL } from './props-small';
import { SPRING_TALL } from './props-spring';
import { LEDGER_TALL } from './ledger';
import * as THREE from 'three';
import { buildArmor, type Armor } from './armor';
import { buildHat } from './hat';
import { buildKnit } from './knit';
import { buildTie } from './tie';
import type { Cam, Placed, Shot } from './shots';
import { Stage, DAY, DUSK, type Look } from './stage';
import { buildBefore, coat, moveTail, type Before } from './keepsakes';
import { glow } from './paint';
import { disposeWorld, makeActor, makeProp, makeSet, moveActor, type Actor } from './world';

// Draws his memories. One hidden 3D canvas stages each scene; the result is
// copied onto ordinary canvases, so a whole comic page costs one renderer.

const TALL: Record<string, number> = { ...SLOW_TALL, ...SPRING_TALL, ...SMALL_TALL, ...LEDGER_TALL };
const FOX = 0.66; // he is a small fox; everybody else is not

export class FlashEngine {
  readonly canvas = document.createElement('canvas');
  readonly stage: Stage;
  readonly armor: Armor;
  private hat: ReturnType<typeof buildHat>;
  private knit: ReturnType<typeof buildKnit>;
  private tie: ReturnType<typeof buildTie>;
  private before: Before;
  private set: THREE.Group | null = null;
  private setName = '';
  private extras = new THREE.Group();
  private actors: Actor[] = [];
  private flames: THREE.Object3D[] = [];
  private flakes: THREE.Object3D[] = [];
  private drift: THREE.Object3D[] = [];
  /** something that moves once, halfway through what he's saying */
  private brows: { rest: THREE.Object3D; up: THREE.Object3D } | null = null;
  /** a draught: every flame goes out a moment into the picture */
  private gust = false;
  /** how dark that leaves them, 0 to 1 */
  dark = 0;
  private moteG = new THREE.SphereGeometry(1, 6, 5);
  private bg: THREE.Texture | null = null;
  private w = 0;
  private h = 0;
  private view = { pos: new THREE.Vector3(), look: new THREE.Vector3(), roll: 0 };
  /** where the camera is going, if it's going anywhere */
  private view2: { pos: THREE.Vector3; look: THREE.Vector3; roll: number } | null = null;
  /** whoever is on his way somewhere, or growing */
  private going: { o: THREE.Object3D; a: THREE.Vector3; b: THREE.Vector3; s: number; s2: number; hop: number }[] = [];
  shot: Shot | null = null;

  constructor(model: ArrayBuffer, shells = 9) {
    this.stage = new Stage({ canvas: this.canvas, model, background: '#888888', maxRatio: 1, shells, manual: true, shadows: true });
    this.armor = buildArmor(this.stage.rig);
    this.hat = buildHat(this.stage.rig);
    this.knit = buildKnit(this.stage.rig);
    this.tie = buildTie(this.stage.rig);
    this.before = buildBefore(this.stage.rig);
    this.stage.anim.sword = this.armor.sword;
    this.stage.anim.shield = this.armor.shield;
    this.stage.rig.fur.uDensity.value = 70;
    this.stage.scene.add(this.extras);
    this.stage.scene.fog = new THREE.Fog('#ffffff', 9, 26);
  }

  size(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.stage.renderer.setPixelRatio(1);
    this.stage.renderer.setSize(w, h, false);
    this.stage.camera.aspect = w / h;
    this.stage.camera.updateProjectionMatrix();
  }

  /** Put a scene on; `keep` leaves the camera where the last one had it. */
  load(s: Shot, keep = false) {
    const { scene, fox, anim } = this.stage;
    this.shot = s;
    if (s.set !== this.setName) {
      if (this.set) scene.remove(this.set);
      const { group, info } = makeSet(s.set);
      this.set = group;
      if (info.motes) {
        // dust, pollen or fireflies hanging in the light
        for (let i = 0; i < 26; i++) {
          const m = new THREE.Mesh(this.moteG, glow(info.motes, 0.75));
          m.position.set(-4.5 + ((i * 2.71) % 9), 0.3 + ((i * 1.37) % 3.2), -2.2 + ((i * 0.83) % 3.6));
          m.scale.setScalar(0.012 + 0.012 * ((i * 0.37) % 1));
          m.name = 'mote';
          group.add(m);
        }
      }
      this.setName = s.set;
      scene.add(group);
      this.sky(info.sky, info.low);
      (scene.fog as THREE.Fog).color.set(info.low);
      const look: Look = s.set === 'blackout' ? { key: '#8ea0d8', keyPower: 0.16, sky: '#59639a', ground: '#2c2844', rim: '#a9c4ff', rimPower: 0.75, env: 0.14 } : info.black ? { key: '#aab4e0', keyPower: 0.05, sky: '#3a4270', ground: '#0a0810', rim: '#ffe7b8', rimPower: 0.5, env: 0.03 } : info.inside && info.dark ? { ...DUSK, sky: '#8fa0cc', ground: '#8a7aa0', rim: '#bfe8ff', keyPower: 0.5, rimPower: 0.5 } : info.inside ? { ...DUSK, rim: '#ffd9a8', keyPower: 0.68 } : info.dark || s.set === 'tower' || s.set === 'doorstep' ? { ...DUSK, sky: '#a9b0dc', keyPower: 0.62 } : DAY;
      this.stage.setLook(look);
    }
    this.extras.clear();
    this.actors = [];
    this.going = [];
    // him
    fox.visible = !!s.fox;
    const crowd = s.cast.some((c) => c.x === undefined);
    let fx = 0;
    if (s.fox) {
      const f = s.fox;
      this.stage.rig.fur.uDust.value = f.dusty ? 1 : 0;
      fx = f.x ?? (crowd ? -1.35 : s.props.some((p) => p.x === undefined) ? -0.7 : 0);
      fox.position.set(fx, f.y ?? 0, f.z ?? 0.25);
      fox.scale.setScalar(FOX * (f.s ?? 1));
      fox.rotation.y = s.cam === 'eyes' ? 0 : f.face ? { l: -1.0, r: 1.0, f: 0, b: Math.PI }[f.face] : crowd ? 0.62 : 0.15;
      this.before.tail.visible = !!f.tail;
      anim.shut = f.shut ?? 0;
      this.stage.rig.fresh.visible = !!f.whole;
      this.stage.rig.whiskers.forEach((q) => (q.visible = !f.whole));
      this.armor.show(f.armor);
      this.hat.show(!!f.hat);
      this.knit.show(!!f.knit);
      this.tie.show(!!f.tie);
      if (f.armor) this.armor.setArms(f.sword, f.shield);
      else {
        this.armor.sword.visible = f.sword;
        this.armor.shield.visible = f.shield;
      }
      anim.arms.armored = f.armor;
      this.armor.setVisor(f.visor ? 1 : 0);
      anim.gaze.x = anim.gaze.y = 0;
      anim.hold(f.clip, 0.6);
      this.send(fox, f, FOX);
    }
    // the others
    let x = s.fox ? 0.75 : -((s.cast.reduce((n, c) => n + (c.x === undefined ? c.n : 0), 0) - 1) * 0.62);
    // leave room for anybody who was placed by hand
    const byHand = s.cast.filter((c) => c.x !== undefined && c.x > 0.3).map((c) => c.x!);
    if (byHand.length && s.fox) x = Math.max(x, Math.max(...byHand) + 0.5);
    let i = 0;
    for (const c of s.cast) {
      for (let k = 0; k < c.n; k++) {
        const a = makeActor(c.kind, i++);
        a.act = c.act;
        const w = a.h < 1.3 ? 0.85 : c.kind === 'giant' || c.kind === 'troll' || c.kind === 'horse' || c.kind === 'dragon' ? 1.7 : 1.3;
        const row = Math.floor(k / 4);
        const px = (c.x !== undefined ? c.x : x + w * 0.35) + (k % 4) * w * 0.95;
        a.g.position.set(px + row * 0.4, c.y ?? 0, (c.z ?? 0) - row * 1.15 - (k % 2) * 0.32);
        a.g.rotation.y = c.face ? { l: -1.05, r: 1.05, f: 0, b: Math.PI }[c.face] : s.fox ? (px >= fx ? -0.72 : 0.72) : 0.12 * (k % 2 ? 1 : -1);
        const own = a.g.scale.x;
        if (c.s) a.g.scale.multiplyScalar(c.s);
        if (c.to) this.send(a.g, c, own, (k % 4) * w * 0.95);
        this.extras.add(a.g);
        this.actors.push(a);
        if (c.x === undefined && k === c.n - 1) x += Math.min(4, c.n) * w * 0.95;
      }
    }
    // things
    const free: [number, number][] = [[s.fox && !crowd ? 0.95 : -0.15, -0.95], [-3.0, -1.1], [3.4, -1.5], [1.6, -1.9]];
    let q = 0;
    for (const p of s.props) {
      const g = makeProp(p.name);
      const at = p.x === undefined ? free[q++ % free.length] : [p.x, p.z ?? -0.2];
      g.position.set(at[0], p.y ?? 0, at[1]);
      if (p.s) g.scale.setScalar(p.s);
      if (p.to) this.send(g, p, 1);
      if (p.face) g.rotation.y = { l: -0.8, r: 0.8, f: 0, b: Math.PI }[p.face];
      this.extras.add(g);
    }
    this.gust = !!this.extras.getObjectByName('gust');
    coat(this.extras, this.stage.rig.body.material as THREE.Material);
    this.flames = [];
    this.flakes = [];
    this.drift = [];
    const rest = this.extras.getObjectByName('brow');
    const up = this.extras.getObjectByName('browup');
    this.brows = rest && up ? { rest, up } : null;
    scene.traverse((o) => {
      if (o.name === 'flame') this.flames.push(o);
      if (o.name === 'flake') this.flakes.push(o);
      if (o.name === 'mote') this.drift.push(o);
    });
    if (!keep) {
      this.move(1); // room for wherever they end up
      this.view2 = null;
      this.frame(s.cam, fx);
      if (s.cam2) {
        const v = this.view;
        const from = { pos: v.pos.clone(), look: v.look.clone(), roll: v.roll };
        this.frame(s.cam2, fx);
        this.view2 = { pos: v.pos.clone(), look: v.look.clone(), roll: v.roll };
        v.pos.copy(from.pos);
        v.look.copy(from.look);
        v.roll = from.roll;
      }
    }
    this.pose(0.6, 0);
    this.move(1);
    this.blow(1);
    this.raise(1); // a picture that doesn't move shows how it ended
  }

  /** he's off: from where he was put to where he's going, over the edge if there is one */
  private send(o: THREE.Object3D, p: Placed, own: number, dx = 0) {
    const t = p.to;
    if (!t) return;
    const a = o.position.clone();
    const b = new THREE.Vector3(t.x === undefined ? a.x : t.x + dx, t.y ?? (t.x === undefined ? a.y : 0), t.z ?? a.z);
    this.going.push({ o, a, b, s: own * (p.s ?? 1), s2: own * (t.s ?? p.s ?? 1), hop: a.distanceTo(b) > 0.05 ? 0.22 + 0.5 * Math.abs(a.y - b.y) + (b.z - a.z > 0.9 ? 0.75 : 0) : 0 });
  }
  /** k through the picture; they don't all leave at once */
  private move(k: number) {
    this.going.forEach((g, i) => {
      const wait = 0.08 + 0.05 * (i % 7);
      const u = Math.min(1, Math.max(0, (k - wait) / 0.42));
      const e = u * u * (3 - 2 * u);
      g.o.position.lerpVectors(g.a, g.b, e);
      g.o.position.y += g.hop * 4 * e * (1 - e);
      // the light does it: a bit too big first, and then right
      const z = u >= 1 ? 1 : e + 0.16 * Math.sin(u * Math.PI) * u;
      g.o.scale.setScalar(Math.max(0.001, g.s + (g.s2 - g.s) * z));
    });
  }
  /** how high somebody hovers */
  private lift(a: Actor) {
    const floats = a.legs.length === 0 && a.wings.length === 2 && a.h < 1;
    return (floats ? 1.15 : a.act === 'fly' ? 1.35 : 0) * a.g.scale.y;
  }
  private frame(cam: Cam, fx: number) {
    // what has to fit
    let lo = Infinity;
    let hi = -Infinity;
    let top = 1.2;
    const see = (x: number, h: number, half = 0.55) => {
      lo = Math.min(lo, x - half);
      hi = Math.max(hi, x + half);
      top = Math.max(top, h);
    };
    if (this.stage.fox.visible) see(fx, this.stage.fox.position.y + 1.65, 0.8);
    this.actors.forEach((a) => see(a.g.position.x, a.g.position.y + a.h * a.g.scale.y + this.lift(a), Math.max(0.4, a.h * 0.26)));
    this.shot!.props.map((p) => (p.to ? { ...p, x: p.to.x ?? p.x, s: p.to.s ?? p.s } : p)).forEach((p) => p.x !== undefined && Math.abs(p.x) < 3 && (p.s ?? 1) > 0.02 && see(p.x, (TALL[p.name] ?? 1) * (TALL[p.name] ? p.s ?? 1 : 1), /^(says|slip)=/.test(p.name) ? 0.85 : (HALF_WIDTH[p.name.replace('dusty=', '')] ?? 0.4) * (HALF_WIDTH[p.name.replace('dusty=', '')] ? p.s ?? 1 : 1)));
    if (lo > hi) { lo = -2; hi = 2; }
    const c = this.stage.camera;
    const cx = (lo + hi) / 2;
    const w = Math.max(2.6, hi - lo);
    const vf = Math.tan((c.fov * Math.PI) / 360);
    const fit = (ww: number, hh: number) => Math.max(ww / (2 * vf * c.aspect), hh / (2 * vf));
    const v = this.view;
    v.roll = 0;
    const foe = this.actors.find((a) => a.h > 0.4) ?? null;
    switch (cam) {
      case 'mid': { const d = fit(w * 1.02, top * 1.12); v.pos.set(cx + 0.4, top * 0.55, d + 0.6); v.look.set(cx, Math.max(top * 0.52, 0.36 * 2 * vf * d - 0.1), 0); break; }
      case 'fox': { const d = fit(1.55, 1.75); v.pos.set(fx + 0.35, this.stage.fox.position.y + 1.0, (this.stage.fox.position.z || 0) + d + 0.35); v.look.set(fx, this.stage.fox.position.y + 0.92, 0.2); break; }
      case 'foe': { const X = foe?.g.position.x ?? cx; const H = foe ? foe.h * foe.g.scale.y : 1.5; const Y = (foe?.g.position.y ?? 0) + (foe ? this.lift(foe) : 0); const small = H < 1 ? 0.62 : 0; const d = fit(H * (0.95 + small), H * (0.9 + small * 1.4)); v.pos.set(X - 0.35 * Math.min(1, H), Y + H * (small ? 0.4 : 0.78), (foe?.g.position.z ?? 0) + d + 0.5 * Math.min(1, H)); v.look.set(X, Y + H * (small ? 0.3 : 0.66), foe?.g.position.z ?? 0); break; }
      case 'low': { const d = fit(w * 1.08, top * 1.25); v.pos.set(cx - 0.6, 0.28, d + 0.5); v.look.set(cx, top * 0.58, 0); break; }
      case 'high': { const d = fit(w * 1.2, top * 1.9); v.pos.set(cx + 0.3, d * 0.62 + 1, d * 0.86); v.look.set(cx, 0.35, -0.2); break; }
      case 'over': { const d = fit(2.6, 2.2); v.pos.set(fx - 1.15, 1.75 + this.stage.fox.position.y, 1.2 + d * 0.62); v.look.set(cx + 0.9, 0.95, -0.6); break; }
      case 'tilt': { const d = fit(w * 1.12, top * 1.3); v.pos.set(cx - 0.9, top * 0.5, d + 0.4); v.look.set(cx, top * 0.52, 0); v.roll = 0.17; break; }
      default: { const d = fit(w * 1.22, top * 1.36); v.pos.set(cx + 0.2, top * 0.6 + 0.2, d + 0.8); v.look.set(cx, Math.max(top * 0.56, 0.36 * 2 * vf * d - 0.1), 0); }
    }
    this.aim(0, 0);
  }

  /** The end of every tale: he looks at you, and the camera has opinions. */
  private stare(kind: string, k: number) {
    const c = this.stage.camera;
    const f = this.stage.fox.position;
    const vf = Math.tan((c.fov * Math.PI) / 360);
    const fit = (w: number, h: number) => Math.max(w / (2 * vf * c.aspect), h / (2 * vf));
    const far = fit(1.5, 1.72);
    const close = fit(0.46, 0.3);
    const eye = this.v1.set(f.x, f.y + 0.955, f.z + 0.2);
    const e = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x); };
    let z = 0; // 0 far .. 1 eyes
    let dx = 0;
    let dy = 0;
    let roll = 0;
    switch (kind) {
      case 'crash': { z = e(0.4, 0.445); const s = e(0.44, 0.45) * (1 - e(0.45, 0.56)); dx = 0.012 * s * Math.sin(k * 420); dy = 0.012 * s * Math.cos(k * 510); break; }
      case 'creep': z = 0.3 * e(0.14, 0.17) + 0.3 * e(0.32, 0.35) + 0.3 * e(0.5, 0.53) + 0.1 * e(0.66, 0.68); break;
      case 'wrong': { z = e(0.08, 0.3); const back = e(0.5, 0.62); dx = 0.27 * (1 - back) * z; dy = 0.42 * (1 - back) * z; break; }
      case 'late': z = -0.35 * e(0.05, 0.36) + 1.35 * e(0.46, 0.66); break;
      case 'tilt': z = e(0.05, 0.68); roll = 0.3 * z; break;
      default: z = e(0.08, 0.68);
    }
    const d = far + (close - far) * z;
    c.position.set(eye.x + dx, eye.y + dy + 0.02 * (1 - z) - 0.18 * (1 - Math.max(0, z)), eye.z + 0.24 + d);
    c.up.set(Math.sin(roll), Math.cos(roll), 0);
    c.lookAt(eye.x + dx, eye.y + dy - 0.18 * (1 - Math.max(0, z)), eye.z);
    this.stage.anim.gaze.x = this.stage.anim.gaze.y = 0;
  }
  private v1 = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private k = 0;

  private aim(push: number, sway: number) {
    const c = this.stage.camera;
    const v = this.view;
    const to = this.view2;
    const u = to ? Math.min(1, Math.max(0, (this.k - 0.12) / 0.7)) : 0;
    const e = u * u * (3 - 2 * u);
    const look = this.v2.copy(v.look);
    c.position.copy(v.pos);
    if (to) { c.position.lerp(to.pos, e); look.lerp(to.look, e); }
    c.position.lerp(look, push);
    c.position.x += sway;
    const roll = v.roll + ((to?.roll ?? v.roll) - v.roll) * e;
    c.up.set(Math.sin(roll), Math.cos(roll), 0);
    c.lookAt(look);
  }

  /** t: seconds of movement, k: 0..1 through the shot (camera drift) */
  pose(t: number, k: number) {
    this.k = k;
    if (this.going.length) this.move(k);
    this.actors.forEach((a) => moveActor(a, t));
    if (this.before.tail.visible) moveTail(this.before.joints, this.before.tail.children[0], this.shot?.fox?.clip === 'cry' ? 'cry' : 'idle', t, 0);
    this.flames.forEach((f, i) => (f.scale.y = Math.abs(f.userData.sy ?? (f.userData.sy = f.scale.y)) * (1 + 0.16 * Math.sin(t * 11 + i * 2))));
    this.flakes.forEach((f, i) => {
      f.userData.y ??= f.position.y;
      f.position.y = ((((f.userData.y - t * 0.5) % 4) + 4) % 4) + 0.1;
      f.position.x += Math.sin(t + i) * 0.0008;
    });
    this.drift.forEach((m, i) => {
      const u = m.userData as { x?: number; y?: number };
      u.x ??= m.position.x;
      u.y ??= m.position.y;
      m.position.x = u.x + 0.16 * Math.sin(t * 0.7 + i * 1.7);
      m.position.y = u.y + 0.12 * Math.sin(t * 0.9 + i);
    });
    if (this.shot?.cam === 'eyes') this.stare(this.shot.zoom ?? 'slow', k);
    else this.aim(0.1 * k, 0.12 * (k - 0.5));
  }
  private blow(k: number) {
    this.dark = this.gust ? Math.min(1, Math.max(0, (k - 0.16) / 0.05)) : 0;
    this.flames.forEach((f) => (f.visible = this.dark < 0.4));
  }
  private raise(k: number) {
    if (!this.brows) return;
    const { rest, up } = this.brows;
    rest.visible = k < 0.12;
    up.visible = !rest.visible;
    up.position.y = 0.42 + 0.1 * k;
    up.scale.y = 0.35 + 0.65 * k;
  }
  step(dt: number, t: number, k: number) {
    this.stage.anim.update(dt);
    this.pose(t, k);
    this.blow(k);
    const x = Math.min(1, Math.max(0, (k - 0.6) / 0.09));
    this.raise(x * x * (3 - 2 * x));
    this.stage.draw();
  }
  still() {
    this.stage.draw();
  }

  private sky(a: string, b: string) {
    this.bg?.dispose();
    const n = 64;
    const d = new Uint8Array(n * 4);
    const A = new THREE.Color(a).convertLinearToSRGB();
    const B = new THREE.Color(b).convertLinearToSRGB();
    for (let i = 0; i < n; i++) {
      const k = Math.min(1, Math.max(0, (i / n - 0.3) / 0.55));
      const c = B.clone().lerp(A, k);
      d.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4);
    }
    const t = new THREE.DataTexture(d, 1, n);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    this.bg = t;
    this.stage.scene.background = t;
  }

  dispose() {
    this.bg?.dispose();
    this.moteG.dispose();
    this.armor.dispose();
    this.hat.dispose();
    this.knit.dispose();
    this.tie.dispose();
    this.stage.dispose();
    disposeWorld();
  }
}

// ------------------------------------------------------------ on 2D canvas

type G2 = CanvasRenderingContext2D;
let dots: CanvasPattern | null = null;
function halftone(g: G2): CanvasPattern | null {
  if (dots) return dots;
  const c = document.createElement('canvas');
  c.width = c.height = 7;
  const x = c.getContext('2d');
  if (!x) return null;
  x.fillStyle = '#3a1d2c';
  x.beginPath();
  x.arc(3.5, 3.5, 1.5, 0, 7);
  x.fill();
  return (dots = g.createPattern(c, 'repeat'));
}

/** Faded, warm and a bit too bright: how he remembers it. */
export function memoryGrade(g: G2, x: number, y: number, w: number, h: number, style: 'comic' | 'slide' | 'film', flicker = 0) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.globalCompositeOperation = 'soft-light';
  g.fillStyle = style === 'comic' ? 'rgba(255,214,150,.5)' : 'rgba(255,190,120,.62)';
  g.fillRect(x, y, w, h);
  if (style === 'comic') {
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.06;
    const p = halftone(g);
    if (p) {
      g.fillStyle = p;
      g.fillRect(x, y, w, h);
    }
  } else {
    g.globalCompositeOperation = 'lighten';
    g.fillStyle = 'rgba(74,48,66,.55)';
    g.fillRect(x, y, w, h);
    g.globalCompositeOperation = 'multiply';
    const r = g.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.42, x + w / 2, y + h / 2, Math.hypot(w, h) * 0.58);
    r.addColorStop(0, 'rgba(255,255,255,0)');
    r.addColorStop(1, `rgba(70,34,44,${0.62 + flicker * 0.1})`);
    g.fillStyle = r;
    g.fillRect(x, y, w, h);
  }
  g.restore();
}

export function soundWord(g: G2, text: string, x: number, y: number, size: number, turn = -0.12) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.font = `700 ${size}px Fredoka, "Arial Black", system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.3;
  g.strokeStyle = '#2a1a2a';
  g.strokeText(text, 0, 0);
  g.lineWidth = size * 0.13;
  g.strokeStyle = '#fff7e6';
  g.strokeText(text, 0, 0);
  g.fillStyle = '#e8483f';
  g.fillText(text, 0, 0);
  g.restore();
}
