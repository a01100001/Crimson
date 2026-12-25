import { C, Px, tone } from './px';

// Everybody and everything that moves in the garden: what he holds and wears
// (the kit) and who else is about (the cast). One small drawing each. A new
// activity mostly needs words; now and then it needs one more drawing here.

const INK = C('#3a2b40'), WHITE = C('#fdfaff'), CREAM = C('#f0dcb8'), WOOD = C('#a8744a'), WOOD2 = C('#7c4f35'), RED = C('#c23a44'), RED2 = C('#8f2a3a'), GOLD = C('#e6b84c'), GREEN = C('#5da34c'), GREEN2 = C('#3d7a45'), LEAF = C('#8fc85c');
const ORANGE = C('#ee8a3a'), STEEL = C('#b9bfca'), STEEL2 = C('#7c8292'), PINK = C('#ee9fb0'), BLUE = C('#6f9fd0'), TEAL = C('#8fd5c8'), BROWN = C('#a4552c'), LILA = C('#b79be0');
const EDGE = C('#4a3a5a');
const cache = new Map<string, Px>();
const keep = (k: string, f: () => Px) => { let p = cache.get(k); if (!p) cache.set(k, (p = f())); return p; };

// ---------------------------------------------------------------- his things

const KIT: Record<string, () => Px> = {
  carrot: () => { const p = new Px(18, 10).at(6, 5); p.poly([[2, 5], [9, 2], [9, 8]], ORANGE); p.line(5, 4, 5, 6, C('#c9602c')); p.line(10, 5, 15, 2, GREEN); p.line(10, 5, 16, 5, LEAF); p.line(10, 5, 15, 8, GREEN); return p.outline(C('#6c2b30')); },
  leaves: () => { const p = new Px(30, 20).at(15, 12); for (const [x, y, a] of [[8, 9, -0.6], [22, 9, 0.6], [15, 7, 0], [11, 12, -1.1], [19, 12, 1.1]] as const) { const tx = x + Math.sin(a) * 7, ty = y - Math.cos(a) * 7; p.line(x, y + 2, tx, ty, GREEN2, 4); p.line(x, y + 2, tx, ty, LEAF, 2); } p.box(5, 12, 20, 3, WOOD2); return p.outline(C('#274f3d')); },
  rod: () => { const p = new Px(50, 34).at(6, 30); p.line(6, 30, 44, 3, WOOD2, 2); p.line(6, 30, 20, 20, WOOD, 2.4); p.oval(12, 27, 2, 2, STEEL); return p; },
  sword: () => { const p = new Px(12, 34).at(6, 27); p.box(5, 3, 3, 21, WOOD); p.box(5, 3, 1, 21, CREAM); p.dot(6, 2, WOOD); p.box(2, 23, 9, 2, RED); p.box(5, 25, 3, 5, WOOD2); return p.outline(INK); },
  pot: () => { const p = new Px(30, 16).at(14, 12); p.box(4, 3, 20, 9, STEEL2); p.box(4, 3, 7, 9, STEEL); p.box(2, 11, 24, 2, STEEL); p.line(24, 8, 29, 6, INK, 2); p.oval(14, 3, 10, 2, STEEL2); return p.outline(INK); },
  broom: () => { const p = new Px(18, 56).at(9, 30); p.box(8, 12, 2, 40, WOOD); p.box(8, 12, 1, 40, CREAM); p.poly([[3, 1], [14, 1], [12, 14], [5, 14]], GOLD); for (let i = 0; i < 4; i++) p.line(4 + i * 3, 1, 6 + i * 2, 12, C('#b98a35')); p.box(5, 12, 8, 2, RED); p.oval(13, 5, 2.4, 2.4, PINK); p.dot(13, 5, GOLD); return p.outline(INK); },
  mop: () => { const p = new Px(22, 34).at(11, 3); p.box(10, 2, 2, 9, WOOD); for (let i = 0; i < 7; i++) p.line(11, 9, 3 + i * 2.7, 28 - Math.abs(i - 3) * 2, i % 2 ? WHITE : C('#d9d3e4'), 2.6); p.box(8, 8, 7, 3, TEAL); return p.outline(EDGE); },
  leek: () => { const p = new Px(16, 30).at(8, 3); p.box(6, 1, 4, 11, WHITE); p.box(9, 1, 1, 11, C('#cfe3c0')); for (let i = -2; i < 3; i++) p.line(8, 11, 8 + i * 3, 26 - Math.abs(i) * 2, i % 2 ? GREEN2 : LEAF, 2); return p.outline(C('#274f3d')); },
  socktail: () => { const p = new Px(16, 26).at(8, 3); p.box(5, 1, 6, 15, RED); p.box(5, 3, 6, 2, WHITE); p.box(5, 7, 6, 2, WHITE); p.oval(9, 19, 5, 4, RED); p.oval(12, 20, 2, 2.4, WHITE); return p.outline(RED2); },
  paper: () => { const p = new Px(36, 26).at(18, 13); p.box(2, 3, 32, 20, C('#f3ecdc')); p.line(18, 3, 18, 22, C('#c9bda6')); p.box(5, 5, 11, 3, INK); for (let j = 0; j < 5; j++) { p.line(5, 10 + j * 2, 15, 10 + j * 2, C('#a99e8e')); p.line(21, 6 + j * 3, 31, 6 + j * 3, C('#a99e8e')); } p.box(21, 12, 6, 6, C('#8f8494')); return p.outline(INK); },
  book: () => { const p = new Px(24, 18).at(12, 9); p.box(2, 4, 20, 12, RED2); p.box(3, 3, 9, 11, CREAM); p.box(13, 3, 8, 11, WHITE); for (let j = 0; j < 4; j++) { p.line(5, 5 + j * 2, 10, 5 + j * 2, C('#a99e8e')); } p.oval(17, 7, 2.4, 2, ORANGE); p.dot(17, 4, GREEN); return p.outline(INK); },
  boot: () => { const p = new Px(16, 16).at(6, 13); p.box(3, 2, 6, 9, WOOD2); p.box(3, 2, 2, 9, WOOD); p.box(3, 9, 11, 5, WOOD2); p.box(3, 13, 11, 1, INK); p.box(2, 2, 8, 2, CREAM); return p.outline(INK); },
  honey: () => { const p = new Px(12, 12).at(6, 5); p.oval(6, 5, 4, 3.4, GOLD); p.dot(4, 3, WHITE); p.line(6, 8, 6, 11, GOLD, 2); return p.outline(C('#8a5a24')); },
  can: () => { const p = new Px(30, 22).at(14, 11); p.box(8, 7, 13, 11, BLUE); p.box(8, 7, 4, 11, C('#a5c9ea')); p.line(8, 14, 1, 7, BLUE, 2.4); p.oval(2, 6, 2.6, 1.8, STEEL); p.line(20, 8, 25, 10, BLUE, 2); p.line(25, 10, 21, 16, BLUE, 2); p.line(10, 6, 14, 2, BLUE); p.line(14, 2, 19, 6, BLUE); return p.outline(C('#2a3f66')); },
  chain: () => { const p = new Px(8, 26).at(4, 22); for (let i = 0; i < 9; i++) p.box(3 + (i % 2), i * 2, 2, 2, i % 2 ? STEEL2 : STEEL); p.oval(4, 21, 3, 3, RED); return p.outline(INK); },
  scarf: () => { const p = new Px(26, 20).at(12, 5); p.oval(12, 5, 9, 3, RED); p.oval(11, 4, 7, 1.6, C('#d9606a')); p.box(15, 6, 4, 11, RED); p.box(15, 9, 4, 2, CREAM); p.box(15, 14, 4, 2, CREAM); return p.outline(RED2); },
  lily: () => { const p = new Px(18, 12).at(9, 8); p.oval(9, 6, 7, 3.6, GREEN2); p.oval(8, 5, 5.4, 2.4, GREEN); p.oval(9, 3, 2.4, 1.8, PINK); p.dot(9, 2, WHITE); return p.outline(C('#274f3d')); },
  reed: () => { const p = new Px(6, 26).at(3, 24); p.box(2, 1, 2, 24, GREEN2); p.box(2, 1, 1, 24, LEAF); return p; },
  sockear: () => { const p = new Px(14, 20).at(7, 6); p.box(4, 1, 6, 12, TEAL); p.box(4, 3, 6, 2, WHITE); p.oval(7, 14, 4.4, 3.4, TEAL); return p.outline(EDGE); },
  hat: () => { const p = new Px(32, 14).at(15, 10); p.poly([[2, 11], [28, 11], [24, 7], [20, 1], [10, 2], [7, 7]], WOOD2); p.line(2, 11, 29, 11, C('#6a4330'), 2); p.line(8, 8, 23, 8, RED); return p.outline(INK); },
  sack: () => { const p = new Px(26, 26).at(13, 23); p.oval(13, 16, 10, 8, C('#c9a878')); p.oval(11, 14, 6, 5, CREAM); p.box(10, 5, 6, 5, C('#c9a878')); p.line(9, 9, 17, 9, RED); p.box(17, 3, 3, 6, TEAL); p.box(6, 2, 3, 7, RED); return p.outline(WOOD2); },
};
export const KIT_NAMES = Object.keys(KIT);
export const kit = (n: string): Px | null => (KIT[n] ? keep(n, KIT[n]) : null);

// ---------------------------------------------------------------- everybody else

type Look = (state: string, f: number) => Px;
const eyeDot = (p: Px, x: number, y: number) => p.dot(x, y, INK);

const CAST: Record<string, { fps: number; draw: Look }> = {
  /** she has seen everything and says nothing */
  hen: { fps: 3, draw: (s, f) => {
    const p = new Px(26, 26).at(12, 23), peck = s === 'peck' && f % 4 > 1, walk = s === 'walk' ? f % 2 : 0;
    p.line(10 - walk, 18, 10 - walk, 22, ORANGE); p.line(14 + walk, 18, 14 + walk, 22, ORANGE); p.line(10 - walk, 23, 12 - walk, 23, ORANGE); p.line(14 + walk, 23, 16 + walk, 23, ORANGE);
    p.oval(11, 14, 7.4, 5.4, C('#b5643a')); p.oval(10, 13, 5.4, 3.6, C('#d0824a')); p.poly([[2, 5], [7, 11], [3, 15]], C('#8a4630')); p.line(8, 14, 12, 16, C('#8a4630'));
    const hx = peck ? 20 : 17, hy = peck ? 17 : 7;
    p.line(15, 12, hx, hy, C('#b5643a'), 4.4); p.oval(hx, hy, 3, 3, C('#d0824a')); p.box(hx - 1, hy - 5, 3, 2, RED); p.dot(hx + 2, hy + 3, RED);
    if (s === 'stare') { p.dot(hx - 1, hy - 1, WHITE); p.dot(hx + 1, hy - 1, WHITE); eyeDot(p, hx - 1, hy); eyeDot(p, hx + 1, hy); p.dot(hx, hy + 1, GOLD); } else { eyeDot(p, hx + 1, hy - 1); p.box(hx + 3, hy, 2, 1, GOLD); }
    return p.outline(C('#4a2430'));
  } },
  rabbit: { fps: 4, draw: (s, f) => {
    const p = new Px(30, 28).at(14, 25), a = C('#c9ab8c'), b = C('#e6d0b2'), hop = s === 'hop' && f % 2;
    p.oval(12, 18, 8, hop ? 5 : 6, a); p.oval(11, 17, 5.4, 3.6, b); p.oval(3, 17, 2.4, 2.4, WHITE); p.oval(9, 23, 4.4, 2, b); p.oval(18, 23, 2.4, 1.6, b);
    p.oval(20, 13, 5, 4.4, a); p.oval(21, 13, 3.4, 3, b);
    const up = s === 'up' || s === 'carrot' || s === 'stare'; p.poly(up ? [[17, 10], [16, 0], [20, 9]] : [[17, 11], [7, 7], [19, 9]], a); p.poly(up ? [[21, 10], [22, 0], [24, 10]] : [[18, 10], [10, 3], [21, 9]], b);
    p.box(21, 12, 1, 2, INK); p.dot(25, 13, PINK); if (s === 'stare') { p.box(20, 11, 3, 1, INK); }
    if (s === 'carrot') { const c = keep('carrot', KIT.carrot); p.blit(c, 25, 16, { flip: true }); }
    return p.outline(C('#5c4038'));
  } },
  bees: { fps: 10, draw: (s, f) => {
    const p = new Px(46, 40).at(23, 30), n = s === 'one' ? 1 : s === 'few' ? 4 : 8;
    for (let i = 0; i < n; i++) { const a = f * 0.55 + i * 2.4, r = s === 'one' ? 0 : 6 + (i % 3) * 5; const x = 23 + Math.cos(a) * r, y = 20 + Math.sin(a * 1.4) * r * 0.7; p.box(x - 1, y - 1, 6, 4, INK); p.box(x, y, 4, 2, GOLD); p.box(x + 2, y, 1, 2, INK); p.box(x + (f % 2), y - 2, 3, 2, WHITE); }
    return p;
  } },
  /** the owner of the boots */
  legfish: { fps: 3, draw: (s, f) => {
    const p = new Px(26, 46).at(13, 43), skin = C('#e8b89a'), a = C('#5f8fa8'), b = C('#9cc7cf'), boots = s === 'boots';
    for (const x of [9, 15]) { p.box(x, 27, 3, 13, skin); if (boots) { p.box(x - 1, 33, 5, 9, WOOD2); p.box(x - 1, 33, 5, 2, CREAM); p.box(x - 1, 40, 7, 3, WOOD2); } else { p.box(x - 1, 40, 5, 2, skin); p.dot(x + 1, 35, C('#c98f74')); } }
    p.oval(13, 16, 8, 13, a); p.oval(11, 18, 4.4, 9, b); p.poly([[13, 1], [6, 6], [20, 6]], a); for (let i = 0; i < 6; i++) p.dot(15 + (i % 2) * 2, 12 + i * 2, C('#47768f'));
    for (const x of [9, 16]) { p.oval(x, 10, 2.6, 2.6, WHITE); eyeDot(p, x + (s === 'look' ? -1 : 0), 10); eyeDot(p, x + (s === 'look' ? -1 : 0), 11); }
    p.line(9, 17, 16, 17, INK); p.dot(8, 18, INK); p.dot(17, 18, INK);
    const w = s === 'ask' ? -6 : (f % 2); p.line(5, 18, 1, 21 + w, a, 2.6); p.line(21, 18, 25, 21 - (f % 2), a, 2.6);
    return p.outline(C('#26445c'));
  } },
  boot: { fps: 1, draw: () => keep('boot', KIT.boot) },
  hat: { fps: 1, draw: () => keep('hat', KIT.hat) },
  sack: { fps: 1, draw: () => keep('sack', KIT.sack) },
  broom: { fps: 1, draw: () => { const p = new Px(56, 18).at(28, 14); p.blit(keep('broom', KIT.broom), 28, 9, { rot: Math.PI / 2 }); return p; } },
  mop: { fps: 1, draw: () => { const p = new Px(40, 22).at(20, 18); p.blit(keep('mop', KIT.mop), 6, 11, { rot: -Math.PI / 2 }); return p; } },
  mirror: { fps: 1, draw: () => { const p = new Px(26, 44).at(13, 41); p.box(5, 3, 16, 37, GOLD); p.box(7, 5, 12, 32, C('#b6d7e4')); p.line(8, 14, 16, 6, WHITE, 2); p.line(8, 20, 18, 10, C('#d9edf3')); p.box(5, 38, 4, 4, WOOD2); p.box(17, 38, 4, 4, WOOD2); p.oval(13, 3, 3, 2, GOLD); return p.outline(C('#6c4a24')); } },
  /** hangs from a branch on a string; tips */
  can: { fps: 6, draw: (s, f) => { const p = new Px(44, 60).at(22, 20); const r = s === 'tip' ? -0.75 : s === 'over' ? 2.5 : Math.sin(f) * 0.05; p.line(22, 0, 22, 14, CREAM); p.blit(keep('can', KIT.can), 22, 20, { rot: r }); if (s === 'tip') for (let i = 0; i < 9; i++) p.box(8 - (i % 3) * 2, 26 + ((i * 7 + f * 5) % 32), 1, 3, i % 2 ? C('#a5e0e6') : BLUE); return p; } },
  /** grows when watered */
  potplant: { fps: 2, draw: (s, f) => {
    const p = new Px(24, 50).at(12, 47), k = Number(s) || 0, h = [5, 13, 24][k] ?? 24, w = f % 2;
    p.line(12, 38, 12 + (k > 1 ? w : 0), 38 - h, GREEN2, 2); if (k) { p.oval(8, 34, 3, 1.6, GREEN); p.oval(16, 30, 3, 1.6, GREEN); }
    if (k < 2) p.oval(12, 38 - h, 2.6, 2.6, LEAF);
    else { for (let i = 0; i < 9; i++) p.oval(12 + w + Math.cos(i * 0.7) * 5, 13 + Math.sin(i * 0.7) * 5, 2, 2, i % 2 ? GOLD : C('#f6d35c')); p.oval(12 + w, 13, 3.8, 3.8, C('#7a4a32')); eyeDot(p, 11 + w, 13); eyeDot(p, 14 + w, 13); p.line(11 + w, 15, 14 + w, 15, INK); }
    p.poly([[5, 38], [19, 38], [17, 47], [7, 47]], C('#c9704a')); p.box(4, 36, 16, 3, C('#dd8a60')); return p.outline(C('#5a2f30'));
  } },
  /** Gerald */
  gerald: { fps: 2, draw: (s, f) => {
    const p = new Px(44, 40).at(22, 37), awake = s === 'awake' || s === 'stare', rock = s === 'rock' ? (f % 2 ? 1 : -1) : 0;
    const b = new Px(44, 40).at(22, 37);
    b.oval(22, 20, 11, 8.6, C('#c9602c')); b.oval(22, 19, 9.6, 7.4, ORANGE); b.oval(17, 17, 2.6, 5, C('#f7b458')); for (const x of [16, 22, 28]) b.line(x, 12, x, 26, C('#c9602c'));
    if (awake) for (const x of [16, 25]) { b.box(x, 17, 4, 1, C('#5a2a20')); b.box(x, 18, 4, 2, WHITE); b.box(x + 1, 18, 2, 2, BROWN); b.dot(x + 1, 19, INK); } else for (const x of [16, 25]) b.line(x, 19, x + 3, 19, C('#5a2a20'));
    b.line(20, 23, 24, 23, C('#5a2a20'));
    b.poly([[13, 13], [31, 13], [35, 4], [26, 6]], TEAL); b.box(12, 12, 20, 3, WHITE); b.oval(36, 4, 2.6, 2.6, WHITE); b.line(18, 9, 30, 8, WHITE);
    b.box(8, 25, 28, 9, WOOD); b.box(8, 25, 28, 2, C('#c9945f')); b.box(8, 24, 28, 5, RED); for (let i = 0; i < 5; i++) b.box(10 + i * 6, 25, 3, 3, CREAM); b.line(8, 35, 14, 37, WOOD2, 2); b.line(36, 35, 30, 37, WOOD2, 2); b.line(14, 37, 30, 37, WOOD2, 2);
    b.outline(C('#5a2338')); p.blit(b, 22, 37, { rot: rock * 0.09 }); return p;
  } },
  hole: { fps: 1, draw: () => { const p = new Px(34, 14).at(17, 9); p.oval(17, 7, 15, 5.4, C('#8a5a44')); p.oval(17, 7, 12, 4, C('#3a2430')); return p; } },
  mound: { fps: 1, draw: (s) => { const p = new Px(34, 18).at(17, 14); p.oval(17, 11, 14, 5.6, C('#6f4538')); p.oval(15, 9, 10, 4, C('#8a5a44')); p.oval(13, 8, 5, 2, C('#a06c50')); if (s === 'flower') { p.line(17, 7, 17, 2, GREEN); p.oval(17, 2, 2.4, 2, PINK); p.dot(17, 2, GOLD); } return p.outline(C('#432a2c')); } },
  /** a sock that will not stay buried */
  sock: { fps: 6, draw: (s, f) => { const [c, up] = s.split('-'); const col = c === 'red' ? RED : c === 'teal' ? TEAL : c === 'lila' ? LILA : GOLD; const p = new Px(18, 24).at(9, 21), h = up === 'in' ? 5 : 15, w = up === 'in' ? 0 : (f % 2); p.oval(9, 20, 7, 2.6, C('#6f4538')); p.box(6, 20 - h, 6, h, col); if (up !== 'in') { p.oval(10 + w, 6, 5, 3.4, col); p.box(6, 12, 6, 2, WHITE); p.box(6, 16, 6, 2, WHITE); p.oval(14 + w, 6, 1.6, 2, WHITE); } return p.outline(EDGE); } },
  flies: { fps: 9, draw: (_s, f) => { const p = new Px(26, 18).at(13, 9); for (let i = 0; i < 3; i++) { const a = f * 0.7 + i * 2.1; const x = 13 + Math.cos(a) * (5 + i * 2), y = 9 + Math.sin(a * 1.7) * 5; p.box(x, y, 2, 1, INK); p.dot(x + (f % 2), y - 1, STEEL); } return p; } },
  bob: { fps: 2, draw: (_s, f) => { const p = new Px(14, 12).at(7, 7); p.line(2, 8 + (f % 2), 12, 8 + (f % 2), C('#cdeff2')); p.oval(7, 5 + (f % 2), 2.4, 2.4, WHITE); p.box(5, 3 + (f % 2), 5, 2, RED); p.dot(7, 1 + (f % 2), INK); return p; } },
  sign: { fps: 1, draw: () => { const p = new Px(26, 26).at(13, 23); p.box(12, 12, 3, 12, WOOD2); p.box(2, 3, 22, 11, CREAM); p.box(2, 13, 22, 1, WOOD); for (let i = 0; i < 3; i++) p.line(5, 5 + i * 3, 20 - i * 3, 5 + i * 3, INK); return p.outline(WOOD2); } },
  butterfly: { fps: 6, draw: (s, f) => { const p = new Px(10, 8).at(5, 6), c = s === '1' ? C('#f2c14e') : s === '2' ? LILA : WHITE; const w = f % 2 ? 1 : 3; p.oval(5 - w / 2 - 0.5, 3, w / 2 + 0.5, 2.4, c); p.oval(5 + w / 2 + 0.5, 3, w / 2 + 0.5, 2.4, c); p.box(5, 1, 1, 5, INK); return p; } },
};
export const CAST_NAMES = Object.keys(CAST);
export const actor = (n: string, state: string, t: number): Px | null => {
  const a = CAST[n];
  if (!a) return null;
  const f = Math.floor(t * a.fps) % 40;
  return keep(`@${n}|${state}|${a.fps > 1 ? f : 0}`, () => a.draw(state, f));
};
export const forgetCast = () => cache.clear();

/** a sign over his head */
export function emote(n: string): Px {
  return keep(`!${n}`, () => {
    const p = new Px(18, 18).at(9, 17);
    p.oval(9, 7, 7, 6, WHITE); p.poly([[6, 11], [12, 11], [9, 16]], WHITE);
    const t = (rows: string[], c: number) => p.text(rows, { x: c }, 9 - Math.floor(rows[0].length / 2), 7 - Math.floor(rows.length / 2));
    if (n === '!') t(['xx', 'xx', 'xx', 'xx', '..', 'xx'], RED);
    else if (n === '?') t(['.xx.', 'x..x', '...x', '..x.', '....', '..x.'], BLUE);
    else if (n === 'heart') t(['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'], RED);
    else if (n === 'zz') t(['xxxx', '..x.', '.x..', 'xxxx'], BLUE);
    else if (n === 'note') t(['..xx', '..x.', '..x.', 'xxx.', 'xx..'], EDGE);
    else if (n === 'sweat') t(['..x..', '..x..', '.xxx.', '.xxx.', '..x..'], BLUE);
    else if (n === 'anger') t(['x.x', '.x.', 'x.x'], RED);
    else t(['.....', 'x.x.x', '.....'], INK);
    return p.outline(EDGE);
  });
}

export type Fx = 'puff' | 'splash' | 'dirt' | 'leaves' | 'hearts' | 'notes' | 'stars' | 'drops' | 'straw' | 'steam' | 'feathers' | 'swirl';
export const FX: Record<Fx, { n: number; c: number[]; up: number; g: number; life: number; r: number; spread: number }> = {
  puff: { n: 9, c: [WHITE, C('#e0d8e6'), CREAM], up: 14, g: -4, life: 0.7, r: 2.6, spread: 34 },
  splash: { n: 22, c: [C('#a5e0e6'), BLUE, WHITE], up: 70, g: 190, life: 0.9, r: 1.5, spread: 40 },
  dirt: { n: 9, c: [C('#6f4538'), C('#8a5a44'), C('#a06c50')], up: 62, g: 190, life: 0.8, r: 1.6, spread: 34 },
  leaves: { n: 14, c: [GREEN, LEAF, GREEN2], up: 34, g: 60, life: 1.1, r: 1.4, spread: 44 },
  hearts: { n: 4, c: [RED, PINK], up: 22, g: -4, life: 1.6, r: 0, spread: 14 },
  notes: { n: 2, c: [EDGE, RED, BLUE], up: 18, g: -2, life: 1.8, r: 0, spread: 18 },
  stars: { n: 6, c: [GOLD, C('#f6e08c')], up: 12, g: 0, life: 1.2, r: 0, spread: 22 },
  drops: { n: 16, c: [C('#a5e0e6'), BLUE], up: 10, g: 150, life: 0.8, r: 1.2, spread: 20 },
  straw: { n: 12, c: [GOLD, C('#f6d35c')], up: 44, g: 130, life: 0.9, r: 0.9, spread: 40 },
  steam: { n: 3, c: [WHITE], up: 16, g: -6, life: 1, r: 1.8, spread: 8 },
  feathers: { n: 7, c: [C('#d0824a'), CREAM], up: 30, g: 26, life: 1.4, r: 1.2, spread: 26 },
  swirl: { n: 18, c: [GREEN, LEAF, C('#d0824a')], up: 40, g: 40, life: 1.3, r: 1.2, spread: 60 },
};
/** little shapes for effects that aren't just dots */
export const GLYPH: Partial<Record<Fx, string[]>> = { hearts: ['.x.x.', 'xxxxx', '.xxx.', '..x..'], notes: ['..xx', '..x.', 'xxx.', 'xx..'], stars: ['.x.', 'xxx', '.x.'] };
export { tone };
