import { C, Px, blend, noise, rnd, tone } from './px';

// His back garden: a crooked cottage with ears, four beds of vegetables, a
// pond, a hammock and one scarecrow with an attitude. Drawn by the code below,
// nothing is loaded. Every season has its own colours.

export const MAP = { w: 368, h: 420 };
/** and everything round it: an orchard, a field, a brook with a bridge, the wood */
export const WORLD = { x0: -170, y0: -90, x1: 540, y1: 600 };
export const BRIDGE = { x: 172, y: 496 };
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const seasonOf = (month: number): Season => (month <= 2 || month === 12 ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn');

/** Somewhere to be. The garden is the first of them. */
export interface Place {
  id: string;
  box: { x0: number; y0: number; x1: number; y1: number };
  ground(season: Season): Px;
  layout(season: Season, fest?: 'eve' | 'day'): Thing[];
  wet(x: number, y: number): boolean;
  door: { x: number; y: number };
  /** where light plays on the water: middle and size */
  shine: [number, number, number, number][];
  /** what is in the air when there is no weather */
  air?: string;
}

const P = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, C(v)])) as Record<string, number>;
const LAND: Record<Season, Record<string, number>> = {
  spring: P({ g: '#83bd5c', g2: '#74b055', g3: '#98cd69', g4: '#5f9c4e', path: '#d8b27c', path2: '#c69a68', path3: '#e8c993', soil: '#8a5a44', soil2: '#6f4538', soil3: '#a06c50', leaf: '#6fb45a', leaf2: '#4a8a4e', leaf3: '#a3d673', edge: '#2f5a43', fir: '#3f7d5c', fir2: '#2c5f4c', fir3: '#5f9f6b', water: '#5fb0cc', water2: '#4a96ba', water3: '#a5e0e6', deep: '#3a7ea6' }),
  summer: P({ g: '#8fbd4c', g2: '#80ae45', g3: '#a8cf5b', g4: '#6a983f', path: '#dcb478', path2: '#c99a62', path3: '#edcd92', soil: '#8c5940', soil2: '#714435', soil3: '#a36d4d', leaf: '#5da34c', leaf2: '#3d7a45', leaf3: '#8fc85c', edge: '#274f3d', fir: '#3a7853', fir2: '#285945', fir3: '#5a9a5f', water: '#56a9cf', water2: '#418fbd', water3: '#9fdff0', deep: '#3376a4' }),
  autumn: P({ g: '#c1a44e', g2: '#b09446', g3: '#d3b961', g4: '#94803f', path: '#cfa06c', path2: '#b98957', path3: '#e0b985', soil: '#7d5040', soil2: '#643d34', soil3: '#94624b', leaf: '#dd8238', leaf2: '#b0532f', leaf3: '#f2b14c', edge: '#5c2b31', fir: '#4c7556', fir2: '#355747', fir3: '#6d9460', water: '#5a98ad', water2: '#467f9b', water3: '#a3d1d2', deep: '#376a89' }),
  winter: P({ g: '#e9eff8', g2: '#dbe4f2', g3: '#f8fbff', g4: '#c3d0e6', path: '#d6d3dd', path2: '#bfbccd', path3: '#e8e6ee', soil: '#a08d90', soil2: '#7f6a74', soil3: '#d9dbe8', leaf: '#dfe8f5', leaf2: '#a9bbd6', leaf3: '#ffffff', edge: '#5a5a80', fir: '#4d8478', fir2: '#365f63', fir3: '#e8f1fb', water: '#a9d3e6', water2: '#8fbfd9', water3: '#e4f6fb', deep: '#6fa3c4' }),
};
const WOOD = P({ a: '#a8744a', b: '#855637', c: '#c9945f', e: '#4b2d2c', d: '#6a4330' });
const STONE = P({ a: '#a9a3b0', b: '#857e92', c: '#c8c3cc', e: '#473f58' });
const ROOF = P({ a: '#b5505a', b: '#8d3a4c', c: '#d4736c', e: '#4a2036' });
const CREAM = P({ a: '#f0dcb8', b: '#d9bd95', c: '#fbeed2', e: '#6d4a3f' });
const LIT = C('#ffd98a'), GLASS = C('#7fb6cf'), RED = C('#c23a44'), GOLD = C('#e6b84c'), INK = C('#3a2b40'), WHITE = C('#fdfaff'), PINK = C('#ee9fb0'), BLUE = C('#7f9fdc'), LILA = C('#b79be0');

export const POND = { x: 262, y: 322, rx: 62, ry: 38 };
export const BEDS = [ { x: 40, y: 188, w: 64, h: 28 }, { x: 40, y: 232, w: 64, h: 28 }, { x: 118, y: 188, w: 64, h: 28 }, { x: 118, y: 232, w: 64, h: 28 } ];
export const DOOR = { x: 86, y: 132 };
const pondAt = (x: number, y: number) => { const a = Math.atan2((y - POND.y) / POND.ry, (x - POND.x) / POND.rx); return Math.hypot((x - POND.x) / POND.rx, (y - POND.y) / POND.ry) / (1 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)); };
/** how far a point is from the trodden path; below 0 is on it */
const WAYS: [number, number, number, number, number][] = [[86, 128, 86, 168, 9], [86, 168, 112, 176, 9], [112, 172, 111, 276, 7], [112, 176, 214, 172, 8], [111, 276, 130, 318, 9], [130, 318, 196, 326, 7], [214, 172, 246, 150, 7], [130, 318, 166, 410, 7], [166, 410, 172, 470, 7], [172, 470, 172, 526, 8], [172, 526, 236, 600, 8], [111, 276, 30, 286, 6], [30, 286, -60, 292, 6], [-60, 292, -170, 276, 6]];
const way = (x: number, y: number) => {
  let d = 99;
  for (const [ax, ay, bx, by, r] of WAYS) { const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1))); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u) - r); }
  return d + (noise(x, y, 7, 3) - 0.5) * 7;
};
/** how far from the middle of the brook, 1 is the bank */
const brookAt = (x: number, y: number) => (y < 440 ? 9 : Math.abs(y - (496 + 13 * Math.sin((x - BRIDGE.x) / 62) + 5 * Math.sin((x - BRIDGE.x) / 23))) / (14 + 2.4 * Math.sin(x / 37)));
export const wet = (x: number, y: number) => pondAt(x, y) < 1 || (brookAt(x, y) < 1 && Math.abs(x - BRIDGE.x) > 15);
/** ploughed land east of the hedge */
export const FIELD = { x: 404, y: 150, w: 96, h: 150 };

export function ground(season: Season): Px {
  const c = LAND[season], W = WORLD.x1 - WORLD.x0, H = WORLD.y1 - WORLD.y0, all = new Px(W, H).at(-WORLD.x0, -WORLD.y0);
  // drawn in the garden's own numbers, kept in the world's
  const p = { dot: (x: number, y: number, v: number) => all.dot(x + all.ox, y + all.oy, v), box: (x: number, y: number, w: number, h: number, v: number) => all.box(x + all.ox, y + all.oy, w, h, v), oval: (x: number, y: number, a: number, b: number, v: number) => all.oval(x + all.ox, y + all.oy, a, b, v) };
  const snow = season === 'winter';
  for (let y = WORLD.y0; y < WORLD.y1; y++)
    for (let x = WORLD.x0; x < WORLD.x1; x++) {
      const n = noise(x, y, 26, 1) * 0.65 + noise(x, y, 9, 2) * 0.35;
      let v = n > 0.62 ? c.g3 : n < 0.36 ? c.g2 : c.g;
      if ((n > 0.59 && n <= 0.62 && (x + y) % 2) || (n < 0.39 && n >= 0.36 && (x + y) % 2)) v = n > 0.5 ? c.g3 : c.g2;
      const far = x > MAP.w || y < 100 || (x < 0 && (y < 250 || y > 320));
      const w = far ? 99 : way(x, y);
      if (w < 0) { v = noise(x, y, 5, 9) > 0.7 ? c.path3 : noise(x, y, 6, 8) < 0.27 ? c.path2 : c.path; if (w > -1.4) v = c.path2; }
      else if (w < 1.2) v = c.g4;
      const b = brookAt(x, y);
      if (b < 1.4) { v = b < 0.42 ? c.water2 : b < 1 ? c.water : b < 1.14 ? tone(c.path2, 0.75) : snow ? c.g4 : c.path2; if (b < 1 && noise(x * 0.5, y * 2, 5, 12) > 0.76) v = c.water3; }
      if (x >= FIELD.x && x < FIELD.x + FIELD.w && y >= FIELD.y && y < FIELD.y + FIELD.h) { const k = (y - FIELD.y) % 15, m = noise(x, y, 3, 4); v = k < 3 ? c.soil2 : k < 5 ? c.soil3 : m > 0.66 ? c.soil3 : m < 0.2 ? c.soil2 : c.soil; }
      if (x < 150 || x > MAP.w || y < 250 || y > 390) { p.dot(x, y, v); continue; }
      const q = pondAt(x, y);
      if (q < 1.13) v = snow ? c.g4 : c.path;
      if (q < 1.08) v = c.path2;
      if (q < 1.02) v = tone(c.path2, 0.75);
      if (q < 1) v = q < 0.62 ? c.deep : q < 0.8 ? c.water2 : c.water;
      if (q >= 0.62 && q < 0.66 && (x + y) % 2) v = c.deep;
      p.dot(x, y, v);
    }
  // blades, daisies and pebbles where nobody walks
  for (let i = 0; i < 2700; i++) {
    const x = i < 900 ? Math.floor(rnd(i, 1) * MAP.w) : Math.floor(WORLD.x0 + rnd(i, 1) * W), y = i < 900 ? Math.floor(rnd(i, 2) * MAP.h) : Math.floor(WORLD.y0 + rnd(i, 2) * H);
    if (i >= 900 && x >= 0 && x < MAP.w && y >= 0 && y < MAP.h) continue;
    if (way(x, y) < 4 || brookAt(x, y) < 1.6 || (x > FIELD.x - 6 && x < FIELD.x + FIELD.w + 6 && y > FIELD.y - 6 && y < FIELD.y + FIELD.h + 6) || pondAt(x, y) < 1.2 || BEDS.some((b) => x > b.x - 6 && x < b.x + b.w + 6 && y > b.y - 6 && y < b.y + b.h + 6)) continue;
    const k = rnd(i, 3);
    if (k < 0.7) { p.dot(x, y, c.g4); p.dot(x + 1, y - 1, c.g4); p.dot(x - 1, y - 1, c.g4); if (k < 0.3) { p.dot(x, y - 1, c.g4); p.dot(x + 1, y - 2, c.g3); } }
    else if (k < 0.86 && !snow) { const f = season === 'autumn' ? [c.leaf, c.leaf2, c.leaf3][i % 3] : [WHITE, PINK, GOLD, LILA][i % 4]; if (season === 'autumn') { p.dot(x, y, f); p.dot(x + 1, y, f); p.dot(x + 1, y + 1, tone(f, 0.8)); } else { p.dot(x, y - 1, f); p.dot(x - 1, y, f); p.dot(x + 1, y, f); p.dot(x, y + 1, f); p.dot(x, y, GOLD); p.dot(x, y + 2, c.g4); } }
    else if (k > 0.96) { p.oval(x, y, 2, 1.2, STONE.b); p.dot(x - 1, y - 1, STONE.c); p.dot(x, y - 1, STONE.c); }
  }
  // vegetable beds: ridges of earth with a wooden edge
  for (const b of BEDS) {
    p.box(b.x - 3, b.y - 3, b.w + 6, b.h + 7, c.g4);
    p.box(b.x - 2, b.y - 2, b.w + 4, b.h + 4, c.soil2);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const r = (y % 14); const n = noise(b.x + x, b.y + y, 3, 4); p.dot(b.x + x, b.y + y, r < 3 ? c.soil2 : r < 5 ? c.soil3 : n > 0.66 ? c.soil3 : n < 0.2 ? c.soil2 : c.soil); }
  }
  // the light off the water
  for (let i = 0; i < 26; i++) { const x = POND.x - 50 + rnd(i, 61) * 100, y = POND.y - 28 + rnd(i, 62) * 56; if (pondAt(x, y) < 0.88) { const l = 2 + Math.floor(rnd(i, 63) * 5); for (let k = 0; k < l; k++) p.dot(x + k, y, c.water3); } }
  return all;
}

// ------------------------------------------------------------------ things

const cache = new Map<string, Px>();
const keep = (k: string, f: () => Px) => { let p = cache.get(k); if (!p) cache.set(k, (p = f())); return p; };
export const forget = () => cache.clear();

function leafy(p: Px, blobs: [number, number, number][], a: number, dark: number, light: number, seed: number, snow = false) {
  for (const [x, y, r] of blobs) p.oval(x, y, r, r * 0.88, dark);
  for (const [x, y, r] of blobs) p.oval(x - r * 0.12, y - r * 0.16, r * 0.84, r * 0.72, a);
  for (const [x, y, r] of blobs) p.oval(x - r * 0.28, y - r * 0.36, r * 0.5, r * 0.38, light);
  // leaves break every edge between two colours
  const s = p.d.slice();
  for (let y = 1; y < p.h - 1; y++) for (let x = 1; x < p.w - 1; x++) {
    const v = s[y * p.w + x];
    if (!v) continue;
    const k = rnd(x * 7 + seed, y * 13);
    if (k < 0.2) { const dx = Math.floor(k * 15) - 1, dy = Math.floor(rnd(x, y + seed) * 3) - 1; const t = s[(y + dy) * p.w + x + dx]; if (t) p.dot(x, y, t); }
    else if (!snow && k > 0.93 && v === a) p.dot(x, y, light);
    else if (!snow && k > 0.9 && v === a) p.dot(x, y, dark);
  }
}

export type Thing = { n: string; x: number; y: number; sway?: number; low?: boolean };

export function thing(n: string, season: Season, frame = 0): Px {
  return keep(`${n}|${season}|${frame}`, () => make(n, season, frame));
}

function make(n: string, season: Season, f: number): Px {
  const c = LAND[season], snow = season === 'winter';
  const [kind, arg] = n.split(':');
  const cap = (p: Px, x: number, y: number, w: number) => { if (snow) { p.box(x, y, w, 2, WHITE); for (let i = 0; i < w; i += 3) p.dot(x + i, y + 2, c.g2); } };
  switch (kind) {
    case 'tree': {
      const p = new Px(64, 78).at(32, 74), v = Number(arg ?? 0);
      p.poly([[27, 74], [29, 48], [35, 48], [37, 74]], WOOD.b); p.poly([[29, 73], [30, 48], [32, 48], [32, 73]], WOOD.a); p.line(26, 74, 38, 74, WOOD.d); p.line(25, 75, 28, 72, WOOD.b, 2); p.line(39, 75, 36, 72, WOOD.b, 2);
      if (snow) {
        for (const [x, y] of [[14, 30], [22, 18], [34, 12], [44, 22], [51, 34], [9, 40], [56, 42]] as const) { p.line(32, 52, (32 + x) / 2, (52 + y) / 2 - 2, WOOD.b, 2.4); p.line((32 + x) / 2, (52 + y) / 2 - 2, x, y, WOOD.b); p.line((32 + x) / 2, (52 + y) / 2 - 4, x, y - 1, WHITE); p.line((32 + x) / 2, (50 + y) / 2, x + 5, y + 6, WOOD.b); }
        return p.outline(WOOD.e);
      }
      const s = f % 2 ? 0.7 : 0;
      const b: [number, number, number][] = v % 2 ? [[32 + s, 20, 17], [18 + s, 32, 14], [46 + s, 33, 14], [32, 38, 17], [24 + s, 18, 11]] : [[32 + s, 18, 15], [20 + s, 26, 13], [45 + s, 27, 13], [16, 38, 12], [48, 39, 12], [32, 40, 16]];
      const hue = season === 'spring' && v === 2 ? [PINK, C('#cf7090'), C('#fbd0d6'), C('#6e3454')] : season === 'autumn' && v === 1 ? [C('#e9b445'), C('#bd7c32'), C('#f8d873'), C('#6c3b2d')] : [c.leaf, c.leaf2, c.leaf3, c.edge];
      leafy(p, b, hue[0], hue[1], hue[2], v * 17 + 3);
      if (season === 'summer' && v === 1) for (let i = 0; i < 9; i++) { const x = 18 + rnd(i, 71) * 28, y = 14 + rnd(i, 72) * 30; p.oval(x, y, 1.6, 1.6, RED); p.dot(x - 1, y - 1, PINK); }
      return p.outline(hue[3]);
    }
    case 'apple': {
      const p = new Px(56, 62).at(28, 58);
      p.poly([[24, 58], [26, 38], [31, 38], [33, 58]], WOOD.b); p.poly([[26, 57], [27, 38], [29, 38], [29, 57]], WOOD.a);
      if (snow) { for (const [x, y] of [[12, 24], [20, 14], [30, 10], [40, 18], [46, 28]] as const) { p.line(28, 42, x, y, WOOD.b, 2); p.line(28, 40, x, y - 1, WHITE); } return p.outline(WOOD.e); }
      const s = f % 2 ? 0.7 : 0;
      leafy(p, [[28 + s, 15, 13], [16 + s, 24, 11], [40 + s, 25, 11], [28, 30, 14]], season === 'spring' ? C('#f3c3cd') : c.leaf2, season === 'spring' ? PINK : tone(c.leaf2, 0.8), season === 'spring' ? WHITE : c.leaf, 29);
      if (season !== 'spring') for (const [x, y] of [[16, 26], [27, 14], [38, 23], [25, 32], [42, 31], [19, 17]] as const) { p.oval(x, y, 2.6, 2.6, RED); p.dot(x - 1, y - 1, PINK); p.dot(x, y - 3, WOOD.d); }
      return p.outline(c.edge);
    }
    case 'basket': { const p = new Px(26, 22).at(13, 19); p.poly([[3, 9], [22, 9], [19, 19], [6, 19]], WOOD.a); for (let i = 0; i < 5; i++) p.line(5 + i * 4, 9, 6 + i * 3.4, 18, WOOD.b); p.box(2, 8, 21, 2, WOOD.c); for (const x of [7, 12, 17]) { p.oval(x, 6, 2.8, 2.8, snow ? WHITE : RED); p.dot(x - 1, 5, PINK); } return p.outline(WOOD.e); }
    case 'ladder': { const p = new Px(22, 50).at(11, 47); for (const x of [4, 15]) p.line(x, 47, x + 3, 2, WOOD.a, 2); for (let i = 0; i < 7; i++) p.line(5 + i * 0.4, 42 - i * 6, 17 + i * 0.4, 42 - i * 6, WOOD.c); return p.outline(WOOD.e); }
    case 'hay': { const p = new Px(38, 30).at(19, 27); p.oval(19, 16, 15, 11, C('#d9a441')); p.oval(17, 14, 12, 8, C('#eec564')); for (let i = 0; i < 26; i++) { const x = 6 + rnd(i, 141) * 26, y = 7 + rnd(i, 142) * 18; p.over(x, y, i % 2 ? C('#b98a35') : C('#f8df92')); p.over(x + 1, y, i % 2 ? C('#b98a35') : C('#f8df92')); } if (snow) p.oval(17, 8, 10, 3.4, WHITE); return p.outline(C('#7c4f35')); }
    case 'mushroom': { const p = new Px(16, 16).at(8, 14), a = arg ? LILA : RED; p.box(6, 8, 4, 6, CREAM.c); p.oval(8, 6, 6, 4, a); p.box(2, 7, 12, 1, tone(a, 0.75)); p.dot(6, 4, WHITE); p.dot(10, 5, WHITE); p.dot(8, 3, WHITE); return p.outline(C('#4a2036')); }
    case 'sign': { const p = new Px(30, 28).at(15, 25); p.box(13, 10, 3, 15, WOOD.b); p.poly([[2, 4], [23, 4], [28, 8], [23, 13], [2, 13]], WOOD.c); for (let i = 0; i < 2; i++) p.line(5, 7 + i * 3, 19 - i * 5, 7 + i * 3, WOOD.d); return p.outline(WOOD.e); }
    case 'bridge': { const p = new Px(40, 48).at(20, 24); for (let i = 0; i < 9; i++) { p.box(4, 2 + i * 5, 32, 4, i % 2 ? WOOD.a : WOOD.c); p.line(4, 6 + i * 5, 35, 6 + i * 5, WOOD.d); if (snow) p.box(8 + i % 3, 3 + i * 5, 22, 2, WHITE); } p.box(2, 0, 3, 47, WOOD.b); p.box(35, 0, 3, 47, WOOD.b); return p.outline(WOOD.e); }
    case 'rail': { const p = new Px(44, 24).at(22, 21); for (const x of [3, 37]) { p.box(x, 4, 4, 17, WOOD.a); p.box(x, 4, 1, 17, WOOD.c); cap(p, x, 3, 4); } return p.outline(WOOD.e); }
    case 'fir': {
      const p = new Px(48, 74).at(24, 70);
      p.box(21, 60, 6, 11, WOOD.b); p.box(21, 60, 2, 11, WOOD.a);
      for (let k = 0; k < 4; k++) { const y = 62 - k * 14, w = 21 - k * 4; p.poly([[24 - w, y], [24, y - 22], [24 + w, y]], c.fir2); p.poly([[24 - w + 2, y - 1], [23, y - 21], [24 + w * 0.35, y - 2]], c.fir); for (let i = -w; i < w; i += 3) p.dot(24 + i, y + 1, c.fir2); for (let i = 0; i < w; i++) { const u = rnd(i, k + 5); p.over(24 - w + 3 + i * 1.3, y - 2 - u * i * 0.9, c.fir3); if (snow) p.over(24 - w + 3 + i * 1.3, y - 3 - u * i * 0.9, WHITE); } if (snow) p.poly([[24 - w * 0.5, y - 12], [24, y - 22], [24 + w * 0.4, y - 13]], WHITE); }
      return p.outline(snow ? C('#33506a') : c.edge);
    }
    case 'bush': {
      const p = new Px(44, 32).at(22, 28);
      const s = f % 2 ? 1 : 0;
      leafy(p, [[12 + s, 18, 10], [31 + s, 18, 10], [22, 14, 12], [22, 20, 12]], c.leaf, c.leaf2, c.leaf3, 41, snow);
      if (arg && !snow) for (let i = 0; i < 9; i++) { const x = 7 + rnd(i, 81) * 30, y = 8 + rnd(i, 82) * 16; p.over(x, y, [RED, LILA, PINK][Number(arg) % 3]); p.over(x + 1, y, [RED, LILA, PINK][Number(arg) % 3]); }
      return p.outline(c.edge);
    }
    case 'grass': {
      const p = new Px(20, 20).at(10, 18), s = f % 2;
      for (let i = 0; i < 9; i++) { const x = 2 + i * 2, h = 7 + rnd(i, Number(arg ?? 0)) * 8; p.line(x, 18, x + (i % 3) - 1 + s, 18 - h, i % 3 === 0 ? c.g4 : snow ? c.leaf2 : c.leaf2); p.line(x + 1, 18, x + (i % 3) + s, 19 - h * 0.7, snow ? c.g3 : c.leaf); }
      return p;
    }
    case 'house': {
      const p = new Px(124, 116).at(62, 112);
      // walls, a little drunk
      p.poly([[18, 60], [106, 57], [108, 110], [16, 110]], CREAM.a);
      for (let i = 0; i < 90; i++) p.over(18 + rnd(i, 91) * 88, 62 + rnd(i, 92) * 40, i % 3 ? CREAM.b : CREAM.c);
      for (const [a, b, d, e] of [[18, 62, 17, 110], [45, 60, 45, 110], [78, 59, 79, 110], [106, 58, 107, 110], [18, 84, 45, 84], [79, 83, 107, 83]] as const) { p.line(a, b, d, e, WOOD.b, 3); p.line(a - 1, b, d - 1, e, WOOD.a); }
      p.line(20, 108, 44, 86, WOOD.b, 2); p.line(81, 86, 105, 107, WOOD.b, 2);
      for (let i = 0; i < 19; i++) for (let j = 0; j < 2; j++) { const x = 15 + i * 5 + (j ? 2 : 0), y = 104 + j * 4; p.box(x, y, 4, 3, [STONE.a, STONE.b, STONE.c][(i * 2 + j) % 3]); }
      // roof with two ears on it
      p.poly([[4, 64], [30, 22], [96, 20], [120, 62]], ROOF.a);
      for (let r = 0; r < 7; r++) { const y = 26 + r * 6; for (let i = 0; i < 26; i++) { const x = 4 + i * 5 + (r % 2 ? 2 : 0); if (p.get(x, y) === ROOF.a) { p.line(x, y, x + 3, y, ROOF.b); p.over(x, y - 1, ROOF.b); p.over(x + 2, y - 3, ROOF.c); p.over(x + 1, y - 3, ROOF.c); } } }
      p.line(5, 65, 119, 63, ROOF.b, 3); p.line(30, 22, 96, 20, ROOF.c, 2);
      for (const [x, s] of [[38, -1], [87, 1]] as const) { p.poly([[x - 11, 27], [x + s * 4, 1], [x + 11, 27]], ROOF.a); p.poly([[x - 5, 26], [x + s * 3, 8], [x + 5, 26]], CREAM.b); p.poly([[x - 3, 26], [x + s * 3, 12], [x + 3, 26]], PINK); }
      p.box(56, 6, 11, 20, STONE.b); p.box(56, 6, 5, 20, STONE.a); p.box(54, 4, 15, 4, STONE.c); p.line(57, 12, 66, 12, STONE.e); p.line(56, 18, 66, 18, STONE.e);
      if (snow) { p.poly([[14, 48], [31, 21], [54, 21], [50, 30], [40, 34], [28, 44]], WHITE); p.poly([[70, 21], [96, 19], [110, 45], [98, 36], [84, 30]], WHITE); p.box(54, 2, 15, 3, WHITE); }
      // door with a flap for a fox
      p.oval(62, 80, 12, 12, WOOD.e); p.box(50, 80, 25, 31, WOOD.e); p.oval(62, 81, 10, 10, C('#3f8a86')); p.box(52, 81, 21, 30, C('#3f8a86')); p.line(59, 72, 59, 110, C('#2f6d6e')); p.line(66, 72, 66, 110, C('#2f6d6e')); p.box(56, 96, 13, 13, C('#2f6d6e')); p.box(57, 97, 11, 12, C('#54a39c')); p.dot(70, 92, GOLD); p.dot(70, 93, GOLD);
      p.box(48, 110, 29, 3, STONE.c);
      // round window, square window
      for (const x of [31, 93]) { p.oval(x, 74, 7, 7, WOOD.b); p.oval(x, 74, 5, 5, arg === 'lit' ? LIT : GLASS); p.line(x, 69, x, 79, WOOD.b); p.line(x - 5, 74, x + 5, 74, WOOD.b); if (arg !== 'lit') { p.dot(x - 2, 72, WHITE); p.dot(x - 3, 71, WHITE); } }
      p.box(24, 82, 15, 3, WOOD.a); for (let i = 0; i < 5; i++) { p.oval(26 + i * 3, 81, 1.6, 1.6, snow ? WHITE : [RED, PINK, GOLD][i % 3]); }
      return p.outline(C('#4a2b3c'));
    }
    case 'fence': {
      const p = new Px(20, 20).at(10, 18);
      p.box(0, 7, 20, 3, WOOD.a); p.box(0, 9, 20, 1, WOOD.b); p.box(0, 13, 20, 3, WOOD.a); p.box(0, 15, 20, 1, WOOD.b);
      p.box(7, 3, 6, 16, WOOD.a); p.box(7, 3, 2, 16, WOOD.c); p.box(11, 3, 2, 16, WOOD.b); cap(p, 7, 2, 6);
      for (const y of [6, 10, 12, 16]) p.line(0, y, 19, y, WOOD.e); p.box(7, 6, 6, 11, WOOD.a); p.box(7, 6, 2, 11, WOOD.c); p.box(11, 6, 2, 11, WOOD.b); p.line(6, 3, 6, 19, WOOD.e); p.line(13, 3, 13, 19, WOOD.e); p.line(7, 2, 12, 2, snow ? WHITE : WOOD.e); p.line(7, 19, 12, 19, WOOD.e);
      return p;
    }
    case 'post': { const p = new Px(8, 20).at(4, 18); p.box(1, 3, 5, 15, WOOD.a); p.box(1, 3, 2, 15, WOOD.c); cap(p, 1, 2, 5); return p.outline(WOOD.e); }
    case 'scarecrow': {
      const p = new Px(52, 56).at(26, 53);
      const a = f === 1 ? 0.35 : f === 2 ? -0.35 : f === 3 ? 1.5 : 0;
      p.box(25, 26, 3, 28, WOOD.b); p.box(25, 26, 1, 28, WOOD.a);
      const x = Math.cos(a) * 19, y = Math.sin(a) * 19;
      p.line(26 - x, 25 - y, 26 + x, 25 + y, WOOD.a, 2.4);
      p.poly([[17, 21], [35, 21], [38, 42], [14, 42]], C('#5a7fb0')); p.poly([[17, 21], [22, 21], [20, 42], [14, 42]], C('#7a9fca')); p.line(26, 22, 26, 41, C('#3f5f90')); p.box(17, 34, 5, 5, C('#d9a441')); p.line(17, 36, 21, 36, RED);
      for (let i = 0; i < 9; i++) p.line(15 + i * 2.6, 42, 14 + i * 2.7, 45 + (i % 2), GOLD);
      for (const s of [1, -1]) { p.line(26 + s * x * 0.55, 25 + s * y * 0.55, 26 + s * x * 0.85, 25 + s * y * 0.85, C('#5a7fb0'), 5); for (const k of [-0.3, 0, 0.3]) p.line(26 + s * x * 0.9, 25 + s * y * 0.9, 26 + s * Math.cos(a + k) * 24, 25 + s * Math.sin(a + k) * 24, GOLD); }
      p.oval(26, 13, 7, 7, CREAM.b); p.oval(25, 12, 5.4, 5.4, CREAM.a); p.line(22, 11, 24, 13, INK); p.line(24, 11, 22, 13, INK); p.line(28, 11, 30, 13, INK); p.line(30, 11, 28, 13, INK); p.line(22, 16, 30, 16, INK); for (let i = 0; i < 4; i++) p.dot(23 + i * 2, 17 - (i % 2) * 2, INK);
      if (f !== 4) { p.poly([[14, 8], [38, 8], [34, 5], [31, -1], [21, 1], [18, 5]], WOOD.b); p.line(14, 8, 38, 8, WOOD.d, 2); p.line(19, 6, 33, 6, RED); if (snow) p.poly([[17, 5], [21, 1], [31, 0], [34, 5]], WHITE); } else for (let i = 0; i < 5; i++) p.line(22 + i * 2, 8, 20 + i * 3, 4 + (i % 2), GOLD);
      return p.outline(C('#4a2b3c'));
    }
    case 'hive': {
      const p = new Px(26, 30).at(13, 27); p.box(4, 23, 3, 5, WOOD.b); p.box(18, 23, 3, 5, WOOD.b); p.box(2, 20, 21, 4, WOOD.a);
      for (let i = 0; i < 5; i++) { p.oval(13, 18 - i * 3.4, 9 - i * 1.3, 2.6, i % 2 ? C('#d99a35') : GOLD); p.line(5 + i * 1.3, 16.6 - i * 3.4, 12, 16.6 - i * 3.4, C('#f6d77c')); }
      p.oval(13, 16, 2.4, 2.4, INK); if (snow) { p.oval(13, 4, 4, 2, WHITE); } return p.outline(C('#5c3a2c'));
    }
    case 'well': {
      const p = new Px(40, 46).at(20, 42);
      p.box(6, 28, 28, 14, STONE.b); p.oval(20, 41, 14, 3, STONE.b); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) p.box(6 + i * 5 + (j % 2) * 2, 29 + j * 5, 4, 4, [STONE.a, STONE.c, STONE.a, STONE.b][(i + j) % 4]);
      p.oval(20, 28, 14, 4, STONE.c); p.oval(20, 28, 11, 2.6, INK); p.box(7, 10, 3, 18, WOOD.a); p.box(30, 10, 3, 18, WOOD.b); p.line(9, 17, 31, 17, WOOD.c, 2); p.line(20, 17, 20, 25, CREAM.b);
      p.poly([[2, 14], [20, 1], [38, 14]], ROOF.a); p.poly([[2, 14], [20, 1], [20, 6], [9, 14]], ROOF.c); p.line(2, 14, 38, 14, ROOF.b, 2); if (snow) p.poly([[8, 9], [20, 0], [32, 9], [20, 6]], WHITE);
      return p.outline(C('#3f3350'));
    }
    case 'hammock': {
      // the cloth, hung between two trees; frame says how heavy he is
      const p = new Px(76, 34).at(38, 26), sag = f ? 15 : 9;
      for (let x = 0; x <= 68; x++) { const k = x / 68, y = 4 + Math.sin(k * Math.PI) * sag; const w = 3 + Math.sin(k * Math.PI) * 6; for (let j = 0; j < w; j++) p.dot(4 + x, y + j, Math.floor(x / 5) % 2 ? RED : CREAM.c); p.dot(4 + x, y + w, tone(RED, 0.7)); }
      p.line(0, 0, 5, 5, CREAM.b); p.line(75, 0, 71, 5, CREAM.b);
      return p.outline(C('#5a2338'));
    }
    case 'line': {
      const p = new Px(86, 44).at(43, 40); p.box(4, 4, 3, 36, WOOD.a); p.box(79, 4, 3, 36, WOOD.b); p.box(1, 6, 9, 2, WOOD.b); p.box(76, 6, 9, 2, WOOD.b);
      const s = f % 2; const y = (x: number) => 7 + Math.sin(((x - 6) / 74) * Math.PI) * 4; for (let x = 6; x < 80; x++) p.dot(x, y(x), CREAM.a);
      const cloth = (x: number, w: number, h: number, a: number, b?: number) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) p.dot(x + i + (j > h * 0.6 ? s : 0), y(x + i) + 1 + j, b && Math.floor(j / 3) % 2 ? b : i > w - 3 ? tone(a, 0.85) : a); p.dot(x + 1, y(x), GOLD); p.dot(x + w - 2, y(x + w), GOLD); };
      cloth(14, 14, 14, C('#8fd5c8'), CREAM.c); // a blanket he says isn't his
      for (const [x, a] of [[33, RED], [42, RED]] as const) { cloth(x, 5, 9, a); p.box(x + s, y(x) + 9, 8, 4, a); }
      cloth(56, 15, 10, WHITE); for (const x of [59, 63, 67]) { p.dot(x + s, 15, RED); p.dot(x + 1 + s, 16, RED); }
      return p.outline(C('#4a3a5a'));
    }
    case 'lamp': { const p = new Px(14, 40).at(7, 37); p.box(6, 12, 2, 25, INK); p.box(4, 35, 6, 3, INK); p.box(3, 3, 8, 9, arg === 'lit' ? LIT : C('#9db4c4')); p.box(2, 2, 10, 2, INK); p.box(3, 11, 8, 2, INK); p.dot(5, 0, INK); p.box(5, 0, 4, 2, INK); p.line(6, 4, 6, 10, arg === 'lit' ? WHITE : GLASS); return p.outline(C('#241c33')); }
    case 'mailbox': { const p = new Px(16, 26).at(8, 23); p.box(6, 12, 3, 12, WOOD.b); p.oval(8, 7, 6, 5, RED); p.box(2, 7, 12, 6, RED); p.box(2, 12, 12, 1, tone(RED, 0.7)); p.line(4, 4, 9, 3, PINK); p.box(12, 2, 1, 6, GOLD); p.box(13, 2, 2, 3, GOLD); p.line(4, 9, 9, 9, INK); cap(p, 4, 1, 8); return p.outline(C('#4a2036')); }
    case 'stump': { const p = new Px(24, 18).at(12, 15); p.box(4, 6, 16, 9, WOOD.b); p.oval(12, 15, 9, 2, WOOD.b); p.box(4, 6, 5, 9, WOOD.a); p.oval(12, 6, 8, 3.6, WOOD.c); p.oval(12, 6, 5, 2.2, WOOD.a); p.oval(12, 6, 2.4, 1, WOOD.c); return p.outline(WOOD.e); }
    case 'rock': { const p = new Px(26, 20).at(13, 17); p.oval(13, 11, 11, 7, STONE.b); p.oval(11, 9, 8, 5, STONE.a); p.oval(9, 7, 4, 2.4, STONE.c); if (snow) p.oval(12, 6, 8, 3, WHITE); return p.outline(STONE.e); }
    case 'dock': { const p = new Px(26, 40).at(13, 8); for (let i = 0; i < 7; i++) { p.box(3, i * 5 + 1, 20, 4, i % 2 ? WOOD.a : WOOD.c); p.box(3, i * 5 + 4, 20, 1, WOOD.d); } p.box(1, 28, 3, 9, WOOD.b); p.box(22, 28, 3, 9, WOOD.b); return p.outline(WOOD.e); }
    case 'reeds': { const p = new Px(24, 32).at(12, 29), s = f % 2; for (let i = 0; i < 7; i++) { const x = 3 + i * 3, h = 14 + rnd(i, 7) * 12; p.line(x, 30, x + s + (i % 3) - 1, 30 - h, i % 2 ? c.leaf2 : c.fir); if (i % 2 === 0) { p.box(x - 1 + s, 28 - h, 2, 6, C('#7a4a32')); } } return p; }
    case 'lily': { const p = new Px(16, 10).at(8, 6); if (snow) { p.oval(8, 5, 6, 3, WHITE); return p; } p.oval(8, 5, 6.4, 3.4, c.leaf2); p.oval(7, 4.4, 5, 2.4, c.leaf); p.line(8, 5, 13, 3, c.water); if (arg) { p.oval(7, 2.6, 2.4, 1.8, PINK); p.dot(7, 2, WHITE); p.dot(6, 3, WHITE); } return p.outline(c.edge); }
    // ---- a tournament day: flags, a tent, the lists, a chair for the judge, and the poster two days before
    case 'bunting': { const p = new Px(42, 14).at(1, 19), cols = [RED, GOLD, BLUE, WHITE, LILA]; for (let x = 0; x <= 40; x++) p.dot(x, 2 + Math.round(Math.sin((x / 40) * Math.PI) * 4), WOOD.d); for (let i = 0; i < 6; i++) { const x = 2 + i * 7, y = 3 + Math.round(Math.sin(((x + 3) / 40) * Math.PI) * 4), sw = f % 2 && i % 2 ? 1 : 0; p.poly([[x, y], [x + 5, y], [x + 2 + sw, y + 6]], cols[(i + (arg ? 2 : 0)) % 5]); } return p; }
    case 'pennant': { const p = new Px(22, 40).at(3, 37), sw = f % 2; p.box(2, 2, 2, 36, WOOD.b); p.dot(2, 1, GOLD); p.dot(3, 1, GOLD); p.poly([[4, 3], [19 + sw, 7], [4, 12]], arg ? BLUE : RED); p.line(6, 7, 14, 7, GOLD); return p.outline(WOOD.e); }
    case 'pavilion': {
      const p = new Px(64, 56).at(32, 52);
      p.poly([[6, 22], [58, 22], [56, 51], [8, 51]], CREAM.c);
      for (let i = 0; i < 6; i++) p.poly([[6 + i * 9, 22], [10 + i * 9, 22], [10 + i * 8.6, 51], [8 + i * 8.6, 51]], RED);
      p.poly([[26, 51], [32, 30], [38, 51]], INK); p.poly([[27, 51], [32, 33], [32, 51]], tone(INK, 1.3));
      p.poly([[2, 23], [32, 5], [62, 23]], RED); p.poly([[2, 23], [32, 5], [32, 23]], C('#d4535c'));
      for (let i = 0; i < 7; i++) p.poly([[2 + i * 8.6, 23], [10 + i * 8.6, 23], [6 + i * 8.6, 28]], i % 2 ? GOLD : WHITE);
      p.box(31, 0, 2, 6, WOOD.b); p.poly([[33, 0], [41 - (f % 2), 2], [33, 4]], GOLD);
      if (snow) { p.line(4, 22, 32, 6, WHITE, 2); p.line(32, 6, 60, 22, WHITE, 2); }
      return p.outline(C('#4a2036'));
    }
    case 'lists': {
      const p = new Px(100, 22).at(50, 18);
      for (let x = 2; x < 98; x += 2) p.box(x, 6, 2, 4, Math.floor(x / 8) % 2 ? WHITE : RED);
      p.box(2, 5, 96, 1, INK); p.box(2, 10, 96, 1, INK);
      for (const x of [2, 34, 66, 96]) { p.box(x, 5, 3, 13, WOOD.b); p.box(x, 5, 1, 13, WOOD.c); cap(p, x, 4, 3); }
      cap(p, 4, 4, 92); return p.outline(WOOD.e);
    }
    case 'perch': {
      const p = new Px(30, 52).at(15, 49);
      for (const x of [5, 22]) p.line(x, 48, x + (x < 15 ? 3 : -3), 18, WOOD.b, 2);
      p.line(7, 34, 22, 34, WOOD.a); p.box(4, 15, 22, 4, WOOD.c); p.box(4, 18, 22, 1, WOOD.d);
      p.box(5, 2, 20, 13, tone(RED, 0.72)); p.box(7, 4, 16, 9, RED); p.box(12, 6, 6, 5, GOLD); p.dot(14, 7, WHITE);
      cap(p, 4, 14, 22); return p.outline(C('#4a2036'));
    }
    case 'poster': {
      const p = new Px(22, 26).at(11, 24);
      p.box(9, 16, 3, 9, WOOD.b);
      p.poly([[1, 1], [20, 0], [21, 18], [2, 19]], C('#fbf3dc')); p.box(3, 2, 16, 4, RED); p.line(4, 4, 17, 4, GOLD);
      p.line(5, 9, 6, 15, INK); p.line(16, 9, 15, 15, INK); p.line(6, 15, 15, 10, C('#8a7a6a')); p.oval(11, 11, 2, 2, GOLD);
      p.dot(10, 1, STONE.e); p.dot(10, 18, STONE.e); p.line(3, 17, 18, 17, C('#a99e8e'));
      return p.outline(WOOD.e);
    }
    case 'crop': return crop(arg, season, f);
    case 'bench': { const p = new Px(34, 22).at(17, 19); p.box(3, 4, 28, 3, WOOD.c); p.box(3, 9, 28, 4, WOOD.a); p.box(3, 12, 28, 1, WOOD.d); p.box(5, 4, 2, 16, WOOD.b); p.box(27, 4, 2, 16, WOOD.b); cap(p, 3, 7, 28); return p.outline(WOOD.e); }
    case 'compost': { const p = new Px(32, 26).at(16, 23); p.oval(16, 11, 12, 7, c.soil2); for (let i = 0; i < 22; i++) p.over(6 + rnd(i, 11) * 20, 5 + rnd(i, 12) * 9, [c.leaf, C('#e08a3c'), c.soil3, CREAM.a, c.leaf2][i % 5]); for (let i = 0; i < 3; i++) { p.box(3, 11 + i * 4, 26, 3, i % 2 ? WOOD.a : WOOD.b); } p.box(3, 9, 3, 15, WOOD.b); p.box(26, 9, 3, 15, WOOD.b); return p.outline(WOOD.e); }
  }
  return MORE[kind]?.(season, f, arg) ?? new Px(1, 1);
}
/** drawings that only other places need; they bring their own (see fokus/walk) */
const MORE: Record<string, (season: Season, f: number, arg?: string) => Px> = {};
export const alsoDraw = (o: typeof MORE) => void Object.assign(MORE, o);

function crop(n: string, season: Season, f: number): Px {
  const c = LAND[season], snow = season === 'winter';
  switch (n) {
    case 'cabbage': { const p = new Px(18, 14).at(9, 12), g = C(season === 'autumn' ? '#a77fb8' : '#8cc96f'), d = C(season === 'autumn' ? '#6d4c86' : '#4f934f'), l = C(season === 'autumn' ? '#d6b4dc' : '#c9ecA0'); p.oval(9, 8, 7.4, 5, d); p.oval(5, 7, 3.6, 3.6, g); p.oval(13, 7, 3.6, 3.6, g); p.oval(9, 5.6, 4.4, 4, l); p.oval(9, 6.4, 3, 2.8, g); p.line(9, 3, 9, 8, l); p.line(4, 5, 6, 9, l); p.line(14, 5, 12, 9, l); if (snow) p.oval(9, 3, 3.4, 1.2, WHITE); return p.outline(C(season === 'autumn' ? '#3f2a56' : '#2c5a43')); }
    case 'carrot': { const p = new Px(14, 16).at(7, 14), s = f % 2; for (let i = 0; i < 5; i++) { p.line(7, 13, 3 + i * 2 + s, 4 + Math.abs(i - 2) * 1.5, i % 2 ? c.fir : C('#6fb45a')); p.dot(2 + i * 2 + s, 5 + Math.abs(i - 2) * 1.5, C('#8fcf66')); } p.box(5, 13, 4, 2, C('#ee8a3a')); return p; }
    case 'pumpkin': { const p = new Px(20, 18).at(10, 15); p.oval(10, 10, 8, 5.6, C('#c9602c')); p.oval(10, 9.6, 6.6, 5, C('#ee8d3a')); p.oval(6, 8.6, 1.8, 3.4, C('#f7b458')); for (const x of [6, 10, 14]) p.line(x, 5, x, 14, C('#c9602c')); p.box(9, 2, 3, 3, c.fir); p.line(11, 3, 15, 2, c.fir); if (snow) p.oval(9, 5, 5, 1.4, WHITE); return p.outline(C('#6c2b30')); }
    case 'sunflower': { const p = new Px(18, 36).at(9, 34), s = f % 2; p.line(9, 34, 9 + s, 12, c.fir, 2); p.oval(5, 24, 3.4, 1.8, C('#5da34c')); p.oval(13, 27, 3.4, 1.8, C('#5da34c')); if (snow) { p.oval(9 + s, 10, 4, 4, WOOD.b); p.oval(9 + s, 7, 4, 1.6, WHITE); } else { for (let i = 0; i < 9; i++) p.oval(9 + s + Math.cos(i * 0.7) * 5, 9 + Math.sin(i * 0.7) * 5, 2, 2, i % 2 ? GOLD : C('#f6d35c')); p.oval(9 + s, 9, 3.6, 3.6, C('#6b4030')); p.dot(8 + s, 8, C('#9a6440')); } return p.outline(C('#5c3a2c')); }
    case 'leek': { const p = new Px(12, 22).at(6, 20); p.box(5, 13, 3, 7, CREAM.c); for (let i = -2; i < 3; i++) p.line(6, 14, 6 + i * 2.4, 3 + Math.abs(i) * 2, i % 2 ? c.fir : C('#7dbb7c'), 1.6); return p; }
    case 'tomato': { const p = new Px(16, 26).at(8, 24), s = f % 2; p.line(8, 25, 8, 3, WOOD.a); leafy(p, [[8 + s, 9, 5], [6, 16, 5], [10, 17, 5]], C('#5da34c'), C('#3d7a45'), C('#8fc85c'), 9); for (const [x, y] of [[5, 13], [11, 10], [10, 18], [5, 19]]) { p.oval(x, y, 1.7, 1.7, RED); p.dot(x - 1, y - 1, PINK); } return p.outline(C('#274f3d')); }
  }
  return new Px(1, 1);
}

/** what stands where. Sorted by the feet when drawn. */
/** `fest`: the eve of a tournament (a poster on the fence) or the day itself (everything) */
export function layout(season: Season, fest?: 'eve' | 'day'): Thing[] {
  const out: Thing[] = [];
  const add = (n: string, x: number, y: number, sway = 0, low = false) => out.push({ n, x, y, sway, low });
  add('house', 86, 130);
  // the wood behind the garden
  [[14, 60, 'fir'], [150, 46, 'fir'], [172, 62, 'tree:0'], [200, 44, 'fir'], [224, 60, 'tree:1'], [252, 42, 'fir'], [278, 58, 'tree:0'], [306, 44, 'fir'], [330, 62, 'tree:1'], [356, 50, 'fir'], [132, 34, 'fir'], [4, 100, 'tree:1'], [362, 110, 'fir'], [8, 150, 'fir'], [364, 170, 'tree:0'], [6, 214, 'tree:0'], [364, 236, 'fir'], [4, 272, 'fir'], [366, 298, 'tree:1'], [4, 384, 'tree:1'], [364, 362, 'fir'], [10, 402, 'fir'], [60, 416, 'tree:0'], [354, 414, 'tree:0'], [250, 418, 'bush:1'], [310, 416, 'bush'], [98, 420, 'fir'], [210, 424, 'bush:2']].forEach(([x, y, n]) => add(n as string, x as number, y as number, 1));
  for (let i = 0; i < 10; i++) add('fence', 156 + i * 20, 80);
  add('hammocktree', 0, 0);
  out.pop();
  add('tree:1', 246, 132, 1); add('tree:2', 326, 134, 1);
  add('line', 186, 124, 1);
  add('hive', 334, 190); add('well', 214, 214); add('lamp', 128, 150); add('mailbox', 44, 150); add('stump', 40, 318); add('rock', 192, 292); add('compost', 24, 180);
  add('bench', 160, 160);
  add('lamp', 188, 340);
  add('dock', 214, 322, 0, true);
  add('reeds', 316, 304, 1); add('reeds', 306, 354, 1); add('reeds', 226, 362, 1);
  add('lily:1', 290, 318, 0, true); add('lily', 276, 336, 0, true); add('lily', 298, 334, 0, true);
  const crops: [string, number][] = season === 'winter' ? [['cabbage', 13], ['leek', 10], ['pumpkin', 21], ['cabbage', 13]] : season === 'spring' ? [['cabbage', 13], ['carrot', 9], ['pumpkin', 21], ['tomato', 13]] : season === 'summer' ? [['cabbage', 13], ['carrot', 9], ['pumpkin', 21], ['tomato', 13]] : [['cabbage', 13], ['leek', 10], ['pumpkin', 21], ['carrot', 9]];
  BEDS.forEach((b, k) => { const [n, gap] = crops[k]; for (let r = 0; r < 2; r++) for (let x = gap / 2 + 2; x < b.w - 3; x += gap) add(`crop:${n}`, Math.round(b.x + x), b.y + 12 + r * 14, n === 'carrot' || n === 'leek' || n === 'tomato' ? 1 : 0); });
  add('scarecrow', 111, 226);
  for (const x of [30, 192]) add('crop:sunflower', x, 206, 1);
  add('crop:sunflower', 196, 252, 1); add('crop:sunflower', 28, 252, 1);
  // long grass to hunt in
  if (fest !== 'day') for (let i = 0; i < 34; i++) { const x = 230 + rnd(i, 101) * 96, y = 206 + rnd(i, 102) * 62; if (Math.hypot(x - 334, y - 190) > 16) add(`grass:${i % 4}`, Math.round(x), Math.round(y), 1); }
  // the bush with a reputation
  add('bush', 74, 344, 1); add('bush:1', 34, 372, 1); add('bush', 190, 380, 1); add('bush:2', 336, 262, 1); add('bush', 140, 84, 1); add('bush:1', 226, 276, 1);
  for (let i = 0; i < 6; i++) add(`grass:${i % 4}`, 30 + i * 19, 390 - (i % 2) * 6, 1);
  if (fest) add('poster', 232, 84);
  if (fest === 'day') {
    for (let i = 0; i < 5; i++) add(`bunting${i % 2 ? ':1' : ''}`, 156 + i * 40, 84, 1);
    add('pennant', 60, 104, 1); add('pennant:1', 118, 104, 1);
    add('pavilion', 266, 204); add('lists', 284, 244);
  }
  // ---- beyond the hedge
  // the wood goes on and on
  for (let i = 0; i < 46; i++) { const x = WORLD.x0 + 10 + (i % 23) * 31 + rnd(i, 111) * 14, y = -38 + Math.floor(i / 23) * 42 + rnd(i, 112) * 16; if (y > 8 && x > 20 && x < 356) continue; add(rnd(i, 113) < 0.62 ? 'fir' : `tree:${i % 3}`, Math.round(x), Math.round(y), 1); }
  // an orchard in rows
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const y = 118 + r * 52 + (k % 2) * 8; add('apple', -136 + k * 50, y > 246 ? y + 92 : y, 1); }
  add('basket', -62, 168); add('ladder', -92, 226); add('hay', -128, 446); add('hay', -96, 456); add('mushroom', -30, 250); add('mushroom:1', -20, 244); add('mushroom', -150, 336); add('stump', -44, 410);
  // the field, and somebody's hay
  const crop = season === 'winter' ? 'crop:cabbage' : season === 'autumn' ? 'crop:pumpkin' : 'crop:sunflower';
  for (let r = 0; r < 10; r++) for (let x = 0; x < (crop === 'crop:pumpkin' ? 5 : 7); x++) add(crop, FIELD.x + 8 + x * (crop === 'crop:pumpkin' ? 20 : 13), FIELD.y + 12 + r * 15, crop === 'crop:sunflower' ? 1 : 0);
  add('hay', 414, 336); add('hay', 446, 344); add('hay', 430, 326);
  for (const [x, y, n] of [[396, 120, 'fir'], [512, 130, 'tree:0'], [528, 190, 'fir'], [524, 250, 'tree:1'], [530, 312, 'fir'], [500, 366, 'tree:0'], [524, 420, 'fir'], [398, 392, 'bush:1'], [462, 404, 'tree:2'], [-160, 92, 'fir'], [-162, 390, 'tree:0'], [-150, 520, 'fir'], [-110, 566, 'tree:1'], [-60, 530, 'bush'], [-30, 584, 'fir'], [20, 552, 'tree:2'], [70, 590, 'tree:0'], [116, 560, 'bush:1'], [300, 566, 'tree:1'], [350, 590, 'fir'], [396, 556, 'tree:0'], [440, 590, 'fir'], [486, 560, 'tree:1'], [528, 588, 'fir'], [330, 528, 'bush:2'], [60, 466, 'bush'], [-20, 460, 'tree:0'], [290, 462, 'bush:1'], [420, 460, 'fir'], [500, 470, 'bush']] as const) add(n, x, y, 1);
  for (const [x, y] of [[120, 480], [226, 482], [52, 514], [300, 508], [384, 484], [-70, 494], [-124, 482], [470, 512]] as const) add('reeds', x, y, 1);
  add('bridge', BRIDGE.x, BRIDGE.y, 0, true); add('rail', BRIDGE.x, BRIDGE.y + 16);
  add('lamp', 146, 474); add('rock', 214, 532); add('rock', 40, 440); add('sign', 206, 560);
  for (let i = 0; i < 26; i++) { const x = WORLD.x0 + rnd(i, 121) * 700, y = 428 + rnd(i, 122) * 160; if (way(x, y) > 8 && brookAt(x, y) > 1.9) add(`grass:${i % 4}`, Math.round(x), Math.round(y), 1); }
  for (let i = 0; i < 12; i++) { const y = 150 + i * 24; add(i % 3 === 1 ? 'bush' : 'grass:1', 386 + Math.round(rnd(i, 131) * 8), y, 1); }
  return out;
}

export const GARDEN: Place = { id: 'garden', box: WORLD, ground, layout, wet, door: DOOR, shine: [[POND.x, POND.y, 46, 24]] };
