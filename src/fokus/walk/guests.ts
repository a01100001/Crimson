import { actor, alsoIn } from '../yard/cast';
import { C, Px } from '../yard/px';

// Whoever comes out of his stories for a walk. They stand here under plain
// names; what they're called is in the text of a place.
const INK = C('#3a2b40'), WHITE = C('#fdfaff'), GOLD = C('#e6b84c'), RED = C('#c23a44'), CREAM = C('#f0dcb8'), PINK = C('#ee9fb0'), W1 = C('#a8744a'), W2 = C('#7c4f35'), W3 = C('#c9945f');
const ICE = C('#a9d9ee'), STEEL = C('#b9bfca'), STEEL2 = C('#7c8292'), LIP = C('#c9606a'), NAVY = C('#232a4d'), FLAME = C('#ffb53a'), LIT = C('#fff3cf');
const { sin, cos, floor, PI } = Math;
/** eyes with their lids half down */
const lids = (p: Px, xs: number[], y: number, skin: number, open = false) => { for (const x of xs) { p.oval(x, y, 2.6, 2.6, WHITE); p.box(x, y, 2, 2, INK); if (!open) p.box(x - 3, y - 3, 6, 3, skin); if (!open) p.line(x - 2, y - 1, x + 2, y - 1, INK); } };
const heart = (p: Px, x: number, y: number, c = PINK) => p.text(['.x.x.', 'xxxxx', '.xxx.', '..x..'], { x: c }, x - 2, y - 2);

alsoIn({
  /** it blows */
  aircon: { fps: 3, draw: (s, f) => {
    const p = new Px(54, 50).at(26, 46), blow = s === 'blow', y = blow && f % 2 ? 1 : 0;
    for (const x of [15, 36]) p.box(x, 38, 3, 7, STEEL2);
    p.box(5, 10 + y, 44, 26, C('#e9edf2')); p.box(5, 10 + y, 44, 3, WHITE); p.box(5, 32 + y, 44, 4, C('#c5ccd6')); p.box(8, 28 + y, 38, 3, C('#8f98a6')); for (let i = 0; i < 9; i++) p.box(9 + i * 4, 28 + y, 2, 3, C('#5d6373'));
    for (const x of [18, 34]) { p.oval(x, 19 + y, 3, 3, WHITE); p.box(x - 1, 19 + y, 2, 2, INK); p.line(x - 4 + (x > 20 ? 6 : 0), 14 + y, x + 2 - (x > 20 ? 4 : 0), 15 + y, INK); }
    p.line(24, 25 + y, 28, 24 + y, INK); p.line(28, 24 + y, 30, 25 + y, INK); p.dot(43, 15 + y, C('#5be6d6')); p.box(41, 17 + y, 5, 1, STEEL2);
    for (let i = 0; i < 8; i++) p.line(8 + i * 5, 36 + y, 8 + i * 5, 38 + y + ((i * 5) % 4), ICE, i % 2 ? 1 : 1.8);
    p.box(3, 6 + y, 48, 5, WHITE); p.oval(14, 6 + y, 7, 2.6, WHITE); p.oval(38, 5 + y, 9, 3, WHITE);
    p.outline(C('#43506b'));
    if (blow) for (let i = 0; i < 5; i++) { const a = (f * 2 + i * 5) % 14; p.dot(8 + i * 9, 36 + a, WHITE); p.dot(9 + i * 9, 36 + a, ICE); }
    return p;
  } },
  /** a very strong machine */
  strongman: { fps: 2, draw: (s, f) => {
    const p = new Px(78, 98).at(39, 94), W = C('#eceae5'), D = C('#3a3d47'), S = C('#cfccc6'), K = C('#b9773a'), y = s === 'walk' ? f % 2 : 0;
    for (const q of [-1, 1]) { const x = 39 + q * 10; p.oval(x, 70 + y, 7, 9, W); p.oval(x + q, 72 + y, 5, 6, S); p.oval(x, 81, 5, 7, W); p.box(x - 5, 86, 4, 7, INK); p.box(x + 2, 86, 4, 7, INK); p.dot(x - 3, 89, STEEL); p.dot(x + 4, 89, STEEL); }
    p.oval(39, 61 + y, 15, 8, D); p.box(26, 55 + y, 27, 3, K);
    p.oval(39, 47 + y, 15, 12, W); for (let j = 0; j < 3; j++) { p.line(39, 44 + j * 4 + y, 39, 46 + j * 4 + y, S); p.line(31, 46 + j * 4 + y, 47, 46 + j * 4 + y, S); }
    for (const q of [-1, 1]) { p.oval(39 + q * 8, 36 + y, 10, 8, W); p.line(39 + q * 2, 42 + y, 39 + q * 14, 42 + y, S); p.oval(39 + q * 20, 33 + y, 8.4, 7.4, W); p.oval(39 + q * 21, 36 + y, 6, 4, S);
      const up = s === 'hand' && q > 0; const ex = 39 + q * 27, ey = up ? 27 : 47; p.line(39 + q * 23, 38 + y, ex, ey + y, W, 9); p.oval(ex, ey + y, 4, 4, D); p.line(ex, ey + y, ex + (up ? 1 : -q * 3), up ? 10 : 59 + y, W, 8); p.oval(ex + (up ? 1 : -q * 3), up ? 7 : 62 + y, 5, 4.6, S); }
    p.oval(39, 38 + y, 3, 3, FLAME); p.oval(39, 38 + y, 1.6, 1.6, LIT);
    p.oval(39, 16 + y, 15, 8, D); p.oval(39, 14 + y, 15, 7.4, W); p.oval(39, 13 + y, 11, 4.6, S); p.oval(39, 12 + y, 11, 4.4, W); p.oval(39, 11 + y, 4, 1.8, K); p.oval(39, 11 + y, 2.4, 1, f % 6 ? FLAME : D); p.box(31, 19 + y, 4, 2, C('#5be6d6')); p.box(44, 19 + y, 4, 2, C('#5be6d6')); p.box(36, 22 + y, 7, 1, C('#7c8292'));
    return p.outline(INK);
  } },
  /** a round bird in a tie */
  calmbird: { fps: 2, draw: (s, f) => {
    const p = new Px(44, 44).at(21, 41), a = C('#ea8330'), d = C('#c4601f'), l = C('#fbe0b0'), y = s === 'shout' ? f % 2 : 0;
    for (const x of [16, 25]) { p.box(x, 36, 2, 4, C('#b5531c')); p.box(x - 2, 40, 6, 1, C('#b5531c')); }
    p.poly([[4, 25], [12, 22], [11, 32]], d); p.oval(21, 26, 13, 11, a); p.oval(22, 29, 9, 8, l); for (let i = 0; i < 6; i++) p.box(17 + (i % 3) * 4, 27 + floor(i / 3) * 4, 2, 1, C('#f3c98a'));
    p.oval(9, 26 + y, 3.4, 6.4, d); p.oval(33, 26 + y, 3.4, 6.4, d); p.oval(21, 13 - y, 9.4, 8, a); for (const q of [-2, 0, 2]) p.line(21 + q, 6 - y, 21 + q * 2, 1 - y, d, 1.6);
    p.oval(17, 11 - y, 3.4, 3.4, WHITE); p.oval(26, 11 - y, 3.4, 3.4, WHITE); p.box(18, 11 - y, 2, 2, INK); p.box(24, 9 - y, 2, 2, INK); p.box(13, 7 - y, 8, 2, a); p.line(14, 9 - y, 20, 9 - y, INK);
    p.poly([[19, 15 - y], [25, 15 - y], [22, 20 - y]], C('#d9531e')); if (s === 'shout') p.box(20, 18 - y, 4, 2, C('#8f2a3a')); p.poly([[20, 22], [24, 22], [25, 31], [22, 33], [19, 31]], C('#2f5f8a')); p.box(20, 21, 5, 2, C('#4a7fae'));
    return p.outline(C('#5a2a1c'));
  } },
  /** a kettle and a lady in a hat, up to the waist in something */
  steamers: { fps: 2, draw: (_s, f) => {
    const p = new Px(66, 56).at(32, 60), a = C('#6fc7d0'), b = C('#4a9aa8'), g = C('#5d7f92'), w = f % 2;
    p.oval(20, 28, 10, 9, a); p.oval(18, 26, 6, 5, C('#a5e2e6')); p.box(11, 33, 18, 2, C('#f3ecdf')); p.oval(20, 18, 6, 2.4, b); p.oval(20, 15, 2, 2, C('#5b3f56')); p.line(10, 24, 5, 28, C('#5b3f56'), 2); p.line(5, 28, 11, 33, C('#5b3f56'), 2); p.line(28, 27, 34, 21, a, 3);
    for (const x of [21, 26]) p.line(x - 1, 26, x + 2, 26, INK); p.line(22, 31, 28, 31, C('#5b3f56'), 2);
    p.oval(43, 28, 7, 8, C('#f3ecdf')); p.oval(50, 28, 3, 7, C('#8fa0a8')); p.poly([[33, 21], [56, 21], [50, 17], [38, 17]], C('#7d9fae')); p.oval(44, 16, 6, 4, C('#7d9fae')); for (let i = 0; i < 5; i++) p.oval(37 + i * 4, 15 - (i % 2) * 2, 1.6, 1.6, C('#cfe3e8')); for (const x of [38, 43]) p.line(x - 1, 27, x + 2, 27, INK); p.box(36, 32, 4, 2, LIP);
    p.box(12, 36, 18, 10, C('#7a5b45')); p.box(36, 35, 17, 11, g); p.line(29, 39, 38, 39, a, 3); p.box(8, 42, 50, 5, 0);
    p.outline(INK);
    for (let i = 0; i < 6; i++) { const q = (f * 3 + i * 6) % 22; p.oval(33 + sin(q * 0.5 + i) * 3, 17 - q * 0.8, 1.4 + (i % 2), 1.2, WHITE); }
    heart(p, 33 + w, 8 - w, PINK);
    for (let i = 0; i < 4; i++) p.dot(37 + i * 5, 33 + ((f * 3 + i * 7) % 9), ICE);
    return p;
  } },
  /** a goose and a cactus */
  pricklypair: { fps: 2, draw: (_s, f) => {
    const p = new Px(66, 60).at(32, 56), w = f % 2; p.blit(actor('goose', 'stand', 0.1)!, 20, 56);
    const q = new Px(66, 60), c = C('#5fa564'), d = C('#48864f');
    q.poly([[42, 44], [60, 44], [57, 56], [45, 56]], C('#c96f45')); q.box(41, 42, 20, 3, C('#dd8a60')); q.oval(51, 28, 8, 15, c); for (const x of [47, 51, 55]) q.line(x, 17, x, 41, d); q.line(44, 32, 34, 34, c, 5); q.line(34, 34, 31, 28, c, 4.4); q.line(58, 30, 62, 24, c, 4); for (let i = 0; i < 12; i++) q.over(45 + ((i * 5) % 13), 17 + i * 2, CREAM); for (let i = 0; i < 5; i++) q.oval(51 + cos(i * 1.26) * 3, 12 + sin(i * 1.26) * 2, 2, 2, C('#f08fb0')); q.dot(51, 12, GOLD);
    for (const x of [46, 51]) q.line(x, 25, x + 2, 25, INK); q.box(43, 29, 4, 2, LIP); q.outline(C('#24462c')); p.blit(q, 0, 0);
    heart(p, 39 - w, 9 + w, LIP); for (let i = 0; i < 3; i++) p.box(8 + i * 17 + w, 8 + ((f * 2 + i * 9) % 30), 2, 1, WHITE);
    return p;
  } },
  /** an old tortoise in a chair, and a pair of gloves */
  oldboss: { fps: 1, draw: (_s, f) => {
    const p = new Px(76, 72).at(37, 68), s = C('#b7ab7e'), r = C('#7d2340');
    for (const q of [-1, 1]) { const y = 34 + ((f + (q > 0 ? 1 : 0)) % 2); const g = new Px(76, 72); g.oval(37 + q * 31, y, 4.4, 5, WHITE); for (let i = 0; i < 4; i++) g.line(37 + q * 31, y, 37 + q * (27 + i * 0.5) , y - 5 + i * 3, WHITE, 2); g.box(37 + q * 31 - 4, y + 5, 9, 3, INK); g.outline(INK); p.blit(g, 0, 0); }
    p.box(14, 34, 46, 28, C('#6a2d3c')); p.oval(37, 26, 21, 20, C('#6a2d3c')); p.oval(37, 28, 17, 17, C('#8a3f50')); for (let i = 0; i < 9; i++) p.dot(26 + (i % 3) * 11, 14 + floor(i / 3) * 8, GOLD); for (const x of [10, 54]) { p.box(x, 38, 10, 24, C('#7a3546')); p.oval(x + 5, 38, 6, 5, C('#8a3f50')); } for (const x of [14, 56]) p.box(x, 62, 4, 5, W2);
    p.oval(37, 34, 15, 14, C('#6d4629')); p.oval(37, 33, 13, 12, C('#8a5f3c')); p.poly([[25, 34], [49, 34], [52, 58], [22, 58]], r); p.poly([[32, 34], [42, 34], [37, 50]], C('#e3d5a4')); p.line(31, 34, 37, 51, C('#c99a3a'), 2); p.line(43, 34, 37, 51, C('#c99a3a'), 2); p.box(24, 50, 27, 2, C('#5e1830')); for (const x of [29, 42]) p.oval(x, 61, 4, 3, C('#d9a441')); for (const x of [22, 51]) p.oval(x, 47, 3, 3, s);
    p.line(37, 34, 37, 24, s, 7); p.oval(37, 20, 9, 7.4, s); p.oval(37, 23, 7, 4, C('#cdc398')); lids(p, [32, 41], 19, C('#93865a')); p.line(31, 26, 42, 26, C('#5f5638')); p.line(28, 28, 31, 30, C('#93865a')); p.line(45, 28, 42, 30, C('#93865a'));
    return p.outline(C('#2b1a22'));
  } },
  /** a young one in a suit. `out`: without his candle */
  youngboss: { fps: 6, draw: (s, f) => {
    const p = new Px(46, 74).at(22, 70), k = C('#9fae6c'), d = C('#7f8e50'), tap = s === 'tap' ? f % 2 : 0;
    p.box(16, 55, 5, 12, NAVY); p.box(24, 55 - tap, 5, 12, NAVY); p.box(14, 66, 8, 3, INK); p.box(24, 66 - tap, 8, 3, INK);
    p.oval(20, 42, 13, 15, C('#4f2d1b')); p.oval(19, 41, 11, 13, C('#7a4a2a')); p.poly([[14, 32], [31, 32], [33, 57], [13, 57]], NAVY); p.poly([[19, 32], [27, 32], [23, 46]], WHITE); p.line(23, 33, 23, 43, C('#8f1d33'), 2); p.line(14, 34, 9, 47, NAVY, 5); p.line(31, 34, 37, 45, NAVY, 5); p.box(34, 43, 6, 2, GOLD); p.box(34, 46, 6, 1, STEEL); p.oval(38, 48, 2.6, 2.6, k); p.oval(8, 49, 2.6, 2.6, k); p.box(6, 45, 5, 2, GOLD);
    p.line(23, 32, 24, 24, k, 6); p.oval(25, 19, 8, 6.6, k); p.oval(28, 22, 5, 3.4, C('#b9c787')); lids(p, [22, 29], 17, d, s === 'tap'); p.line(24, 24, 32, 23, C('#56603a'));
    if (s !== 'out') { p.box(8, 17, 5, 13, LIT); p.box(8, 17, 5, 3, C('#e6d9b0')); p.line(10, 17, 10, 15, INK); }
    p.outline(C('#1b1a2c')); if (s !== 'out') { const h = f % 2; p.poly([[7, 14], [10 + h, 4], [14, 14]], FLAME); p.oval(10.5, 12, 2, 2.6, LIT); }
    return p;
  } },
  /** a red sock; when she runs, without her cardigan */
  shysock: { fps: 4, draw: (s, f) => {
    const p = new Px(30, 38).at(14, 35), c = C('#cf3a42'), d = C('#a82a36'), l = C('#e8646a'), run = s === 'walk', y = run ? f % 2 : 0, warm = !run;
    p.oval(14, 30 - y, 8, 4.6, c); p.oval(20, 30 - y, 5, 4, c); p.oval(9, 30 - y, 4, 4, WHITE); p.box(8, 8 - y, 12, 21, c); p.oval(14, 8 - y, 6, 3, c); p.box(8, 8 - y, 12, 5, d); for (const x of [9, 12, 15, 18]) p.line(x, 8 - y, x, 12 - y, l); p.box(9, 14 - y, 2, 14, l);
    if (warm) { p.box(7, 20, 14, 8, C('#e6b84c')); p.line(14, 20, 14, 27, C('#b98a35')); p.dot(13, 22, WHITE); p.dot(13, 25, WHITE); p.line(8, 21, 4, 25, C('#e6b84c'), 3); p.line(20, 21, 24, 25, C('#e6b84c'), 3); }
    const b = f % 16 === 0; for (const x of [11, 16]) { if (b) p.line(x, 17 - y, x + 1, 17 - y, INK); else { p.box(x, 15 - y, 2, 3, INK); p.dot(x, 15 - y, WHITE); } } p.box(9, 18 - y, 2, 1, PINK); p.box(18, 18 - y, 2, 1, PINK);
    p.line(17, 5 - y, 20, 1 - y + (f % 2), c); // a loose thread, to wave with
    if (run) for (const x of [10, 18]) p.box(x + (f % 2 ? 2 : -1), 33, 2, 2, d);
    return p.outline(C('#4f1722'));
  } },
  /** a tail on its own */
  loosetail: { fps: 3, draw: (_s, f) => {
    const p = new Px(56, 58).at(26, 54), w = sin(f * 0.8) * 3, a = C('#fbf7f2'), b = C('#ddd2dc');
    p.oval(24, 50, 7, 3.6, b); for (let i = 0; i <= 14; i++) { const k = i / 14, x = 24 + sin(k * 2.6) * 7 * (1 - k * 0.2) + w * k, y = 48 - i * 2.8, r = 4 + sin(k * PI) * 8; p.oval(x + 1, y + 1, r, r * 0.8, b); } for (let i = 0; i <= 14; i++) { const k = i / 14, x = 23 + sin(k * 2.6) * 7 * (1 - k * 0.2) + w * k, y = 47 - i * 2.8, r = 3 + sin(k * PI) * 7.4; p.oval(x, y, r, r * 0.8, i > 11 ? C('#f3dcc0') : a); }
    p.box(18 + w * 0.5, 24, 5, 3, INK); p.box(26 + w * 0.5, 24, 5, 3, INK); p.box(22 + w * 0.5, 24, 5, 1, INK); p.dot(19 + w * 0.5, 24, WHITE);
    p.box(38, 43, 13, 9, W1); p.box(38, 46, 13, 1, W3); p.line(42, 43, 42, 40, W2); p.line(47, 43, 47, 40, W2); p.line(42, 40, 47, 40, W2); p.box(41, 48, 4, 3, C('#5a7fb0'));
    return p.outline(C('#4a3a4c'));
  } },
  /** a feather duster */
  featherduster: { fps: 3, draw: (_s, f) => { const p = new Px(28, 46).at(14, 43), w = sin(f * 1.1) * 2; p.line(14, 43, 14, 24, W2, 3); p.oval(14, 43, 2.4, 2, GOLD); p.box(11, 22, 7, 3, GOLD); for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * 0.36; p.line(14, 22, 14 + cos(a) * 11 + w, 20 + sin(a) * 16, [C('#e88aa2'), C('#f2b5c2'), C('#d9707f')][i % 3], 4.4); } p.box(10 + w, 13, 2, 2, INK); p.box(16 + w, 13, 2, 2, INK); return p.outline(C('#5a2338')); } },
  /** an old mole with a mop */
  oldhand: { fps: 2, draw: (s, f) => {
    const p = new Px(54, 60).at(24, 56), a = C('#5b4f58'), l = C('#7a6c75'), V = C('#6f7a4a'), w = f % 2;
    p.oval(18, 53, 4, 2.6, PINK); p.oval(29, 53, 4, 2.6, PINK); p.oval(24, 41, 12, 13, a); p.poly([[13, 30], [35, 30], [38, 50], [10, 50]], V); p.line(24, 31, 24, 49, C('#4f5834')); for (let i = 0; i < 4; i++) p.dot(26, 34 + i * 4, GOLD); p.box(12, 41, 6, 1, C('#4f5834'));
    p.oval(24, 20, 10, 9, a); p.oval(22, 18, 6, 5, l); for (const x of [19, 28]) { p.line(x - 1, 17, x + 1, 17, INK); p.oval(x, 17, 3.4, 3, 0, false); p.oval(x, 17, 3, 2.6, l); p.box(x - 1, 17, 3, 1, INK); } p.line(15, 13, 21, 14, CREAM, 1.6); p.line(27, 14, 33, 13, CREAM, 1.6);
    for (let i = 0; i < 11; i++) { const q = (i / 11) * PI * 2 + w * 0.12; p.line(24, 24, 24 + cos(q) * 5, 24 + sin(q) * 4.4, i % 2 ? PINK : C('#e07f98'), 1.6); } p.oval(24, 24, 1.8, 1.8, C('#c9606a')); p.line(20, 29, 28, 29, INK);
    p.line(34, 34, 41, 38, a, 5); p.oval(42, 38, 3, 2.6, PINK); p.line(12, 34, 8, 43, a, 5); p.oval(8, 45, 3, 2.6, PINK); p.line(43, 20, 43, 52, W1, 2); p.oval(43, 53, 6, 3, C('#cfc6d8')); if (s === 'mop') p.line(37 + w * 2, 55, 49 + w * 2, 55, C('#a79db3'));
    return p.outline(C('#2b222c'));
  } },
  /** a knight with a beard */
  nervousknight: { fps: 3, draw: (s, f) => {
    const p = new Px(58, 60).at(28, 56); p.blit(actor('dent', 'stand', 0.1)!, 28, 56, { tint: C('#c9a45c'), k: 0.28 });
    p.box(19, 19, 18, 7, C('#eec3a4')); for (const x of [23, 31]) p.box(x, 20, 2, 2, INK); p.poly([[18, 25], [38, 25], [36, 36], [28, 41], [20, 36]], C('#c9602c')); for (let i = 0; i < 6; i++) p.line(21 + i * 3, 27, 22 + i * 2.4, 36, C('#a84a20')); p.box(25, 26, 7, 1, C('#5a2a20')); p.outline(INK);
    if (s === 'pfft' && f % 9 < 4) for (let i = 0; i < 4; i++) p.oval(10 - i * 2 - (f % 9), 44 + (i % 2) * 3, 2.4, 1.8, C('#cfe0a8'));
    return p;
  } },
  /** somebody large, asleep in the water */
  snout: { fps: 2, draw: (s, f) => {
    const p = new Px(64, 44).at(31, 36), a = C('#5a8f7a'), l = C('#7fb898'), wake = s === 'ah';
    p.oval(20, 30, 14, 7, a); p.oval(44, 29, 12, 8, a); p.oval(18, 28, 11, 5, l); p.oval(43, 26, 9, 5, l); for (const x of [10, 17]) { p.oval(x, 26, 2, 1.6, INK); } for (const x of [38, 49]) { p.oval(x, 20, 4.4, 4, a); if (wake) { p.oval(x, 20, 3, 3, GOLD); p.box(x, 18, 1, 5, INK); } else p.line(x - 3, 21, x + 3, 21, INK); } p.poly([[53, 21], [60, 15], [57, 26]], l); p.line(33, 23, 30, 17, CREAM, 2.4); p.line(55, 15, 57, 8, CREAM, 2.4);
    p.box(2, 35, 62, 9, 0); p.outline(C('#254438')); for (let i = 0; i < 60; i++) if (i % 5) p.dot(2 + i, 35 + (i + f) % 2, C('#d9f3f6'));
    for (let i = 0; i < 6; i++) { const q = (f * 2 + i * 4) % 20; p.oval(12 + (i % 2) * 7 + sin(q * 0.6) * 2, 22 - q, 1.4 + (q > 9 ? 1 : 0), 1.3, WHITE); }
    return p;
  } },
  /** a mouse with a plant */
  toothless: { fps: 2, draw: (_s, f) => { const p = new Px(40, 34).at(16, 31), a = C('#a99fa4'), l = C('#cfc6cb'); p.line(5, 26, 0, 20 + (f % 2), PINK, 1.6); p.oval(14, 23, 9, 7, a); p.oval(15, 25, 6, 4.4, l); p.oval(20, 13, 7, 6, a); for (const x of [14, 26]) { p.oval(x, 6, 4, 4, a); p.oval(x, 6, 2.4, 2.4, PINK); } p.box(17, 11, 2, 2, INK); p.box(23, 11, 2, 2, INK); p.dot(21, 14, PINK); p.oval(21, 17, 2.4, 1.4, C('#8f2a3a')); p.box(20, 16, 3, 1, PINK); p.box(10, 29, 4, 2, PINK); p.box(17, 29, 4, 2, PINK); p.poly([[28, 24], [36, 24], [35, 31], [29, 31]], C('#c96f45')); for (const [x, y] of [[29, 18], [35, 18], [32, 14]] as const) { p.line(32, 24, x, y, C('#34734a')); p.oval(x, y, 2.4, 1.6, C('#4f9a52')); } return p.outline(INK); } },
});
export const COMPANY = ['aircon', 'strongman', 'calmbird', 'steamers', 'pricklypair', 'oldboss', 'youngboss', 'shysock', 'loosetail', 'featherduster', 'oldhand', 'nervousknight', 'snout', 'toothless'];
