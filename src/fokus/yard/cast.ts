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
  bread: () => { const p = new Px(16, 12).at(8, 6); p.oval(8, 6, 6, 3.6, C('#c98a4a')); p.oval(7, 5, 4.4, 2, C('#e6b878')); for (let i = 0; i < 3; i++) p.line(5 + i * 3, 3, 4 + i * 3, 6, C('#a5682f')); return p.outline(WOOD2); },
  bowl: () => { const p = new Px(20, 16).at(10, 10); p.oval(10, 9, 7, 5, BLUE); p.box(2, 3, 16, 6, 0); p.oval(10, 8, 7.4, 2.4, CREAM); p.oval(10, 8, 5.4, 1.4, C('#c9704a')); p.box(7, 13, 6, 1, C('#4a6fa0')); return p.outline(C('#2a3f66')); },
  cards: () => { const p = new Px(20, 16).at(10, 11); for (const [i, a] of [[0, -0.5], [1, 0], [2, 0.5]] as const) { const x = 10 + a * 10; p.poly([[x - 3, 13 - Math.abs(a) * 2], [x + 3, 13 + Math.abs(a) * 2], [x + 4 + a * 4, 3 + Math.abs(a) * 3], [x - 2 + a * 4, 2 + Math.abs(a) * 3]], i % 2 ? RED : WHITE); } return p.outline(INK); },
  form: () => { const p = new Px(18, 22).at(9, 11); p.box(2, 2, 13, 18, WHITE); for (let i = 0; i < 6; i++) p.line(4, 5 + i * 2, 12 - (i % 3) * 2, 5 + i * 2, C('#a99e8e')); p.oval(11, 17, 2, 2, RED); return p.outline(INK); },
  helmet: () => { const p = new Px(30, 24).at(14, 20); p.oval(14, 13, 11, 9, STEEL); p.box(3, 14, 22, 6, STEEL); p.oval(11, 10, 5, 4, C('#dfe3ea')); p.box(5, 13, 18, 2, INK); p.oval(20, 8, 3, 2.4, STEEL2); p.line(14, 4, 22, 0, RED, 3); return p.outline(INK); },
  spoon: () => { const p = new Px(8, 18).at(4, 14); p.box(3, 5, 2, 12, WOOD); p.oval(4, 3, 2.6, 2.6, WOOD); return p.outline(WOOD2); },
  /** a horse on a stick: all the horse a tournament in a garden can afford */
  hobby: () => { const p = new Px(34, 30).at(6, 26); p.line(4, 28, 24, 10, WOOD, 2); p.line(4, 28, 24, 10, CREAM); p.oval(26, 8, 5, 4, CREAM); p.poly([[27, 4], [33, 8], [30, 12]], CREAM); p.dot(26, 7, INK); p.line(21, 5, 24, 1, BROWN, 2); p.line(20, 8, 22, 4, BROWN, 2); p.line(24, 11, 28, 12, RED); p.dot(32, 9, PINK); return p.outline(INK); },
  lance: () => { const p = new Px(46, 10).at(4, 5); for (let x = 6; x < 42; x++) p.box(x, 4 - Math.floor((x - 6) / 18), 1, 3 - Math.floor((x - 6) / 18), Math.floor(x / 5) % 2 ? RED : WHITE); p.poly([[2, 1], [8, 2], [8, 8], [2, 9]], STEEL); p.box(0, 4, 3, 2, WOOD2); return p.outline(INK); },
  trumpet: () => { const p = new Px(20, 12).at(2, 6); p.box(2, 5, 12, 2, GOLD); p.poly([[13, 2], [19, 0], [19, 11], [13, 9]], GOLD); p.line(14, 3, 18, 2, C('#f6e08c')); p.box(6, 3, 2, 3, C('#b98a35')); return p.outline(C('#8a5a24')); },
  flag: () => { const p = new Px(22, 34).at(4, 26); p.box(3, 2, 2, 30, WOOD); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) p.box(5 + i * 4, 3 + j * 4, 4, 4, (i + j) % 2 ? INK : WHITE); return p.outline(EDGE); },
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
  // ---- the neighbours
  /** there was an incident with a shield */
  goose: { fps: 4, draw: (s, f) => {
    const p = new Px(54, 46).at(20, 43), w = s === 'walk' ? (f % 2 ? 2 : -2) : 0, honk = s === 'honk', low = s === 'hiss';
    for (const [x, d] of [[16, w], [22, -w]] as const) { p.line(x, 35, x + d, 41, ORANGE, 1.6); p.box(x + d - 1, 42, 5, 1, ORANGE); }
    p.oval(18, 29, 12, 8, C('#d9d3e4')); p.oval(17, 28, 11, 6.6, WHITE); p.poly([[2, 22], [10, 26], [8, 33]], WHITE); p.line(11, 29, 22, 31, C('#c3b9d2')); p.line(9, 31, 20, 33, C('#c3b9d2'));
    if (honk) for (const q of [-1, 1]) p.poly([[14, 26], [10 + q * 4, 12 + (f % 2) * 3], [22, 24]], q > 0 ? WHITE : C('#d9d3e4'));
    const hx = low ? 37 : honk ? 33 : 28, hy = low ? 27 : 9 + (s === 'stand' && f % 8 === 0 ? 1 : 0);
    p.line(26, 26, low ? 32 : 28, low ? 24 : 18, WHITE, 5); p.line(low ? 32 : 28, low ? 24 : 18, hx, hy, WHITE, 4.6); p.oval(hx, hy, 4, 3.4, WHITE);
    if (honk || low) { p.poly([[hx + 3, hy - 2], [hx + 9, hy - 4], [hx + 4, hy + 1]], ORANGE); p.poly([[hx + 3, hy + 1], [hx + 8, hy + 4], [hx + 2, hy + 3]], C('#c9602c')); p.dot(hx + 5, hy, RED); } else p.poly([[hx + 3, hy - 1], [hx + 9, hy + 1], [hx + 3, hy + 3]], ORANGE);
    p.box(hx, hy - 1, 2, 2, INK); p.line(hx - 1, hy - 3, hx + 3, hy - 2, C('#8f8494'));
    if (s === 'form' || s === 'walk') p.blit(keep('form', KIT.form), hx + 10, hy + 12, { rot: 0.2 });
    return p.outline(EDGE);
  } },
  /** Sir Dent, the best knight of the castle next door */
  dent: { fps: 3, draw: (s, f) => {
    const p = new Px(50, 56).at(24, 53), sit = s === 'sit' || s === 'eat', step = s === 'walk' || s === 'charge' ? (f % 2 ? 2 : -2) : 0, y0 = sit ? 9 : 0, sn = s === 'sneeze' && f % 4 > 1;
    if (sit) { p.box(15, 47, 7, 5, STEEL2); p.box(26, 47, 7, 5, STEEL2); } else { p.box(17, 40 + (step > 0 ? -2 : 0), 5, 12, STEEL2); p.box(26, 40 + (step < 0 ? -2 : 0), 5, 12, STEEL2); p.box(16, 50 + (step > 0 ? -2 : 0), 7, 3, STEEL); p.box(25, 50 + (step < 0 ? -2 : 0), 7, 3, STEEL); }
    p.poly([[15, 27 + y0], [33, 27 + y0], [35, 43 + y0], [13, 43 + y0]], STEEL); p.poly([[15, 27 + y0], [21, 27 + y0], [19, 43 + y0], [13, 43 + y0]], C('#dfe3ea')); p.box(20, 29 + y0, 9, 13, C('#5a7fb0')); p.line(24, 30 + y0, 24, 40 + y0, GOLD, 2); p.line(21, 33 + y0, 27, 33 + y0, GOLD, 2);
    const arm = s === 'charge' ? -12 : s === 'wave' ? -14 + (f % 2) * 3 : s === 'eat' ? (f % 2 ? -6 : 0) : 6;
    p.line(15, 30 + y0, 10, 37 + y0, STEEL2, 4.4); p.line(33, 30 + y0, 39, 31 + y0 + arm, STEEL2, 4.4); p.oval(10, 38 + y0, 2.6, 2.6, STEEL); p.oval(39, 32 + y0 + arm, 2.6, 2.6, STEEL);
    const hy = y0 + (sn ? 3 : 0), hx = sn ? 2 : 0;
    p.oval(24 + hx, 17 + hy, 11, 10, STEEL); p.box(13 + hx, 17 + hy, 22, 9, STEEL); p.oval(20 + hx, 13 + hy, 5, 4.4, C('#eef0f4')); p.oval(31 + hx, 11 + hy, 3.6, 3, STEEL2); p.oval(31 + hx, 10 + hy, 2, 1.4, C('#5d6373'));
    if (s === 'eat' || s === 'face' || s === 'sneeze' || s === 'sit') { p.box(16 + hx, 16 + hy, 17, 8, C('#eec3a4')); p.box(19 + hx, 18 + hy, 2, 2, INK); p.box(28 + hx, 18 + hy, 2, 2, INK); p.oval(24 + hx, 20 + hy, 1.8, 1.8, s === 'face' || s === 'sneeze' || s === 'sit' ? C('#d9606a') : C('#dd9f80')); p.box(19 + hx, 22 + hy, 11, 2, C('#a4552c')); if (sn) p.box(22 + hx, 23 + hy, 4, 2, INK); } else { p.box(15 + hx, 18 + hy, 19, 2, INK); for (let i = 0; i < 4; i++) p.box(18 + hx + i * 4, 22 + hy, 1, 3, INK); }
    p.line(24 + hx, 7 + hy, 30 + hx, 2 + hy, RED, 3.4); p.line(30 + hx, 2 + hy, 36 + hx, 5 + hy, RED, 2.6);
    if (s === 'charge' || s === 'sword') { const ty = 32 + y0 + arm; p.box(38, ty - 16, 3, 15, C('#eef0f4')); p.box(35, ty - 2, 9, 2, GOLD); }
    if (s === 'eat') p.blit(keep('bowl', KIT.bowl), 14, 40 + y0);
    return p.outline(INK);
  } },
  /** from the tax office */
  snail: { fps: 2, draw: (s, f) => {
    const p = new Px(44, 32).at(20, 29), q = s === 'crawl' ? f % 2 : 0, a = C('#d9b98a'), b = C('#f0dcb8');
    p.poly([[4, 28], [30 + q, 28], [36 + q, 25], [35 + q, 21], [26, 23], [8, 25]], a); p.line(6, 27, 32 + q, 27, b);
    p.oval(17, 15, 10, 10, C('#8f5a7a')); p.oval(16, 14, 8, 8, C('#b77a98')); p.oval(17, 15, 5.4, 5.4, C('#8f5a7a')); p.oval(17, 15, 3.4, 3.4, C('#d9a0b8')); p.dot(17, 15, C('#8f5a7a'));
    p.line(33 + q, 22, 35 + q, 15, a, 4); p.oval(35 + q, 16, 3.4, 3, b); p.line(34 + q, 13, 32 + q, 7, a); p.line(37 + q, 13, 39 + q, 7, a); for (const x of [32, 39]) { p.oval(x + q, 6, 2, 2, WHITE); p.dot(x + q + (s === 'look' ? 0 : 1), 6, INK); } p.line(32 + q, 6, 39 + q, 6, INK);
    p.box(33 + q, 18, 5, 1, INK);
    p.box(21, 22, 9, 6, WOOD2); p.box(21, 22, 9, 1, WOOD); p.dot(25, 24, GOLD); p.line(23, 21, 27, 21, WOOD2);
    if (s === 'stamp') { p.box(36, 20 + (f % 2) * 3, 3, 5, RED); p.box(35, 25 + (f % 2) * 3, 5, 2, INK); }
    return p.outline(C('#4a2f3c'));
  } },
  /** the other side of the hole war */
  mole: { fps: 3, draw: (s, f) => {
    const p = new Px(40, 44).at(20, 39), dirt = () => { p.oval(20, 37, 15, 5, C('#6f4538')); p.oval(18, 35, 11, 3.6, C('#8a5a44')); p.oval(16, 34, 6, 1.8, C('#a06c50')); };
    if (s === 'down') { dirt(); return p.outline(C('#432a2c')); }
    if (s === 'scope') { dirt(); p.box(19, 14, 3, 20, STEEL2); p.box(f % 6 < 3 ? 19 : 14, 12, 8, 4, STEEL2); p.box(f % 6 < 3 ? 26 : 14, 13, 1, 2, C('#5be6d6')); return p.outline(C('#432a2c')); }
    const fur = C('#5a4a5e'), y = s === 'laugh' ? f % 2 : 0;
    p.oval(20, 26 + y, 10, 12, fur); p.oval(18, 24 + y, 6.4, 8, C('#75637a')); p.oval(20, 24 + y, 3.4, 2.6, PINK); p.box(16, 19 + y, 8, 1, INK); for (const x of [15, 25]) { p.oval(x, 19 + y, 3, 2.6, STEEL); p.oval(x, 19 + y, 1.6, 1.4, TEAL); }
    p.oval(20, 13 + y, 9, 4.4, C('#5d7a4a')); p.box(10, 14 + y, 20, 2, C('#46603a'));
    const up = s === 'wave' || s === 'laugh'; for (const q of [-1, 1]) { p.line(20 + q * 8, 28 + y, 20 + q * 13, (up ? 20 : 31) + y, fur, 4); p.oval(20 + q * 14, (up ? 19 : 32) + y, 3.2, 3, PINK); }
    if (s === 'laugh') p.box(18, 28 + y, 5, 3, C('#5a1f2b')); else p.line(18, 29 + y, 22, 29 + y, INK);
    if (s === 'wave') { p.box(33, 4, 2, 17, WOOD); p.box(25, 5 + (f % 2), 9, 7, WHITE); }
    dirt(); return p.outline(C('#2f2438'));
  } },
  /** owns everything, including this */
  tortoise: { fps: 2, draw: (s, f) => {
    const p = new Px(56, 40).at(26, 37), q = s === 'walk' ? (f % 2 ? 1 : -1) : 0, skin = C('#9fb565'), sk2 = C('#7d9450');
    for (const [x, d] of [[13, q], [20, -q], [31, q], [37, -q]] as const) p.box(x + d, 29, 5, 7, sk2);
    p.oval(26, 24, 17, 12, C('#6b5230')); p.box(8, 25, 36, 6, 0); p.oval(26, 22, 15, 9, C('#9a7a42')); for (const [x, y] of [[16, 20], [26, 16], [35, 20], [21, 24], [31, 24]] as const) { p.oval(x, y, 4, 3, C('#c2a05c')); p.oval(x, y, 2.4, 1.6, C('#6b5230')); } p.box(9, 24, 34, 3, C('#7a5d33'));
    p.line(40, 25, 46, 18, skin, 5); p.oval(47, 16, 5, 4.4, skin); p.box(48, 14, 2, s === 'smug' ? 1 : 2, INK); p.oval(49, 15, 3, 3, 0, false); p.oval(48, 15, 2.6, 2.6, skin); p.box(48, 14, 2, 2, INK); p.line(50, 17, 51, 22, GOLD); p.line(45, 19, 51, 19, sk2);
    p.box(41, 9, 13, 2, INK); p.box(43, 2, 9, 8, INK); p.box(43, 7, 9, 2, RED);
    return p.outline(C('#3d3a22'));
  } },
  /** the lodger, on a lead */
  scorpion: { fps: 5, draw: (s, f) => {
    const p = new Px(44, 34).at(20, 31), a = C('#7a3b46'), b = C('#a5535c'), q = s === 'walk' ? f % 2 : 0;
    for (let i = 0; i < 4; i++) { p.line(14 + i * 5, 25, 11 + i * 5 + (i % 2 ? q : -q) * 2, 30, a); p.line(15 + i * 5, 25, 18 + i * 5 + (i % 2 ? -q : q) * 2, 30, a); }
    p.oval(20, 23, 10, 4.4, a); p.oval(19, 22, 8, 3, b); for (let i = 0; i < 4; i++) p.line(13 + i * 4, 20, 13 + i * 4, 25, a);
    const t: [number, number][] = s === 'sulk' ? [[10, 23], [5, 25], [2, 28]] : [[11, 21], [6, 16], [6, 10], [11, 6], [16, 7]]; for (let i = 0; i + 1 < t.length; i++) { p.line(...t[i], ...t[i + 1], a, 4); } for (const [x, y] of t) p.oval(x, y, 2.2, 2.2, b); const [ex, ey] = t[t.length - 1]; p.poly([[ex, ey - 2], [ex + 5, ey + 3], [ex, ey + 2]], INK);
    for (const y of [18, 26]) { p.line(28, 23, 33, y, a, 2); p.oval(36, y - 1, 3.6, 2.6, b); p.line(36, y - 1, 40, y - 2 + (f % 4 ? 0 : 1), 0); }
    p.box(27, 20, 2, 2, WHITE); p.dot(28, 21, INK); p.box(24, 19, 2, 2, WHITE); p.dot(25, 20, INK); p.line(21, 19, 21, 26, TEAL, 2);
    if (s === 'sulk') { p.line(23, 18, 26, 19, INK); p.line(27, 19, 30, 18, INK); }
    return p.outline(C('#3b1a28'));
  } },
  /** it is his bridge, he says */
  goat: { fps: 3, draw: (s, f) => {
    const p = new Px(52, 48).at(24, 45), w = C('#efe9df'), g = C('#cfc6ba'), butt = s === 'butt', ch = s === 'chew' ? f % 2 : 0, st = s === 'walk' ? (f % 2 ? 1 : -1) : 0;
    for (const [x, d] of [[13, st], [18, -st], [28, st], [33, -st]] as const) { p.box(x + d, 33, 3, 10, g); p.box(x + d, 42, 3, 2, INK); }
    p.oval(23, 27, 13, 8.4, g); p.oval(22, 26, 12, 6.8, w); for (let i = 0; i < 7; i++) p.line(13 + i * 3, 32, 12 + i * 3, 36, g); p.line(10, 23, 7, 19, w, 3);
    const hx = butt ? 42 : 37, hy = butt ? 26 : 15 + (s === 'eat' ? 14 : 0);
    p.line(32, 24, hx - 2, hy + 1, w, 7); p.oval(hx, hy, 5, 4.4, w); p.oval(hx + 4, hy + 2 + ch, 3.6, 2.8, w); p.dot(hx + 6, hy + 1, PINK); p.line(hx + 3, hy + 4 + ch, hx + 7, hy + 3 + ch, INK);
    p.box(hx + 1, hy - 2, 3, 2, GOLD); p.box(hx + 1, hy - 1, 3, 1, INK); p.poly([[hx + 1, hy + 5 + ch], [hx + 5, hy + 5 + ch], [hx + 2, hy + 11 + ch]], g); p.poly([[hx - 3, hy - 2], [hx - 9, hy - 1], [hx - 4, hy + 1]], g);
    p.line(hx - 1, hy - 4, hx - 4, hy - 10, C('#8a7a6a'), 2.6); p.line(hx - 4, hy - 10, hx - 9, hy - 11, C('#8a7a6a'), 2); p.line(hx + 2, hy - 4, hx, hy - 11, C('#a5937f'), 2.4); p.line(hx, hy - 11, hx - 4, hy - 13, C('#a5937f'), 1.8);
    if (s === 'chew') p.box(hx + 7, hy + 3, 5, 3, CREAM);
    return p.outline(C('#4a3a40'));
  } },
  /** The Bird Who's Had Enough: round, orange, out of patience before anyone arrived */
  bird: { fps: 4, draw: (s, f) => {
    const p = new Px(34, 32).at(17, 29), a = C('#e8823a'), b = C('#f6b25c'), d = C('#b5552c'), y = s === 'flap' ? (f % 2 ? -2 : 0) : s === 'shake' ? 0 : 0, sh = s === 'shake' ? (f % 2 ? 1 : -1) : 0;
    p.line(13 + sh, 26, 13 + sh, 29, ORANGE); p.line(19 + sh, 26, 19 + sh, 29, ORANGE); p.box(11 + sh, 29, 4, 1, ORANGE); p.box(17 + sh, 29, 4, 1, ORANGE);
    p.oval(16 + sh, 17 + y, 12, 10, d); p.oval(16 + sh, 16 + y, 11, 9, a); p.oval(17 + sh, 20 + y, 7, 5.4, b);
    // the wings: folded, up in despair, or out
    if (s === 'flap' || s === 'shout') { p.poly([[5 + sh, 14 + y], [-1 + sh, 6 + y + (f % 2) * 3], [7 + sh, 20 + y]], d); p.poly([[27 + sh, 14 + y], [33 + sh, 6 + y + ((f + 1) % 2) * 3], [25 + sh, 20 + y]], d); }
    else { p.oval(6 + sh, 18 + y, 3, 5, d); p.oval(26 + sh, 18 + y, 3, 5, d); }
    // eyebrows do all the work
    const angry = s !== 'sit', ex = 11 + sh, ey = 12 + y;
    for (const [x, q] of [[ex, 1], [ex + 10, -1]] as const) { p.oval(x, ey, 2.6, 2.4, WHITE); p.box(x - (s === 'side' ? 1 : 0), ey, 2, 2, INK); p.line(x - 3, ey - (angry ? 4 + q : 3), x + 2, ey - (angry ? 2 - q : 3), INK, 1.4); }
    p.line(ex - 3, ey - 5, ex + 2, ey - 2, INK, 1.6); p.line(ex + 13, ey - 5, ex + 8, ey - 2, INK, 1.6);
    if (s === 'shout') { p.poly([[14 + sh, 16 + y], [19 + sh, 16 + y], [16 + sh, 23 + y]], GOLD); p.box(15 + sh, 17 + y, 3, 3, C('#5a1f2b')); }
    else p.poly([[14 + sh, 16 + y], [19 + sh, 16 + y], [16 + sh, 19 + y]], GOLD);
    if (s === 'toot') p.blit(keep('trumpet', KIT.trumpet), 19 + sh, 17 + y);
    p.box(11 + sh, 5 + y, 3, 3, d); p.box(15 + sh, 4 + y, 2, 3, d);
    return p.outline(C('#5a2a20'));
  } },
  /** the same bird, up on the judge's chair, so everybody can see who's had enough */
  judge: { fps: 4, draw: (s, f) => {
    const p = new Px(36, 64).at(18, 61), seat = C('#c23a44');
    for (const x of [7, 28]) p.line(x, 61, x + (x < 18 ? 3 : -3), 30, WOOD2, 2);
    p.line(9, 48, 27, 48, WOOD); p.box(5, 28, 26, 4, C('#c9945f')); p.box(5, 31, 26, 1, WOOD2); p.box(6, 33, 24, 6, seat); p.box(15, 34, 6, 4, GOLD);
    p.outline(INK);
    p.blit(CAST.bird.draw(s, f), 18, 30);
    return p;
  } },
  duckling: { fps: 6, draw: (s, f) => {
    const p = new Px(18, 18).at(8, 16), w = s === 'walk' ? f % 2 : 0, a = C('#f6d35c'), nap = s === 'nap', y = s === 'peep' ? f % 2 : 0;
    if (!nap) { p.box(6 + w, 14, 2, 2, ORANGE); p.box(10 - w, 14, 2, 2, ORANGE); }
    p.oval(8, 11 - y + (nap ? 2 : 0), 5, 3.8, a); p.poly([[1, 7 - y + (nap ? 2 : 0)], [5, 9 - y + (nap ? 2 : 0)], [4, 13 - y]], a); p.line(6, 12 - y + (nap ? 2 : 0), 9, 12 - y + (nap ? 2 : 0), GOLD);
    const hx = nap ? 10 : 11, hy = nap ? 10 : 6 - y; p.oval(hx, hy, 3.4, 3.2, a); if (nap) p.line(hx, hy, hx + 2, hy, INK); else p.box(hx + 1, hy - 1, 1, 2, INK); p.box(hx + 3, hy, 3, s === 'peep' && f % 2 ? 1 : 2, ORANGE);
    return p.outline(C('#8a5a24'));
  } },
  /** a crate that is a table, a desk or a court */
  table: { fps: 1, draw: (s) => { const p = new Px(44, 32).at(22, 29); p.box(6, 14, 32, 15, WOOD); for (let i = 0; i < 3; i++) p.line(6, 18 + i * 4, 37, 18 + i * 4, WOOD2); p.box(6, 14, 3, 15, WOOD2); p.box(35, 14, 3, 15, WOOD2); p.box(3, 11, 38, 4, C('#c9945f')); if (s === 'cards') { for (const [x, c] of [[10, WHITE], [16, RED], [23, WHITE]] as const) p.box(x, 9, 5, 3, c); p.blit(keep('carrot', KIT.carrot), 31, 9); } if (s === 'empty') p.box(16, 9, 5, 3, RED); if (s === 'desk') { p.poly([[7, 12], [18, 12], [20, 9], [9, 9]], WHITE); p.line(10, 10, 17, 10, C('#a99e8e')); p.box(32, 7, 5, 4, GOLD); p.box(34, 5, 1, 2, INK); } return p.outline(C('#4b2d2c')); } },
  finish: { fps: 1, draw: () => { const p = new Px(24, 38).at(5, 34); p.blit(keep('flag', KIT.flag), 5, 30); return p; } },
  bowl: { fps: 1, draw: () => keep('bowl', KIT.bowl) },
  helmet: { fps: 1, draw: () => keep('helmet', KIT.helmet) },
  form: { fps: 1, draw: () => keep('form', KIT.form) },
  bread: { fps: 1, draw: () => keep('bread', KIT.bread) },
  butterfly: { fps: 6, draw: (s, f) => { const p = new Px(10, 8).at(5, 6), c = s === '1' ? C('#f2c14e') : s === '2' ? LILA : WHITE; const w = f % 2 ? 1 : 3; p.oval(5 - w / 2 - 0.5, 3, w / 2 + 0.5, 2.4, c); p.oval(5 + w / 2 + 0.5, 3, w / 2 + 0.5, 2.4, c); p.box(5, 1, 1, 5, INK); return p; } },
};
export const CAST_NAMES = Object.keys(CAST);
/** animals from other places bring their own drawings (see fokus/walk) */
export const alsoIn = (o: typeof CAST) => { Object.assign(CAST, o); CAST_NAMES.push(...Object.keys(o)); };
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
