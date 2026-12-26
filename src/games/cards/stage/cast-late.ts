// The ones who came later: somebody who's frightened of everything, somebody
// who's frightening and isn't, a lady in full plate, two people who were only
// looking for the towels, and a star that sleeps through the day.
import { arm, blade, blush, boots, cream, during, fig, gold, INK, key, legs, mix, sparkles, TAU, type Figure, type Mo, type Pen } from './rig';
const S = Math.sin, C = Math.cos;
/** a star with soft points; `r` out, `q` in */
const starPath = (r: number, q: number) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, z = i % 2 ? q : r, b = a + Math.PI / 10, w = (r + q) / 2; if (!i) d += `M${(C(a) * z).toFixed(1)} ${(S(a) * z).toFixed(1)}`; const n = i % 2 ? r : q, e = a + Math.PI / 5; d += `Q${(C(b) * w * 0.98).toFixed(1)} ${(S(b) * w * 0.98).toFixed(1)} ${(C(e) * n).toFixed(1)} ${(S(e) * n).toFixed(1)}`; } return d + 'Z'; };
const EMBLEM = starPath(11, 5);
/** straight sides, and a line fat enough to round the points off */
const BIG = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, z = i % 2 ? 26 : 46; return `${i ? 'L' : 'M'}${(C(a) * z).toFixed(1)} ${(S(a) * z).toFixed(1)}`; }).join('') + 'Z';
const fat = (p: Pen, col: string, w = 15) => { p.l(BIG, w + 6); p.s(BIG, col, w, col); };
const V = '#8a5cf0', VD = '#5b35b8', VL = '#c9adff';

// ------------------------------------------------------------ one sock

const RED = '#d62f48', REDD = '#a81d36';
export const sock: Figure = fig(104, 78, (p, m) => {
  // she hears something, she goes stiff, she isn't there any more, and then she's somewhere else
  const k = m.sk ? m.k : 0, heard = m.sk ? during(k, 0.04, 0.12, 0.26, 0.32) : 0, run = m.sk ? during(k, 0.28, 0.36, 0.74, 0.84) : 0;
  const hide = m.sk ? 0 : m.tic(6.5, 2.2), x = m.sk ? key(k, [0.28, 0], [0.42, -30], [0.6, 30], [0.76, 0]) : 0, way = m.sk && k > 0.42 && k < 0.6 ? -1 : 1, shiver = (0.7 + heard * 2.4 + hide) * (m.calm ? 0 : S(m.t * 46));
  if (run > 0.2) for (let i = 0; i < 3; i++) p.l(`M${x - way * (34 + i * 5)} ${-20 - i * 22}h${-way * (18 + (i % 2) * 10)}`, 3, '#fffdf4');
  p.at(x + shiver, -Math.abs(S(m.t * 24)) * 13 * run, run * way * 0.24 - heard * 0.06, way, 1 + heard * 0.12 - hide * 0.1, () => {
    // the thread that everybody would like to pull
    const w = m.w(2.2) * 4; p.l(`M37 -10Q${48 + w} -4 ${44 + w} 4T${56 + w - run * 20} ${2 - run * 8}`, 5); p.l(`M37 -10Q${48 + w} -4 ${44 + w} 4T${56 + w - run * 20} ${2 - run * 8}`, 2.2, RED);
    p.s('M-21 -84L-23 -34Q-29 -17 -20 -6Q-13 1 2 1H26Q41 0 40 -15Q39 -28 24 -30Q19 -32 19 -42L21 -84Z', m.c(RED));
    p.s('M-23 -34Q-29 -17 -20 -6Q-13 1 -5 1Q0 -10 -6 -21Q-12 -31 -23 -34Z', cream, 2.4); p.l('M-17 -26q5 4 7 11M-21 -18q5 3 7 9', 1.6, '#d8cbb8');
    p.l('M27 -29Q23 -14 29 1', 2.2, REDD); p.l('M-3 -38h18M-1 -32h14', 0.01);
    // her face, or as much of it as she'll let you have
    const e = m.eyes(hide > 0.45 ? 'shut' : 'wide', 'wide'), look = m.sk ? (heard ? 2.2 : 0) : m.w(1.9) * 2.6;
    p.eyes(e, 0, -58, 10, heard > 0.4 ? 3.9 : 3.3, look, heard ? -1.4 : 0.4, m.t); for (const s of [-1, 1]) p.l(`M${s * 5} ${-71 - heard * 3}l${s * 9} 4`, 2.4);
    p.mouth(m.mouth('wavy', 'oh'), 0, -42, heard ? 5 : 5.5); blush(p, -48, 16, '#ff8d92', 0, 4);
    // the cuff. It's also the roof
    const d = hide * 24; p.at(0, d, 0, 1 + hide * 0.05, 1, () => { p.s('M-25 -98Q0 -105 25 -98L24 -80Q0 -73 -24 -80Z', cream); p.l('M-15 -99.500l-1 20M-5 -101.500v23M5 -101.500v23M15 -99.500l1 20', 2, '#e0cdb9'); if (hide < 0.3 && !run) p.e(0, -98.5, 19, 3.6, '#7a1426', 2); });
    const h = heard || run ? 1 : 0; arm(p, -20, -52, h ? -31 : -9 - hide * 2, h ? -70 : -36 + m.w(9) * 0.8, h ? -6 : 8, RED, RED, 4.5, 4); arm(p, 19, -52, h ? 32 : 8 + hide * 2, h ? -70 : -36 - m.w(9) * 0.8, h ? 6 : -8, RED, RED, 4.5, 4);
  });
  if (heard > 0.3) for (const s of [-1, 0, 1]) p.l(`M${s * 17} ${-112 - (s ? 0 : 4)}l${s * 6} -11`, 3.4, '#fffdf4');
  else if (!m.sk && !hide) p.s(`M${27} ${-88 + m.w(2) * 2}q6 8 0 11q-6 -3 0 -11Z`, '#9fdcff', 1.8);
}, { bob: 0.012 });

// ------------------------------------------------------------ as big as a barn

/** the bill. Nobody's ever seen the end of it */
const bill = (p: Pen, m: Mo, len: number) => { const n = Math.round(len / 9); let d = 'M-11 -14H11'; for (let i = 0; i < n; i++) d += `Q${(11 + m.w(4, i * 0.8) * 3).toFixed(1)} ${-9 + i * 9} ${(11 + m.w(4, i * 0.8 + 0.5) * 3).toFixed(1)} ${-5 + i * 9}`; d += `l-4 4l-4 -4l-4 4l-4 -4l-4 4`; for (let i = n - 1; i >= 0; i--) d += `L${(-11 + m.w(4, i * 0.8) * 3).toFixed(1)} ${-9 + i * 9}`; p.s(d + 'Z', '#fffdf4', 2.4); for (let i = 0; i < n - 1; i++) p.l(`M${(-6 + m.w(4, i * 0.8) * 3).toFixed(1)} ${-6 + i * 9}h${i % 3 === 2 ? 11 : 8}`, 1.7, i % 3 === 2 ? '#e2445c' : '#c0afcc'); };
export const uncle: Figure = fig(166, 128, (p, m) => {
  const K = '#c98d68', SH = '#4f8f7b', SH2 = '#3a7263', H = '#3a3338', G = '#8d868f';
  const grab = m.sk ? during(m.k, 0.06, 0.16, 0.84, 0.95) : m.tic(8, 2.4) * 0.35, shout = m.sk && m.k > 0.16 && m.k < 0.8 ? Math.abs(S(m.t * 9)) : 0, slam = m.sk ? during(m.k, 0.3, 0.34, 0.38, 0.5) + during(m.k, 0.56, 0.6, 0.64, 0.76) : 0;
  p.s('M-30 -46L-34 -6H-8L-3 -40ZM30 -46L34 -6H8L3 -40Z', '#4a4458'); boots(p, 21, '#2f2732', 15);
  // a barn, with a shirt on
  p.at(0, 0, 0, 1 + slam * 0.03, 1 - slam * 0.03, () => {
    p.s('M-37 -108Q0 -124 37 -108Q56 -92 53 -62Q50 -34 0 -32Q-50 -34 -53 -62Q-56 -92 -37 -108Z', SH); p.s('M-15 -114L0 -92L15 -114Z', K, 2.4); p.s('M-18 -116L-23 -98L-1 -90L-13 -112ZM18 -116L23 -98L1 -90L13 -112Z', mix(SH, '#ffffff', 0.18), 2.4);
    p.l('M0 -90V-36', 2.2, SH2); for (const y of [-80, -66, -52]) p.e(0, y, 2.4, 2.4, cream, 1.4); p.s('M18 -88H36V-70Q27 -65 18 -70Z', SH2, 2); p.l('M23 -88v-7M28 -88v-9', 3, gold); p.l('M-44 -44Q0 -28 44 -44', 2.4, SH2);
  });
  p.at(0, -112 + slam * 3, m.w(0.9) * 0.03 + (m.sk ? S(m.t * 9) * 0.05 * grab : 0), 1, 1, () => {
    for (const s of [-1, 1]) p.e(s * 25, -20, 5.5, 8, K, 2.6);
    p.s('M-24 -16Q-28 -50 0 -51Q28 -50 24 -16Q23 11 0 12Q-23 11 -24 -16Z', m.c(K)); p.s('M-25 -22Q-31 -52 0 -56Q31 -52 25 -22Q23 -35 17 -39Q0 -45 -17 -39Q-23 -35 -25 -22Z', H); p.s('M-25 -20Q-29 -32 -24 -38L-19 -34ZM25 -20Q29 -32 24 -38L19 -34Z', G, 2);
    const cross = grab > 0.5; for (const s of [-1, 1]) p.l(cross ? `M${s * 18} -34L${s * 5} -28` : `M${s * 18} -30Q${s * 11} -36 ${s * 5} -31`, 5.4, H); // two eyebrows, and a third one under his nose
    p.eyes(m.eyes('dot', 'dot'), 0, -21, 10, 3.2, m.lx, 0, m.t); p.e(0, -13, 6, 4.8, '#bb7c58', 2.2);
    if (shout > 0.25) { p.s(`M-9 -2Q0 -5 9 -2Q8 ${(4 + shout * 8).toFixed(0)} 0 ${(6 + shout * 8).toFixed(0)}Q-8 ${(4 + shout * 8).toFixed(0)} -9 -2Z`, '#7c2440', 2.4); } else p.l('M-6 3Q0 7 6 3', 2.6);
    p.s(`M0 -10Q-10 -13 -19 -4Q-23 1 -27 -2Q-24 7 -14 5Q-5 4 0 -2Q5 4 14 5Q24 7 27 -2Q23 1 19 -4Q10 -13 0 -10Z`, H, 2.4);
  });
  // his hand's on your shoulder, or on the bill. It isn't coming off either of them
  const hy = -66 - grab * 62 + slam * 34, hx = 56 + grab * 2; p.at(hx + 1, hy + 2, -0.1 + m.w(2) * 0.04, 1, 1, () => bill(p, m, 34 + grab * 44)); arm(p, 44, -96, hx, hy - 8, -8 - grab * 4, SH, K, 15, 10);
  const wy = -56 - grab * 26 - slam * 6, wx = -56 + grab * 12; arm(p, -44, -96, wx, wy, 12, SH, K, 15, 10);
  if (grab > 0.4) p.at(wx - 4, wy - 14, -0.14 + S(m.t * 9) * 0.08, 1, 1, () => { p.s('M-15 -13H15V9H-15Z', '#7a4a34'); p.l('M-15 -5H15', 2, '#4f2d20'); p.s('M-9 -13V-23H7V-13', '#8fcf9a', 2); p.e(8, 2, 2.6, 2.6, gold, 1.6); if (S(m.t * 3) > -0.4) p.at(4 + m.w(3) * 10, -36 + m.w(5) * 5, m.w(2) * 0.4, 1, 1, () => { const f = 0.4 + Math.abs(S(m.t * 22)) * 0.6; p.s(`M0 0Q${-9 * f} -9 ${-11 * f} -1Q${-8 * f} 5 0 1ZM0 0Q${9 * f} -9 ${11 * f} -1Q${8 * f} 5 0 1Z`, '#e3d5c0', 1.8); p.l('M0 -4v7', 2.6); }); }); // a moth. It's lived there since 1994
  if (slam > 0.5) p.l('M-68 -4l-11 -7M68 -4l11 -7M-60 2h-14M60 2h14', 3.2, '#fffdf4');
}, { lean: 0.014, bob: 0.014 });

// ------------------------------------------------------------ full plate

const ST = '#c3c8e6', STD = '#8e93c2', STL = '#eceefc';
const emblem = (p: Pen, z: number, glow = 0) => { if (glow) { p.c.globalAlpha = glow * 0.55; p.e(0, 0, 19 * z, 19 * z, VL); p.c.globalAlpha = 1; } p.at(0, 0, 0, z, z, () => p.s(EMBLEM, V, 2.2)); };
export const starknight: Figure = fig(150, 116, (p, m) => {
  // visor down, shield up, a bit of light; and then she looks out to see if you were impressed
  const up = m.sk ? during(m.k, 0.14, 0.26, 0.7, 0.84) : 0, shut = m.sk ? key(m.k, [0.06, 0], [0.16, 1], [0.62, 1], [0.72, 0]) : m.tic(9, 1.5) > 0.4 ? 1 : 0, glow = up * (0.7 + 0.3 * S(m.t * 9)), H = '#33211c', H2 = '#4a3027';
  // hair that was never told about helmets
  p.at(0, -84, m.w(1) * 0.03, 1, 1, () => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.e(s * (33 + S(i * 1.3) * 4 + i * 1.7) + m.w(1.7, i + s) * 1.7, -20 + i * 10, 13 - i * 0.9, 13 - i * 0.9, i % 2 ? H2 : H, 2.6); });
  // the cape
  p.s(`M-20 -76Q-38 -40 ${-34 + m.w(1.3) * 3} -6Q-16 2 0 -4Q16 2 ${34 + m.w(1.3) * 3} -6Q38 -40 20 -76Z`, VD);
  // legs, all steel
  for (const s of [-1, 1]) { p.s(`M${s * 3} -38H${s * 18}L${s * 17} -8H${s * 6}Z`, ST); p.e(s * 12, -23, 6.5, 6, STL, 2.4); p.l(`M${s * 12} -29v12`, 1.8, STD); p.s(`M${s * 3} 0Q${s * 3} -11 ${s * 13} -11Q${s * 22} -9 ${s * 27} 0Z`, STD); }
  // the skirt of plates, the waist, the breastplate, the gold
  p.s('M-20 -48Q0 -42 20 -48L25 -31Q13 -25 0 -31Q-13 -25 -25 -31Z', ST); p.l('M-8 -45L-10 -29M8 -45L10 -29M0 -44V-31', 1.8, STD); p.s('M-22 -80Q0 -88 22 -80Q25 -62 18 -48Q0 -41 -18 -48Q-25 -62 -22 -80Z', ST); p.s('M-18 -78Q-9 -83 -3 -82Q-14 -72 -14 -55Q-20 -64 -18 -78Z', STL, 0);
  p.l('M-18 -52Q0 -45 18 -52M-21 -76Q-10 -66 0 -66Q10 -66 21 -76', 2.2, gold); p.l('M0 -55V-47M-16 -58L-9 -53M16 -58L9 -53', 1.6, STD); p.at(0, -63, 0, 1, 1, () => emblem(p, 0.78, glow)); p.s('M-20 -50Q0 -42 20 -50L20 -44Q0 -36 -20 -44Z', '#6d5a3a', 2.2); p.s('M-5 -48H5V-40H-5Z', gold, 2);
  // sword arm
  const sx = 38 + up * 3, sy = -46 - up * 26 + m.w(1.5) * 2; p.at(sx, sy, 0.22 + up * 0.22, 1, 1, () => { if (up) { p.c.globalAlpha = up * 0.5; p.s('M-8 -4V-58L0 -70L8 -58V-4Z', VL, 0); p.c.globalAlpha = 1; } blade(p, 52, 5.5); p.e(0, 15, 3.6, 3.6, V, 2); }); arm(p, 21, -72, sx, sy + 4, -8, ST, STD, 9, 7); p.e(24, -76, 11.5, 9.5, ST, 2.8); p.l('M15 -73q9 -7 18 0', 2, gold);
  // the helmet, with a face in it
  p.at(0, -84, m.w(1.1) * 0.05 - up * 0.04, 1, 1, () => {
    p.at(0, -56, m.w(2) * 0.1 - up * 0.2, 1, 1, () => { p.s('M-4 4Q-12 -20 4 -26Q26 -30 32 -8Q22 -16 14 -8Q24 -4 22 6Q12 -2 4 5Z', V); p.l('M2 -1Q4 -16 18 -18', 2, VL); });
    p.s('M-30 2Q-35 -55 0 -56Q35 -55 30 2Q0 14 -30 2Z', ST); p.s('M-24 -6Q-26 -39 0 -40Q26 -39 24 -6Q17 10 0 10Q-17 10 -24 -6Z', m.c('#f2c6a8'));
    for (let i = -2; i < 3; i++) p.e(i * 9.5 + m.w(1.5, i) * 0.8, -38 + Math.abs(i) * 3.4, 7.6, 7, i % 2 ? H : H2, 2.2);
    p.eyes(m.eyes('dot', 'happy'), 0, -16, 10.5, 3.5, m.lx, 0, m.t); if (m.eyes() === 'dot') for (const s of [-1, 1]) { p.e(s * 10.5 + m.lx + 1, -17.4, 1.2, 1.2, '#fff'); p.l(`M${s * 13} -20l${s * 5} -3`, 2); } p.mouth(m.mouth('smile', 'smile'), 0, -4, 6); blush(p, -8, 17, '#f08c84');
    p.s('M-31 1Q-34 -22 -29 -38L-22 -30Q-26 -14 -20 6ZM31 1Q34 -22 29 -38L22 -30Q26 -14 20 6Z', ST, 2.6);
    // up it goes, and down it comes
    const v = 1 - shut; p.at(0, -34 - v * 8, 0, 1 + v * 0.05, 1 - v * 0.66, () => { p.s('M-31 -8Q0 -22 31 -8L29 22Q14 36 0 38Q-14 36 -29 22Z', STL); p.s('M-23 7Q0 0 23 7L22 13Q0 6 -22 13Z', INK, 0); if (shut > 0.8) for (const s of [-1, 1]) p.e(s * 10 + m.lx * 0.7, 8.4, 3, 2, up ? VL : '#fffdf4'); p.l('M-10 20v8M-4 21v10M4 21v10M10 20v8', 2, STD); p.l('M-30 -7Q0 -21 30 -7', 2, gold); });
    for (const s of [-1, 1]) p.e(s * 31, -32, 4, 4, gold, 2.2);
  });
  // the shield, which is what she's here for
  const hx = -38 + up * 14, hy = -46 - up * 14 + m.w(1.4) * 1.6, z = 1 + up * 0.34; p.e(-24, -76, 11.5, 9.5, ST, 2.8); p.l('M-33 -73q9 -7 18 0', 2, gold); arm(p, -22, -70, hx + 4, hy, 6, ST, STD, 9, 6);
  p.at(hx, hy, -0.06 - up * 0.05, z, z, () => { if (glow) { p.c.globalAlpha = glow * 0.4; p.e(0, 2, 40, 44, VL); p.c.globalAlpha = 1; } p.s('M-22 -27Q0 -35 22 -27V3Q19 24 0 35Q-19 24 -22 3Z', '#efeafd'); p.s('M-17 -22Q0 -28 17 -22V2Q14 19 0 28Q-14 19 -17 2Z', '#cdbcf7', 2); p.at(0, -1, 0, 1, 1, () => emblem(p, 1.15, glow * 0.8)); for (const [x, y] of [[-19, -25], [19, -25], [0, 31]] as const) p.e(x, y, 2, 2, gold, 1.4); });
  sparkles(p, m, 52, -78, VL, 7);
}, { lean: 0.018 });

// ------------------------------------------------------------ two people, one cupboard

/** a goose in a wig, seen from the shoulders up. She's somebody's lawyer */
const goose = (p: Pen, m: Mo) => { p.s('M-17 0Q-20 -26 -7 -34L-8 -62H9L10 -34Q21 -24 18 0Z', '#fbfaff'); p.e(0, -68, 15, 13, '#fbfaff', 2.8); p.s('M10 -72Q28 -72 30 -65Q20 -59 10 -62Z', '#ffb02e', 2.4); p.eyes(m.sk ? 'happy' : 'dot', 3, -70, 6, 2.6); for (const [x, y] of [[-13, -76], [-7, -83], [2, -85], [9, -81], [-15, -66]] as const) p.e(x, y, 5, 4.6, '#e9e2f0', 1.8); };
const cactusHead = (p: Pen, m: Mo) => { p.s('M-19 0V-46Q-19 -68 0 -68Q19 -68 19 -46V0Z', '#6fb870'); p.l('M-9 -60V-4M9 -60V-4', 2, '#4f9354'); p.eyes(m.sk ? 'happy' : 'dot', -2, -44, 7, 2.8); p.s('M0 -68q-8 -9 0 -13q8 4 0 13Z', '#ff8fb0', 2); for (const [x, y] of [[-19, -34], [19, -28], [-19, -14], [17, -56]] as const) p.l(`M${x} ${y}l${x < 0 ? -6 : 6} -2`, 2); };
const potHead = (p: Pen, m: Mo) => { const j = m.s * S(m.t * 46) * 1.4; p.at(j, 0, 0, 1, 1, () => { p.s('M20 -20Q34 -20 36 -36Q38 -44 44 -40L40 -32Q38 -8 20 -6Z', '#5fb7c4', 2.4); p.s('M-25 0Q-33 -44 0 -46Q33 -44 25 0Z', mix('#6fc7d0', '#ff8a72', m.s * 0.6)); p.s('M-17 -42Q0 -57 17 -42Q0 -37 -17 -42Z', '#5fb7c4', 2.4); p.e(0, -54, 4, 4, '#5b3f56', 2); p.eyes(m.sk ? 'happy' : 'dot', 0, -28, 9, 2.7); p.l('M-7 -18q4 -3 7 0q3 -3 7 0', 3, '#5b3f56'); }); };
const dampHead = (p: Pen, m: Mo) => { p.s('M-20 0Q-16 -18 0 -18Q16 -18 20 0Z', '#5d7f92'); p.s('M-13 -22Q-15 -42 0 -42Q15 -42 13 -22Q10 -8 0 -8Q-10 -8 -13 -22Z', '#f3ecdf', 2.6); p.s('M-36 -38Q-34 -66 0 -66T36 -38Q18 -45 0 -43Q-18 -45 -36 -38Z', '#7d9fae'); for (const [x, y, r] of [[-17, -50, 4.6], [3, -57, 5.6], [20, -49, 3.8]] as const) p.e(x, y, r, r * 0.85, '#cfe3e8'); p.eyes(m.sk ? 'happy' : 'sleepy', 0, -27, 6, 2.4); };
const heart = (p: Pen, x: number, y: number, z: number, col = '#ff6f91') => p.at(x, y, 0, z, z, () => p.s('M0 8C-16 -2 -9 -12 0 -5C9 -12 16 -2 0 8Z', col, 2));
/** two pairs, and nobody knows which pair it'll be until the door opens */
export const lovers: Figure = fig(152, 108, (p, m) => {
  const open = m.sk ? key(m.k, [0.24, 0], [0.32, 1], [0.7, 1], [0.76, 0]) : 0, peek = m.sk ? 0 : m.tic(5, 1.8), rock = m.calm ? 0 : m.sk ? during(m.k, 0, 0.05, 0.18, 0.24) + during(m.k, 0.8, 0.84, 0.9, 0.98) * 0.6 : m.tic(3.4, 1.1, 2) * 0.55, pairB = Math.floor(m.seed * 7) % 2 === 0, W = '#a86f45', WD = '#7d4d31', WL = '#c98d5c';
  p.at(rock * S(m.t * 34) * 1.6, -Math.abs(S(m.t * 17)) * 5 * rock, rock * S(m.t * 17) * 0.035, 1, 1, () => {
    for (const s of [-1, 1]) p.s(`M${s * 32} -10L${s * 38} 0H${s * 22}L${s * 20} -10Z`, WD);
    p.s('M-44 -128H44V-8H-44Z', W); p.s('M-49 -128Q-30 -134 -22 -143Q0 -155 22 -143Q30 -134 49 -128V-120H-49Z', WD); p.at(0, -136, 0, 1, 1, () => heart(p, 0, 0, 0.62, gold));
    // what's inside is dark, and then it isn't
    p.s('M-36 -114H36V-16H-36Z', '#2a1830', 2.6);
    const c = p.c; c.save(); c.beginPath(); c.rect(-36, -114, 72, 98); c.clip();
    if (open > 0.05) {
      p.light(0, -66, 62, '#ff8fb0', 0.55 * open); p.l('M-36 -104H36', 4, WD); for (const [x, col] of [[-25, '#7a5bd0'], [-14, '#e2445c'], [15, '#5f8ed0'], [26, '#e8a94f']] as const) { p.l(`M${x} -104v5`, 2, cream); p.s(`M${x - 6} -98L${x} -101L${x + 6} -98L${x + 8} -60H${x - 8}Z`, col, 2); }
      const kiss = m.sk ? during(m.k, 0.24, 0.3, 0.44, 0.5) : 0, near = 14 - kiss * 3;
      p.at(-near - 3, -16, 0.12 + kiss * 0.12, 0.92, 0.92, () => (pairB ? cactusHead : potHead)(p, m)); p.at(near + 3, -16, -0.12 - kiss * 0.12, 0.92, 0.92, () => (pairB ? (q: Pen, o: Mo) => q.at(0, 0, 0, -1, 1, () => goose(q, o)) : dampHead)(p, m));
      if (kiss > 0.3) heart(p, 0, -96 - kiss * 6, 1 + S(m.t * 12) * 0.12);
      if (pairB) for (let i = 0; i < 5; i++) { const q = (m.t * 0.7 + i / 5) % 1; p.at(-26 + i * 13 + m.w(3, i) * 4, -108 + q * 84, q * 5 + i, 1, 1, () => p.s('M-6 0Q0 -5 7 0Q0 4 -6 0Z', '#fbfaff', 1.4)); }
      else { c.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { const q = (m.t * 0.6 + i / 5) % 1; p.e(-24 + i * 12, -36 - q * 74, 7 + q * 7, 6 + q * 6, '#e6f3f6'); } c.globalAlpha = 1; }
    } else if (peek > 0.15) for (const [x, y] of [[-3, -74], [6, -52]] as const) { p.eyes('wide', x, y, 5.5, 2, m.w(3) * 1.6, 0); }
    c.restore();
    // the doors
    for (const s of [-1, 1]) { const o = s < 0 ? open : Math.max(open, peek * 0.3), z = 1 - o * 0.72; p.at(s * 37, 0, 0, z * -s, 1, () => { p.s('M0 -115H37V-15H0Z', WL); p.s('M6 -108H31V-70H6ZM6 -62H31V-22H6Z', W, 2); p.e(32, -64, 2.6, 2.6, gold, 1.6); }); }
    if (!open) { // somebody's foot, and the end of somebody's something
      p.at(28, -14, m.w(5) * 0.12, 1, 1, () => { p.l('M0 0L9 6', 9); p.l('M0 0L9 6', 4, pairB ? '#ffb02e' : INK); p.s(pairB ? 'M5 12Q8 2 20 3L24 12Z' : 'M4 13Q4 3 13 3Q23 4 24 13Z', pairB ? '#ffb02e' : '#7a4a3c', 2.4); }); p.s('M-13 -20Q-20 -8 -15 -1Q-9 -5 -7 -20Z', pairB ? '#fbfaff' : '#5d7f92', 2.2);
      p.at(-24, -68, m.w(2.4) * 0.09, 1, 1, () => { p.l('M0 -9q-7 6 0 11', 2); p.s('M-13 2H13V17H-13Z', '#fff5dc', 2.2); p.l('M-8 7h16M-6 12h12', 2, '#e2445c'); }); // do not disturb
    }
  });
  if (rock > 0.25 || open) for (let i = 0; i < 3; i++) { const q = (m.t * 0.8 + i / 3) % 1; p.c.globalAlpha = S(q * Math.PI); heart(p, (i - 1) * 30 + m.w(2, i) * 5, -146 - q * 24, 0.5 + q * 0.3); } p.c.globalAlpha = 1;
}, { squash: false, lean: 0.004, bob: 0.006 });

// ------------------------------------------------------------ the star

const eyelash = (p: Pen, x: number, y: number) => { for (const s of [-1, 1]) p.l(`M${x + s * 11 - 5} ${y}q5 5 10 0`, 2.8); };
/** open: it's after eight */
export const purplestar: Figure = fig(136, 116, (p, m) => {
  const on = m.s, z = 1 + on * 0.12, turn = m.sk ? key(m.k, [0.12, 0], [0.24, -0.25], [0.52, TAU / 5]) : 0;
  p.c.globalAlpha = 0.28 + on * 0.2; p.e(0, -68, 60 + m.w(1.4) * 3 + on * 8, 60 + m.w(1.4) * 3 + on * 8, VL); p.c.globalAlpha = 1;
  // everything that it does, it does twice
  if (on) for (let i = 2; i; i--) p.at(0, -68, turn - i * 0.24, z * (1 + i * 0.13 * on), z * (1 + i * 0.13 * on), () => { p.c.globalAlpha = 0.3 / i + 0.1; p.s(BIG, V, 15, V); p.c.globalAlpha = 1; });
  legs(p, 11, -36, V, 6, 15, 4); p.e(-17, -4, 8, 5, VD, 2.6); p.e(17, -4, 8, 5, VD, 2.6);
  p.at(0, -68, turn + m.w(1) * 0.05, z, z, () => { fat(p, m.c(V)); p.at(0, 1, 0, 0.74, 0.74, () => p.s(BIG, m.c('#a47bf7'), 11, m.c('#a47bf7'))); p.l('M-9 -34Q-4 -44 0 -46', 3, '#efe4ff'); });
  p.at(m.w(1) * 1.4, -68, m.w(1) * 0.05, z, z, () => { p.eyes(m.eyes('dot', 'happy'), 0, -5, 12, 3.8, m.lx, 0, m.t); if (m.eyes() === 'dot') for (const s of [-1, 1]) p.e(s * 12 + m.lx + 1.2, -6.6, 1.4, 1.4, '#fff'); p.mouth(m.mouth('smile', 'open'), 0, 7, 6); blush(p, 5, 21, '#ff9fd6'); });
  const w = on ? -1 : 0; arm(p, -34, -66, -50, w ? -96 + m.w(8) * 4 : -46 + m.w(2) * 3, 7 * (w ? -1 : 1), V, V, 6, 5); arm(p, 34, -66, 50, w ? -96 - m.w(8) * 4 : -46 - m.w(2) * 3, -7 * (w ? -1 : 1), V, V, 6, 5);
  for (let i = 0; i < 5; i++) { const a = i * 2.4 + m.t * 0.25, tw = 0.5 + 0.5 * S(m.t * 3 + i * 1.7); p.at(C(a) * 56, -68 + S(a) * 58, 0, tw, tw, () => p.s('M0 -7Q1 -1 7 0Q1 1 0 7Q-1 1 -7 0Q-1 -1 0 -7Z', i % 2 ? '#fff3c4' : '#fff', 1.6)); }
  sparkles(p, m, 62, -68, '#fff3c4', 6);
}, { fly: 6 });

/** shut: it's the middle of the day, and it was up all night */
export const starbud: Figure = fig(104, 96, (p, m) => {
  const br = m.w(1.5) * 0.03;
  p.s('M-44 -4Q-46 -18 -30 -18H30Q46 -18 44 -4Q0 6 -44 -4Z', '#f3eefc'); p.l('M-28 -11q28 7 56 0', 1.8, '#cdbfe6'); // somebody's lent it a pillow
  p.at(0, -42, -0.08, 1 + br, 1 - br, () => { p.s('M-34 12Q-40 -10 -22 -22Q-14 -34 0 -33Q16 -34 24 -22Q40 -10 34 12Q26 28 0 27Q-26 28 -34 12Z', m.c(mix(V, '#6f6a9a', 0.35))); p.l('M-21 -21Q-10 -10 -12 6M22 -21Q10 -10 12 6M-33 10Q-20 2 -12 6M33 10Q20 2 12 6', 2, VD); eyelash(p, 0, 9); p.mouth(m.tic(4, 1.6) > 0.3 ? 'oh' : 'flat', 0, 18, 3.4); blush(p, 15, 18, '#e58fc8', 0, 4);
    p.s('M-24 -20Q-8 -40 14 -34Q36 -34 44 -10Q34 -20 24 -18Q6 -26 -24 -20Z', '#5f8ed0'); p.l('M-6 -31q5 4 5 9M10 -34q5 5 5 12', 2.4, cream); p.e(45, -8, 5.5, 5.5, cream, 2.2); });
  for (let i = 0; i < 3; i++) { const q = (m.t * 0.34 + i / 3) % 1; p.c.globalAlpha = S(q * Math.PI); p.at(34 + q * 20, -78 - q * 30, 0.1, 0.6 + q * 0.6, 0.6 + q * 0.6, () => p.l('M-6 -6H6L-6 6H6', 3.4)); } p.c.globalAlpha = 1;
}, { lean: 0.01 });

export const LATE: Record<string, Figure> = { sock, uncle, starknight, lovers, purplestar, starbud };
