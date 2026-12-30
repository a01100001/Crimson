import { alsoIn } from '../yard/cast';
import { C, Px, tone } from '../yard/px';

// Animals that live further away than the garden.
const INK = C('#3a2b40'), WHITE = C('#fdfaff'), GOLD = C('#e6b84c'), RED = C('#c23a44'), CREAM = C('#f0dcb8'), PINK = C('#ee9fb0'), WOOD = C('#a8744a');
const { sin, floor } = Math;

alsoIn({
  /** he has time */
  camel: { fps: 2, draw: (s, f) => {
    const p = new Px(88, 78).at(40, 74), a = C('#d3a468'), b = C('#b9854f'), l = C('#ecca92'), lie = s === 'lie' || s === 'chew', y0 = lie ? 15 : 0, w = s === 'walk' ? (f % 2 ? 2 : -2) : 0, c = s === 'chew' ? f % 2 : 0;
    if (lie) { p.oval(28, 71, 12, 3.4, b); p.oval(48, 71, 10, 3.4, b); } else for (const [x, d, k] of [[23, w, b], [29, -w, a], [47, -w, b], [53, w, a]] as const) { p.line(x, 46, x + d, 60, k, 5); p.line(x + d, 58, x + d, 71, k, 3.6); p.box(x + d - 3, 71, 7, 3, INK); }
    p.oval(39, 43 + y0, 21, 11, b); p.oval(38, 41 + y0, 20, 9, a); p.oval(37, 30 + y0, 9, 10, a); p.oval(35, 27 + y0, 6, 6, l); p.line(19, 42 + y0, 15, 52 + y0, b, 2); p.oval(15, 54 + y0, 2, 2.6, b);
    p.box(28, 33 + y0, 20, 9, RED); p.box(28, 35 + y0, 20, 2, GOLD); for (let i = 0; i < 5; i++) p.box(29 + i * 4, 42 + y0, 2, 3, GOLD);
    p.line(57, 42 + y0, 66, 32 + y0, a, 8); p.line(66, 32 + y0, 68, 18 + y0, a, 6.4); p.line(63, 40 + y0, 69, 30 + y0, l, 2);
    p.oval(71, 15 + y0, 6, 4.6, a); p.oval(77, 17 + y0 + c, 4.6, 3.4, l); p.line(76, 19 + y0 + c, 81, 18 + y0 + c, INK); p.dot(80, 15 + y0, INK); p.box(66, 9 + y0, 3, 4, b); p.box(71, 13 + y0, 4, 1, INK); p.box(71, 14 + y0, 2, 1, INK); p.line(72, 11 + y0, 75, 12 + y0, b);
    return p.outline(C('#5a3a30'));
  } },
  /** the post. He has a crown, so nobody argues */
  hoopoe: { fps: 4, draw: (s, f) => {
    const p = new Px(36, 36).at(16, 33), a = C('#e0a070'), hop = s === 'fly' ? f % 2 : 0;
    p.line(15, 26, 14, 32, INK); p.line(19, 26, 19, 32, INK); p.oval(16, 20, 6.4, 7, a); p.poly([[3, 27], [12, 17], [14, 25]], INK); p.poly([[8, 14], [18, 18], [9, 28]], INK); for (let i = 0; i < 4; i++) p.line(8 + i, 17 + i * 3, 14, 17 + i * 3, WHITE); if (hop) p.poly([[10, 18], [2, 4], [18, 16]], INK);
    p.oval(20, 11, 4.4, 4, a); p.line(23, 11, 32, 14, INK, 1.6); p.dot(21, 10, INK); const up = s !== 'sleep'; for (let i = 0; i < 5; i++) { const x = up ? 13 + i * 3 : 9 + i * 2, y = up ? 2 + Math.abs(i - 2) : 6 + i; p.line(19, 8, x, y, a, 2); p.dot(x, y, INK); }
    p.box(9, 22, 8, 6, WOOD); p.box(9, 22, 8, 2, CREAM); p.line(10, 22, 19, 14, WOOD);
    return p.outline(C('#4a2f38'));
  } },
  hedgehog: { fps: 3, draw: (s, f) => { const p = new Px(28, 22).at(13, 19), w = s === 'walk' ? f % 2 : 0; if (s === 'ball') { p.oval(13, 12, 8, 7, C('#6a4a3a')); for (let i = 0; i < 14; i++) p.line(13 + Math.cos(i) * 6, 12 + sin(i) * 5, 13 + Math.cos(i) * 9, 12 + sin(i) * 8, CREAM); return p.outline(INK); } p.oval(12, 11, 9, 6.6, C('#6a4a3a')); for (let i = 0; i < 16; i++) { const a = 2.6 + i * 0.22; p.line(12 + Math.cos(a) * 5, 11 + sin(a) * 4, 12 + Math.cos(a) * 10, 11 + sin(a) * 8, i % 2 ? CREAM : C('#4a3230')); } p.oval(20, 13, 4.4, 3.6, CREAM); p.dot(24, 13, INK); p.box(20, 11, 1, 2, INK); p.box(8 + w, 17, 3, 2, C('#c98f64')); p.box(16 - w, 17, 3, 2, C('#c98f64')); return p.outline(INK); } },
  /** the cook */
  bear: { fps: 3, draw: (s, f) => {
    const p = new Px(60, 74).at(28, 70), a = C('#8a5a3a'), b = C('#6d4430'), l = C('#c99a6c'), stir = s === 'stir' ? sin(f * 0.8) * 4 : 0;
    p.oval(20, 65, 6, 5, b); p.oval(37, 65, 6, 5, b); p.oval(28, 47, 16, 19, a); p.poly([[17, 40], [40, 40], [43, 62], [14, 62]], WHITE); p.box(17, 40, 24, 2, C('#d9d3e4')); p.box(22, 50, 13, 7, C('#e6dfee'));
    p.line(14, 38, 8, 50, a, 7); p.line(42, 38, 49 + stir, s === 'wave' ? 24 + (f % 2) * 3 : 48, a, 7); if (s === 'stir') { p.line(49 + stir, 48, 53 + stir, 62, WOOD, 2.4); }
    p.oval(28, 24, 13, 11, a); for (const x of [17, 39]) { p.oval(x, 14, 4.4, 4.4, a); p.oval(x, 14, 2.2, 2.2, l); } p.oval(28, 28, 6.4, 5, l); p.oval(28, 26, 2.6, 1.8, INK); p.line(25, 31, 31, 31, INK); p.dot(24, 30, INK); p.dot(32, 30, INK); for (const x of [22, 33]) p.box(x, 21, 2, f % 9 === 0 && s !== 'stir' ? 1 : 3, INK); p.box(20, 18, 5, 1, b); p.box(31, 18, 5, 1, b);
    p.box(20, 6, 17, 7, WHITE); for (const x of [21, 28, 35]) p.oval(x, 5, 5, 4.4, WHITE); p.line(20, 12, 36, 12, C('#d9d3e4'));
    return p.outline(C('#3a2430'));
  } },
  deer: { fps: 2, draw: (s, f) => {
    const p = new Px(56, 66).at(24, 62), a = C('#b5794a'), b = C('#95603c'), l = C('#e0b080'), w = s === 'walk' ? (f % 2 ? 2 : -2) : 0, eat = s === 'eat';
    for (const [x, d] of [[13, w], [18, -w], [30, -w], [35, w]] as const) { p.line(x, 42, x + d, 60, b, 2.6); p.box(x + d - 1, 59, 3, 3, INK); }
    p.oval(24, 38, 13, 7.6, a); p.oval(23, 41, 10, 4, l); for (const [x, y] of [[16, 34], [21, 33], [27, 34], [19, 37], [25, 37]] as const) p.box(x, y, 2, 1, CREAM); p.oval(11, 35, 2.6, 3, WHITE);
    const hx = eat ? 46 : 42, hy = eat ? 54 : 18; p.line(33, 35, hx - 3, hy + 4, a, 6); p.oval(hx, hy, 5, 4, a); p.oval(hx + 5, hy + 1, 3, 2.4, l); p.dot(hx + 7, hy + 1, INK); p.box(hx + 1, hy - 1, 2, f % 8 === 0 ? 1 : 2, INK); p.poly([[hx - 4, hy - 1], [hx - 10, hy - 4], [hx - 5, hy + 2]], l);
    if (!eat) for (const q of [0, 4]) { p.line(hx - 2 + q, hy - 3, hx - 4 + q * 2, hy - 13, C('#7a5a42'), 1.6); p.line(hx - 3 + q * 1.5, hy - 8, hx + q * 2, hy - 11, C('#7a5a42')); }
    return p.outline(C('#4a2f2c'));
  } },
  frog: { fps: 4, draw: (s, f) => { const p = new Px(28, 26).at(14, 23), a = C('#6fae4f'), l = C('#b5dc7f'), sing = s === 'sing' && f % 4 > 1; p.oval(14, 17, 8, 5.6, a); p.oval(14, 18, 5, 3.6, l); if (sing) p.oval(14, 17, 6.4, 4.4, l); p.oval(14, 10, 7, 5, a); for (const x of [9, 19]) { p.oval(x, 5, 3, 3, a); p.oval(x, 5, 2, 2, WHITE); p.box(x, 5, 1, 1, INK); } p.line(9, 12, 19, 12, INK); if (sing) p.box(11, 12, 6, 2, C('#8f2a3a')); p.box(5, 21, 5, 2, a); p.box(18, 21, 5, 2, a); return p.outline(C('#2f4f33')); } },
  monkey: { fps: 4, draw: (s, f) => {
    const p = new Px(44, 48).at(20, 45), a = C('#8f7a6a'), b = C('#6f5c52'), l = C('#e0bfa0'), w = f % 2, u = s === 'hang' || s === 'cheer';
    p.line(12, 38, 4, 30, b, 2.4); p.line(4, 30, 5, 20 + w, b, 2.4); p.oval(5, 18 + w, 2, 2, b);
    p.oval(20, 34, 7, 8, a); p.oval(20, 35, 4.4, 5.6, l); for (const x of [15, 25]) { p.line(x, 38, x + (x < 20 ? -2 : 2), 43, a, 3.4); p.oval(x + (x < 20 ? -3 : 3), 44, 3, 1.6, l); }
    for (const q of [-1, 1]) { const y = u ? 14 + (q > 0 ? w * 3 : -w * 3) + 4 : 38; p.line(20 + q * 6, 29, 20 + q * 11, y, a, 3); p.oval(20 + q * 11, y, 2, 2, l); }
    p.oval(20, 17, 8.4, 8, a); for (const q of [-1, 1]) p.oval(20 + q * 9, 17, 2.8, 3, l); p.oval(20, 19, 6, 5.4, l); p.oval(17, 15, 2.8, 2.6, l); p.oval(23, 15, 2.8, 2.6, l); for (const x of [16, 23]) p.box(x, 15, 2, f % 11 === 0 ? 1 : 2, INK); p.box(19, 19, 2, 1, b); p.line(16, 22, 24, 22, INK); if (s === 'cheer') p.box(17, 22, 6, 2, C('#8f2a3a')); p.line(18, 9, 20, 5, b, 2); p.line(21, 9, 23, 6, b, 2);
    if (s === 'loot') { p.box(28, 34, 8, 10, INK); p.line(29, 34, 32, 29, GOLD); p.line(35, 34, 32, 29, GOLD); p.dot(32, 38, GOLD); }
    return p.outline(C('#3a2a2c'));
  } },
  /** you haven't seen her */
  spyhen: { fps: 3, draw: (s, f) => {
    const p = new Px(32, 36).at(15, 33), y = s === 'talk' ? f % 2 : 0, c = C('#7a4a8f');
    p.line(12, 27, 12, 32, GOLD); p.line(17, 27, 17, 32, GOLD); p.line(11, 33, 14, 33, GOLD); p.line(16, 33, 19, 33, GOLD);
    p.oval(14, 22, 8, 6.4, C('#2f2a38')); p.oval(12, 21, 5.4, 4, C('#4b4458')); p.poly([[3, 12], [9, 19], [4, 24]], C('#2f2a38')); p.line(18, 19, 19, 12, C('#2f2a38'), 5);
    p.oval(19, 10 - y, 6, 6, c); p.oval(20, 11 - y, 4.2, 4.2, C('#4b4458')); p.poly([[14, 13 - y], [22, 16 - y], [16, 21 - y]], c); p.poly([[14, 13 - y], [8, 17 - y], [13, 18 - y]], tone(c, 0.8)); for (let i = 0; i < 5; i++) p.over(15 + i * 2, 5 - y + (i % 2), CREAM);
    p.box(17, 9 - y, 9, 3, INK); p.dot(19, 10 - y, WHITE); p.dot(24, 10 - y, WHITE); p.box(25, 12 - y, 4, 2, GOLD);
    return p.outline(C('#1f1828'));
  } },
  gecko: { fps: 3, draw: (s, f) => { const p = new Px(40, 18).at(18, 15), a = C('#8fb0a0'), w = f % 2; p.line(3, 6 + w, 12, 11, a, 2.6); p.oval(18, 10, 8, 3.6, a); p.oval(29, 9, 5, 3.4, a); for (const x of [13, 23]) { p.line(x, 11, x - 3 + w, 15, a, 2); p.line(x, 8, x + 3 - w, 4, a, 2); } for (let i = 0; i < 6; i++) p.over(12 + i * 3, 8 + (i % 2) * 3, C('#e08a5a')); p.box(30, 7, 2, 2, GOLD); p.dot(31, 7, INK); if (s === 'talk' && w) p.box(31, 11, 4, 2, C('#8f2a3a')); return p.outline(C('#33504a')); } },
  turtle: { fps: 1, draw: (s, f) => { const p = new Px(46, 26).at(22, 23), a = C('#6fa088'), w = s === 'walk' ? f % 2 : 0; p.poly([[12, 17], [3 - w, 23], [16, 21]], a); p.poly([[28, 17], [36 + w, 24], [24, 21]], a); p.oval(21, 13, 14, 8, C('#6b5a3a')); p.oval(20, 11, 11, 5.6, C('#9a854a')); for (const [x, y] of [[14, 11], [21, 8], [27, 11], [18, 14], [25, 14]] as const) p.oval(x, y, 2.6, 2, C('#6b5a3a')); p.line(33, 15, 38, 13, a, 4.4); p.oval(39, 12, 4, 3.4, a); p.box(40, 10, 2, floor(f / 4) % 3 ? 2 : 1, INK); p.line(39, 14, 42, 14, INK); return p.outline(C('#2f463f')); } },
  cat: { fps: 2, draw: (s, f) => { const p = new Px(34, 34).at(15, 31), a = C('#e0a05a'), b = C('#c07a3a'), w = f % 2; if (s === 'sleep') { p.oval(16, 25, 11, 6, a); for (let i = 0; i < 4; i++) p.line(9 + i * 5, 20, 8 + i * 5, 24, b); p.oval(24, 24, 4.4, 4, a); p.poly([[21, 21], [22, 17], [25, 20]], a); p.line(23, 25, 26, 25, INK); return p.outline(C('#5a3324')); } p.line(6, 28, 2, 18 + w * 2, a, 2.6); p.oval(13, 23, 7, 8, a); p.oval(14, 25, 4, 5, CREAM); for (let i = 0; i < 3; i++) p.line(6, 19 + i * 3, 10, 20 + i * 3, b); p.oval(17, 11, 7, 6, a); p.poly([[10, 9], [10, 1], [16, 6]], a); p.poly([[19, 6], [24, 1], [24, 9]], a); p.line(16, 5, 16, 8, b); p.box(14, 10, 2, 2, INK); p.box(20, 10, 2, 2, INK); p.dot(18, 13, PINK); return p.outline(C('#5a3324')); } },
});
