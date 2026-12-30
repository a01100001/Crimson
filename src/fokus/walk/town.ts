import { alsoDraw, thing, type Season } from '../yard/farm';
import { C, Px, blend, rnd } from '../yard/px';

// A hotel, a street with four houses, and what else stands about.
const WHITE = C('#fdfaff'), INK = C('#3a2b40'), RED = C('#c23a44'), GOLD = C('#e6b84c'), PINK = C('#ee9fb0'), LIT = C('#ffd98a'), CREAM = C('#f0dcb8'), PAPER = C('#fbf3df');
const W1 = C('#a8744a'), W2 = C('#7c4f35'), W3 = C('#c9945f'), WE = C('#4b2d2c'), S1 = C('#c9b79a'), S2 = C('#a8937a'), S3 = C('#e0d2b6'), G1 = C('#4f9a52'), G2 = C('#34734a'), G3 = C('#86c65e');
const SKY = C('#9fd0e6'), GLASS = C('#cdeaf4'), WARM = C('#d7f0f4');

const HOUSES: Record<string, { wall: string; roof: string; sign: number; name: (p: Px) => void }> = {
  bakery: { wall: '#f0d9b0', roof: '#a8563a', sign: W2, name: (p) => { p.oval(33, 47, 4, 2.4, C('#d9974a')); p.line(31, 46, 35, 46, C('#f3cf94')); } },
  tea: { wall: '#d9e4dc', roof: '#5a6f7a', sign: C('#2f6d6a'), name: (p) => { p.box(30, 45, 6, 5, WHITE); p.line(36, 46, 38, 48, WHITE); p.line(32, 43, 33, 41, WHITE); } },
  hats: { wall: '#e6c9c2', roof: '#7a4a5a', sign: C('#6a2d4c'), name: (p) => { p.oval(33, 48, 5, 1.6, CREAM); p.box(31, 44, 5, 4, CREAM); p.box(31, 47, 5, 1, RED); } },
  cheese: { wall: '#ece2c4', roof: '#6a7a4a', sign: C('#4a6a3a'), name: (p) => { p.poly([[28, 49], [38, 49], [38, 44]], GOLD); p.dot(35, 48, C('#b98a35')); } },
};
alsoDraw({
  /** a hotel, with snow on it in the winter */
  hotel: (s: Season, f: number, arg?: string) => {
    const p = new Px(190, 146).at(95, 142), lit = arg === 'lit', snow = s === 'winter', wall = C('#e9d9bf'), w2 = C('#d2bd9d'), beam = C('#6d4a3a');
    p.box(12, 70, 166, 72, wall); p.box(128, 70, 50, 72, w2); for (let i = 0; i < 160; i++) p.over(14 + rnd(i, 301) * 162, 72 + rnd(i, 302) * 68, i % 2 ? C('#f6ead4') : C('#d9c6a6'));
    p.box(12, 104, 166, 4, beam); for (const x of [12, 52, 134, 174]) p.box(x, 70, 4, 72, beam); for (const x of [18, 140]) { p.line(x, 103, x + 32, 74, beam, 2); p.line(x, 74, x + 32, 103, beam, 2); }
    p.box(8, 126, 174, 16, S2); for (let j = 0; j < 3; j++) for (let i = 0; i < 25; i++) p.box(9 + i * 7 + (j % 2) * 3, 127 + j * 5, 6, 4, [S1, S2, S3][Math.floor(rnd(i, j + 303) * 3)]);
    // the roof
    p.poly([[0, 76], [28, 26], [162, 26], [190, 76]], C('#8a4a3c')); for (let r = 0; r < 9; r++) for (let i = 0; i < 40; i++) { const x = 2 + i * 5 + (r % 2) * 2, y = 29 + r * 5; if (p.get(x, y) === C('#8a4a3c')) { p.line(x, y, x + 3, y, C('#6b362e')); p.over(x + 1, y - 2, C('#a8604c')); } }
    if (snow) { p.poly([[14, 52], [28, 24], [162, 24], [176, 52], [160, 45], [140, 50], [118, 42], [70, 43], [48, 50], [30, 45]], WHITE); for (let i = 0; i < 40; i++) p.over(24 + rnd(i, 304) * 140, 27 + rnd(i, 305) * 14, C('#dbe6f5')); }
    p.line(0, 76, 190, 76, W2, 4); if (snow) for (let i = 0; i < 24; i++) p.line(6 + i * 8, 78, 6 + i * 8, 80 + ((i * 7) % 5), SKY);
    // a window in it
    p.poly([[72, 30], [118, 30], [128, 62], [62, 62]], W2); p.poly([[75, 33], [115, 33], [123, 59], [67, 59]], lit ? LIT : C('#ffe79a')); p.poly([[80, 33], [92, 33], [82, 59], [68, 59]], lit ? C('#fff3cf') : WHITE); p.line(95, 33, 95, 59, W2, 2); p.line(70, 46, 120, 46, W2, 2);
    if (f % 2 && !lit) for (const [x, y] of [[112, 38], [86, 52]] as const) { p.line(x - 3, y, x + 3, y, WHITE); p.line(x, y - 3, x, y + 3, WHITE); }
    p.box(146, 10, 14, 26, S2); p.box(144, 7, 18, 4, snow ? WHITE : S1);
    // rooms
    for (const x of [32, 64, 126, 154]) { p.box(x - 8, 80, 17, 19, beam); p.box(x - 6, 82, 13, 15, lit ? LIT : SKY); p.line(x, 82, x, 96, beam); p.line(x - 6, 89, x + 6, 89, beam); if (!lit) p.dot(x - 4, 84, WHITE); p.box(x - 9, 98, 19, 3, snow ? WHITE : W3); }
    for (const x of [32, 154]) { p.box(x - 9, 110, 19, 15, beam); p.box(x - 7, 112, 15, 13, lit ? LIT : SKY); p.line(x, 112, x, 124, beam); }
    p.box(78, 106, 34, 36, W2); p.box(81, 109, 13, 33, C('#a8323c')); p.box(96, 109, 13, 33, C('#a8323c')); for (const x of [83, 98]) p.box(x, 112, 9, 14, lit ? LIT : GLASS); p.dot(92, 128, GOLD); p.dot(98, 128, GOLD); p.poly([[70, 107], [120, 107], [114, 99], [76, 99]], C('#8f2a3a')); if (snow) p.poly([[74, 101], [116, 101], [113, 97], [77, 97]], WHITE);
    p.box(74, 90, 42, 8, C('#2f5f5c')); p.oval(83, 94, 2.4, 2.4, WARM); for (let i = 0; i < 3; i++) p.line(90 + i * 7, 92, 90 + i * 7 + 2, 96, WHITE, 1.6);
    p.box(72, 140, 46, 3, S3); p.outline(WE);
    for (let i = 0; i < 4; i++) p.oval(154 + Math.sin(i * 1.7 + f) * 3 + i, 4 - i * 0.4, 3, 2, WHITE);
    return p;
  },
  /** it bubbles by itself */
  tub: (s, f) => {
    const p = new Px(66, 48).at(32, 40), snow = s === 'winter'; p.oval(32, 28, 28, 13, W2); p.box(4, 28, 57, 6, W2); p.oval(32, 34, 28, 12, W2); for (let i = 0; i < 11; i++) p.line(7 + i * 5, 32, 7 + i * 5, 41 - Math.abs(i - 5) * 0.4, W1, 2); p.oval(32, 26, 28, 12, W3); p.oval(32, 26, 24, 9.4, C('#3f9fb4')); p.oval(32, 27, 22, 8, C('#6fc4cf'));
    for (let i = 0; i < 12; i++) p.oval(14 + rnd(i, 311 + f) * 36, 21 + rnd(i, 313 + f) * 11, 1.6 + (i % 2), 1.2, i % 3 ? WHITE : WARM); if (snow) for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.28; p.oval(32 + Math.cos(a) * 26, 26 + Math.sin(a) * 11, 3, 1.4, WHITE); }
    p.outline(WE); for (let i = 0; i < 6; i++) p.oval(16 + i * 6.4 + (f % 2) * 2, 15 - ((i * 5 + f * 3) % 12), 2.4, 1.8, WHITE); return p;
  },
  /** arg: whose door it is */
  town: (s, _f, arg = '') => {
    const [who, lamp] = arg.split('-'), h = HOUSES[who] ?? HOUSES.tea, lit = lamp === 'lit', p = new Px(66, 92).at(33, 88), wall = C(h.wall), roof = C(h.roof), snow = s === 'winter';
    p.box(8, 34, 50, 54, wall); p.box(44, 34, 14, 54, blend(wall, INK, 0.12)); p.poly([[2, 38], [33, 6], [64, 38]], roof); for (let r = 0; r < 6; r++) for (let i = 0; i < 14; i++) { const x = 4 + i * 5 + (r % 2) * 2, y = 11 + r * 5; if (p.get(x, y) === roof) p.line(x, y, x + 3, y, blend(roof, INK, 0.3)); } if (snow) p.poly([[8, 32], [33, 5], [58, 32], [48, 28], [40, 20], [33, 15], [26, 21], [18, 28]], WHITE);
    p.oval(33, 27, 5, 5, W2); p.oval(33, 27, 3.4, 3.4, lit ? LIT : SKY); p.box(10, 42, 46, 10, h.sign); h.name(p); for (const x of [14, 46]) for (let i = 0; i < 2; i++) p.line(x + i * 4, 46, x + i * 4 + 2, 46, CREAM);
    p.box(12, 57, 22, 18, W2); p.box(14, 59, 18, 14, lit ? LIT : C('#ffe9b8')); for (let i = 0; i < 3; i++) p.oval(18 + i * 5, 70, 2.4, 2.2, [C('#d9974a'), CREAM, RED][i]); p.box(10, 75, 26, 3, snow ? WHITE : W3); p.box(40, 58, 13, 30, W2); p.box(42, 60, 9, 28, h.sign); p.box(43, 62, 7, 8, lit ? LIT : SKY); p.dot(49, 76, GOLD);
    for (let i = 0; i < 6; i++) p.poly([[11 + i * 4, 53], [15 + i * 4, 53], [14.5 + i * 4, 57], [11.5 + i * 4, 57]], i % 2 ? WHITE : h.sign); p.box(38, 86, 17, 2, S3); return p.outline(WE);
  },
  /** two chairs and two glasses */
  teatable: (s) => { const p = new Px(46, 34).at(22, 31); for (const x of [6, 36]) { p.box(x, 12, 3, 17, W2); p.box(x === 6 ? 6 : 30, 20, 9, 3, W3); } p.oval(22, 17, 10, 3.6, W3); p.oval(22, 16, 9, 2.8, s === 'winter' ? WHITE : CREAM); p.line(22, 20, 22, 29, W2, 2); p.line(17, 30, 27, 30, W2, 2); for (const x of [18, 25]) { p.box(x, 9, 3, 6, C('#a4552c')); p.box(x, 9, 3, 1, WHITE); p.oval(x + 1, 15, 3, 1, PINK); } return p.outline(WE); },
  /** light on the ground, with the shadow of a window in it; only by day */
  sunpatch: (_s, f) => { const p = new Px(84, 50).at(42, 25); for (let y = 0; y < 44; y++) for (let x = 0; x < 62; x++) { const X = x + 4 + Math.floor((44 - y) * 0.35), e = Math.min(x, 61 - x, y, 43 - y), bar = Math.abs(x - 30) < 2 || Math.abs(y - 21) < 2; if (e < 2 && (x + y) % 2) continue; if (!bar) p.dot(X, y + 3, (x * 3 + y * 5 + f * 3) % 23 === 0 ? WHITE : (x + y) % 7 < 3 ? C('#ffe9a0') : C('#ffdf86')); } return p; },
  /** arg: which word is on it */
  poster: (_s, _f, arg = 'missing') => { const p = new Px(32, 44).at(16, 41); p.box(15, 20, 3, 22, W2); p.box(3, 2, 26, 27, PAPER); p.box(5, 4, 22, 5, arg === 'lost' ? C('#3f6fa8') : RED); for (let i = 0; i < (arg === 'lost' ? 4 : 7); i++) p.box(7 + i * 3 - (arg === 'lost' ? -4 : 0), 5, 2, 3, WHITE); p.box(13, 11, 6, 10, C('#cf3a42')); p.oval(18, 21, 4, 2.6, C('#cf3a42')); p.box(13, 11, 6, 3, C('#a82a36')); for (let i = 0; i < 2; i++) p.line(7, 25 + i * 2, 24 - i * 5, 25 + i * 2, C('#a89a86')); for (const x of [4, 27]) p.dot(x, 3, GOLD); return p.outline(WE); },
  /** a tree with something on */
  firwarm: (s, f) => { const p = new Px(70, 96).at(34, 90); p.blit(thing('fir', s, f), 34, 90); const c = C('#8f4a6a'), d = C('#a8607f'); const b = new Px(70, 96); b.poly([[24, 56], [44, 56], [50, 78], [18, 78]], c); for (let y = 58; y < 78; y += 3) b.line(20, y, 48, y, d); b.line(34, 56, 34, 78, C('#6a2d4c')); for (let i = 0; i < 4; i++) b.dot(32, 59 + i * 5, GOLD); b.line(24, 58, 13, 70, c, 7); b.line(44, 58, 55, 70, c, 7); b.box(18, 76, 33, 3, d); b.outline(C('#4a1f38')); p.blit(b, 0, 0); return p; },
  /** wool. It's going somewhere */
  thread: () => { const p = new Px(70, 24).at(35, 14); for (let x = 0; x < 62; x++) { const y = 12 + Math.sin(x / 7) * 5 + Math.sin(x / 3) * 1.4; p.dot(4 + x, y, RED); if (x % 3 === 0) p.dot(4 + x, y + 1, C('#8f2a3a')); } return p; },
  /** a chair for somebody important: a wheelbarrow, and every fork in the house */
  forkthrone: () => { const p = new Px(48, 58).at(23, 54), F = C('#b9bfca'), D = C('#7c8292'); for (let i = 0; i < 9; i++) { const a = -1.57 + (i - 4) * 0.24, x = 23 + Math.cos(a) * 24, y = 32 + Math.sin(a) * 27; p.line(23 + (i - 4) * 1.6, 34, x, y, i % 2 ? F : D, 1.8); for (const q of [-2, 0, 2]) p.line(x + q, y, x + q + Math.cos(a) * 3, y - 5, i % 2 ? WHITE : F); } p.poly([[8, 32], [38, 32], [34, 46], [13, 46]], C('#4f8f6b')); p.poly([[8, 32], [38, 32], [37, 35], [9, 35]], C('#7fbf8f')); p.oval(23, 32, 10, 3, RED); p.oval(23, 31, 8, 2, C('#e8646a')); p.line(34, 40, 46, 36, W2, 2.4); p.line(14, 46, 12, 53, W2, 2.4); p.oval(30, 49, 5, 5, INK); p.oval(30, 49, 2, 2, F); return p.outline(INK); },
  /** a small stone */
  stone: () => { const p = new Px(22, 24).at(11, 21); p.box(5, 7, 12, 14, S1); p.oval(11, 7, 6, 5, S1); p.box(5, 7, 3, 14, S3); p.line(8, 10, 14, 10, S2); p.line(8, 13, 13, 13, S2); p.oval(5, 20, 2, 1.6, WHITE); p.dot(5, 20, GOLD); p.oval(17, 20, 2, 1.6, PINK); return p.outline(C('#5f4a44')); },
  /** a house that was a box */
  boxhouse: (_s, _f, arg) => { const p = new Px(62, 54).at(30, 50), a = C('#c99a62'), b = C('#a87c4a'), lit = arg === 'lit'; p.box(8, 22, 44, 28, a); p.box(40, 22, 12, 28, b); p.poly([[2, 24], [14, 8], [58, 8], [58, 24]], C('#d9ae78')); p.line(2, 24, 58, 24, b, 2); p.box(28, 9, 5, 14, C('#e6cfa0')); for (const [x, y] of [[13, 27], [23, 27], [33, 27], [13, 37]] as const) { p.box(x, y, 6, 6, W2); p.box(x + 1, y + 1, 4, 4, lit ? LIT : C('#ffe9b8')); } p.box(26, 38, 8, 12, W2); p.dot(32, 44, GOLD); for (let i = 0; i < 6; i++) p.line(38 + i * 2, 40, 38 + i * 2, 43, RED); p.oval(50, 10, 3, 2, WHITE); return p.outline(WE); },
  /** a red car */
  fastcar: () => { const p = new Px(76, 34).at(37, 31); p.poly([[3, 22], [14, 15], [28, 13], [38, 6], [52, 7], [60, 14], [72, 17], [73, 26], [3, 26]], C('#d02a34')); p.poly([[31, 13], [39, 8], [44, 8], [44, 14]], SKY); p.poly([[46, 8], [51, 9], [57, 14], [46, 14]], SKY); p.line(5, 21, 70, 19, C('#f0666a')); p.box(3, 24, 70, 3, C('#8f1d28')); p.box(4, 19, 5, 3, LIT); for (const x of [17, 58]) { p.oval(x, 26, 6, 6, INK); p.oval(x, 26, 3, 3, C('#b9bfca')); } return p.outline(INK); },
  /** where the hot water comes out by itself */
  spring: (_s, f) => { const p = new Px(56, 50).at(28, 42); for (let i = 0; i < 9; i++) p.oval(28 + Math.cos(i * 0.7) * 19, 32 + Math.sin(i * 0.7) * 8, 5, 3.6, i % 2 ? S1 : S2); p.oval(28, 32, 16, 6.4, C('#4fb0bc')); p.oval(28, 32, 13, 4.6, C('#8fd9dc')); for (let i = 0; i < 5; i++) p.oval(20 + rnd(i, 321 + f) * 16, 30 + rnd(i, 323) * 4, 1.4, 1, WHITE); for (const [x, y] of [[8, 36], [47, 37], [42, 24]] as const) { p.line(x, y, x - 2, y - 6, G2); p.line(x, y, x + 2, y - 7, G1); p.line(x, y, x + 4, y - 4, G3); } p.outline(C('#5f4a44')); for (let i = 0; i < 6; i++) p.oval(18 + i * 4 + Math.sin(i + f) * 2, 22 - ((i * 7 + f * 4) % 18), 2.4, 1.8, WHITE); return p; },
});
