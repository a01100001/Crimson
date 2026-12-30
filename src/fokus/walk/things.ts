import { alsoDraw, thing, type Season } from '../yard/farm';
import { C, Px, rnd, tone } from '../yard/px';

// What stands about in the places further away: palms, olives, a white
// farmhouse, a cabin, a noodle stall. One small drawing each, by name; the text
// of a place says where they go.

const WHITE = C('#fdfaff'), INK = C('#3a2b40'), RED = C('#c23a44'), GOLD = C('#e6b84c'), PINK = C('#ee9fb0'), TEAL = C('#3f8a86'), LIT = C('#ffd98a'), CREAM = C('#f0dcb8'), SHADE = C('#dccfc0');
const W1 = C('#a8744a'), W2 = C('#7c4f35'), W3 = C('#c9945f'), WE = C('#4b2d2c');
const S1 = C('#c9b79a'), S2 = C('#a8937a'), S3 = C('#e0d2b6'), SE = C('#5f4a44');
const G1 = C('#4f9a52'), G2 = C('#34734a'), G3 = C('#86c65e'), GE = C('#21473a');

type D = (season: Season, f: number, arg?: string) => Px;
const frond = (p: Px, x: number, y: number, a: number, l: number, drop: number) => {
  let px = x, py = y;
  for (let i = 1; i <= l; i++) {
    const k = i / l, nx = x + Math.cos(a) * i, ny = y + Math.sin(a) * i + drop * k * k;
    p.line(px, py, nx, ny, G2, 2);
    if (i % 2) for (const s of [-1, 1]) p.line(nx, ny, nx + s * 1.6 + Math.cos(a) * 1.5, ny + 3.4 * (1 - k * 0.5), s < 0 ? G1 : G3);
    px = nx; py = ny;
  }
};
const palm = (h: number, bend: number, fruit?: number): D => (_s, f) => {
  const p = new Px(76, 104).at(36, 100), s = f % 2 ? 0.8 : 0, tx = 36 + bend, ty = 100 - h;
  for (let i = 0; i <= h; i++) { const k = i / h, x = 36 + bend * k * k, w = 3.4 - k * 1.2; p.box(x - w, 100 - i, w * 2, 1, i % 5 < 1 ? W2 : W1); p.dot(x - w + 1, 100 - i, W3); }
  p.oval(36, 100, 6, 2, W2);
  for (const [a, l, d] of [[-2.7, 24, 17], [-0.4, 25, 17], [-3.3, 20, 13], [0.15, 21, 12], [-2.1, 20, 10], [-1.0, 20, 10], [-1.55, 14, 2]] as const) frond(p, tx + s, ty, a, l, d);
  if (fruit) for (const [x, y] of [[-6, 6], [5, 7], [-1, 9]] as const) for (let i = 0; i < 7; i++) p.oval(tx + x + (i % 3) * 2 - 2, ty + y + Math.floor(i / 3) * 2.4, 1.6, 1.6, i % 2 ? fruit : tone(fruit, 0.75));
  return p.outline(GE);
};
const windows = (p: Px, xs: number[], y: number, lit: boolean, frame: number) => { for (const x of xs) { p.box(x - 5, y - 6, 11, 13, frame); p.box(x - 3, y - 4, 7, 9, lit ? LIT : C('#7fb6cf')); p.line(x, y - 4, x, y + 4, frame); p.line(x - 3, y, x + 3, y, frame); if (!lit) p.dot(x - 2, y - 3, WHITE); } };

const MORE: Record<string, D> = {
  datepalm: palm(66, 4, C('#a8562c')),
  palm: palm(60, -13, C('#8a5a3a')),
  olive: (_s, f) => {
    const p = new Px(60, 58).at(30, 54), s = f % 2 ? 0.7 : 0, a = C('#8fa578'), d = C('#667f62'), l = C('#bccaa0');
    p.line(27, 54, 25, 44, W2, 5); p.line(25, 44, 32, 36, W2, 4.4); p.line(32, 54, 30, 40, W1, 3.4); p.line(30, 42, 42, 32, W2, 3); p.line(27, 42, 16, 32, W2, 3); p.line(23, 55, 36, 55, W2, 2);
    for (const [x, y, r] of [[15 + s, 25, 11], [43 + s, 26, 12], [29 + s, 16, 14], [30, 28, 11]] as const) { p.oval(x, y, r, r * 0.8, d); p.oval(x - 1, y - 2, r * 0.82, r * 0.62, a); }
    for (let i = 0; i < 90; i++) { const x = 5 + rnd(i, 201) * 50, y = 4 + rnd(i, 202) * 32; p.over(x, y, i % 3 ? l : d); p.over(x + 1, y, i % 3 ? l : d); }
    for (let i = 0; i < 10; i++) p.over(10 + rnd(i, 203) * 40, 14 + rnd(i, 204) * 20, C('#4a3a5a'));
    return p.outline(C('#33463f'));
  },
  prickly: () => { const p = new Px(36, 40).at(18, 37); for (const [x, y, a, b] of [[18, 29, 6, 8], [11, 19, 5, 6.4], [25, 18, 5, 7], [18, 11, 4.4, 6], [30, 9, 3.6, 5]] as const) { p.oval(x, y, a, b, G2); p.oval(x - 1, y - 1, a * 0.72, b * 0.74, G1); for (let i = 0; i < 4; i++) p.dot(x - 2 + (i % 2) * 3, y - 3 + i * 2, WHITE); } for (const [x, y] of [[8, 12], [14, 12], [25, 10], [18, 4], [31, 3]] as const) p.oval(x, y, 1.6, 2, RED); return p.outline(GE); },
  thistle: (_s, f) => { const p = new Px(16, 22).at(8, 20), w = f % 2; p.line(8, 20, 8 + w, 8, G2, 1.6); p.line(8, 16, 3, 12, G1); p.line(8, 14, 13, 11, G1); p.oval(8 + w, 7, 3, 2.4, G1); for (let i = -2; i <= 2; i++) p.line(8 + w, 6, 8 + w + i * 1.4, 1, C('#b05fb0')); return p.outline(GE); },
  jar: () => { const p = new Px(24, 34).at(12, 31), a = C('#c9764a'), b = C('#a3583a'); p.oval(12, 19, 8, 9.6, b); p.oval(11, 18, 6.4, 8, a); p.oval(9, 15, 2, 4, C('#e09a6c')); p.box(9, 5, 7, 6, a); p.box(7, 3, 11, 3, b); p.line(17, 6, 20, 12, b, 2); p.line(7, 6, 4, 12, b, 2); p.box(5, 18, 14, 1, CREAM); p.box(8, 28, 8, 3, b); return p.outline(SE); },
  jars: () => { const p = new Px(44, 36).at(22, 33); for (const x of [12, 32, 22]) p.blit(thing('jar', 'summer'), x, x === 22 ? 33 : 29); return p; },
  stonewall: () => { const p = new Px(40, 18).at(20, 15); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const w = 6 + (rnd(i, j + 31) > 0.5 ? 1 : 0); p.box(i * 7 - (j % 2) * 3, 1 + j * 5, w, 4, [S1, S2, S3][Math.floor(rnd(i, j + 33) * 3)]); p.box(i * 7 - (j % 2) * 3, 1 + j * 5, w, 1, S3); } return p.outline(SE); },
  dune: () => { const p = new Px(66, 16).at(33, 12); for (let i = 0; i < 3; i++) for (let x = 0; x < 50 - i * 8; x++) p.dot(6 + i * 7 + x, 4 + i * 4 + Math.sin((x + i * 9) * 0.2) * 1.4, x % 9 < 7 ? C('#cfa468') : C('#f6e0ae')); return p; },
  carpet: () => { const p = new Px(66, 34).at(33, 17), a = C('#a8323c'); p.box(4, 3, 58, 28, a); p.box(7, 6, 52, 22, C('#7a2438')); p.box(9, 8, 48, 18, a); for (let i = 0; i < 6; i++) { p.oval(13 + i * 8, 17, 3, 5, GOLD); p.oval(13 + i * 8, 17, 1.6, 3, TEAL); } for (let y = 4; y < 31; y += 2) { p.dot(3, y, CREAM); p.dot(62, y, CREAM); } return p.outline(C('#4a1f2e')); },
  tea: (_s, f) => { const p = new Px(30, 28).at(15, 24); p.oval(15, 19, 12, 4.4, GOLD); p.oval(15, 18, 10, 3.2, C('#f3d488')); p.oval(12, 12, 5, 4.6, C('#b9bfca')); p.oval(11, 11, 3, 2.6, WHITE); p.box(11, 6, 3, 2, C('#7c8292')); p.line(17, 12, 21, 8, C('#b9bfca'), 2); for (const x of [20, 24]) { p.box(x - 1, 14, 3, 5, C('#a4552c')); p.box(x - 1, 14, 3, 1, WHITE); } if (f % 2) p.dot(21, 5, WHITE); else p.dot(22, 4, WHITE); return p.outline(SE); },
  farmhouse: (_s, _f, arg) => {
    const p = new Px(132, 104).at(66, 100), lit = arg === 'lit';
    p.box(12, 38, 104, 62, C('#f6efe2')); p.box(12, 34, 104, 5, WHITE); p.box(86, 38, 30, 62, SHADE); for (let i = 0; i < 120; i++) p.over(14 + rnd(i, 211) * 100, 42 + rnd(i, 212) * 56, i % 2 ? C('#e6dccb') : WHITE);
    p.box(60, 14, 44, 22, C('#f6efe2')); p.box(60, 10, 44, 5, WHITE); p.box(90, 15, 14, 20, SHADE); p.box(70, 20, 8, 10, TEAL); p.box(71, 21, 6, 8, lit ? LIT : C('#2a4a5a'));
    for (let i = 0; i < 12; i++) p.box(14 + i * 9, 30, 4, 4, i % 2 ? WHITE : S3);
    p.oval(66, 74, 11, 12, C('#2f6d8e')); p.box(55, 74, 23, 26, C('#2f6d8e')); p.oval(66, 75, 9, 9.6, C('#4a93b8')); p.box(57, 75, 19, 25, C('#4a93b8')); p.line(66, 66, 66, 100, C('#2f6d8e')); for (let i = 0; i < 3; i++) for (const x of [61, 71]) p.box(x, 76 + i * 7, 2, 2, GOLD);
    windows(p, [40, 94], 68, lit, C('#2f6d8e'));
    for (let i = 0; i < 34; i++) { const x = 14 + rnd(i, 213) * 26, y = 36 + rnd(i, 214) * 18 * (1 - (x - 14) / 40); p.oval(x, y, 3, 2.4, i % 2 ? G1 : G2); if (i % 3 === 0) p.oval(x, y - 1, 1.4, 1.4, C('#e05a8a')); }
    p.box(48, 99, 36, 3, S2); return p.outline(SE);
  },
  /** somebody small has moved in */
  slipperhouse: () => { const p = new Px(52, 46).at(24, 43), a = C('#3f6fa8'), b = C('#2d5285'); p.box(4, 38, 43, 5, W2); p.poly([[5, 38], [5, 30], [22, 29], [34, 22], [46, 28], [47, 38]], a); p.poly([[24, 38], [34, 23], [46, 28], [47, 38]], b); p.line(24, 30, 34, 22, GOLD, 2); p.box(7, 14, 17, 16, W3); p.box(5, 10, 21, 5, RED); p.box(5, 10, 21, 2, PINK); p.box(10, 18, 4, 5, LIT); p.box(17, 18, 4, 5, LIT); p.box(12, 31, 6, 8, WE); p.dot(16, 35, GOLD); p.box(36, 30, 5, 4, LIT); p.box(20, 3, 3, 8, S2); p.box(8, 24, 14, 1, W2); return p.outline(INK); },
  trough: () => { const p = new Px(44, 20).at(22, 17); p.box(3, 6, 38, 10, S1); p.box(3, 6, 38, 2, S3); p.box(6, 7, 32, 4, C('#5fb0cc')); p.box(10, 8, 9, 1, WHITE); p.box(3, 14, 38, 2, S2); return p.outline(SE); },
  // ---- the lake
  cabin: (s, _f, arg) => {
    const p = new Px(120, 104).at(60, 100), lit = arg === 'lit', snow = s === 'winter';
    p.box(18, 48, 84, 52, W1); for (let y = 0; y < 9; y++) { p.box(18, 48 + y * 6, 84, 1, W2); p.box(18, 49 + y * 6, 84, 1, W3); for (const x of [17, 101]) p.oval(x, 51 + y * 6, 2.6, 2.6, y % 2 ? W3 : CREAM); }
    p.poly([[8, 54], [60, 10], [112, 54]], C('#5a6f5f')); for (let r = 0; r < 8; r++) for (let i = 0; i < 24; i++) { const x = 8 + i * 5 + (r % 2) * 2, y = 14 + r * 5; if (p.get(x, y) === C('#5a6f5f')) { p.line(x, y, x + 3, y, C('#43564b')); p.over(x + 1, y - 2, C('#7a917c')); } }
    if (snow) { p.poly([[20, 46], [60, 9], [100, 46], [86, 38], [72, 30], [60, 22], [46, 32], [34, 40]], WHITE); }
    p.line(8, 54, 60, 10, W2, 3); p.line(60, 10, 112, 54, W2, 3);
    p.oval(60, 38, 6, 6, W2); p.oval(60, 38, 4, 4, lit ? LIT : C('#7fb6cf')); p.box(80, 8, 9, 22, S2); p.box(78, 6, 13, 3, snow ? WHITE : S1);
    p.box(50, 68, 20, 32, W2); p.box(52, 70, 16, 30, C('#a8323c')); p.box(54, 73, 12, 10, C('#8f2a3a')); p.dot(65, 87, GOLD); p.box(56, 74, 3, 3, PINK); p.box(61, 74, 3, 3, PINK); p.poly([[56, 77], [64, 77], [60, 81]], PINK);
    windows(p, [34, 84], 74, lit, W2); for (const x of [34, 84]) { p.box(x - 7, 82, 15, 3, W3); for (let i = 0; i < 4; i++) p.oval(x - 5 + i * 3.4, 81, 1.6, 1.6, snow ? WHITE : [RED, GOLD][i % 2]); }
    p.box(44, 99, 32, 3, W3); return p.outline(WE);
  },
  logs: (s) => { const p = new Px(42, 28).at(21, 25); for (const [x, y] of [[9, 20], [20, 20], [31, 20], [14, 12], [26, 12], [20, 5]] as const) { p.oval(x, y, 5.6, 4.6, W2); p.oval(x, y, 4.2, 3.4, W3); p.oval(x, y, 2, 1.6, W1); } if (s === 'winter') p.box(15, 0, 11, 2, WHITE); return p.outline(WE); },
  campfire: (_s, f) => { const p = new Px(32, 34).at(16, 30), w = f % 2; for (let i = 0; i < 7; i++) p.oval(5 + i * 3.7, 28 + Math.sin(i * 1.05) * 2, 2.6, 2, i % 2 ? S1 : S2); p.line(8, 27, 23, 22, W2, 3); p.line(24, 27, 9, 22, W1, 3); p.poly([[9, 24], [12 - w, 12], [15, 17], [17 + w, 5], [20, 15], [23 - w, 11], [24, 24]], C('#ee7a3a')); p.poly([[12, 24], [14, 16], [16, 19], [18 - w, 11], [21, 24]], GOLD); p.oval(16.5, 22, 2.4, 3, C('#fff3cf')); return p.outline(C('#7a2a2a')); },
  boat: () => { const p = new Px(58, 26).at(29, 20); p.poly([[3, 7], [54, 7], [46, 20], [11, 20]], C('#a8323c')); p.poly([[7, 8], [50, 8], [45, 13], [12, 13]], W2); p.box(16, 9, 5, 4, W3); p.box(34, 9, 5, 4, W3); p.line(4, 7, 53, 7, CREAM, 2); p.line(24, 12, 44, 1, W3, 1.6); return p.outline(WE); },
  picnic: () => { const p = new Px(58, 34).at(29, 17); for (let y = 0; y < 28; y++) for (let x = 0; x < 50; x++) { const a = Math.floor(x / 5) % 2, b = Math.floor(y / 5) % 2; p.dot(4 + x, 3 + y, a && b ? C('#5a7fb0') : a || b ? C('#a5bfdf') : WHITE); } return p.outline(C('#3f5f90')); },
  // ---- the island
  gate: () => {
    const p = new Px(96, 92).at(48, 88);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const h = 11, y = 78 - i * h + 0, w = 30 - i * 3.2, x = s < 0 ? 38 - w : 58; p.box(x, y - 1, w, h, i % 2 ? C('#b06a4a') : C('#8f8a94')); p.box(x, y - 1, w, 2, C('#c9c3cc')); p.box(s < 0 ? x - 2 : x + w - 1, y - 3, 4, 4, C('#8f8a94')); if (i % 2 && i < 7) { p.oval(x + w / 2, y + 4, 3, 2.4, C('#d98f6a')); p.dot(x + w / 2, y + 4, INK); } }
    for (let i = 0; i < 24; i++) { const x = 6 + rnd(i, 221) * 84, y = 20 + rnd(i, 222) * 64; p.over(x, y, G1); p.over(x + 1, y, G3); }
    p.box(4, 86, 34, 3, C('#6a6570')); p.box(58, 86, 34, 3, C('#6a6570')); return p.outline(INK);
  },
  stall: (_s, f, arg) => {
    const p = new Px(92, 84).at(46, 80), w = f % 2;
    p.box(10, 30, 4, 50, W2); p.box(78, 30, 4, 50, W2); p.box(14, 34, 64, 22, C('#5a3b3a')); p.box(18, 38, 56, 3, W3); for (let i = 0; i < 7; i++) { p.box(20 + i * 8, 32, 4, 6, [TEAL, GOLD, RED, CREAM][i % 4]); }
    p.box(6, 56, 80, 22, W1); for (let i = 0; i < 9; i++) p.line(10 + i * 9, 58, 10 + i * 9, 77, W2); p.box(4, 53, 84, 5, W3);
    p.poly([[2, 30], [14, 10], [78, 10], [90, 30]], C('#d9a85a')); for (let i = 0; i < 40; i++) { const x = 6 + rnd(i, 231) * 80, y = 12 + rnd(i, 232) * 17; p.over(x, y, W2); p.over(x, y + 1, W2); p.over(x + 1, y + 1, C('#f3d488')); } for (let i = 0; i < 15; i++) p.line(3 + i * 6, 30, 3 + i * 6, 33, C('#b98a35'));
    for (const x of [24, 68]) { p.line(x, 31, x, 34, INK); p.oval(x, 39, 5, 5.4, RED); p.oval(x - 1, 38, 2.4, 3.6, arg === 'lit' ? LIT : C('#ee7a6a')); p.box(x - 2, 44, 5, 1, GOLD); }
    p.oval(46, 50, 9, 4, C('#4b515e')); p.oval(46, 48, 8, 2, C('#f3d488')); for (let i = 0; i < 3; i++) p.line(42 + i * 4, 44 - w, 43 + i * 4 - w, 39, WHITE); for (const x of [18, 28, 64, 74]) { p.oval(x, 51, 4, 2.4, x % 4 ? C('#6f9fd0') : CREAM); p.oval(x, 50, 3, 1, GOLD); }
    return p.outline(WE);
  },
  hut: (_s, _f, arg) => { const p = new Px(80, 78).at(40, 74); p.box(16, 44, 48, 26, W3); for (let i = 0; i < 10; i++) p.line(18 + i * 5, 44, 18 + i * 5, 69, W1); p.box(34, 48, 13, 22, W2); p.box(36, 50, 9, 20, arg === 'lit' ? LIT : C('#3a2b40')); for (const x of [16, 62]) p.box(x, 44, 3, 30, W2); p.poly([[4, 46], [40, 4], [76, 46]], C('#c9974e')); for (let i = 0; i < 90; i++) { const x = 6 + rnd(i, 241) * 68, y = 8 + rnd(i, 242) * 37; p.over(x, y, i % 2 ? C('#a5762f') : C('#e6c07a')); p.over(x, y + 1, i % 2 ? C('#a5762f') : C('#e6c07a')); p.over(x, y + 2, i % 2 ? C('#a5762f') : C('#e6c07a')); } p.box(14, 70, 52, 3, W2); return p.outline(WE); },
  banana: (_s, f) => { const p = new Px(56, 60).at(28, 57), s = f % 2; p.box(26, 26, 5, 31, G3); p.box(29, 26, 2, 31, G1); for (const [a, l] of [[-2.8, 22], [-0.35, 22], [-2.2, 22], [-0.95, 22], [-1.57, 20]] as const) { const x = 28 + Math.cos(a) * l + s, y = 26 + Math.sin(a) * l + 8; p.line(28, 26, x, y, G2, 8); p.line(28, 26, x, y, G1, 5); p.line(28, 26, x, y, G3); } for (let i = 0; i < 6; i++) p.oval(31 + (i % 3) * 2, 31 + Math.floor(i / 3) * 3, 1.6, 2.4, GOLD); return p.outline(GE); },
  frangipani: (_s, f) => { const p = new Px(52, 52).at(26, 49), s = f % 2 ? 0.7 : 0; p.line(26, 49, 26, 34, W1, 4); p.line(26, 38, 14, 24, W1, 3); p.line(26, 36, 38, 22, W1, 3); p.line(26, 36, 27, 18, W1, 3); for (const [x, y] of [[13, 20], [27, 13], [39, 19], [21, 26], [34, 28]] as const) { p.oval(x + s, y, 8, 5.4, G2); p.oval(x + s - 1, y - 1, 6, 3.6, G1); } for (let i = 0; i < 9; i++) { const x = 8 + rnd(i, 251) * 36, y = 10 + rnd(i, 252) * 18; if (p.get(Math.round(x), Math.round(y))) { for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.dot(x + u, y + v, WHITE); p.dot(x, y, GOLD); } } return p.outline(GE); },
  parasol: () => { const p = new Px(56, 56).at(28, 53); p.box(27, 18, 2, 35, CREAM); for (let i = -4; i < 4; i++) p.poly([[28, 4], [28 + i * 6, 22 - Math.abs(i) * 0.5], [28 + (i + 1) * 6, 22 - Math.abs(i + 1) * 0.5]], i % 2 ? RED : WHITE); p.oval(28, 4, 2, 2, GOLD); return p.outline(C('#5a2338')); },
  towel: () => { const p = new Px(24, 44).at(12, 22); for (let y = 0; y < 38; y++) p.box(4, 3 + y, 16, 1, Math.floor(y / 5) % 2 ? TEAL : WHITE); p.box(6, 5, 12, 7, GOLD); return p.outline(C('#2f5a4c')); },
  outrigger: () => { const p = new Px(76, 44).at(38, 36); p.poly([[4, 24], [70, 24], [60, 35], [14, 35]], C('#3f8a86')); p.line(4, 24, 70, 24, WHITE, 2); p.line(8, 40, 66, 40, CREAM, 2.4); p.line(22, 26, 20, 40, W2, 2); p.line(52, 26, 54, 40, W2, 2); p.box(36, 2, 2, 22, W2); p.poly([[38, 3], [60, 20], [38, 20]], C('#f3d488')); p.poly([[35, 5], [22, 20], [35, 20]], RED); return p.outline(INK); },
  shrine: () => { const p = new Px(30, 40).at(15, 37); p.box(5, 26, 20, 11, C('#8f8a94')); p.box(3, 24, 24, 3, C('#c9c3cc')); p.box(9, 12, 12, 12, C('#b06a4a')); p.poly([[4, 13], [15, 3], [26, 13]], W2); p.box(12, 15, 6, 8, INK); p.oval(15, 31, 5, 2.4, G1); p.dot(13, 30, WHITE); p.dot(16, 30, PINK); p.dot(15, 31, GOLD); return p.outline(INK); },
  shell: () => { const p = new Px(12, 12).at(6, 10); p.oval(6, 6, 4, 4, PINK); for (let i = -1; i <= 1; i++) p.line(6, 9, 6 + i * 3, 3, WHITE); return p.outline(C('#8f4a5a')); },
  // ---- on every road
  /** the tortoise's bus. It's a very good bus. It just isn't fast. */
  bus: () => { const p = new Px(92, 58).at(46, 54); p.box(8, 14, 72, 32, C('#4f8f6b')); p.box(8, 14, 72, 4, C('#7fbf8f')); p.box(8, 34, 72, 3, CREAM); p.box(4, 8, 80, 7, C('#c9704a')); p.box(4, 8, 80, 2, C('#e6a07a')); for (let i = 0; i < 4; i++) { p.box(13 + i * 14, 19, 11, 12, INK); p.box(14 + i * 14, 20, 9, 10, C('#a9d3e6')); p.line(15 + i * 14, 27, 20 + i * 14, 21, WHITE); } p.box(69, 18, 9, 27, W2); p.box(70, 20, 7, 10, C('#a9d3e6')); p.box(80, 30, 5, 13, C('#4f8f6b')); p.oval(84, 38, 2, 2, LIT); for (const x of [22, 62]) { p.oval(x, 47, 7, 7, INK); p.oval(x, 47, 3.4, 3.4, STEEL); } p.box(20, 1, 26, 7, W1); p.box(24, 3, 7, 4, RED); p.box(34, 2, 8, 5, C('#5a7fb0')); return p.outline(INK); },
  stop: () => { const p = new Px(30, 42).at(15, 39); p.box(13, 12, 3, 27, W2); p.oval(14, 9, 9, 8, C('#4f8f6b')); p.oval(14, 9, 7, 6, CREAM); p.box(9, 6, 11, 5, C('#c9704a')); p.box(10, 7, 3, 2, WHITE); p.box(15, 7, 3, 2, WHITE); p.dot(11, 12, INK); p.dot(17, 12, INK); return p.outline(INK); },
  crate: () => { const p = new Px(26, 22).at(13, 19); p.box(3, 4, 20, 15, W1); for (let i = 0; i < 3; i++) p.box(3, 4 + i * 5, 20, 1, W2); p.box(3, 4, 3, 15, W3); p.box(20, 4, 3, 15, W3); return p.outline(WE); },
};
const STEEL = C('#b9bfca');
// her own patch, and what comes up in it: how far it is, 0 to 3
const LEAFC: Record<string, [number, number]> = { carrot: [C('#ee8a3a'), G3], tomato: [RED, G1], strawberry: [C('#d9384a'), G3], chilli: [C('#e0362c'), G1], sunflower: [GOLD, G1], date: [C('#a8562c'), C('#8fa578')], pumpkin: [C('#ee8d3a'), G1] };
MORE.plant = (_s, f, arg = '') => {
  const [kind, st] = arg.split('-'), n = Number(st) || 0, [fruit, leaf] = LEAFC[kind] ?? LEAFC.carrot, p = new Px(26, 40).at(13, 36), s = f % 2 && n > 1 ? 1 : 0;
  if (n <= 0) { p.oval(13, 35, 4, 1.8, C('#a06c50')); p.dot(12, 34, CREAM); p.dot(15, 35, CREAM); return p; }
  const h = kind === 'sunflower' ? [0, 6, 16, 26][n] : [0, 5, 10, 15][n];
  p.line(13, 35, 13 + s, 35 - h, G2, n > 1 ? 2 : 1);
  for (let i = 0; i < n * 2; i++) { const y = 34 - (h * (i + 1)) / (n * 2), q = i % 2 ? 1 : -1; p.oval(13 + q * (2 + n) + s, y, 1.4 + n * 0.8, 1 + n * 0.5, i % 3 ? leaf : G2); }
  if (n === 3) {
    if (kind === 'sunflower') { for (let i = 0; i < 9; i++) p.oval(13 + s + Math.cos(i * 0.7) * 5, 8 + Math.sin(i * 0.7) * 5, 2, 2, GOLD); p.oval(13 + s, 8, 3.4, 3.4, W2); }
    else if (kind === 'carrot') { p.box(10, 33, 6, 3, fruit); p.dot(11, 33, C('#f7b458')); }
    else if (kind === 'pumpkin') { p.oval(18, 32, 5, 3.8, fruit); p.oval(16, 31, 1.6, 2.4, C('#f7b458')); }
    else for (const [x, y] of [[8, 28], [18, 25], [10, 21], [17, 31]] as const) { if (kind === 'chilli') p.line(x + s, y, x + 1 + s, y + 4, fruit, 2); else { p.oval(x + s, y, 2.4, 2.4, fruit); p.dot(x + s - 1, y - 1, WHITE); } }
  }
  return p.outline(GE);
};
MORE.plot = (_s, _f, arg) => { const p = new Px(24, 18).at(12, 9), wet = arg === 'wet', a = wet ? C('#5a3a34') : C('#8a5a44'), b = wet ? C('#452a28') : C('#6f4538'); p.box(1, 1, 22, 15, b); for (let j = 0; j < 3; j++) { p.box(2, 2 + j * 5, 20, 3, a); for (let i = 0; i < 5; i++) p.dot(3 + i * 4 + j, 3 + j * 5, wet ? b : C('#a06c50')); } return p; };

/** the small pictures in her bag; also what lies on the ground */
const icon = (draw: (p: Px) => void, edge = INK): D => () => { const p = new Px(18, 18).at(9, 15); draw(p); return p.outline(edge); };
const ICON: Record<string, D> = {
  carrot: icon((p) => { p.poly([[4, 13], [11, 5], [13, 8]], C('#ee8a3a')); p.line(12, 6, 15, 2, G1, 2); p.line(12, 6, 16, 5, G3); }),
  mushroom: icon((p) => { p.box(7, 9, 4, 6, CREAM); p.oval(9, 7, 6, 4, C('#b5764a')); p.dot(7, 5, CREAM); p.dot(11, 6, CREAM); }),
  egg: icon((p) => { p.oval(9, 9, 4.4, 5.6, C('#f3dcc0')); p.oval(8, 7, 2, 2.4, WHITE); }),
  stick: icon((p) => { p.line(3, 13, 14, 4, W2, 2.4); p.line(8, 9, 8, 5, W2); p.line(4, 12, 13, 5, W3); }),
  flower: icon((p) => { p.line(9, 15, 9, 9, G1, 2); for (const [x, y] of [[6, 6], [12, 6], [9, 3], [9, 9]] as const) p.oval(x, y, 2.4, 2.4, WHITE); p.oval(9, 6, 1.8, 1.8, GOLD); }),
  feather: icon((p) => { p.poly([[4, 14], [6, 6], [13, 2], [12, 9]], C('#6f9fd0')); p.line(3, 15, 13, 3, WHITE); }),
  fish: icon((p) => { p.oval(8, 9, 5.4, 3.4, C('#7fa8c0')); p.poly([[12, 9], [16, 5], [16, 13]], C('#5f8fa8')); p.dot(5, 8, INK); p.line(6, 11, 11, 11, WHITE); }),
  boot: icon((p) => { p.box(6, 3, 5, 9, W2); p.box(6, 10, 9, 4, W2); p.box(5, 2, 7, 2, CREAM); }),
  slipper: icon((p) => { p.oval(9, 11, 6.4, 3, W3); p.poly([[8, 12], [9, 6], [15, 9], [15, 12]], C('#3f6fa8')); p.line(9, 7, 15, 9, GOLD); }),
  date: icon((p) => { p.oval(7, 10, 2.8, 4, C('#8a4426')); p.oval(12, 9, 2.8, 4, C('#a8562c')); p.line(9, 5, 11, 2, W2); p.dot(6, 8, C('#d98f5a')); p.dot(11, 7, C('#d98f5a')); }),
  olive: icon((p) => { p.oval(6, 10, 2.8, 3.4, C('#5a6b3a')); p.oval(12, 11, 2.8, 3.4, C('#4a3a5a')); p.line(4, 5, 14, 3, C('#8fa578'), 2.4); p.dot(5, 9, C('#a8bb7a')); }),
  thistle: icon((p) => { p.line(9, 15, 9, 9, G1, 2); p.oval(9, 9, 3, 2.4, G1); for (let i = -2; i <= 2; i++) p.line(9, 8, 9 + i * 2, 2, C('#b05fb0'), 1.4); }),
  letter: icon((p) => { p.box(3, 5, 13, 9, WHITE); p.line(3, 5, 9, 10, C('#c3b9d2')); p.line(15, 5, 9, 10, C('#c3b9d2')); p.oval(9, 10, 1.8, 1.8, RED); }),
  scroll: icon((p) => { p.box(4, 4, 10, 10, CREAM); p.box(3, 3, 12, 2, W3); p.box(3, 13, 12, 2, W3); p.line(6, 7, 11, 7, INK); p.line(6, 9, 10, 9, INK); p.oval(11, 11, 1.6, 1.6, RED); }),
  cone: icon((p) => { p.oval(9, 9, 4, 5.6, W2); for (let i = 0; i < 9; i++) p.over(6 + (i % 3) * 3 + (i % 2), 5 + Math.floor(i / 3) * 4, W3); }),
  berry: icon((p) => { for (const [x, y] of [[6, 9], [11, 8], [9, 12], [13, 12]] as const) { p.oval(x, y, 2.6, 2.6, C('#6a3a7a')); p.dot(x - 1, y - 1, C('#b79be0')); } p.line(9, 6, 11, 2, G1, 2); }),
  wood: icon((p) => { p.line(3, 11, 14, 8, W1, 4.4); p.oval(14, 8, 2.2, 2.6, W3); p.line(3, 6, 13, 13, W2, 3); }, WE),
  bowl: icon((p) => { p.oval(9, 9, 6.6, 5, C('#6f9fd0')); p.box(2, 3, 15, 6, 0); p.oval(9, 8, 6.6, 2.2, CREAM); p.oval(9, 8, 5, 1.4, C('#d98f4a')); p.line(11, 7, 15, 1, W2); p.line(12, 8, 17, 3, W2); }),
  chilli: icon((p) => { p.line(5, 4, 8, 11, C('#e0362c'), 3.6); p.line(8, 11, 13, 13, C('#e0362c'), 2.4); p.line(4, 2, 5, 4, G1, 2); p.dot(5, 6, PINK); }),
  coconut: icon((p) => { p.oval(9, 9, 5.6, 5.4, W2); p.oval(8, 8, 3.6, 3.4, W1); p.dot(10, 7, INK); p.dot(12, 9, INK); p.dot(10, 10, INK); }),
  shell: icon((p) => { p.oval(9, 8, 5.4, 5, PINK); for (let i = -2; i <= 2; i++) p.line(9, 13, 9 + i * 2.4, 4, WHITE); p.box(7, 12, 5, 2, C('#cf7090')); }),
  blossom: icon((p) => { for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; p.oval(9 + Math.cos(a) * 3.6, 8 + Math.sin(a) * 3.6, 2.8, 2.8, WHITE); } p.oval(9, 8, 2.2, 2.2, GOLD); }),
  corn: icon((p) => { p.oval(9, 7, 3, 5.6, GOLD); for (let i = 0; i < 8; i++) p.over(7 + (i % 3) * 2, 3 + i, C('#f8df92')); p.line(9, 15, 5, 7, G1, 2.4); p.line(9, 15, 13, 7, G1, 2.4); }),
  tomato: icon((p) => { p.oval(9, 9, 5.4, 4.8, RED); p.dot(7, 7, PINK); p.line(6, 4, 12, 4, G1); p.line(9, 2, 9, 5, G1); }),
  strawberry: icon((p) => { p.poly([[4, 6], [14, 6], [9, 15]], C('#d9384a')); p.oval(9, 6, 5, 2.4, C('#d9384a')); p.dot(7, 8, GOLD); p.dot(11, 8, GOLD); p.dot(9, 11, GOLD); p.line(5, 4, 13, 4, G1, 2); }),
  sunflower: icon((p) => { for (let i = 0; i < 9; i++) p.oval(9 + Math.cos(i * 0.7) * 4.6, 8 + Math.sin(i * 0.7) * 4.6, 2, 2, GOLD); p.oval(9, 8, 3.4, 3.4, W2); }),
  pumpkin: icon((p) => { p.oval(9, 10, 6.4, 4.6, C('#ee8d3a')); p.line(9, 6, 9, 14, C('#c9602c')); p.line(5, 7, 5, 13, C('#c9602c')); p.box(8, 3, 3, 3, G1); }),
  seed: icon((p) => { p.box(4, 3, 11, 12, CREAM); p.box(4, 3, 11, 3, G1); p.oval(9, 10, 2.4, 2.8, G3); p.line(9, 13, 9, 8, G2); }),
  key: icon((p) => { p.oval(6, 7, 3.6, 3.6, GOLD); p.oval(6, 7, 1.6, 1.6, 0); p.line(9, 8, 15, 12, GOLD, 2); p.line(13, 11, 12, 14, GOLD); }),
  hat: icon((p) => { p.oval(9, 12, 7, 2.4, W3); p.oval(9, 8, 4.4, 4, W3); p.line(5, 10, 13, 10, RED); }),
  shades: icon((p) => { p.box(2, 6, 14, 1, INK); p.oval(6, 8, 3, 2.6, INK); p.oval(13, 8, 3, 2.6, INK); p.dot(5, 7, WHITE); p.dot(12, 7, WHITE); }, C('#7c8292')),
  pebble: icon((p) => { p.oval(9, 10, 5.4, 3.6, S2); p.oval(8, 9, 3, 1.8, S3); }),
  secret: icon((p) => { p.box(4, 4, 10, 9, CREAM); p.box(3, 3, 12, 2, W2); p.box(3, 12, 12, 2, W2); p.box(8, 3, 2, 11, RED); p.oval(9, 8, 2, 2, GOLD); }),
  curtain: icon((p) => { p.box(2, 2, 15, 2, W3); for (let i = 0; i < 6; i++) p.box(3 + i * 2, 4, 2, 11 - (i % 2), i % 2 ? RED : C('#a8323c')); for (const y of [7, 11]) p.line(3, y, 14, y, GOLD); }),
  honey: icon((p) => { p.box(4, 6, 10, 9, GOLD); p.box(3, 3, 12, 3, W3); p.box(6, 8, 6, 4, CREAM); }),
};
export const ICONS = Object.keys(ICON);
/** what an item is drawn as; a packet for everything that starts with seed: */
export const iconOf = (id: string) => (id.startsWith('seed:') ? 'seed' : ICON[id] ? id : 'pebble');
MORE.item = (s, f, arg = '') => (ICON[iconOf(arg)] ?? ICON.pebble)(s, f);
export const THINGS = Object.keys(MORE);
alsoDraw(MORE);
