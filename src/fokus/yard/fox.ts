import { C, Px, tone } from './px';

// Foküs, forty pixels tall. Same fox as the one indoors: long ears, a tuft, tired
// lids, black paws, a metal left arm and no tail. A pose is a handful of
// numbers; every movement in the garden is a small function of time.

const W = C('#fbf9ff'), W2 = C('#e4deee'), W3 = C('#c3b9d2'), INNER = C('#cfb4c2'), K = C('#2a2430'), K2 = C('#4b4254'), PAD = C('#8a7a90');
export const EDGE = C('#4a3a5a');
const IRIS = C('#a4552c'), STEEL = C('#b9bfca'), STEEL2 = C('#7c8292'), RED = C('#c23a44'), LED = C('#5be6d6'), TONGUE = C('#e58a94'), MOUTH = C('#5a1f2b'), BLUSH = C('#f2b3bd');

export type Eyes = 'half' | 'open' | 'shut' | 'wide' | 'cross' | 'happy' | 'side' | 'dizzy' | 'up' | 'wet';
export type Mouth = 'none' | 'smile' | 'oh' | 'open' | 'grit' | 'sad' | 'tongue';
export interface FoxPose {
  /** front, side (he looks right) or back */
  v?: 'f' | 's' | 'b';
  /** pixels off the ground */
  y?: number;
  /** the whole fox turned, in radians */
  r?: number;
  /** 0 stands, 1 sits */
  sit?: number;
  /** taller or flatter body, pixels */
  tall?: number;
  /** head: moved and tilted */
  h?: [number, number];
  hr?: number;
  /** each ear: 0 up, 1 flat out to the side, -0.4 pricked inward */
  ears?: [number, number];
  eyes?: Eyes;
  mouth?: Mouth;
  blush?: boolean;
  /** paws, measured from the middle of his chest: soft, metal */
  s?: [number, number];
  b?: [number, number];
  /** feet: moved from where they belong */
  f?: [[number, number], [number, number]];
  /** body leans forward by this many pixels (side view) */
  lean?: number;
  /** things in his paws or on him, by name; drawn by the kit */
  hold?: { n: string; at: 's' | 'b' | 'head' | 'back' | 'mouth' | 'lap' | 'feet'; r?: number; x?: number; y?: number; under?: boolean }[];
  /** moved after turning, and cut off at the ground */
  mv?: [number, number];
  cut?: boolean;
  /** no legs to see: he is behind or in something */
  legless?: boolean;
}

const FRONT = [
  '..........WW.W.........',
  '.......W.WWWW..........',
  '.....WWWWWWWWWWWW......',
  '...WWWWWWWWWWWWWWWW....',
  '..WWWWWWWWWWWWWWWWWWW..',
  '..WWWWWWWWWWWWWWWWWWW..',
  '..WWWWWWWWWWWWWWWWWWW..',
  '.WWWWWWWWWWWWWWWWWWWWw.',
  '.WWWWWWWWWWWWWWWWWWWWw.',
  'WWWWWWWWWWWWWWWWWWWWWww',
  'WWWWWWWWWWWWWWWWWWWWWwx',
  '.wWWWWWWWWWWWWWWWWWWwx.',
  '..xwwWWWWWWWWWWWWWwwx..',
  '....xwwWWWWWWWWwwwx....',
  '.......xxwwwwwxx.......',
];
const SIDE = [
  '........W.WW............',
  '......W.WWWW............',
  '.....WWWWWWWWWW.........',
  '...WWWWWWWWWWWWWW.......',
  '..WWWWWWWWWWWWWWWW......',
  '..WWWWWWWWWWWWWWWWW.....',
  '.WWWWWWWWWWWWWWWWWWW....',
  '.WWWWWWWWWWWWWWWWWWWWW..',
  'WWWWWWWWWWWWWWWWWWWWWWKK',
  'WWWWWWWWWWWWWWWWWWWWWWKK',
  'wWWWWWWWWWWWWWWWWWWWww..',
  '.wwWWWWWWWWWWWWWWwwx....',
  '..xwwWWWWWWWWWwwx.......',
  '....xwwwwwwwwx..........',
  '......xxxx..............',
];
const BACK = FRONT.map((r) => r.replace(/x/g, 'w'));
const KEY = { W, w: W2, x: W3, K };

/** one ear, from its root on the head */
function ear(p: Px, x: number, y: number, side: -1 | 1, droop: number, back: boolean) {
  const a = -Math.PI / 2 + side * (0.2 + droop * 1.25);
  const L = 14 - Math.max(0, droop) * 1.5;
  const tx = x + Math.cos(a) * L, ty = y + Math.sin(a) * L;
  const nx = Math.cos(a + Math.PI / 2), ny = Math.sin(a + Math.PI / 2);
  p.poly([[x - nx * 3.6, y - ny * 3.6], [tx, ty], [x + nx * 3.6, y + ny * 3.6]], side < 0 ? W : W2);
  if (!back) p.poly([[x - nx * 1.7, y - ny * 1.7], [x + Math.cos(a) * L * 0.72, y + Math.sin(a) * L * 0.72], [x + nx * 1.7, y + ny * 1.7]], INNER);
}

function eye(p: Px, x: number, y: number, e: Eyes, s: -1 | 1) {
  // a box four wide and four high
  const b = (i: number, j: number, c: number) => p.dot(x + i, y + j, c);
  const row = (j: number, c: number, a = 0, z = 3) => { for (let i = a; i <= z; i++) b(i, j, c); };
  if (e === 'shut') { row(2, K); b(s < 0 ? -1 : 4, 1, K); return; }
  if (e === 'happy') { b(0, 2, K); b(1, 1, K); b(2, 1, K); b(3, 2, K); return; }
  if (e === 'dizzy') { b(0, 0, K); b(3, 0, K); b(1, 1, K); b(2, 1, K); b(1, 2, K); b(2, 2, K); b(0, 3, K); b(3, 3, K); return; }
  if (e === 'wide') { row(-1, K); for (let j = 0; j < 4; j++) { row(j, W); b(-1, j, K); b(4, j, K); } row(4, K); p.box(x + 1, y + 1, 2, 2, K); b(1, 1, IRIS); return; }
  row(0, W3); row(1, e === 'open' || e === 'up' ? K : W3); row(2, K); row(3, IRIS, 1, 2); b(0, 3, K); b(3, 3, K);
  if (e === 'half') { row(1, K2); row(2, IRIS); b(1, 2, K); b(2, 2, K); b(s < 0 ? 1 : 2, 2, K); b(0, 2, K); b(3, 2, K); b(1, 3, IRIS); b(2, 3, IRIS); b(1, 2, W); }
  if (e === 'open' || e === 'wet') { row(0, K); row(1, K); row(2, K); b(1, 1, W); b(2, 2, IRIS); b(1, 2, IRIS); row(3, IRIS, 1, 2); if (e === 'wet') { row(4, LED, 1, 2); } }
  if (e === 'up') { b(1, 0, IRIS); b(2, 0, IRIS); b(1, 1, W); row(3, W3); row(2, K); }
  if (e === 'side') { row(1, K2); row(2, W); b(2, 2, IRIS); b(3, 2, K); row(3, W, 0, 1); b(2, 3, K); b(3, 3, K); }
  if (e === 'cross') { row(0, W); row(1, K); row(2, IRIS); b(1, 2, K); b(2, 2, K); row(3, K2); for (let i = -1; i < 5; i++) b(i, s < 0 ? Math.round(i * 0.55) - 1 : Math.round((3 - i) * 0.55) - 1, K); }
}

function mouth(p: Px, x: number, y: number, m: Mouth) {
  switch (m) {
    case 'none': p.dot(x - 1, y + 1, K2); p.dot(x + 1, y + 1, K2); p.dot(x, y, K2); break;
    case 'smile': p.dot(x, y, K2); p.dot(x - 1, y + 1, K2); p.dot(x + 1, y + 1, K2); p.dot(x - 2, y + 1, K2); p.dot(x + 2, y + 1, K2); p.dot(x - 3, y, K2); p.dot(x + 3, y, K2); break;
    case 'oh': p.box(x - 1, y + 1, 3, 2, MOUTH); break;
    case 'open': p.box(x - 2, y + 1, 5, 2, MOUTH); p.box(x - 1, y + 3, 3, 1, TONGUE); break;
    case 'grit': p.box(x - 3, y + 1, 7, 2, K); for (let i = 0; i < 4; i++) p.box(x - 2 + i * 2 - (i > 2 ? 1 : 0), y + 1, 1, 2, W); break;
    case 'sad': p.dot(x - 2, y + 2, K2); p.dot(x - 1, y + 1, K2); p.dot(x, y + 1, K2); p.dot(x + 1, y + 1, K2); p.dot(x + 2, y + 2, K2); break;
    case 'tongue': p.box(x - 1, y + 1, 3, 1, MOUTH); p.box(x, y + 2, 2, 2, TONGUE); break;
  }
}

function head(q: FoxPose): Px {
  const p = new Px(44, 40).at(22, 34);
  const v = q.v ?? 'f', ears = q.ears ?? [0, 0], X = 10, Y = 18;
  if (v === 's') {
    ear(p, X + 7, Y + 4, -1, ears[0] * 0.8 + 0.1, false);
    p.text(SIDE, KEY, X - 1, Y);
    ear(p, X + 12, Y + 5, -1, ears[1] * 0.8 - 0.35, false);
    p.text(SIDE.slice(4, 7), KEY, X - 1, Y + 4);
    eye(p, X + 12, Y + 6, q.eyes ?? 'half', 1);
    if (q.blush) p.box(X + 10, Y + 11, 4, 1, BLUSH);
    mouth(p, X + 18, Y + 10, q.mouth === 'smile' ? 'none' : q.mouth ?? 'none');
    p.outline(EDGE);
    p.line(X + 17, Y + 9, X + 13, Y + 10, W3);
  } else {
    ear(p, X + 5, Y + 5, -1, ears[0], v === 'b');
    ear(p, X + 17, Y + 5, 1, ears[1], v === 'b');
    p.text(v === 'b' ? BACK : FRONT, KEY, X, Y);
    if (v === 'f') {
      const e = q.eyes ?? 'half';
      eye(p, X + 4, Y + 6, e, -1);
      eye(p, X + 14, Y + 6, e, 1);
      if (q.blush) { p.box(X + 2, Y + 11, 3, 1, BLUSH); p.box(X + 17, Y + 11, 3, 1, BLUSH); }
      p.box(X + 10, Y + 9, 3, 1, K); p.dot(X + 11, Y + 10, K);
      mouth(p, X + 11, Y + 11, q.mouth ?? 'none');
    }
    p.outline(EDGE);
    if (v === 'f') { p.line(X - 2, Y + 11, X + 1, Y + 11, W3); p.line(X + 21, Y + 11, X + 24, Y + 11, W3); }
  }
  return p;
}

function softArm(p: Px, x: number, y: number, hx: number, hy: number) {
  p.line(x, y, hx, hy, EDGE, 5.6); p.oval(hx, hy, 3.4, 3.4, EDGE);
  p.line(x, y, hx, hy, W, 3.6); p.line(x, y + 1, hx, hy + 1, W2, 1.4);
  p.oval(hx, hy, 2.4, 2.4, K); p.dot(hx - 1, hy - 1, K2);
}
function metalArm(p: Px, x: number, y: number, hx: number, hy: number) {
  const L = Math.hypot(hx - x, hy - y) || 1, u = (hx - x) / L, w = (hy - y) / L;
  const at = (k: number): [number, number] => [x + u * L * k, y + w * L * k];
  p.line(x, y, hx, hy, EDGE, 5); p.oval(hx, hy, 3.6, 3.6, EDGE); p.oval(x, y, 3.2, 3.2, EDGE);
  p.line(x, y, hx, hy, STEEL2, 3); p.line(x - w, y + u, hx - w, hy + u, RED);
  p.oval(x, y, 2.3, 2.3, W); p.dot(x - 1, y, RED); p.dot(x + 1, y + 1, RED);
  p.line(...at(0.52), ...at(0.82), EDGE, 5.4); p.line(...at(0.52), ...at(0.82), STEEL, 3.8); p.line(...at(0.6), ...at(0.64), LED, 3); p.line(...at(0.74), ...at(0.78), W, 2.6);
  p.oval(hx, hy, 2.6, 2.6, K); p.dot(hx + Math.round(u * 3), hy + Math.round(w * 3), K); p.dot(hx - 1, hy - 1, STEEL2);
}

export type Draw = (n: string, r: number, t: number) => Px | null;
const NONE: Draw = () => null;

/** Paint him. Feet stand on (ox, oy) of the picture. */
export function paintFox(q: FoxPose, kit: Draw = NONE, t = 0): Px {
  const p = new Px(104, 96).at(52, 78);
  const v = q.v ?? 'f', sit = q.sit ?? 0, tall = q.tall ?? 0, lean = q.lean ?? 0;
  const ground = 78 - (q.y ?? 0);
  const cx = 52;
  const hips = ground - 7 + sit * 3.5;
  const chest: [number, number] = [cx + lean, hips - 8 - tall];
  const f = q.f ?? [[0, 0], [0, 0]];
  const item = (slot: string, under: boolean, x: number, y: number) => {
    for (const h of q.hold ?? []) if (h.at === slot && !!h.under === under) {
      const s = kit(h.n, h.r ?? 0, t);
      if (s) p.blit(s, x + (h.x ?? 0), y + (h.y ?? 0), { rot: h.r });
    }
  };
  const S: [number, number] = [chest[0] + (q.s?.[0] ?? (v === 's' ? 3 : -9)), chest[1] + (q.s?.[1] ?? 9)];
  const B: [number, number] = [chest[0] + (q.b?.[0] ?? (v === 's' ? -2 : 9)), chest[1] + (q.b?.[1] ?? 9)];
  if (v === 'b') { const a = S[0]; S[0] = 2 * chest[0] - a; B[0] = 2 * chest[0] - B[0]; }
  const back = v === 's';
  item('back', true, chest[0], chest[1]);
  if (back) { item('s', true, ...S); softArm(p, chest[0] + 1, chest[1] - 1, S[0] + 2, S[1] - 1); item('s', false, S[0] + 2, S[1] - 1); }
  // feet
  if (!q.legless) {
    const foot = (x: number, y: number, side: number) => {
      if (sit > 0.5 && v === 'f') { p.oval(x + side * 3.5, y - 2.5, 4.4, 4.6, EDGE); p.oval(x + side * 3.5, y - 2.5, 3.3, 3.5, K); p.oval(x + side * 3.5, y - 1.8, 1.4, 1.2, PAD); p.dot(x + side * 3.5 - 2, y - 4, PAD); p.dot(x + side * 3.5, y - 5, PAD); p.dot(x + side * 3.5 + 2, y - 4, PAD); }
      else if (v === 's') { const s = sit > 0.5 ? 6 : 0; p.line(x + s * 0.4, y - 5 + s * 0.3, x + s, y - 2, EDGE, 6); p.oval(x + s + 1.2, y - 2, 4.6, 2.9, EDGE); p.line(x + s * 0.4, y - 5 + s * 0.3, x + s, y - 2, side > 0 ? K : K2, 4); p.oval(x + s + 1.2, y - 2, 3.5, 1.9, side > 0 ? K : K2); }
      else { p.box(x - 3, y - 6, 7, 7, EDGE); p.box(x - 2, y - 6, 5, 6, K); p.box(x - 2, y - 1, 5, 1, K2); }
    };
    const w = v === 's' ? 2.5 : 4;
    foot(cx - w + f[0][0], ground + f[0][1], -1);
    item('feet', false, cx - w + f[0][0], ground + f[0][1]);
    foot(cx + w + f[1][0], ground + f[1][1], 1);
    item('feet', false, cx + w + f[1][0], ground + f[1][1]);
  }
  // body
  const bw = v === 's' ? 7 : 8, top = chest[1], bot = hips + 1;
  const n = Math.max(1, Math.round(bot - top));
  for (const [grow, col] of [[1.1, EDGE], [0, W]] as const)
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = chest[0] + (cx - chest[0]) * k, r = bw - 1.6 + 1.9 * Math.sin(k * 2.4) + grow;
      p.oval(x, top + i, r, 3 + grow, col);
    }
  for (let i = -1; i <= n + 3; i++) { const k = i / n; const x = chest[0] + (cx - chest[0]) * k; const r = bw - 1.6 + 1.9 * Math.sin(Math.min(1, Math.max(0, k)) * 2.4); for (let j = 0; j < 3; j++) { const c = p.get(Math.round(x + r - j), top + i); if (c === W) p.dot(x + r - j, top + i, W2); } }
  for (let x = -5; x <= 5; x++) if (p.get(Math.round(cx + x), Math.round(bot + 2)) === W) p.dot(cx + x, bot + 2, W3);
  if (v === 'b' || v === 's') {
    // where the tail was: a patch and some angry stitches
    const tx = v === 'b' ? cx : cx - bw - 0.5, ty = bot - 3;
    p.oval(tx, ty, 2.6, 2.2, W3); p.line(tx - 2, ty, tx + 2, ty, RED); p.dot(tx - 1, ty - 1, RED); p.dot(tx + 1, ty + 1, RED);
    item('back', false, tx, ty);
  }
  item('lap', false, chest[0], bot);
  // arms and head
  const hx = chest[0] + (v === 's' ? 1 : 0) + (q.h?.[0] ?? 0), hy = chest[1] + 1 + (q.h?.[1] ?? 0);
  const H = head(q);
  const behind = v === 'b';
  const arms = () => {
    if (v !== 's') { item('s', true, ...S); softArm(p, chest[0] + (v === 'b' ? 6 : -6), chest[1] + 1, ...S); item('s', false, ...S); }
    item('b', true, ...B);
    metalArm(p, chest[0] + (v === 's' ? -1 : v === 'b' ? -7 : 7), chest[1] + 1, ...B);
    item('b', false, ...B);
  };
  const high = Math.min(S[1], B[1]) < chest[1] - 6;
  if (behind) arms();
  if (!high && !behind) arms();
  p.blit(H, hx, hy, { rot: q.hr });
  item('head', false, hx + Math.sin(q.hr ?? 0) * 13, hy - Math.cos(q.hr ?? 0) * 13);
  item('mouth', false, hx + (v === 's' ? 9 : 0), hy - 3);
  if (high && !behind) arms();
  if (!q.r) return p;
  const o = new Px(150, 150).at(75, 100);
  o.blit(p, 75 + (q.mv?.[0] ?? 0), 100 + (q.mv?.[1] ?? 0), { rot: q.r });
  if (q.cut) o.d.fill(0, 100 * 150);
  return o;
}
export const shadeOf = tone;
