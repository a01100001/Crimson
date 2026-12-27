import * as THREE from 'three';
import { ArmSolver, type Hand } from './arms';
import { Kit, type ItemPose } from './kit';
import { BONES, type BoneName, type Rig } from './rig';
import { GYM_CLIPS, GYM_LENGTH } from './gym';

// Every movement is a small function of time that returns a pose. Poses are
// mixed when he changes his mind; blinking, breathing, looking around and
// talking are layered on top. Paws are aimed at spots in space and kept out of
// his own fur by ArmSolver; whatever he holds comes from the Kit.

export type Clip =
  | 'idle' | 'sit' | 'walk' | 'run' | 'wave' | 'eat' | 'sleep' | 'think' | 'laugh' | 'sad' | 'cry' | 'hug' | 'tinker'
  | 'sniff' | 'flower' | 'pounce' | 'startle' | 'dance' | 'cheer' | 'point' | 'stretch' | 'shrug' | 'peek' | 'pet' | 'brag'
  | 'guard' | 'charge' | 'swing' | 'plant' | 'raise' | 'drag' | 'tumble' | 'fall' | 'kneel' | 'bow' | 'salute' | 'offer' | 'read' | 'climb' | 'sneak' | 'hide'
  | 'shake' | 'fly' | 'knit' | 'hatstuck' | 'tell' | 'talk' | 'shout' | 'listen' | 'stare' | 'holdup'
  | 'arm' | 'aim' | 'jammed' | 'smother' | 'swoon' | 'announce'
  | keyof typeof GYM_CLIPS;

type V3 = [number, number, number];
export interface Reach { p: V3; w?: number; /** 0..1: measured from his mouth instead of from the floor */ mouth?: number; pole?: V3 }
export interface Pose extends Partial<Record<BoneName, V3>> {
  y?: number; // root height
  x?: number;
  z?: number;
  turn?: V3; // root rotation
  lid?: number; // 0 open .. 1 shut
  under?: number; // lower lid, 0 .. 1 (smiling eyes)
  mood?: number; // -1 sad brows .. 1 cross
  mouth?: number; // 0 .. 1 open
  look?: [number, number];
  squash?: number;
  grip?: number; // metal fingers, 0 open .. 1 closed
  cheek?: [number, number]; // left and right, stuffed
  soft?: Reach; // where the soft paw goes
  bio?: Reach; // where the metal one goes
  sword?: V3; // direction of the blade when he has it in his paw; otherwise it hangs on his back
  shield?: V3; // where the shield faces; otherwise on his back
  hatch?: number; // the flap on the metal arm
  items?: ItemPose[];
}
/** What a movement may need to know about him right now. */
export interface Ctx { sword: boolean; shield: boolean; armor: boolean; style: Kit['style']; anim: Animator }

const TAU = Math.PI * 2;
const { sin, cos, abs, max, min } = Math;
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const pulse = (t: number, a: number, b: number, e = 0.15) => ease((t - a) / e) * (1 - ease((t - b) / e));
const ramp = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

const SIT: Pose = {
  y: -0.145,
  legL: [-1.32, 0.38, 0], legR: [-1.32, -0.38, 0], footL: [-0.05, 0, 0.1], footR: [-0.05, 0, -0.1],
  chest: [0.02, 0, 0],
  armU: [-0.12, 0, 0.16], armL: [-0.35, 0, 0.1], bioU: [-0.1, 0, -0.14], bioL: [-0.35, 0, -0.1],
};
const CALM = { lid: 0.42, under: 0.1 };
const HANG = { armU: [0, 0, 0.12] as V3, armL: [-0.1, 0, 0] as V3, bioU: [0, 0, -0.1] as V3, bioL: [-0.15, 0, 0] as V3 };

/** length in seconds for clips that end by themselves; 0 = keeps going */
export const CLIP_LENGTH: Record<Clip, number> = {
  idle: 0, sit: 0, walk: 0, run: 0, wave: 2.6, eat: 9.4, sleep: 0, think: 0, laugh: 2.4, sad: 0, cry: 0, hug: 3.2, tinker: 0,
  sniff: 2.6, flower: 4.2, pounce: 1.9, startle: 1.8, dance: 0, cheer: 0, point: 2.8, stretch: 3, shrug: 1.9, peek: 0, pet: 2.4, brag: 3.4,
  guard: 0, charge: 0, swing: 0, plant: 0, raise: 0, drag: 0, tumble: 0, fall: 0, kneel: 0, bow: 0, salute: 0, offer: 0, read: 0, climb: 0, sneak: 0, hide: 0,
  shake: 0, fly: 0, knit: 0, hatstuck: 0, tell: 0, talk: 0, shout: 0, listen: 0, stare: 0, holdup: 0,
  arm: 0, aim: 0, jammed: 0, smother: 0, swoon: 0, announce: 0,
  ...GYM_LENGTH,
};
export const CLIP_NAMES = Object.keys(CLIP_LENGTH) as Clip[];

type Move = (t: number, c: Ctx) => Pose;

// ---------------------------------------------------------------- mending his arm: spanner work, in four acts

const TINKER = 15;
const unit = (d: V3): V3 => { const l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
/** where the paw is when a tool of this length has its tip there; the handle lies on the front of the paw */
const behind = (tip: V3, d: V3, len: number, out: V3 = [0, 0.02, 0.085]): V3 => { const u = unit(d); return [tip[0] - u[0] * len - out[0], tip[1] - u[1] * len - out[1], tip[2] - u[2] * len - out[2]]; };
const fixing: Move = (t0) => {
  const t = t0 % TINKER;
  // the metal arm lies across his lap the whole time
  const bio: Reach = { p: [0.13, 0.575, 0.53], pole: [1, 0.12, 0.1] };
  const base: Pose = {
    ...SIT, lid: 0.5, under: 0.18, mood: 0.35, look: [0.35, -0.75], grip: 0.25,
    chest: [0.1, 0.06, 0], head: [0.24 + 0.02 * sin(t * 1.3), 0.3, 0.1],
    bio, hatch: ramp(t, 0.4, 1.0) * (1 - ramp(t, 12.0, 12.6)), earL: [-0.12, 0, 0], earR: [-0.12, 0, 0],
  };
  const items: ItemPose[] = [{ n: 'roll', p: [-0.72, 0.147, 0.42], d: [0, 1, 0], f: [0.35, 0, 1] }];
  const wrist: V3 = [0.25, 0.67, 0.52]; // the screw under the flap
  const hub: V3 = [0.455, 0.71, 0.285]; // the bolt on his elbow
  const rest: V3 = [-0.42, 0.42, 0.5]; // over the tool roll
  if (t < 1.1) {
    // opens the flap with the soft paw
    const k = ramp(t, 0, 0.4);
    return { ...base, soft: { p: mix3(rest, [0.02, 0.76, 0.6], k * (1 - ramp(t, 0.8, 1.1))) }, items };
  }
  if (t < 5.8) {
    // screwdriver: twist, let go, twist again
    const u = t - 1.1;
    const on = ramp(u, 0.1, 0.5) * (1 - ramp(u, 4.3, 4.7));
    const beat = u * 1.55;
    const n = Math.floor(beat);
    const f = beat - n;
    const turn = n + ease(min(1, f / 0.55));
    const press = on * (f < 0.55 ? 1 : 0);
    const dir: V3 = [0.9, -0.2, -0.3];
    const tip = mix3([0.08, 0.72, 0.78], wrist, on);
    const palm = behind(tip, dir, 0.6);
    const pop = u > 4.05 ? (u - 4.05) / 0.75 : 0;
    items.push({ n: 'screwdriver', p: tip, d: dir, end: 'tip', spin: turn * 1.3, k: 1.5 });
    if (pop > 0 && pop < 1) items.push({ n: 'bolt', p: [wrist[0] - 0.45 * pop, wrist[1] + 0.9 * pop - 1.3 * pop * pop, wrist[2] + 0.22 * pop], d: [sin(pop * 9), cos(pop * 9), 0.3] });
    return {
      ...base, soft: { p: palm, pole: [-0.9, -0.5, 0.2] }, items,
      chest: [0.1 + 0.02 * press, 0.06 - 0.03 * press, 0], head: [0.24 + 0.03 * press - 0.3 * pulse(u, 4.05, 4.5, 0.15), 0.3 - 0.5 * pulse(u, 4.15, 4.6, 0.2), 0.1 + 0.04 * sin(turn)],
      lid: 0.5 - 0.35 * pulse(u, 4.05, 4.5, 0.1), mouth: 0.18 * press,
    };
  }
  if (t < 9.6) {
    // spanner on the elbow bolt: pull, click back, pull
    const u = t - 5.8;
    const on = ramp(u, 0.1, 0.5) * (1 - ramp(u, 3.3, 3.75));
    const beat = u * 1.35;
    const f = beat - Math.floor(beat);
    const s = f < 0.6 ? ease(f / 0.6) : 1 - ease((f - 0.6) / 0.4);
    const a = mix(0.62, -0.05, s); // angle of the handle round the bolt
    const dir: V3 = [cos(a) * 0.86, -sin(a) * 0.62 + 0.18, -0.42 - 0.12 * sin(a)];
    const tip = mix3([0.16, 0.7, 0.78], hub, on);
    const palm = behind(tip, dir, 0.42);
    items.push({ n: 'wrench', p: tip, d: dir, f: [0.1, 0.5, 0.9], end: 'tip', k: 1.5 });
    if (on > 0.9 && f < 0.35) items.push({ n: 'sparks', p: hub, d: [0, 1, 0], a: f * 2.2 });
    return {
      ...base, soft: { p: palm, pole: [-0.9, -0.5, 0.2] }, items, look: [0.6, -0.6],
      chest: [0.1, 0.1 - 0.06 * s * on, 0.03 * s], head: [0.22, 0.42 - 0.05 * s, 0.12], mouth: 0.3 * pulse(f, 0.05, 0.5, 0.1) * on, lid: 0.55, mood: 0.6,
    };
  }
  if (t < 12.4) {
    // two drops of oil, and a third because he likes it
    const u = t - 9.6;
    const on = ramp(u, 0.1, 0.6) * (1 - ramp(u, 2.35, 2.75));
    const dir: V3 = mix3([0.6, 0.6, 0.1], [0.86, -0.3, -0.42], on);
    const tip: V3 = mix3([0.1, 0.66, 0.92], [hub[0] - 0.03, hub[1] + 0.1, hub[2] + 0.09], on);
    const palm = behind(tip, dir, 0.44);
    items.push({ n: 'oilcan', p: tip, d: dir, end: 'tip', k: 1.4 });
    const d = ((u - 0.7) / 0.55) % 1;
    if (u > 0.7 && u < 2.35) items.push({ n: 'drop', p: [tip[0] + 0.01, tip[1] - 0.12 * d * d, tip[2]], k: min(1, d * 4) });
    return { ...base, soft: { p: palm, pole: [-0.9, -0.4, 0.2] }, items, look: [0.6, -0.6], head: [0.2, 0.42, 0.2], under: 0.35 };
  }
  // tries the fingers, one by one, and approves
  const u = t - 12.4;
  const k = ramp(u, 0, 0.5) * (1 - ramp(u, 2.1, 2.6));
  return {
    ...base, items, mood: 0.1, look: [0.5, -0.2],
    bio: { p: mix3([0.13, 0.575, 0.53], [0.4, 1.0, 0.56], k), pole: [1, -0.2 * k, 0.1] },
    soft: { p: [-0.3, 0.5, 0.45] },
    head: [0.24 - 0.2 * k + 0.09 * k * abs(sin(u * 5)) * (u > 1.3 ? 1 : 0), 0.3, 0.1], grip: 0.25 + k * 0.75 * (0.5 - 0.5 * cos(u * 7)), under: 0.2 + 0.35 * k,
  };
};

// ---------------------------------------------------------------- eating: three mouthfuls and a sigh

const eating: Move = (t, c) => {
  const up = ramp(t, 0, 0.45) * (1 - ramp(t, 8.8, 9.3));
  const done = pulse(t, 7.6, 8.9, 0.3);
  const each = 2.35;
  const n = min(2, Math.floor(max(0, t - 0.4) / each));
  const u = t - 0.4 - n * each; // seconds into this mouthful
  const busy = t < 0.4 + 3 * each ? 1 : 0;
  const items: ItemPose[] = [];
  const base: Pose = { ...SIT, lid: 0.42, under: 0.3 * up, chest: [0.1 * up, 0, 0], grip: 0.75 };
  const chewL = busy * pulse(u, 1.25, 2.2, 0.12);
  const jaw = 0.5 + 0.5 * sin(u * 17);
  const cheek: [number, number] = [chewL * (0.55 + 0.45 * jaw), chewL * (0.55 + 0.45 * (1 - jaw))];
  const ears = { earL: [0, 0, -0.1 * chewL * jaw - 0.2 * done] as V3, earR: [0, 0, 0.1 * chewL * jaw + 0.2 * done] as V3 };

  if (c.style === 'bowl') {
    const B: V3 = [-0.12, 0.56, 0.6];
    const bowl: V3 = [B[0] + 0.05, B[1] + 0.2, B[2] + 0.06];
    // down into the bowl, a twirl, up to the mouth, one long slurp
    const dip = busy * (1 - ramp(u, 0.5, 0.95)) + (1 - busy);
    const pull = busy * ramp(u, 0.95, 1.4);
    const back = busy * ramp(u, 1.45, 2.0);
    const tw = busy * pulse(u, 0.12, 0.42, 0.1);
    const lift = (1 - dip) * (1 - back);
    const dir: V3 = mix3([-0.86, -0.42, -0.16], [-0.96, 0.06, -0.12], lift);
    const l = Math.hypot(...dir);
    const reach = 0.44;
    const tipD: V3 = [bowl[0] + 0.03 * sin(t * 14) * tw, bowl[1] + 0.06, bowl[2] + 0.03 * cos(t * 14) * tw];
    items.push({ n: 'bowl', h: 'soft', p: [0.05, 0.18, 0.06], d: [0.04 * sin(t * 2), 1, 0.14], k: 1.25 });
    items.push({ n: 'steam', h: 'soft', p: [0.05, 0.3, 0.06] });
    items.push({ n: 'sticks', h: 'bio', p: [0, 0.03, 0.02], d: dir, k: 1.1, a: 1 - pulse(u, 0.3, 1.4, 0.1) * 0.9 });
    if (busy && u > 0.45 && pull < 0.98) items.push({ n: 'noodles', h: 'bio', p: [(dir[0] / l) * reach, (dir[1] / l) * reach + 0.05, (dir[2] / l) * reach + 0.02], a: max(pull, 1 - 1.15 * lift), k: 1.25 });
    return {
      ...base, ...ears, cheek, items,
      head: [0.26 * up - 0.05 * pull * (1 - back) - 0.24 * done, 0.05 * dip * busy, 0.05 * chewL * sin(u * 8.5) + 0.08 * done],
      soft: { p: [B[0], B[1] - 0.06 * done, B[2]], w: up, pole: [-0.8, -0.8, 0.1] },
      bio: { p: mix3([tipD[0] - (dir[0] / l) * reach, tipD[1] - (dir[1] / l) * reach, tipD[2] - (dir[2] / l) * reach], [(-dir[0] / l) * reach, (-dir[1] / l) * reach + 0.0, (-dir[2] / l) * reach + 0.06], 0), mouth: 0, w: up * (1 - lift), pole: [0.9, -0.5, 0.2] },
      ...(lift > 0.001 ? { bio: reachMix(tipD, dir, reach, lift, up) } : {}),
      mouth: busy * pulse(u, 0.72, 1.38, 0.12) * 0.55 + 0.12 * chewL * jaw, lid: 0.42 + 0.3 * pull * (1 - back) + 0.45 * done, under: 0.3 + 0.35 * chewL + 0.3 * done, look: [0, -0.4 * (1 - done)],
    };
  }
  if (c.style === 'cup') {
    const lift = busy * pulse(u, 0.25, 1.15, 0.3);
    items.push({ n: 'food', h: 'soft', p: [0.13, 0.0 + 0.04 * lift, 0.05], d: [0.02, 1, -0.75 * lift], a: 0 }, { n: 'steam', h: 'soft', p: [0.13, 0.12, 0.05], k: 1 - lift });
    return {
      ...base, ...ears, items, head: [0.32 * up - 0.12 * lift - 0.3 * done, 0, 0.06 * done],
      soft: { p: [-0.13, 0.72, 0.6], w: up, pole: [-0.9, -0.6, 0.1], ...(lift > 0.001 ? cupUp(-0.13, lift) : {}) }, bio: { p: [0.13, 0.72, 0.6], w: up, pole: [0.9, -0.6, 0.1], ...(lift > 0.001 ? cupUp(0.13, lift) : {}) },
      mouth: 0.3 * lift, lid: 0.45 + 0.45 * lift + 0.4 * done, under: 0.3 + 0.3 * lift, cheek: [0.4 * pulse(u, 1.0, 1.5, 0.15), 0.4 * pulse(u, 1.0, 1.5, 0.15)],
    };
  }
  // with both paws: admire, bite, chew, admire what is left
  const near = busy * pulse(u, 0.3, 0.95, 0.28);
  const bites = min(3, n + (busy ? ramp(u, 0.78, 0.84) : 1));
  items.push({ n: 'food', h: 'bio', p: [-0.14, 0.02, 0.05], d: [0, 1, 0.12], a: bites / 3, k: 1.35 });
  if (busy && u > 0.82 && u < 1.6) items.push({ n: 'crumbs', h: 'bio', p: [-0.14, 0.05, 0.08], a: (u - 0.82) / 0.8 });
  return {
    ...base, ...ears, cheek, items,
    head: [0.2 * up + 0.08 * near + 0.05 * chewL * jaw - 0.2 * done, 0, 0.05 * chewL * sin(u * 8.5)],
    soft: { p: [-0.14, 0.72, 0.6], w: up, pole: [-0.9, -0.6, 0.1], ...(near > 0.001 ? cupUp(-0.14, near) : {}) }, bio: { p: [0.14, 0.72, 0.6], w: up, pole: [0.9, -0.6, 0.1], ...(near > 0.001 ? cupUp(0.14, near) : {}) },
    mouth: busy * pulse(u, 0.5, 0.8, 0.12) * 0.95 + 0.12 * chewL * jaw, lid: 0.4 + 0.2 * chewL + 0.45 * done, under: 0.25 + 0.4 * chewL + 0.3 * done, look: [0, -0.5 * (1 - near)],
  };
};
/** a paw that travels from a fixed spot to his mouth */
const cupUp = (x: number, k: number): Partial<Reach> => ({ p: mix3([x, 0.72, 0.6], [x, -0.1, 0.12], k), mouth: k });
const reachMix = (tip: V3, dir: V3, len: number, k: number, w: number): Reach => {
  const l = Math.hypot(...dir);
  const off: V3 = [(-dir[0] / l) * len, (-dir[1] / l) * len, (-dir[2] / l) * len];
  return { p: mix3([tip[0] + off[0], tip[1] + off[1], tip[2] + off[2]], [off[0], off[1] + 0.015, off[2] + 0.09], k), mouth: k, w, pole: [0.9, -0.5, 0.2] };
};

// ---------------------------------------------------------------- everything else

const gait = (t: number, speed: number, big: number): Pose => {
  const a = t * TAU * speed;
  const s = sin(a);
  return {
    turn: [0.05 * big, 0, 0.055 * s], y: 0.035 * big * abs(cos(a)),
    hips: [0, 0.12 * s, 0], chest: [0.04, -0.2 * s, -0.03 * s], head: [0, 0.1 * s, -0.045 * s],
    legL: [-0.55 * big * s, 0, 0], legR: [0.55 * big * s, 0, 0], footL: [0.3 * max(0, -s), 0, 0], footR: [0.3 * max(0, s), 0, 0],
    armU: [-0.5 * big * s, 0, 0.1], armL: [-0.3, 0, 0], bioU: [0.5 * big * s, 0, -0.1], bioL: [-0.35, 0, 0],
    earL: [0.08 * cos(a * 2), 0, 0], earR: [0.08 * cos(a * 2), 0, 0], stub: [0, 0.35 * s, 0], grip: 0.5,
  };
};

/** The false alarm, second by second (stage/podium.ts has the other half). */
const announcing: Move = (t) => {
  const tidy = ramp(t, 0.3, 0.7) * (1 - ramp(t, 2.6, 3)) + ramp(t, 13.9, 14.3) * (1 - ramp(t, 15.6, 16));
  const tap = pulse(t, 3.1, 3.9, 0.2), air = ramp(t, 4.6, 6.35) * (1 - ramp(t, 6.5, 6.58)), oh = ramp(t, 6.5, 6.56) * (1 - ramp(t, 8.2, 9)), hush = ramp(t, 7.6, 8.4) * (1 - ramp(t, 12.9, 13.2)), says = pulse(t, 13.2, 14.05, 0.08);
  const eyes = hush * (pulse(t, 9, 10, 0.12) * -0.9 + pulse(t, 10.6, 11.6, 0.12) * 0.9);
  const shake = pulse(t, 6.5, 7.6, 0.05) * 0.02 * sin(t * 70);
  return {
    lid: mix(0.4, 0, max(oh, air * 0.6)) + 0.55 * pulse(t, 12.1, 12.5, 0.18), under: 0.06, mood: 0.25 * air - 0.35 * oh,
    look: [eyes, -0.75 * tidy + 0.35 * air], mouth: 0.6 * air + 0.14 * oh + says * (0.25 + 0.35 * abs(sin(t * 11))),
    x: shake, y: 0.03 * air, squash: 0.05 * air - 0.045 * oh * (1 - ramp(t, 6.9, 7.6)),
    chest: [0.05 + 0.1 * tidy - 0.2 * air, 0, 0], head: [0.03 + 0.22 * tidy - 0.24 * air + 0.05 * oh, 0.05 * eyes, 0.02 * sin(t * 0.6) * (1 - hush)],
    earL: [-0.2 * oh - 0.1 * air, 0, 0], earR: [-0.2 * oh - 0.1 * air, 0, 0],
    soft: { p: [-0.33 + 0.05 * tidy * sin(t * 5), 0.83 + 0.03 * tidy * abs(sin(t * 7)), 0.6], pole: [-1, -0.4, 0] },
    bio: { p: [0.36 - 0.05 * tidy * sin(t * 5) + 0.02 * tap, 0.83 + tap * (0.24 + 0.05 * abs(sin(t * 12))), 0.6 + 0.12 * tap], pole: [1, -0.4, 0] }, grip: 0.45,
  };
};

export const CLIPS: Record<Clip, Move> = {
  ...GYM_CLIPS,
  announce: announcing,
  eat: eating,
  tinker: fixing,
  idle: (t) => ({
    ...CALM, ...HANG,
    hips: [0, 0, 0.025 * sin(t * 0.8)],
    chest: [0.02, 0.03 * sin(t * 0.5), -0.02 * sin(t * 0.8)],
    head: [0.03 * sin(t * 0.6), 0.1 * sin(t * 0.37), 0.05 * sin(t * 0.43)],
    armU: [0.05 * sin(t * 0.8), 0, 0.12], bioU: [0.04 * sin(t * 0.8 + 1), 0, -0.1], grip: 0.4,
  }),
  sit: (t) => ({
    ...SIT, ...CALM,
    hips: [-0.03, 0, 0.02 * sin(t * 0.7)],
    head: [0.03 * sin(t * 0.6), 0.12 * sin(t * 0.33), 0.06 * sin(t * 0.41) + 0.03],
    footL: [-0.05 + 0.12 * max(0, sin(t * 1.7)), 0, 0.12], footR: [-0.05 + 0.12 * max(0, sin(t * 1.7 + 2.4)), 0, -0.12],
    soft: { p: [-0.3, 0.46, 0.47] }, bio: { p: [0.33, 0.46, 0.47] }, grip: 0.45,
  }),
  walk: (t) => ({ ...CALM, ...gait(t, 1.45, 1) }),
  run: (t) => {
    const s = sin(t * 17);
    return { ...gait(t, 2.7, 1.6), turn: [0.26, 0, 0.05 * s], y: 0.09 * abs(cos(t * 17)), head: [-0.2, 0, -0.04 * s], lid: 0.25, mood: 0.3, mouth: 0.3, earL: [-0.4, 0, 0], earR: [-0.4, 0, 0] };
  },
  wave: (t) => {
    const k = pulse(t, 0.05, 2.2, 0.35);
    return {
      ...HANG, lid: 0.42 - 0.12 * k, under: 0.12 + 0.3 * k, chest: [0, 0, 0.05 * k], head: [0, 0, 0.12 * k],
      bio: { p: [0.8 + 0.1 * sin(t * 10) * k, 1.28, 0.3], w: k, pole: [0.8, -0.8, 0] }, grip: 0.4 - 0.4 * k,
    };
  },
  sleep: (t) => {
    const b = sin(t * 1.15);
    return {
      y: 0.42, x: 1.0, turn: [0.1, 0.3, 1.44], lid: 1, under: 0.06, squash: 0.02 * b,
      hips: [0.12, 0, 0], chest: [0.28 + 0.02 * b, 0, 0], head: [0.22 + 0.025 * b, 0, -0.12],
      legL: [-1.15, 0.05, -0.05], legR: [-0.95, 0, 0], footL: [0.35, 0, 0], footR: [0.35, 0, 0],
      soft: { p: [-0.1, 0.78, 0.55], pole: [-0.8, -0.8, 0] }, bio: { p: [0.14, 0.66, 0.55], pole: [0.8, -0.8, 0] },
      earL: [0, 0, 0.12 * max(0, sin(t * 0.7) - 0.93) * 14], earR: [0, 0, 0.1], grip: 0.6, mouth: 0.14 * max(0, b),
    };
  },
  think: (t) => ({
    ...CALM, ...HANG, lid: 0.35, look: [0.5, 0.6],
    chest: [0, 0.1, 0.03], head: [-0.06, 0.2, 0.14 + 0.02 * sin(t)],
    bio: { p: [0.17, 0.93, 0.6], pole: [0.9, -0.7, 0.2] }, soft: { p: [0.06, 0.66, 0.47], pole: [-0.9, -0.5, 0] }, grip: 0.75 + 0.2 * sin(t * 3),
  }),
  laugh: (t) => {
    const k = pulse(t, 0, 2.0, 0.2);
    const h = abs(sin(t * 11)) * k;
    return {
      ...HANG, lid: 0.62, under: 0.65 * k, mouth: (0.55 + 0.4 * h) * k, squash: -0.03 * h,
      chest: [-0.12 * k + 0.05 * h, 0, 0], head: [-0.26 * k + 0.06 * h, 0, 0.1 * sin(t * 5) * k],
      soft: { p: [-0.1, 0.6, 0.47], w: k }, bio: { p: [0.5, 0.55 + 0.05 * h, 0.4], w: k },
      earL: [0, 0, -0.18 * k], earR: [0, 0, 0.18 * k], grip: 0.5,
    };
  },
  sad: (t) => ({
    ...SIT, lid: 0.52, under: 0, mood: -1, look: [0, -0.5],
    chest: [0.14, 0, 0], head: [0.26 + 0.02 * sin(t * 0.9), 0.05 * sin(t * 0.4), 0.1],
    earL: [0.2, 0, -0.62], earR: [0.2, 0, 0.62],
    soft: { p: [-0.12, 0.52, 0.52] }, bio: { p: [0.13, 0.5, 0.52] }, grip: 0.6,
  }),
  cry: (t) => ({
    ...SIT, lid: 0.85, under: 0.2, mood: -1, chest: [0.16 + 0.02 * sin(t * 7), 0, 0], head: [0.32 + 0.03 * sin(t * 7), 0, 0.08], mouth: 0.2 + 0.1 * sin(t * 7),
    earL: [0.2, 0, -0.7], earR: [0.2, 0, 0.7], soft: { p: [-0.24 + 0.03 * sin(t * 5), 1.14, 0.6], pole: [-1, -0.6, 0] }, bio: { p: [0.2, 0.52, 0.5] }, grip: 0.6,
  }),
  hug: (t) => {
    const k = pulse(t, 0.05, 2.8, 0.45);
    const sq = 0.6 + 0.4 * sin(min(1, t / 0.9) * Math.PI);
    return {
      ...HANG, lid: 0.4 + 0.6 * k, under: 0.4 * k, chest: [0.1 * k, 0.05 * sin(t * 1.4) * k, 0.05 * sin(t * 1.4) * k], head: [0.1 * k, 0, 0.2 * k],
      soft: { p: [-0.02 - 0.3 * (1 - sq), 0.8, 0.62], w: k, pole: [-1, -0.2, 0.2] }, bio: { p: [0.06 + 0.3 * (1 - sq), 0.62, 0.62], w: k, pole: [1, -0.2, 0.2] },
      earL: [0, 0, -0.2 * k], earR: [0, 0, 0.2 * k], grip: 0.3,
    };
  },
  sniff: (t) => ({
    ...CALM, lid: 0.3, chest: [0.12, 0, 0],
    head: [0.1 - 0.05 * abs(sin(t * 9)), 0.38 * sin(t * 1.7), 0], earL: [-0.1, 0, 0], earR: [-0.1, 0, 0],
    armU: [0.15, 0, 0.12], armL: [-0.1, 0, 0], bioU: [0.1, 0, -0.1], bioL: [-0.15, 0, 0], grip: 0.4,
  }),
  flower: (t) => {
    const k = pulse(t, 0.1, 3.6, 0.6);
    const s = max(0, sin(t * 2.6)) * k;
    return {
      ...HANG, lid: 0.42 + 0.58 * k, under: 0.35 * k, chest: [0.05 * k - 0.05 * s, 0, 0], head: [0.2 * k - 0.05 * s, -0.08 * k, 0.17 * k],
      soft: { p: [-0.14, 0.62, 0.72], w: ramp(t, 0, 0.5) * (1 - ramp(t, 3.7, 4.2)), pole: [-0.9, -0.7, 0] },
      items: [{ n: 'flower', h: 'soft', p: [0.03, 0.02, 0.1], d: [0.3, 1, 0.34], k: 1.1 }],
      earL: [0, 0, -0.12 * k], earR: [0, 0, 0.12 * k], stub: [0, 0.2 * sin(t * 6) * k, 0], grip: 0.4,
    };
  },
  pounce: (t) => {
    // crouch, up in an arc, nose first
    const c = pulse(t, 0, 0.42, 0.18);
    const a = min(1, max(0, (t - 0.45) / 0.75));
    const air = a > 0 && a < 1 ? sin(a * Math.PI) : 0;
    const land = pulse(t, 1.2, 1.45, 0.12);
    return {
      lid: 0.25, under: 0, mood: 0.3 * c, y: 0.62 * air - 0.05 * c - 0.03 * land, z: 0.35 * a * (1 - pulse(t, 1.55, 9, 0.3)),
      squash: -0.12 * c + 0.07 * air - 0.1 * land, turn: [0.15 * c + (a > 0 && a < 1 ? -0.25 + 1.05 * a : 0) + 0.3 * land, 0, 0],
      hips: [0.15 * c + 0.3 * air, 0, 0], chest: [0.2 * c + 0.3 * air, 0, 0], head: [-0.2 * c + 0.1 * air, 0, 0],
      armU: [0.4 * c - 1.5 * air - 0.5 * land, 0, 0.1], armL: [-0.5 * air, 0, 0], bioU: [0.4 * c - 1.5 * air - 0.5 * land, 0, -0.1], bioL: [-0.5 * air, 0, 0],
      legL: [-0.6 * c + 0.7 * air, 0, 0], legR: [-0.6 * c + 0.7 * air, 0, 0], footL: [0.5 * c + 0.5 * air, 0, 0], footR: [0.5 * c + 0.5 * air, 0, 0],
      earL: [-0.3 * air, 0, 0], earR: [-0.3 * air, 0, 0], grip: 0.1,
    };
  },
  startle: (t) => {
    const j = pulse(t, 0, 0.22, 0.12);
    const k = pulse(t, 0, 1.3, 0.1);
    return {
      ...HANG, lid: 0.42 - 0.42 * k, under: 0, y: 0.2 * j, squash: 0.05 * j, head: [-0.12 * k, 0.05 * sin(t * 30) * k, 0], chest: [-0.08 * k, 0, 0],
      soft: { p: [-0.78, 1.05, 0.35], w: k, pole: [-0.5, -1, 0] }, bio: { p: [0.78, 1.05, 0.35], w: k, pole: [0.5, -1, 0] },
      earL: [-0.25 * k, 0, 0.12 * k], earR: [-0.25 * k, 0, -0.12 * k], mouth: 0.6 * k, grip: 0,
    };
  },
  dance: (t) => {
    const b = t * TAU;
    const s = sin(b);
    return {
      lid: 0.5, under: 0.5, y: 0.03 * abs(s), turn: [0, 0.25 * sin(b / 2), 0],
      hips: [0, 0, 0.12 * s], chest: [0, 0.12 * s, -0.14 * s], head: [0.06 * abs(s), 0, 0.15 * s],
      soft: { p: [-0.62, 0.95 + 0.22 * s, 0.42], pole: [-0.7, -1, 0] }, bio: { p: [0.62, 0.95 - 0.22 * s, 0.42], pole: [0.7, -1, 0] },
      legL: [0, 0, 0.06 * s], legR: [0, 0, 0.06 * s], stub: [0, 0.4 * sin(b * 2), 0], grip: 0.8,
    };
  },
  cheer: (t, c) => {
    const h = abs(sin(t * 6));
    if (c.sword) return { ...CLIPS.raise(t, c), y: 0.1 * h, under: 0.6, mouth: 0.75 };
    return {
      lid: 0.45, under: 0.65, mouth: 0.8, y: 0.12 * h, squash: 0.04 * h - 0.02, chest: [-0.1, 0, 0], head: [-0.2, 0, 0.08 * sin(t * 3)], earL: [-0.1, 0, -0.1], earR: [-0.1, 0, 0.1],
      soft: { p: [-0.78, 1.3 + 0.06 * h, 0.25], pole: [-0.8, -0.8, 0] }, bio: { p: [0.78, 1.32 + 0.06 * h, 0.25], pole: [0.8, -0.8, 0] }, grip: 1,
    };
  },
  point: (t) => {
    const k = pulse(t, 0.05, 2.4, 0.3);
    return {
      ...HANG, lid: 0.42 - 0.1 * k, under: 0.1, mood: 0.25 * k, chest: [0, -0.12 * k, 0], head: [0.04, -0.05 * k, 0.1 * k],
      bio: { p: [0.46, 1.0 + 0.03 * sin(t * 7), 0.66], w: k, pole: [0.8, -1, 0] }, grip: 0.4 * (1 - k),
    };
  },
  stretch: (t) => {
    const k = pulse(t, 0.05, 2.4, 0.6);
    return {
      ...HANG, lid: 0.42 + 0.55 * k, under: 0.3 * k, mouth: 0.95 * k, y: 0.03 * k, squash: 0.06 * k, chest: [-0.16 * k, 0, 0], head: [-0.3 * k, 0, 0.1 * k],
      soft: { p: [-0.8, 1.3, 0], w: k, pole: [-0.8, -0.8, 0] }, bio: { p: [0.8, 1.32, 0], w: k, pole: [0.8, -0.8, 0] },
      earL: [0.25 * k, 0, -0.2 * k], earR: [0.25 * k, 0, 0.2 * k], grip: 0,
    };
  },
  shrug: (t) => {
    const k = pulse(t, 0.05, 1.4, 0.25);
    return {
      ...HANG, lid: 0.42 + 0.15 * k, under: 0.12, chest: [0, 0, 0], head: [0, 0, 0.2 * k], y: 0.015 * k,
      soft: { p: [-0.72, 0.78, 0.4], w: k, pole: [-0.4, -1, -0.4] }, bio: { p: [0.74, 0.78, 0.4], w: k, pole: [0.4, -1, -0.4] }, grip: 0.4 * (1 - k),
    };
  },
  peek: (t) => ({
    ...CALM, lid: 0.4, chest: [0.05, 0, 0], head: [0.02 * sin(t * 0.9), 0.14 * sin(t * 0.5), 0.1 + 0.03 * sin(t * 0.7)],
    soft: { p: [-0.36, 0.84, 0.6], pole: [-0.6, -1, 0] }, bio: { p: [0.36, 0.84, 0.6], pole: [0.6, -1, 0] }, grip: 0.55,
  }),
  pet: (t) => {
    const k = pulse(t, 0, 2, 0.25);
    return {
      ...HANG, lid: 0.42 + 0.58 * k, under: 0.55 * k, chest: [0.03, 0, 0.03 * sin(t * 4) * k], head: [0.1 * k, 0.05 * sin(t * 4) * k, 0.16 * sin(t * 2.2) * k],
      earL: [0.1 * k, 0, -0.45 * k], earR: [0.1 * k, 0, 0.45 * k], stub: [0, 0.5 * sin(t * 16) * k, 0], grip: 0.4,
    };
  },
  brag: (t) => {
    const k = pulse(t, 0.05, 3, 0.35);
    return {
      ...HANG, lid: 0.5, under: 0.3 * k, mood: 0.2, chest: [-0.1 * k, 0.16 * k, 0], head: [-0.1 * k, 0.3 * k, 0.05],
      bio: { p: [0.72, 1.2 + 0.02 * sin(t * 5), 0.38], w: k, pole: [1, -0.5, -0.1] }, grip: 0.4 + 0.6 * k,
      soft: { p: [-0.42, 0.52, 0.32], w: k, pole: [-1, 0.2, -0.3] },
    };
  },
  tell: (t) => {
    // a story needs both paws
    const a = sin(t * 1.7);
    const b = sin(t * 1.7 + 2.2);
    return {
      ...HANG, ...CALM, lid: 0.36, chest: [0.03, 0.08 * sin(t * 0.8), 0], head: [0.02, 0.12 * sin(t * 0.8), 0.07 * sin(t * 1.1)], mouth: 0.35 * abs(sin(t * 7.3) * sin(t * 4.1 + 1)),
      soft: { p: [-0.42, 0.74 + 0.14 * max(0, a), 0.54], pole: [-0.7, -1, 0] }, bio: { p: [0.44, 0.74 + 0.16 * max(0, b), 0.56], pole: [0.7, -1, 0] }, grip: 0.25,
    };
  },
  talk: (t, c) => CLIPS.tell(t, c),
  shout: (t) => ({
    ...HANG, lid: 0.22, mood: 0.8, mouth: 0.8 + 0.2 * sin(t * 13), chest: [0.1, 0, 0], head: [-0.08 + 0.03 * sin(t * 13), 0, 0], earL: [-0.3, 0, 0], earR: [-0.3, 0, 0],
    bio: { p: [0.44, 1.02 + 0.04 * sin(t * 9), 0.66], pole: [0.8, -1, 0] }, soft: { p: [-0.44, 0.52, 0.3], pole: [-1, 0.2, -0.3] }, grip: 1,
  }),
  listen: (t) => ({
    ...SIT, ...CALM, lid: 0.3, look: [0, 0.1], chest: [0.05, 0, 0.02], head: [0.02, 0, 0.2 + 0.03 * sin(t * 0.8)], earL: [-0.18, 0, 0.06], earR: [-0.18, 0, -0.06],
    soft: { p: [-0.27, 0.5, 0.48] }, bio: { p: [0.3, 0.5, 0.48] }, grip: 0.45,
  }),
  /** one arm up, for as long as it takes */
  holdup: (t) => ({
    ...HANG, lid: 0.5 + 0.35 * pulse(t % 5, 2.6, 3.4, 0.4), under: 0.05, look: [0.1 * sin(t * 0.4), 0.3], chest: [0, 0, 0.05], head: [0.02, 0.05 * sin(t * 0.6), 0.07 + 0.02 * sin(t)],
    soft: { p: [-0.62, 1.44 + 0.012 * sin(t * 9), 0.2], pole: [-0.9, -0.7, 0] }, grip: 0.4,
  }),
  stare: (t) => ({
    // the last line of a story is delivered without moving a whisker
    ...HANG, lid: 0.44 + 0.5 * pulse((t + 1.4) % 3.6, 1.6, 1.85, 0.14), under: 0.06, look: [0, 0], chest: [0.02, 0, 0], head: [0.05, 0, 0.0], earL: [0, 0, t % 5 > 4.4 ? 0.14 : 0], grip: 0.4,
  }),

  // ---- in armour, and other scenes from his memoirs
  guard: (t, c) => ({
    lid: 0.36, under: 0.05, mood: 0.7, hips: [0, 0, 0.015 * sin(t * 2)], chest: [0.05, 0.08, 0], head: [0.03, -0.06 + 0.04 * sin(t), 0.02],
    soft: c.shield ? { p: [-0.36, 0.78, 0.62], pole: [-1, -0.3, 0] } : c.sword ? { p: [0.1, 0.62, 0.72], pole: [-1, -0.5, 0] } : { p: [-0.26, 0.86, 0.64], pole: [-1, -0.8, 0] },
    bio: c.sword && !c.shield ? { p: [0.22, 0.76, 0.72], pole: [1, -0.6, 0] } : c.sword ? { p: [0.76, 0.72, 0.42], pole: [1, -0.4, -0.2] } : { p: [0.3, 0.92, 0.62], pole: [1, -0.8, 0] },
    sword: c.sword && !c.shield ? [0.62, 0.95, 0.42] : [0.24, 1, 0.12], shield: [-0.32, 0.04, 1],
    legL: [-0.18, 0, 0.12], legR: [0.18, 0, -0.12], grip: 1, earL: [-0.15, 0, 0], earR: [-0.15, 0, 0],
  }),
  charge: (t, c) => {
    const s = sin(t * 15);
    return {
      ...gait(t, 2.4, 1.5), lid: 0.2, mood: 0.9, mouth: 0.75, y: 0.07 * abs(cos(t * 15)), turn: [0.24, 0, 0.05 * s], head: [-0.2, 0, 0.04 * s], chest: [0.1, -0.06, 0],
      bio: { p: [0.84, 1.18, 0.22], pole: [0.9, -0.7, 0] }, soft: c.shield ? { p: [-0.36, 0.78, 0.64], pole: [-1, -0.3, 0] } : { p: [-0.42, 0.82, 0.58 + 0.06 * s], pole: [-1, -0.6, 0] },
      sword: [0.2, 1, -0.32], shield: [-0.2, 0.05, 1], grip: 1, earL: [-0.4, 0, 0], earR: [-0.4, 0, 0],
    };
  },
  swing: (t, c) => {
    const a = (t * 0.85) % 1;
    const k = a < 0.5 ? ease(a / 0.5) : 1 - ease((a - 0.5) / 0.5);
    const f = mix(-1.95, 1.25, k); // round his body, from his right to his left
    const hand: V3 = f < 0 ? [mix(0.18, 0.72, -f / 1.95), 0.74 + 0.05 * k, mix(0.7, 0.3, -f / 1.95)] : [mix(0.18, -0.12, f / 1.25), 0.74 + 0.05 * k, mix(0.7, 0.66, f / 1.25)];
    const dir: V3 = [-sin(f), 0.3 - 0.2 * k, cos(f)];
    const l = Math.hypot(...dir);
    return {
      lid: 0.25, mood: 0.8, mouth: 0.55 * k, chest: [0.03, -0.35 * (f / 1.6), 0.04], hips: [0, -0.18 * (f / 1.6), 0], head: [0.02, 0.2 * (f / 1.6), 0],
      bio: { p: hand, pole: [1, -0.5, 0] }, soft: c.sword && !c.shield ? { p: [hand[0] - (dir[0] / l) * 0.2 - 0.05, hand[1] - (dir[1] / l) * 0.2 - 0.04, hand[2] - (dir[2] / l) * 0.2 + 0.04], pole: [-1, -0.5, 0] } : { p: [-0.62, 0.72, 0.35], pole: [-1, -0.3, 0] },
      sword: dir, shield: [-0.8, 0.05, 0.6], grip: 1, legL: [-0.28, 0, 0.16], legR: [0.28, 0, -0.16],
    };
  },
  plant: (t) => ({
    lid: 0.5, under: 0.1, chest: [-0.04, 0, 0.03], head: [-0.05, 0.1 + 0.05 * sin(t * 0.6), 0.04],
    bio: { p: [0.72, 1.16, 0.42], pole: [1, -0.5, 0] }, sword: [0.03, -1, 0.02], shield: [-0.6, 0.05, 0.8], grip: 1,
    soft: { p: [-0.5, 0.56, 0.3], pole: [-1, 0.1, -0.3] },
  }),
  raise: (t, c) => ({
    lid: 0.5, under: 0.45, mouth: 0.5, chest: [-0.1, 0, 0], head: [-0.16, 0, 0.05 * sin(t * 2)], y: 0.02 * abs(sin(t * 4)),
    bio: { p: [0.86, 1.3, 0.24 + 0.02 * sin(t * 3)], pole: [0.9, -0.7, 0] }, sword: [0.12, 1, 0.02 + 0.05 * sin(t * 3)], shield: [-0.55, 0.05, 0.85], grip: 1,
    soft: c.shield ? { p: [-0.58, 0.74, 0.44], pole: [-1, -0.3, 0] } : { p: [-0.5, 0.56, 0.3], pole: [-1, 0.1, -0.3] },
  }),
  drag: (t) => {
    const s = sin(t * 5);
    return {
      lid: 0.62, mood: -0.3, turn: [0.3, 0, 0.04 * s], y: 0.02 * abs(s), chest: [0.1, 0, 0], head: [-0.12, 0, 0.05 * s], mouth: 0.25,
      legL: [-0.45 * s - 0.2, 0, 0], legR: [0.45 * s - 0.2, 0, 0],
      bio: { p: [0.74, 0.55, -0.24], pole: [1, 0.1, 0.2] }, sword: [0.22, -0.02, -1], soft: { p: [-0.62, 0.62, 0.05 + 0.08 * s], pole: [-1, 0, 0] }, grip: 1,
    };
  },
  tumble: (t) => ({
    ...HANG, lid: 0.3, y: 0.42, turn: [-1.35, 0, 0.12 * sin(t * 1.6)], head: [0.28, 0.1 * sin(t * 2), 0], mouth: 0.35, mood: -0.3,
    legL: [-0.9 + 0.35 * sin(t * 7), 0, 0.2], legR: [-0.9 - 0.35 * sin(t * 7), 0, -0.2],
    soft: { p: [-0.72, 0.86 + 0.14 * sin(t * 6), 0.42] }, bio: { p: [0.74, 0.86 - 0.14 * sin(t * 6), 0.42] }, grip: 0.2,
  }),
  fall: (t) => ({
    ...HANG, lid: 0.12, y: 0.9 + 0.06 * sin(t * 2), turn: [-1.0 + 0.1 * sin(t * 2), 0.2, 0.3 + 0.2 * sin(t * 1.4)], head: [0.3, 0.1 * sin(t * 5), 0], mouth: 0.8,
    legL: [-0.8 + 0.4 * sin(t * 9), 0, 0.25], legR: [-0.8 - 0.4 * sin(t * 9), 0, -0.25],
    soft: { p: [-0.8, 1.08 + 0.14 * sin(t * 8), 0.3] }, bio: { p: [0.8, 1.08 - 0.14 * sin(t * 8), 0.3] }, earL: [-0.5, 0, 0], earR: [-0.5, 0, 0], grip: 0,
  }),
  kneel: (t, c) => ({
    lid: 0.8, y: -0.12, chest: [0.2, 0, 0], head: [0.28 + 0.02 * sin(t), 0, 0], legL: [-1.2, 0.1, 0], legR: [0.55, 0, 0], footR: [0.8, 0, 0],
    bio: c.sword ? { p: [0.7, 1.0, 0.44], pole: [1, -0.4, 0] } : { p: [0.36, 0.52, 0.5] }, sword: [0.02, -1, 0.05], grip: 1, soft: { p: [0.02, 0.8, 0.5], pole: [-1, -0.4, 0] },
  }),
  bow: (t) => ({
    lid: 0.7, turn: [0.22, 0, 0], hips: [0.12, 0, 0], chest: [0.3 + 0.03 * sin(t * 1.6), 0, 0], head: [0.22, 0, 0], soft: { p: [0.04, 0.62, 0.52], pole: [-1, -0.2, 0] }, bio: { p: [0.72, 0.62, -0.12], pole: [1, 0.2, 0] }, grip: 0.2,
  }),
  salute: (t) => ({
    ...HANG, lid: 0.45, chest: [-0.05, 0, 0], head: [-0.03, 0, 0.03 * sin(t)], bio: { p: [0.62, 1.42, 0.42], pole: [1, -0.1, -0.1] }, soft: { p: [-0.42, 0.42, 0.12] }, grip: 0,
  }),
  offer: (t) => ({
    ...HANG, lid: 0.32, under: 0.2, chest: [0.05, 0, 0], head: [0.02, 0, 0.12 + 0.03 * sin(t * 1.5)],
    soft: { p: [-0.15, 0.72, 0.66], pole: [-0.9, -0.8, 0] }, bio: { p: [0.15, 0.72, 0.66], pole: [0.9, -0.8, 0] }, items: [{ n: 'tray', h: 'bio', p: [-0.15, 0.13, 0.04] }], grip: 0.1,
  }),
  read: (t) => {
    const p = (t * 0.22) % 1;
    const page = ramp(p, 0.78, 0.98);
    return {
      ...HANG, lid: 0.52, look: [0.5 * (((t * 0.7) % 1) - 0.5) * 2, -0.7], chest: [0.05, 0, 0], head: [0.28, 0.05 * sin(t * 1.2), 0.04],
      soft: { p: [-0.23, 0.64, 0.66], pole: [-0.9, -0.8, 0] }, bio: { p: [mix(0.23, 0.1, sin(page * Math.PI)), 0.64 + 0.05 * sin(page * Math.PI), 0.66 + 0.08 * sin(page * Math.PI)], pole: [0.9, -0.8, 0] },
      items: [{ n: 'book', h: 'soft', p: [0.23, 0.04, 0.07], d: [0, 0.8, 0.6], f: [0, 0.6, -0.8], a: page }], grip: 0.6,
    };
  },
  climb: (t) => {
    const s = sin(t * 4);
    return {
      lid: 0.25, turn: [0, 0, 0.05 * s], head: [-0.35, 0.1, 0], legL: [-0.7 + 0.4 * s, 0, 0.1], legR: [-0.7 - 0.4 * s, 0, -0.1], footL: [0.5, 0, 0], footR: [0.5, 0, 0], grip: 0.9, mouth: 0.2,
      soft: { p: [-0.62, 1.2 + 0.16 * s, 0.5], pole: [-0.9, -0.7, 0] }, bio: { p: [0.62, 1.2 - 0.16 * s, 0.5], pole: [0.9, -0.7, 0] },
    };
  },
  sneak: (t) => {
    const s = sin(t * 2.6);
    return {
      lid: 0.3, look: [0.6 * sin(t * 1.3), 0], y: 0.02 * max(0, s), turn: [0.16, 0, 0.05 * s], chest: [0.12, 0, 0], head: [-0.16, 0.4 * sin(t * 1.3), 0],
      soft: { p: [-0.26, 0.82 + 0.05 * s, 0.62], pole: [-0.8, -0.9, 0] }, bio: { p: [0.28, 0.82 - 0.05 * s, 0.62], pole: [0.8, -0.9, 0] },
      legL: [-0.55 * s, 0, 0], legR: [0.55 * s, 0, 0], grip: 0.3, earL: [-0.3, 0, 0], earR: [-0.3, 0, 0],
    };
  },
  hide: (t) => ({
    ...SIT, y: -0.2, lid: 0.15, chest: [0.22, 0, 0], head: [0.34, 0.03 * sin(t * 19), 0], earL: [0.25, 0, -0.75], earR: [0.25, 0, 0.75], mood: -0.7,
    soft: { p: [-0.3, 1.1, 0.62], pole: [-1, -0.6, 0] }, bio: { p: [0.3, 1.1, 0.62], pole: [1, -0.6, 0] }, grip: 0.5,
  }),
  shake: (t) => ({
    ...HANG, x: 0.012 * sin(t * 37), lid: 0.2, mood: -0.6, chest: [0.08, 0, 0], head: [0.08, 0.03 * sin(t * 31), 0.02 * sin(t * 41)], mouth: 0.18 + 0.12 * sin(t * 40),
    soft: { p: [0.04, 0.78, 0.5], pole: [-1, -0.3, 0] }, bio: { p: [-0.02, 0.6, 0.52], pole: [1, -0.3, 0] }, earL: [0.15, 0, -0.45], earR: [0.15, 0, 0.45], grip: 0.8,
  }),
  fly: (t) => ({
    y: 0.62 + 0.05 * sin(t * 2.2), turn: [1.05, 0, 0.08 * sin(t * 1.4)], head: [-0.72, 0, 0], lid: 0.4, under: 0.4, mouth: 0.3,
    legL: [0.25 + 0.06 * sin(t * 5), 0, 0.06], legR: [0.25 - 0.06 * sin(t * 5), 0, -0.06], footL: [0.7, 0, 0], footR: [0.7, 0, 0],
    soft: { p: [-0.5, 0.5, 0.1], pole: [-1, 0, 0] }, bio: { p: [0.72, 1.36, 0.42], pole: [1, -0.6, 0] }, earL: [-0.5, 0, 0], earR: [-0.5, 0, 0], grip: 1,
  }),
  knit: (t) => ({
    ...SIT, lid: 0.6, under: 0.15, look: [0, -0.7], head: [0.24, 0.05 * sin(t), 0.05], chest: [0.08, 0, 0],
    soft: { p: [-0.2, 0.69 + 0.02 * sin(t * 7), 0.58], pole: [-1, -0.5, 0] }, bio: { p: [0.2, 0.69 - 0.02 * sin(t * 7), 0.58], pole: [1, -0.5, 0] },
    items: [{ n: 'needles', p: [0, 0.75, 0.64], d: [0, 1, 0.25] }], grip: 0.8,
  }),
  hatstuck: (t) => ({
    lid: 0.95, chest: [-0.05, 0.1 * sin(t * 6), 0], head: [0.1, 0.18 * sin(t * 6), 0.15 * sin(t * 5)], mouth: 0.4, grip: 0.3,
    soft: { p: [-0.72, 1.34, 0.36], pole: [-1, -0.4, 0] }, bio: { p: [0.72, 1.34, 0.36], pole: [1, -0.4, 0] },
    legL: [0.15 * sin(t * 6), 0, 0], legR: [-0.15 * sin(t * 6), 0, 0],
  }),

  // ---- when somebody has touched the lamp once too often
  /** holds the metal arm out and lets it get on with it */
  arm: (t) => ({
    ...HANG, lid: 0.24, mood: 0.95, look: [0.5, -0.1], x: 0.006 * sin(t * 47), chest: [0.02, 0.1, 0.05], head: [0.04, 0.3, 0.06 + 0.008 * sin(t * 53)], mouth: 0.12,
    bio: { p: [0.86, 1.1, 0.34 + 0.006 * sin(t * 61)], pole: [0.4, -1, 0.3] }, soft: { p: [0.2, 0.74, 0.56], pole: [-0.8, -0.8, 0.1] }, grip: 1, earL: [-0.25, 0, -0.1], earR: [-0.25, 0, 0.1],
    legL: [-0.2, 0, 0.14], legR: [0.2, 0, -0.14],
  }),
  /** and points it straight out of the picture */
  aim: (t) => ({
    ...HANG, lid: 0.2, mood: 1, look: [0, 0.05], x: 0.004 * sin(t * 40), chest: [0.04, -0.16, 0], head: [0.02, 0.06, 0.12], mouth: 0.1,
    bio: { p: [0.3, 0.96, 0.74], pole: [1, -0.5, -0.4] }, soft: { p: [0.05, 0.78, 0.62], pole: [-0.9, -0.7, 0] }, grip: 1, earL: [-0.4, 0, 0], earR: [-0.4, 0, 0],
    legL: [-0.26, 0, 0.14], legR: [0.3, 0, -0.14],
  }),
  /** looks down his own barrel, which is how accidents happen */
  jammed: (t) => ({
    ...HANG, lid: 0.12, mood: 0.1, look: [0.8, -0.3], chest: [0.05, 0.1, 0], head: [0.12, 0.42 + 0.03 * sin(t * 3), 0.16],
    bio: { p: [0.56, 1.02 + 0.03 * sin(t * 9), 0.6], pole: [1, -0.8, 0] }, soft: { p: [-0.4, 0.5, 0.32] }, grip: 1, earL: [0.1, 0, 0], earR: [-0.1, 0, 0.2],
  }),
  /** everything he wants to say, said to a pillow */
  smother: (t) => ({
    ...HANG, lid: 1, mood: 1, chest: [0.12 + 0.02 * sin(t * 29), 0, 0], head: [0.2 + 0.03 * sin(t * 37), 0.03 * sin(t * 23), 0.02 * sin(t * 31)], squash: 0.02 * sin(t * 27),
    soft: { p: [-0.46, 1.14, 0.8], pole: [-1, -0.5, 0] }, bio: { p: [0.46, 1.14, 0.8], pole: [1, -0.5, 0] }, earL: [0.1, 0, -0.5 + 0.1 * sin(t * 33)], earR: [0.1, 0, 0.5 - 0.1 * sin(t * 35)], grip: 0.7,
  }),
  /** paw to the forehead, and then the slow part */
  swoon: (t) => {
    const s = sin(t * 2.4);
    return {
      ...HANG, lid: 0.86, mood: -1, mouth: 0.35, turn: [-0.05, 0, 0.09 * s], chest: [-0.12, 0, 0.06 * s], head: [-0.24, 0.1, 0.22 + 0.06 * s],
      soft: { p: [-0.14, 1.66, 0.52], pole: [-1, -0.2, 0.1] }, bio: { p: [0.74, 0.74 + 0.06 * s, 0.3], pole: [1, -0.4, 0] }, grip: 0, earL: [0.2, 0, -0.5], earR: [0.2, 0, 0.5],
    };
  },
};

// ---------------------------------------------------------------- the player

const NB = BONES.length;
let at = NB * 3;
const slot = (n = 1) => { const a = at; at += n; return a; };
const F = {
  y: slot(), x: slot(), z: slot(), rx: slot(3), lid: slot(), under: slot(), mood: slot(), mouth: slot(), lx: slot(2), squash: slot(), grip: slot(), cheek: slot(2), hatch: slot(),
  soft: slot(8), bio: slot(8), // weight, x y z, mouth weight, pole
  sword: slot(4), shield: slot(4), // weight, direction
};
const SIZE = at;

function writeReach(r: Reach | undefined, out: Float32Array, o: number, side: number) {
  if (!r) return;
  out[o] = r.w ?? 1;
  out.set(r.p, o + 1);
  out[o + 4] = r.mouth ?? 0;
  out.set(r.pole ?? [side * 0.9, -0.6, -0.1], o + 5);
}
function write(p: Pose, out: Float32Array) {
  out.fill(0);
  for (let i = 0; i < NB; i++) {
    const v = p[BONES[i]];
    if (v) out.set(v, i * 3);
  }
  out[F.y] = p.y ?? 0; out[F.x] = p.x ?? 0; out[F.z] = p.z ?? 0;
  if (p.turn) out.set(p.turn, F.rx);
  out[F.lid] = p.lid ?? 0.4; out[F.under] = p.under ?? 0; out[F.mood] = p.mood ?? 0; out[F.mouth] = p.mouth ?? 0;
  if (p.look) out.set(p.look, F.lx);
  if (p.cheek) out.set(p.cheek, F.cheek);
  out[F.squash] = p.squash ?? 0; out[F.grip] = p.grip ?? 0.4; out[F.hatch] = p.hatch ?? 0;
  writeReach(p.soft, out, F.soft, -1);
  writeReach(p.bio, out, F.bio, 1);
  if (p.sword) { out[F.sword] = 1; out.set(p.sword, F.sword + 1); }
  if (p.shield) { out[F.shield] = 1; out.set(p.shield, F.shield + 1); }
}

export class Animator {
  clip: Clip = 'idle';
  /** what he goes back to after a one-off */
  base: Clip = 'idle';
  t = 0;
  time = 0;
  /** direction he glances, -1..1 */
  gaze = { x: 0, y: 0 };
  talking = false;
  /** 0..1: how much the extra layers move (0 when motion is reduced) */
  /** eyes that stay shut whatever he's doing: 1 is his right, 2 is both */
  shut: 0 | 1 | 2 = 0;
  life = 1;
  onEnd?: (c: Clip) => void;
  /** set when he is armed: they follow his paws or hang on his back */
  sword?: THREE.Object3D;
  shield?: THREE.Object3D;
  readonly kit: Kit;
  readonly arms: ArmSolver;
  private from = new Float32Array(SIZE);
  private cur = new Float32Array(SIZE);
  private tmp = new Float32Array(SIZE);
  private items?: ItemPose[];
  private w = 1;
  private fade = 0.35;
  private gz = { x: 0, y: 0 };
  private blinkAt = 2;
  private twitch = { at: 3, ear: 0 };
  private talk = 0;

  constructor(private rig: Rig) {
    this.kit = new Kit(rig);
    this.arms = new ArmSolver(rig);
    write(CLIPS.idle(0, this.ctx()), this.cur);
    this.from.set(this.cur);
  }

  private ctx(): Ctx {
    return { sword: !!this.sword?.visible, shield: !!this.shield?.visible, armor: this.arms.armored, style: this.kit.style, anim: this };
  }

  play(c: Clip, fade = 0.35) {
    if (c === this.clip && CLIP_LENGTH[c] === 0) return;
    this.from.set(this.cur);
    this.w = 0;
    this.fade = fade;
    this.t = 0;
    this.clip = c;
    if (CLIP_LENGTH[c] === 0) this.base = c;
  }

  /** jump to a pose with no blending (still pictures, reduced motion) */
  hold(c: Clip, t = 0) {
    this.clip = c;
    this.t = t;
    this.w = 1;
    this.update(0);
  }

  update(dt: number) {
    this.t += dt;
    this.time += dt;
    const len = CLIP_LENGTH[this.clip];
    if (len && this.t >= len) {
      const done = this.clip;
      this.play(this.base === done ? 'idle' : this.base, 0.3);
      this.onEnd?.(done);
    }
    const pose = CLIPS[this.clip](this.t, this.ctx());
    write(pose, this.tmp);
    this.items = pose.items;
    this.w = min(1, this.w + dt / this.fade);
    const e = ease(this.w);
    const { from: a, tmp: b, cur: c } = this;
    for (let i = 0; i < SIZE; i++) c[i] = a[i] + (b[i] - a[i]) * e;
    // a spot nobody was reaching for has no place to blend from
    for (const [o, n] of [[F.soft, 8], [F.bio, 8], [F.sword, 4], [F.shield, 4]]) {
      if (a[o] < 0.001) for (let i = 1; i < n; i++) c[o + i] = b[o + i];
      else if (b[o] < 0.001) for (let i = 1; i < n; i++) c[o + i] = a[o + i];
    }
    this.apply(dt);
  }

  private mouthAt = new THREE.Vector3();
  private goal = { soft: { w: 0, p: new THREE.Vector3(), pole: new THREE.Vector3() }, bio: { w: 0, p: new THREE.Vector3(), pole: new THREE.Vector3() } };
  private apply(dt: number) {
    const { rig, cur: c, time } = this;
    const L = this.life;
    const asleep = this.clip === 'sleep' ? 1 : 0;
    const quick = 1 - Math.exp(-dt * 6);
    this.gz.x += (this.gaze.x * (1 - asleep) - this.gz.x) * quick;
    this.gz.y += (this.gaze.y * (1 - asleep) - this.gz.y) * quick;
    this.talk += ((this.talking ? 1 : 0) - this.talk) * (1 - Math.exp(-dt * 10));

    for (let i = 0; i < NB; i++) rig.bones[BONES[i]].rotation.set(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]);
    const h = rig.bones.head;
    h.rotation.y += this.gz.x * 0.38;
    h.rotation.x += -this.gz.y * 0.22;
    // talking: nods, an ear that keeps the beat, the occasional metal gesture
    const tk = this.talk * L;
    const syl = abs(sin(time * 8.3) * sin(time * 5.1 + 1));
    h.rotation.x += tk * (0.05 * sin(time * 5.1) + 0.02);
    h.rotation.z += tk * 0.05 * sin(time * 2.3);
    if (c[F.bio] < 0.3) {
      rig.bones.bioU.rotation.x -= tk * 0.2 * (1 + sin(time * 2.1));
      rig.bones.bioL.rotation.x -= tk * 0.35 * (1 + sin(time * 2.7 + 1));
    }

    // ear twitch
    if (time > this.twitch.at + 0.35) this.twitch = { at: time + 2 + Math.random() * 5, ear: Math.random() < 0.5 ? 0 : 1 };
    const tw = time > this.twitch.at ? sin(((time - this.twitch.at) / 0.35) * TAU) * 0.16 * L : 0;
    rig.bones[this.twitch.ear ? 'earR' : 'earL'].rotation.z += tw;
    if (this.arms.armored) {
      // the helmet has holes for ears, and the holes do not move
      for (const e of ['earL', 'earR'] as const) rig.bones[e].rotation.set(0, 0, 0);
    }

    const breath = sin(time * (asleep ? 1.15 : 1.9)) * 0.011 * L;
    rig.bones.chest.scale.set(1 + breath, 1 + breath * 0.4, 1 + breath * 1.6);
    const sq = c[F.squash];
    rig.root.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
    rig.root.position.set(c[F.x], c[F.y], c[F.z]);
    rig.root.rotation.set(c[F.rx], c[F.rx + 1], c[F.rx + 2]);

    // arms: reach for things, stay out of the fur
    rig.stretch('soft', 1);
    rig.stretch('bio', 1);
    this.arms.refresh();
    this.mouthAt.set(0, 1.185, 0.66).applyMatrix4(this.arms.m.head);
    for (const k of ['soft', 'bio'] as Hand[]) {
      const o = F[k];
      const g = this.goal[k];
      g.w = c[o];
      g.p.set(c[o + 1], c[o + 2], c[o + 3]).addScaledVector(this.mouthAt, c[o + 4]);
      g.pole.set(c[o + 5], c[o + 6], c[o + 7]);
    }
    this.arms.solve(this.goal);
    this.carry(c);
    this.kit.place(this.items, { soft: this.arms.at.soft.H, bio: this.arms.at.bio.H }, this.t, ease(this.w * 1.4));

    // face
    if (time > this.blinkAt + 0.16) this.blinkAt = time + 1.8 + Math.random() * 4;
    const bl = time > this.blinkAt && L > 0 ? sin(((time - this.blinkAt) / 0.16) * Math.PI) : 0;
    const lids = max(c[F.lid], bl);
    const under = max(0, c[F.under]);
    const mood = c[F.mood];
    rig.eyes.forEach((eye, i) => {
      const s = i === 0 ? 1 : -1;
      const lid = this.shut === 2 || (this.shut && i === 1) ? 1 : lids;
      // rim height: 1 = wide open, shut = a little below the middle
      const shut = -0.2 * lid;
      eye.upper.children[0].rotation.x = -(1.02 * (1 - lid) + shut);
      eye.upper.rotation.z = mood * 0.32 * s * (1 - lid * 0.6);
      eye.lower.children[0].rotation.x = 1.02 - 0.62 * under - 0.72 * max(0, lid - 0.75);
      if (lid > 0.8) eye.lower.children[0].rotation.x = 1.02 - 0.62 * under - (lid - 0.8) * 5 * (1.02 - 0.62 * under - 0.2);
      eye.ball.rotation.set(-(c[F.lx + 1] + this.gz.y) * 0.32, (c[F.lx] + this.gz.x) * 0.42, 0);
    });
    const m = min(1, c[F.mouth] + tk * syl * 0.75);
    rig.mouth.scale.set(0.75 + 0.35 * m, max(0.001, m), 1);
    rig.mouth.visible = m > 0.03;
    rig.mouthLine.scale.y = 1 - 0.0 * m;
    rig.fur.uCheek.value.set(c[F.cheek], c[F.cheek + 1]);
    rig.hatch.rotation.x = -2.1 * c[F.hatch];

    const g = c[F.grip];
    rig.fingers.forEach((f, i) => (f.rotation.x = (i === 3 ? 0.5 : 0.1) + g * (i === 3 ? 0.5 : 1.15)));
    rig.whiskers.forEach((w, i) => (w.rotation.z = 0.035 * sin(time * 1.7 + i * 1.3) * L + tk * 0.05 * sin(time * 9 + i)));
    rig.led.emissiveIntensity = 1.3 + 0.6 * sin(time * 2.2) * L + 1.5 * c[F.hatch] * max(0, sin(time * 23) - 0.7);
    rig.fur.uSway.value.set(0.12 * sin(time * 1.1) * L, 0, 0.08 * sin(time * 0.9) * L);
  }

  private v1 = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private q1 = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();
  private Y = new THREE.Vector3(0, 1, 0);
  private Z = new THREE.Vector3(0, 0, 1);
  /** the sword and the shield: in his paws, or slung across his back */
  private carry(c: Float32Array) {
    const chest = this.arms.m.chest;
    const back = (x: number, y: number, z: number, out: THREE.Vector3) => out.set(x, y, z).applyMatrix4(chest);
    if (this.sword) {
      const w = c[F.sword];
      back(0.52, 1.5, this.arms.armored ? -0.82 : -0.62, this.v1);
      this.q1.setFromUnitVectors(this.Y, this.v2.set(-0.62, -1, 0).normalize());
      this.q1.premultiply(this.q2.setFromRotationMatrix(this.rot(chest)));
      if (w > 0.001) {
        this.v2.set(c[F.sword + 1], c[F.sword + 2], c[F.sword + 3]).normalize();
        this.q2.setFromUnitVectors(this.Y, this.v2);
        this.q1.slerp(this.q2, w);
        this.v1.lerp(this.arms.at.bio.H, w);
      }
      this.sword.position.copy(this.v1);
      this.sword.quaternion.copy(this.q1);
    }
    if (this.shield) {
      const w = c[F.shield];
      back(0, 0.86, this.arms.armored ? -0.64 : -0.44, this.v1);
      this.q1.setFromUnitVectors(this.Z, this.v2.set(0, 0, -1).applyQuaternion(this.q2.setFromRotationMatrix(this.rot(chest))));
      if (w > 0.001) {
        const n = this.v2.set(c[F.shield + 1], c[F.shield + 2], c[F.shield + 3]).normalize();
        this.q2.setFromUnitVectors(this.Z, n);
        this.q1.slerp(this.q2, w);
        this.v1.lerp(this.arms.at.soft.H, w).addScaledVector(n, 0.13 * w);
      }
      this.shield.position.copy(this.v1);
      this.shield.quaternion.copy(this.q1);
    }
  }
  private rm = new THREE.Matrix4();
  private rot(m: THREE.Matrix4) {
    return this.rm.extractRotation(m);
  }

  headWorld(out: THREE.Vector3): THREE.Vector3 {
    return this.rig.bones.head.getWorldPosition(out);
  }
}
