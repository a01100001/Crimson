import { alsoIn } from '../yard/cast';
import { alsoDraw } from '../yard/farm';
import { C, Px, tone } from '../yard/px';

// What the long story needs: lamps that can go out, a flame to carry, a page
// that won't lie still, and two winds, one cold and one warm.
const INK = C('#3a2b40'), WHITE = C('#fdfaff'), GOLD = C('#e6b84c'), RED = C('#c23a44'), PAPER = C('#fbf3df'), PAPER2 = C('#dccba8'), IRON = C('#4a4358'), IRON2 = C('#6d6480');
const LIT = C('#ffe9a8'), F1 = C('#fff3cf'), F2 = C('#ffc64a'), F3 = C('#f0813a');
const { sin, cos, PI } = Math;

const fire = (p: Px, x: number, y: number, k: number, f: number) => { const d = [0, 1, 0, -1][f % 4]; p.poly([[x - 3 * k, y], [x + 3 * k, y], [x + 2 * k, y - 4 * k], [x + d, y - 8 * k], [x - 2 * k, y - 4 * k]], F3); p.oval(x, y - 1.6 * k, 2.6 * k, 2.4 * k, F3); p.oval(x, y - 1.8 * k, 1.8 * k, 2.4 * k, F2); p.oval(x, y - 1.2 * k, 1 * k, 1.4 * k, F1); };
alsoDraw({
  /** an old iron lamp with a roof, taller than she is */
  beacon: (_s, f, arg) => {
    const p = new Px(26, 60).at(13, 56), low = arg === 'low', on = arg === 'lit' || low;
    p.box(11, 26, 4, 30, IRON); p.box(12, 26, 1, 30, IRON2); p.box(8, 52, 10, 4, IRON); p.box(6, 55, 14, 3, IRON); p.box(8, 38, 10, 2, IRON); p.line(8, 38, 5, 33, IRON); p.line(17, 38, 20, 33, IRON); p.dot(5, 32, GOLD); p.dot(20, 32, GOLD);
    p.box(6, 11, 14, 14, low ? C('#c9a878') : on ? LIT : C('#7f8fa6')); if (low) { p.box(8, 17, 10, 7, C('#e0b060')); fire(p, 13, 23, f % 2 ? 0.55 : 0.7, f); } else if (on) { p.box(8, 13, 10, 11, C('#ffd97a')); fire(p, 13, 22, 1.1, f); } else { p.line(8, 21, 13, 14, C('#a9b8ca')); p.box(12, 20, 2, 4, C('#53465f')); if (f % 2) p.dot(13, 18, C('#c9c2d4')); }
    p.box(5, 11, 2, 15, IRON); p.box(19, 11, 2, 15, IRON); p.box(5, 24, 16, 2, IRON); p.poly([[3, 11], [23, 11], [16, 4], [10, 4]], IRON); p.line(6, 10, 11, 5, IRON2); p.box(12, 1, 2, 4, IRON); p.dot(12, 0, GOLD);
    return p;
  },
  /** what the night shift puts up: a small lantern on a crooked stick */
  lantern: (_s, f) => { const p = new Px(20, 34).at(10, 31), W = C('#7c4f35'); p.line(9, 31, 10, 10, W, 2); p.line(10, 10, 15, 8, W, 2); p.box(12, 9, 6, 1, IRON); p.box(12, 10, 6, 7, LIT); fire(p, 15, 16, 0.6, f); p.box(12, 17, 6, 1, IRON); p.dot(15, 7, IRON); p.box(7, 30, 7, 1, C('#5b8a3c')); return p.outline(INK); },
  /** somebody made it in his break */
  snowmoth: () => { const p = new Px(34, 36).at(17, 33), a = C('#f7faff'), b = C('#cfdcee'); p.oval(7, 16, 6, 8, b); p.oval(27, 16, 6, 8, b); p.oval(17, 25, 9, 8, a); p.oval(17, 13, 7, 6, a); p.oval(19, 28, 6, 4, b); p.box(11, 5, 12, 4, C('#f2b632')); p.box(9, 8, 16, 2, C('#f2b632')); p.box(14, 3, 6, 2, C('#ffd76a')); p.dot(14, 13, INK); p.dot(20, 13, INK); p.line(17, 15, 21, 16, C('#e07b2c'), 2); p.dot(17, 22, INK); p.dot(17, 26, INK); p.line(12, 5, 9, 1, INK); p.line(22, 5, 25, 1, INK); return p.outline(C('#8193b2')); },
  mothsign: () => { const p = new Px(34, 32).at(17, 29), W = C('#a8744a'); p.box(16, 14, 3, 16, C('#7c4f35')); p.box(3, 3, 29, 14, W); p.box(3, 15, 29, 2, C('#7c4f35')); p.oval(12, 10, 4, 3.4, C('#efe0c4')); p.oval(22, 10, 4, 3.4, C('#efe0c4')); p.box(16, 6, 3, 8, C('#8c6a4a')); p.box(14, 4, 7, 2, C('#f2b632')); return p.outline(INK); },
  /** a letter that hasn't been opened, over the box */
  mail: () => { const p = new Px(16, 12).at(8, 11); p.box(1, 1, 14, 10, PAPER); p.line(1, 1, 8, 6, C('#a8875c')); p.line(14, 1, 8, 6, C('#a8875c')); p.oval(8, 7, 2, 2, RED); return p.outline(INK); },
  /** in a small dish */
  flame: (_s, f) => { const p = new Px(16, 22).at(8, 19); fire(p, 8, 16, 1.25, f); p.box(4, 16, 8, 2, GOLD); p.box(5, 18, 6, 1, C('#a87a2c')); return p; },
  paper: (_s, f) => { const p = new Px(20, 18).at(10, 14), a = f % 2; p.poly(a ? [[3, 5], [15, 2], [17, 11], [5, 14]] : [[2, 3], [14, 5], [16, 13], [4, 12]], PAPER); for (let i = 0; i < 3; i++) p.line(6, (a ? 6 : 5) + i * 3, 13, (a ? 4 : 7) + i * 3, C('#8c7d96')); p.poly(a ? [[15, 2], [17, 11], [14, 8]] : [[14, 5], [16, 13], [12, 11]], PAPER2); return p.outline(C('#8a6b4a')); },
  /** something cold has been standing here */
  frost: () => { const p = new Px(26, 14).at(13, 8), a = C('#dff1fa'), b = C('#b7dbee'); p.oval(13, 7, 11, 5, b); p.oval(12, 6, 8, 3.4, a); for (let i = 0; i < 6; i++) { const q = (i / 6) * PI * 2; p.line(13, 7, 13 + cos(q) * 11, 7 + sin(q) * 5, WHITE); } return p; },
  /** a thing that may have something to do with it */
  clue: () => { const p = new Px(16, 14).at(8, 11); p.oval(7, 6, 4.6, 4.6, C('#bfe3ee')); p.oval(6, 5, 2, 2, WHITE); p.line(10, 9, 14, 13, C('#7c4f35'), 2); return p.outline(INK); },
  cardigan: () => { const p = new Px(18, 16).at(9, 14); p.box(4, 3, 10, 11, RED); p.line(4, 4, 1, 11, RED, 3); p.line(13, 4, 16, 11, RED, 3); p.box(8, 3, 2, 11, C('#8f2440')); p.dot(9, 6, GOLD); p.dot(9, 9, GOLD); p.dot(9, 12, GOLD); return p.outline(INK); },
  /** a chair with a scarf on it: somebody is sitting there, or was */
  windchair: () => { const p = new Px(26, 34).at(13, 31), W = C('#a8744a'), W2 = C('#7c4f35'); p.box(5, 2, 3, 29, W); p.box(18, 2, 3, 29, W); for (const y of [4, 9, 14]) p.box(8, y, 10, 2, W2); p.box(4, 18, 18, 4, W); p.box(4, 21, 18, 1, W2); p.line(7, 8, 20, 11, C('#4f8fb0'), 3); p.line(19, 11, 22, 20, C('#4f8fb0'), 3); p.box(20, 20, 5, 1, WHITE); return p.outline(INK); },
  /** a long row of paper lights, for the garden */
  lights: (_s, f) => { const p = new Px(84, 40).at(42, 37), c = [RED, GOLD, C('#4f8fb0'), C('#7cb558'), C('#ee9fb0')]; p.box(2, 4, 3, 34, C('#7c4f35')); p.box(79, 4, 3, 34, C('#7c4f35')); for (let x = 4; x < 80; x++) p.dot(x, 6 + Math.round(sin(((x - 4) / 76) * PI) * 8), INK); for (let i = 0; i < 7; i++) { const x = 12 + i * 10, y = 8 + Math.round(sin(((x - 4) / 76) * PI) * 8); p.oval(x, y + 4, 3.4, 4, c[(i + (f % 2)) % 5]); p.dot(x - 1, y + 2, WHITE); } return p; },
  /** a windmill on a stick */
  pinwheel: (_s, f) => { const p = new Px(26, 46).at(13, 43), c = [RED, GOLD, C('#4f8fb0'), C('#7cb558')]; p.box(12, 14, 2, 30, C('#7c4f35')); for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2 + (f % 2) * 0.8; p.poly([[13, 13], [13 + cos(a) * 11, 13 + sin(a) * 11], [13 + cos(a + 0.8) * 7, 13 + sin(a + 0.8) * 7]], c[i]); } p.oval(13, 13, 1.6, 1.6, WHITE); return p.outline(INK); },
  /** the crown, on a post, for when she isn't wearing it */
  bucketcrown: () => { const p = new Px(22, 40).at(11, 37); p.box(9, 16, 4, 22, C('#7c4f35')); p.poly([[3, 5], [19, 5], [17, 17], [5, 17]], C('#b9bfca')); p.box(3, 5, 16, 2, C('#e3e7ee')); for (const x of [4, 9, 14]) p.poly([[x, 5], [x + 4, 5], [x + 2, 0]], GOLD); p.dot(11, 11, RED); return p.outline(INK); },
});

/** one curl after another, and somebody in the middle of it */
const gust = (f: number, a: number, b: number, d: number, more: (p: Px, y: number) => void) => {
  const p = new Px(66, 64).at(33, 60), t = (f / 12) * PI * 2, y = Math.round(sin(t) * 2);
  for (let i = 0; i < 7; i++) { const h = 54 - i * 7 + y, r = 7 + i * 2.7, s = sin(t + i * 0.9) * 3; p.oval(33 + s, h, r, 4.2, d); p.oval(33 + s, h - 1, r - 1, 3.2, i % 2 ? a : b); p.line(33 + s - r * 0.6, h, 33 + s + r * 0.4, h + 1, WHITE); }
  p.oval(33, 17 + y, 21, 13, a); p.oval(32, 14 + y, 17, 8, b); p.line(50, 10 + y, 59, 5 + y, a, 4); p.oval(60, 5 + y, 3, 3, b); p.line(15, 12 + y, 7, 15 + y, a, 3);
  more(p, y);
  p.outline(d);
  for (let i = 0; i < 5; i++) { const q = t + (i / 5) * PI * 2; p.dot(33 + cos(q) * 29, 34 + y + sin(q) * 8, b); }
  return p;
};
alsoIn({
  /** The night shift: they go where the light is, and they mend the road to it. What one of them carries is in the state, "hover-2". */
  moth: { fps: 9, draw: (s, f) => {
    const p = new Px(30, 30).at(15, 27), n = Number(s.split('-')[1] ?? 0), up = f % 2 === 0, work = s.startsWith('work'), F = [C('#efe0c4'), C('#d8c3a0'), C('#e6d2c0'), C('#cdb894'), C('#f3e6cf')][n % 5], F2 = tone(F, 0.8), W = [C('#c9a878'), C('#b9a0b4'), C('#b8b48a'), C('#c79a80'), C('#a9b3b0')][n % 5];
    for (const d of [-1, 1]) { const x = 15 + d * 8; if (up) { p.poly([[15 + d * 2, 15], [x + d * 5, 4], [x + d * 5, 13], [x, 17]], W); p.oval(x + d * 2, 9, 1.6, 2, tone(W, 0.7)); } else { p.poly([[15 + d * 2, 14], [x + d * 5, 15], [x + d * 3, 22], [x - d * 2, 20]], W); p.oval(x + d * 2, 18, 1.6, 1.6, tone(W, 0.7)); } }
    p.oval(15, 18, 5.4, 6.6, F); for (const y of [17, 20, 23]) p.box(11, y, 8, 1, F2); p.oval(15, 11, 4.6, 4, F); p.dot(11, 14, C('#fdfaff')); p.dot(15, 15, C('#fdfaff')); p.dot(19, 14, C('#fdfaff'));
    p.box(12, 10, 2, 2, INK); p.box(17, 10, 2, 2, INK); p.dot(12, 10, WHITE); p.dot(17, 10, WHITE);
    const H = n === 0 ? RED : C('#f2b632'); p.oval(15, 7, 5, 3, H); p.box(9, 7, 13, 2, H); p.box(14, 4, 3, 2, tone(H, 1.2)); p.line(11, 5, 7, 1, INK); p.line(19, 5, 23, 1, INK);
    if (n === 0) { p.line(11, 13, 19, 13, C('#53465f')); p.box(20, 15, 6, 8, C('#a8744a')); p.box(21, 16, 4, 6, PAPER); p.dot(22, 18, INK); p.dot(23, 20, INK); }
    else if (n === 1) { const h = work && up ? -5 : 0; p.line(20, 18, 25, 14 + h, C('#7c4f35'), 2); p.box(23, 11 + h, 6, 4, IRON2); }
    else if (n === 2) { p.box(1, 20, 28, 3, C('#a8744a')); p.box(1, 22, 28, 1, C('#7c4f35')); }
    else if (n === 3) { p.poly([[22, 23], [28, 23], [25, 14]], C('#e07b2c')); p.box(23, 19, 4, 1, WHITE); }
    else { p.box(21, 16, 5, 6, LIT); p.box(21, 15, 5, 1, IRON); p.box(21, 22, 5, 1, IRON); p.box(23, 18, 1, 3, F3); }
    return p.outline(INK);
  } },
  /** a cold wind, with eyebrows */
  northwind: { fps: 7, draw: (s, f) => gust(f % 12, C('#a9cfe4'), C('#d3e9f4'), C('#6d93ad'), (p, y) => {
    const low = s === 'sad', blink = f % 24 === 0;
    for (const x of [25, 40]) { p.oval(x, 17 + y, 4, blink ? 1 : 4, WHITE); if (!blink) p.box(x - 1 + (s === 'look' ? 2 : 0), 16 + y + (low ? 1 : 0), 3, 3, INK); }
    p.line(20, (low ? 13 : 10) + y, 29, (low ? 9 : 12) + y, C('#53687c'), 3); p.line(36, (low ? 9 : 12) + y, 45, (low ? 13 : 10) + y, C('#53687c'), 3);
    if (s === 'blow') p.oval(33, 25 + y, 3, 3, INK); else p.line(28, 25 + y, 38, (low ? 26 : 25) + y, INK); p.oval(28, 23 + y, 4, 1.6, WHITE); p.oval(38, 23 + y, 4, 1.6, WHITE);
    p.box(18, 29 + y, 31, 4, C('#c23a44')); p.box(18, 32 + y, 31, 1, C('#8f2440')); p.line(46, 31 + y, 56 + (f % 4), 36 + y + (f % 3), C('#c23a44'), 4);
  }) },
  /** a warm one, who's on her way somewhere */
  southwind: { fps: 9, draw: (s, f) => gust(f % 12, C('#f0a24e'), C('#fbd08a'), C('#a8582c'), (p, y) => {
    for (const x of [25, 40]) { p.oval(x, 17 + y, 4, f % 22 === 0 ? 1 : 4, WHITE); if (f % 22) p.box(x - 1 - (s === 'look' ? 2 : 0), 16 + y, 3, 3, INK); p.line(x - 5, 13 + y, x + 4, 12 + y, INK, 1.6); p.line(x + 4, 12 + y, x + 6, 10 + y, INK); }
    if (s === 'blow') p.oval(33, 25 + y, 3, 3, C('#8f2a3a')); else { p.line(28, 23 + y, 33, 26 + y, C('#8f2a3a'), 1.6); p.line(33, 26 + y, 39, 22 + y, C('#8f2a3a'), 1.6); }
    for (const x of [13, 52]) { p.oval(x, 25 + y, 3.4, 4, GOLD); p.oval(x, 25 + y, 1.8, 2.4, C('#f0a24e')); }
  }) },
});
