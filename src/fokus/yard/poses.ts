import type { FoxPose } from './fox';

// How he moves out there. t = seconds, k = how far this beat has come (0..1).
// Activities pick from this list by name, so most new ones need no new code.
export type Pose = (t: number, k: number) => FoxPose;
const { sin, cos, abs, floor, min, max, PI } = Math;
const ease = (x: number) => { const v = max(0, min(1, x)); return v * v * (3 - 2 * v); };
const step = (t: number, n: number, fps: number) => floor(t * fps) % n;

const legs = (t: number, big: number): [[number, number], [number, number]] => { const a = sin(t), b = cos(t); return [[a * big, -max(0, b) * big * 0.7], [-a * big, -max(0, -b) * big * 0.7]]; };
export const walk = (v: 'f' | 's' | 'b') => (t: number): FoxPose => {
  const a = t * 9;
  if (v !== 's') return { v, y: abs(sin(a)) * 1.2, f: [[0, -max(0, sin(a)) * 2.6], [0, -max(0, -sin(a)) * 2.6]], s: [-9, 8 + sin(a) * 2], b: [9, 8 - sin(a) * 2], hr: 0.04 * sin(a) };
  return { v, y: abs(sin(a)) * 1.2, f: legs(a, 3.4), s: [3 - sin(a) * 5, 8], b: [-1 + sin(a) * 5, 8], ears: [0.1 * abs(sin(a)), 0.1 * abs(sin(a))] };
};

export const POSES: Record<string, Pose> = {
  stand: (t) => ({ tall: step(t, 2, 1.2) ? 0 : 0.6, eyes: t % 3.4 > 3.25 ? 'shut' : 'half', ears: [t % 5 > 4.7 ? 0.3 : 0, 0] }),
  stare: (t) => ({ eyes: t % 4 > 3.85 ? 'shut' : 'half' }),
  look: (t) => ({ eyes: 'side', ears: [0, 0.15], tall: step(t, 2, 1.2) ? 0 : 0.6 }),
  up: () => ({ eyes: 'up', h: [0, -1] }),
  happy: (t) => ({ eyes: 'happy', mouth: 'smile', y: abs(sin(t * 7)) * 1.6 }),
  proud: (t) => ({ eyes: 'shut', mouth: 'smile', tall: 1.6, h: [0, -1], s: [-8, 5], b: [8, 5], hr: 0.05 * sin(t * 2) }),
  shrug: (t, k) => { const u = sin(min(1, k * 1.6) * PI); return { eyes: 'side', s: [-10 - 2 * u, 7 - 7 * u], b: [10 + 2 * u, 7 - 7 * u], hr: 0.12 * u, h: [0, u] }; },
  cross: (t) => ({ eyes: 'cross', mouth: 'grit', ears: [0.55, 0.55], s: [-8, 6 + sin(t * 20) * 0.4], b: [8, 6 - sin(t * 20) * 0.4] }),
  point: (t) => ({ eyes: 'cross', mouth: step(t, 2, 6) ? 'open' : 'oh', b: [15, 1 + sin(t * 12)], ears: [0.3, 0.3] }),
  shout: (t) => ({ eyes: 'cross', mouth: 'open', b: [12, -12 + sin(t * 14) * 2], s: [-9, 8], ears: [0.3, 0.2], y: step(t, 2, 7) }),
  caught: (t, k) => ({ eyes: 'wide', mouth: 'oh', ears: [-0.35, -0.35], s: [-13, -3], b: [13, -3], y: max(0, sin(min(1, k * 5) * PI)) * 6, tall: 1 }),
  shy: (t) => ({ eyes: 'side', blush: true, ears: [0.7, 0.7], s: [-3, 5], b: [3, 5], hr: -0.08 + 0.02 * sin(t * 3), f: [[1, 0], [-1, 0]] }),
  blush: () => ({ eyes: 'side', blush: true, ears: [0.6, 0.6] }),
  sit: (t) => ({ sit: 1, eyes: t % 3.4 > 3.2 ? 'shut' : 'half', s: [-7, 6], b: [7, 6], tall: step(t, 2, 1) ? 0 : 0.6 }),
  sulk: (t) => ({ sit: 1, eyes: 'side', mouth: 'sad', ears: [0.8, 0.8], s: [-5, 7], b: [5, 7], tall: step(t, 2, 1) ? 0 : 0.6 }),
  wave: (t) => ({ eyes: 'open', mouth: 'smile', b: [12 + sin(t * 12) * 2, -13] }),

  // ---- hunting
  sneak: (t) => ({ v: 's', lean: 6, tall: -3, h: [3, 2], f: legs(t * 4, 3), eyes: 'cross', ears: [0.9, 0.9], s: [7 - sin(t * 4) * 3, 8], b: [5 + sin(t * 4) * 3, 9] }),
  wiggle: (t) => ({ v: 's', lean: 8, tall: -4, h: [4, 4 + 0.4 * sin(t * 24)], y: 0, f: [[-3 + 1.3 * sin(t * 24), 0], [-2 + 1.3 * sin(t * 24 + 1), 0]], eyes: 'wide', ears: [-0.2, -0.2], s: [9, 9], b: [8, 10] }),
  leap: (t, k) => ({ v: 's', r: -0.5 + 1.5 * k, lean: 5, tall: 3, f: [[-6, -1], [-4, 1]], s: [13, -2], b: [12, 0], eyes: 'wide', mouth: 'open', ears: [1, 1] }),
  plant: (t) => ({ v: 's', r: 2.7, mv: [-16, -22], cut: true, f: [[-2 + 2 * sin(t * 11), -2], [2 - 2 * sin(t * 11), 0]], s: [8, -4], b: [7, -5], eyes: 'shut' }),
  chewed: (t) => ({ eyes: 'open', ears: [0.2, -0.1], h: [0, 0], s: [-9, 8], b: [9, 8], tall: step(t, 2, 1.2) ? 0 : 0.6 }),

  // ---- being lazy
  lie: (t) => ({ v: 'f', r: 1.2, y: 0, eyes: 'shut', mouth: step(t, 4, 1) === 2 ? 'oh' : 'none', s: [-7, 3], b: [9, 1], f: [[0, 0], [0, 0]], ears: [0.35, 0.1], tall: step(t, 2, 0.9) }),
  tug: (t, k) => ({ v: 'f', r: 1.2, eyes: 'shut', s: [-7, 3], b: [9, 1], f: [[0, 5 * sin(k * PI)], [0, 0]], ears: [0.35, 0.1] }),
  soaked: () => ({ v: 'f', r: 1.2, eyes: 'open', s: [-9, 6], b: [9, 6], ears: [1, 1] }),

  // ---- the tail business: we see him from behind
  behind: (t) => ({ v: 'b', tall: step(t, 2, 1.2) ? 0 : 0.6 }),
  swish: (t) => ({ v: 'b', lean: 1.6 * sin(t * 6), s: [-10, 4], b: [10, 4], hr: 0.12 * sin(t * 6), f: [[0, -max(0, sin(t * 6)) * 2], [0, -max(0, -sin(t * 6)) * 2]] }),
  twirl: (t) => { const n = step(t, 4, 6); return { v: (['b', 's', 'f', 's'] as const)[n], eyes: 'happy', mouth: 'smile', s: n === 1 || n === 3 ? [8, 0] : [-13, 0], b: n === 1 || n === 3 ? [-6, 0] : [13, 0], y: 1 }; },
  strut: (t) => ({ ...walk('s')(t * 0.8), eyes: 'shut', tall: 2, h: [0, -2], ears: [0, 0] }),

  // ---- the bush with a reputation
  paper: (t) => ({ sit: 1, eyes: t % 3 > 2.8 ? 'shut' : 'half', s: [-13, -5], b: [13, -5], h: [0, 0.4 * sin(t * 1.4)] }),
  strain: (t) => ({ sit: 1, eyes: 'shut', mouth: 'grit', blush: true, s: [-13, -5 + sin(t * 30) * 0.5], b: [13, -5 - sin(t * 30) * 0.5], h: [sin(t * 34) * 0.6, 1], ears: [0.5, 0.5] }),
  peer: () => ({ sit: 1, eyes: 'cross', s: [-13, 3], b: [13, 3], ears: [0.4, 0.4], h: [0, -2] }),
  pull: (t, k) => ({ sit: 1, eyes: 'happy', mouth: 'smile', b: [11, -16 + 9 * ease(k * 3)], s: [-9, 6] }),

  // ---- the war with the scarecrow
  salute: () => ({ v: 's', s: [9, 5], b: [9, -12], eyes: 'half', tall: 2 }),
  enguard: (t) => ({ v: 's', lean: 2, s: [9, 4], b: [12, 2 + sin(t * 5)], f: [[-4, 0], [5, 0]], eyes: 'cross', y: abs(sin(t * 5)), ears: [0.3, 0.3] }),
  charge: (t) => ({ ...walk('s')(t * 1.9), lean: 5, b: [11, -9], s: [8, 4], eyes: 'cross', mouth: 'open', ears: [0.9, 0.9] }),
  slash: (t) => { const u = (t * 2.6) % 1, a = u < 0.4 ? -1.6 + u * 6 : 0.8 - (u - 0.4) * 4; return { v: 's', lean: 3, b: [6 + cos(a) * 9, sin(a) * 12], s: [8, 4], eyes: 'cross', mouth: 'grit', f: [[-4, 0], [5, 0]] }; },
  spin: (t) => ({ v: 'f', r: t * 13, eyes: 'dizzy', mouth: 'open', s: [-14, -4], b: [14, -4], f: [[-3, -2], [3, 1]], ears: [0.8, 0.8], y: 10 }),
  flat: (t) => ({ v: 'f', r: PI / 2, y: 3, eyes: 'dizzy', mouth: 'tongue', s: [-13, -1], b: [13, 1 + sin(t * 3)], ears: [0.7, 0.4], f: [[-2, 0], [2, 0]] }),
  bow: (t, k) => ({ v: 's', lean: 8 * sin(min(1, k * 1.4) * PI), h: [5 * sin(min(1, k * 1.4) * PI), 6 * sin(min(1, k * 1.4) * PI)], b: [-4, 8], s: [8, 6], eyes: 'shut' }),

  // ---- dancing with a broom
  waltz: (t) => { const n = step(t, 8, 3.4); const v = (['f', 's', 'b', 's'] as const)[floor(n / 2)]; return { v, y: n % 2 ? 1.6 : 0, eyes: 'shut', mouth: v === 's' ? 'none' : 'smile', blush: true, hr: v === 's' ? 0 : 0.1 * sin(t * 5), s: v === 's' ? [10, 3] : [-4, 2], b: v === 's' ? [9, -2] : [10, -3], f: n % 2 ? [[-1, -2], [1, 0]] : [[-1, 0], [1, -2]] }; },
  dip: () => ({ v: 's', lean: 6, h: [4, 3], s: [12, 4], b: [11, 8], f: [[-6, 0], [6, 0]], eyes: 'shut', blush: true }),
  dipwide: () => ({ v: 's', lean: 6, h: [3, 1], s: [12, 4], b: [11, 8], f: [[-6, 0], [6, 0]], eyes: 'wide', blush: true, ears: [-0.3, -0.3] }),

  // ---- fishing
  fish: (t) => ({ v: 's', sit: 1, s: [10, 4], b: [8, 6 + 0.4 * sin(t * 1.6)], eyes: t % 4 > 3 ? 'shut' : 'half', tall: step(t, 2, 1) ? 0 : 0.5 }),
  yank: (t, k) => ({ v: 's', lean: -4 * ease(k * 3), s: [6, -6 - 5 * ease(k * 3)], b: [4, -8 - 5 * ease(k * 3)], eyes: 'wide', mouth: 'open', f: [[-3, 0], [5, 0]] }),
  hold: (t) => ({ eyes: 'open', b: [11, -9 + 0.6 * sin(t * 3)], s: [-9, 7], h: [0, 0], ears: [0.1, 0.3] }),
  boots: (t) => ({ eyes: 'happy', mouth: 'smile', s: [-9, 5], b: [9, 5], f: [[-1, step(t, 2, 4) ? -3 : 0], [1, step(t, 2, 4) ? 0 : -3]] }),
  give: (t, k) => ({ v: 's', b: [14 * ease(k * 2), 2], s: [13 * ease(k * 2), 4], eyes: 'half', mouth: 'sad', ears: [0.6, 0.6], lean: 3 }),

  // ---- the bees
  reach: (t) => ({ v: 's', lean: 5, tall: 1, b: [17, -3 + sin(t * 9) * 0.8], s: [6, 7], eyes: 'side', f: [[-3, 0], [3, 0]] }),
  lick: (t) => ({ eyes: 'happy', mouth: 'tongue', blush: true, b: [5, -4 + step(t, 2, 4)], s: [-9, 7], hr: 0.12 }),
  panic: (t) => ({ ...walk('s')(t * 2.4), lean: 6, s: [6 + 3 * sin(t * 22), -13], b: [2 - 3 * sin(t * 22), -14], eyes: 'wide', mouth: 'open', ears: [1, 1] }),
  dive: (t, k) => ({ v: 's', r: 0.3 + 1.9 * k, s: [10, -9], b: [9, -8], tall: 3, eyes: 'shut', ears: [1, 1], f: [[-3, 0], [-1, 0]] }),
  float: (t) => ({ y: 0.6 * sin(t * 2), eyes: step(t, 2, 0.6) ? 'side' : 'half', s: [-6, 9], b: [6, 9], ears: [0.15, 0.15] }),

  // ---- Gerald
  read: (t) => ({ v: 's', sit: 1, s: [9, 1], b: [8, 3], eyes: 'half', mouth: step(t, 3, 5) ? 'none' : 'oh', h: [1, 0.5 * sin(t * 1.5)] }),
  rock: (t) => ({ v: 's', s: [13, 7 + sin(t * 3)], b: [11, 9 + sin(t * 3)], lean: 4 + sin(t * 3), eyes: 'shut', mouth: 'none' }),
  tiptoe: (t) => ({ ...walk('s')(t * 0.45), tall: 2, y: 1 + abs(sin(t * 4)), s: [9, 1], b: [7, 0], eyes: 'side', ears: [-0.2, -0.2] }),
  freeze: () => ({ v: 's', tall: 2, y: 2, f: [[-3, -4], [3, 0]], s: [9, -2], b: [7, -3], eyes: 'wide', ears: [-0.35, -0.35] }),

  // ---- a burial
  dig: (t) => ({ v: 's', lean: 8, tall: -2, h: [3, 4], s: [9 + 4 * sin(t * 18), 9], b: [9 - 4 * sin(t * 18), 10], eyes: 'cross', mouth: 'grit', f: [[-4, 0], [-1, 0]], ears: [0.7, 0.7] }),
  stuff: (t) => ({ v: 's', lean: 7, h: [2, 2], s: [10, 5 + 4 * abs(sin(t * 6))], b: [9, 6 + 4 * abs(sin(t * 6))], eyes: 'side' }),
  pat: (t) => ({ v: 's', lean: 8, h: [3, 3], s: [10, 9 - 3 * abs(sin(t * 8))], b: [9, 9 - 3 * abs(cos(t * 8))], eyes: 'half' }),
  stomp: (t, k) => ({ eyes: 'cross', mouth: 'grit', y: abs(sin(k * PI * 2)) * 9, f: k < 0.5 ? [[0, -4], [0, 0]] : [[0, 0], [0, -4]], s: [-12, 1], b: [12, 1], ears: [0.6, 0.6] }),
  // ---- company
  cower: (t) => ({ v: 's', lean: -3, tall: -3, eyes: 'wide', ears: [1, 1], s: [9, -4 + sin(t * 30) * 0.6], b: [8, -6 - sin(t * 30) * 0.6], mouth: 'grit' }),
  sign: (t) => ({ v: 's', lean: 5, s: [9, 4], b: [12 + sin(t * 14) * 1.4, 3 + cos(t * 14) * 0.8], eyes: 'half', h: [2, 2] }),
  sup: (t) => ({ sit: 1, eyes: step(t, 6, 2) > 3 ? 'happy' : 'half', s: [-5, 4], b: [step(t, 2, 1.6) ? 5 : 8, step(t, 2, 1.6) ? -5 : 3], ears: [0.15, 0.15] }),
  cards: (t) => ({ v: 's', sit: 1, s: [9, 1], b: [9, 0], eyes: t % 3 > 2 ? 'side' : 'half', h: [0, 0.4 * sin(t * 1.6)] }),
  nap: (t) => ({ v: 'f', r: 1.35, y: 1, eyes: 'shut', mouth: step(t, 4, 1) === 2 ? 'oh' : 'none', s: [-7, 3], b: [9, 1], ears: [0.35, 0.1], tall: step(t, 2, 0.9) }),
  drag: (t) => ({ v: 's', lean: -5, tall: 1, s: [13, 0], b: [14, 2], f: [[5, 0], [8, 0]], eyes: 'wide', mouth: 'grit', ears: [0.9, 0.9], y: step(t, 2, 9) ? 0.6 : 0 }),
  sprint: (t) => ({ ...walk('s')(t * 1.7), lean: 4, eyes: 'cross', mouth: 'smile', ears: [0.9, 0.9] }),
  nest: (t) => ({ sit: 1, eyes: t % 5 > 3.4 ? 'side' : 'half', blush: true, s: [-9, 8], b: [9, 8], ears: [0.35, 0.35], tall: step(t, 2, 0.8) ? 0 : 0.6 }),
  hush: () => ({ sit: 1, eyes: 'wide', s: [-8, 7], b: [2, -4], ears: [0.2, 0.2] }),
  bounced: (t) => ({ sit: 1, y: abs(sin(t * 5)) * 3, eyes: 'side', s: [-8, 6], b: [8, 6], mouth: 'smile', ears: [0.2, 0.2] }),
};
export const POSE_NAMES = [...Object.keys(POSES), 'go', 'run'];
