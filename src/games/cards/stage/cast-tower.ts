import { arm, blush, boots, clamp, cream, during, eyeBangle, fig, gold, INK, key, legs, mix, sparkles, steel, TAU, wood, type Figure } from './rig';
const S = Math.sin, C = Math.cos;

/** her: a great deal of hair, strawberries, and the last word */
const mage = fig(140, 100, (p, m) => {
  const up = m.s, H = '#3a251e', H2 = '#51352a';
  for (let i = 0; i < 13; i++) { const a = -0.35 + (i / 12) * (Math.PI + 0.7), x = C(a) * 36, y = -92 - S(a) * 26 + (i < 3 || i > 9 ? 12 : 0); p.e(x + m.w(1.8, i) * 1.4, y, 14, 14, i % 2 ? H : H2, 2.8); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.e(s * (37 - i * 2) + m.w(1.6, i + s) * 1.6, -76 + i * 13, 13 - i, 13 - i, i % 2 ? H2 : H, 2.8);
  boots(p, 11, '#d98a92', 10); p.s('M-15 -70Q0 -78 15 -70L33 -12Q0 0 -33 -12Z', m.c('#fbf1e0')); [[-12, -40], [9, -50], [16, -26], [-20, -20], [-2, -24]].forEach(([x, y]) => { p.e(x, y, 4, 4.8, '#e2445c', 1.6); p.e(x, y - 4.4, 2.6, 1.6, '#6fa65a'); });
  p.s('M-20 -68Q0 -56 20 -68L16 -58Q0 -48 -16 -58Z', '#7a5bd0', 2.4); p.s('M-18 -70L-32 -22L-24 -16L-12 -62Z', '#7a5bd0', 2.4); p.s('M18 -70L32 -22L24 -16L12 -62Z', '#7a5bd0', 2.4);
  p.at(0, -78, m.w(1.1) * 0.05, 1, 1, () => {
    p.s('M-25 -14Q-28 -44 0 -45Q28 -44 25 -14Q18 9 0 9Q-18 9 -25 -14Z', m.c('#f2c6a8')); for (let i = -2; i < 3; i++) p.e(i * 11 + m.w(1.5, i) * 0.8, -44 + Math.abs(i) * 3, 8.5, 8, i % 2 ? H : H2, 2.4);
    p.eyes(m.eyes('dot', 'cross'), 0, -19, 11, 3.4, m.lx, 0, m.t); for (const s of [-1, 1]) p.l(`M${s * 14} -23l${s * 5} -3`, 2); p.mouth(m.mouth('side', 'open'), 0, -4, 6); blush(p, -10, 18, '#f08c84');
    p.at(0, -46, -0.08 + m.w(1.4) * 0.04, 1, 1, () => { p.s('M-40 0Q-20 -7 -15 -24Q-8 -44 14 -52Q8 -38 12 -26Q18 -8 40 0Q0 10 -40 0Z', '#7a5bd0'); p.s('M-18 -8Q0 -1 19 -8L16 -17Q0 -11 -15 -17Z', gold, 2.2); });
  });
  const lx = -36 - up * 2, ly = -40 - up * 40; arm(p, -17, -66, lx, ly, 7, '#fbf1e0', '#f2c6a8', 7); eyeBangle(p, lx + 2, ly + 8, '#7fb4d6', '#e3b94a', up);
  const hx = 38, hy = -46 - up * 34 + m.w(1.7) * 2; p.at(hx, hy, 0.12 + up * m.w(9) * 0.1, 1, 1, () => { p.l('M0 40V-34', 8); p.l('M0 40V-34', 3.6, wood); p.c.globalAlpha = 0.35 + up * 0.4; p.e(0, -44, 14 + up * 12 + m.w(5) * 2, 14 + up * 12, '#ffc7e2'); p.c.globalAlpha = 1; p.s('M0 -56L9 -44L0 -32L-9 -44Z', '#ff8fc0', 2.4); }); arm(p, 17, -66, hx, hy, -7, '#fbf1e0', '#f2c6a8', 7);
  sparkles(p, m, 48, -78, '#ffc7e2', 7);
});

const moon = fig(132, 98, (p, m) => {
  const wane = m.sk ? m.s * 0.12 : 0;
  p.c.globalAlpha = 0.35; p.e(-4, -70, 58, 58, '#fff0b8'); p.c.globalAlpha = 1;
  p.at(0, -70, m.w(0.8) * 0.06, 1 - wane, 1 - wane, () => {
    p.s('M22 -52Q-44 -56 -48 0Q-46 56 22 52Q-12 36 -12 0Q-12 -36 22 -52Z', m.c('#ffe9a6')); p.e(-36, 18, 4, 5, '#ecca78'); p.e(-20, -36, 4, 3.4, '#ecca78'); p.e(-20, 36, 3.4, 3.4, '#ecca78');
    p.e(-29, -10, 3.4, m.eyes() === 'shut' ? 0.8 : 4); p.l('M-36 -20q6 -5 12 -1', 2.6); p.s('M-13 -4Q2 -1 -2 7Q-6 10 -14 7Z', '#ffe9a6'); p.mouth(m.mouth('wavy', 'oh'), -22, 20, 6); blush(p, 6, 0, '#f7b48a', -34);
    if (m.tic(5, 1.4) > 0.2 || m.sk) p.at(-44, -14 + m.tic(5, 1.4) * 8, 0, 1, 1, () => p.s('M0 -7Q6 2 0 5Q-6 2 0 -7Z', '#9fdcff', 1.8));
    arm(p, -10, 12, 22, 6 + m.w(2) * 3 - m.s * 8, 7, '#ffe9a6', '#ffe9a6', 6, 5); p.at(30, 4 + m.w(2) * 3 - m.s * 8, m.w(2.4) * 0.12, 1, 1, () => { p.s('M-6 -16H16V44q-4 5 -7 0t-8 0t-7 0Z', cream, 2.4); p.l('M-1 2h12M-1 10h9M-1 18h12M-1 26h7', 2, '#c0afcc'); p.l('M-1 -8h12', 3.4, '#e2445c'); });
  });
  if (m.sk) for (let i = 0; i < 3; i++) { const q = clamp((m.k - 0.2 - i * 0.12) * 2.2); if (q > 0 && q < 1) p.at(10 + i * 8, -60 + q * q * 60, q * 5, 1, 1, () => { p.e(0, 0, 7, 7, gold, 2.4); p.l('M0 -3V3', 2); }); }
}, { fly: 8 });

const dragon = fig(140, 116, (p, m) => {
  const G = '#66c27a', pre = m.sk ? during(m.k, 0.08, 0.38, 0.44, 0.5) : 0, blow = m.sk ? during(m.k, 0.46, 0.5, 0.66, 0.74) : 0;
  p.at(-30, -22, m.w(1.7) * 0.12, 1, 1, () => p.s('M14 -10Q-28 0 -34 -26Q-34 -36 -44 -38Q-26 -50 -20 -30Q-10 -14 16 -20Z', m.c(G)));
  for (const s of [-1, 1]) p.at(s * 28, -70, s * (0.1 + m.w(4) * 0.12 - pre * 0.4), s, 1, () => p.s('M0 0Q14 -26 34 -20Q26 -14 28 -6Q20 -8 18 0Q10 -2 2 10Z', '#a9e59a', 2.4));
  legs(p, 14, -18, m.c(G), 12, 17, 0); p.e(-20, -4, 13, 6, m.c(G), 2.8); p.e(20, -4, 13, 6, m.c(G), 2.8);
  p.at(0, -46, 0, 1 + pre * 0.16, 1 + pre * 0.05, () => { p.s('M-28 -32Q0 -42 28 -32L36 22Q0 36 -36 22Z', '#ef6a7c'); for (let i = 0; i < 3; i++) p.l(`M-30 ${-14 + i * 13}q5 5 10 0t10 0t10 0t10 0t10 0t10 0`, 2.4, i % 2 ? cream : '#c23f58'); p.s('M-36 20Q0 34 36 20L36 28Q0 42 -36 28Z', cream, 2.4); p.s('M-20 -37Q0 -44 20 -37V-29Q0 -36 -20 -29Z', cream, 2.4); });
  for (const s of [-1, 1]) arm(p, s * 30, -70, s * (40 - pre * 14 - blow * 4), -42 - pre * 22 - blow * 6, s * -7, '#ef6a7c', m.c(G), 10, 7);
  p.at(blow * 8 - pre * 3, -86 - pre * 5, m.w(1) * 0.05 - pre * 0.28 + blow * 0.34, 1, 1 + pre * 0.08, () => {
    for (const s of [-1, 1]) p.s(s < 0 ? 'M-20 -38Q-32 -48 -24 -62Q-14 -56 -10 -42Z' : 'M20 -38Q32 -48 24 -62Q14 -56 10 -42Z', cream, 2.4); for (let i = -1; i < 2; i++) p.s(`M${i * 9 - 5} -42L${i * 9} -52L${i * 9 + 5} -42Z`, gold, 2.2);
    p.s('M-30 -14Q-32 -46 0 -46Q32 -46 30 -14Q36 2 24 8Q0 16 -24 8Q-36 2 -30 -14Z', m.c(G)); p.eyes(m.eyes('dot', pre > 0.3 ? 'shut' : blow > 0.3 ? 'cross' : 'wide'), 0, -24, 13, 3.3, m.lx, 0, m.t); p.e(-6, -8, 2.2, 1.6); p.e(6, -8, 2.2, 1.6); p.mouth(m.mouth('wavy', pre > 0.3 ? 'oh' : 'open'), 0, blow > 0.2 ? 1 : 2, blow > 0.2 ? 11 : 7); blush(p, -11, 24, '#f7a08a'); if (!m.sk) p.at(9, -4 + m.tic(4, 1) * 5, 0, 1, 1, () => p.s('M0 -5Q5 2 0 4Q-5 2 0 -5Z', '#9fdcff', 1.6));
  });
  if (blow) p.at(26, -76, -0.35, blow, blow, () => { for (let i = 6; i >= 0; i--) { const r = 8 + i * 5 + S(m.t * 40 + i) * 3; p.e(14 + i * 15, S(m.t * 30 + i * 1.4) * 5, r, r * 0.8, i % 3 === 0 ? '#ff7a45' : i % 3 === 1 ? '#ffb02e' : '#ffe07a', i > 4 ? 2.4 : 0); } });
});

/** the butler, without his gloves on */
const warlock = fig(146, 118, (p, m) => {
  const up = m.s, wing = m.w(1.6) * 0.06 + up * 0.35, B = '#231b36', glow = '#7dff93';
  for (const s of [-1, 1]) p.at(s * 10, -70, s * -wing, s, 1, () => { p.s('M0 -14Q34 -64 56 -38Q62 -6 40 6Q58 24 36 40Q14 40 0 14Z', '#4b3f6e'); p.e(34, -26, 9, 9, B, 2.2); p.e(34, -26, 4 + m.w(3) * 0.8 + up * 2, 4, glow); p.e(30, 20, 6, 6, B, 2); p.e(30, 20, 2.6, 2.6, glow); });
  p.s('M-20 -82Q0 -90 20 -82L30 -6Q22 -14 15 -4Q8 -14 0 -2Q-8 -14 -15 -4Q-22 -14 -30 -6Z', B); p.l('M-7 -78L0 -58L7 -78', 2.4, glow);
  p.at(0, -88 - up * 4, m.w(0.9) * 0.05, 1, 1, () => { for (const s of [-1, 1]) { const a = m.w(2, s) * 5; p.l(`M${s * 9} -32Q${s * 14} -56 ${s * 32} ${(-58 + a).toFixed(0)}`, 3.4); for (let i = 0; i < 4; i++) p.l(`M${s * (14 + i * 5)} ${(-44 - i * 4 + a * 0.5).toFixed(0)}l${s * 1} -9`, 2.2); }
    p.s('M-24 -10Q-26 -38 0 -38Q26 -38 24 -10Q18 10 0 10Q-18 10 -24 -10Z', m.c('#8a84a8')); p.s('M-25 0Q-14 14 0 8Q14 14 25 0Q24 18 0 20Q-24 18 -25 0Z', '#a29cc0', 2.4); const e = m.eyes('sleepy', 'wide'); for (const s of [-1, 1]) { p.e(s * 10, -14, 6.5, e === 'shut' ? 1 : 6.5, B, 2); if (e !== 'shut') p.e(s * 10, -14, 3 + up * 1.6, 3 + up * 1.6, glow); } if (up > 0.2) { p.e(0, 1, 5 * up, 6 * up + S(m.t * 24) * 1.5, glow, 2.4); } else p.mouth(m.mouth('flat'), 0, 0, 5); });
  for (const s of [-1, 1]) { const hx = s * (36 + up * 6), hy = -40 - up * 34 + m.w(1.5, s) * 3; arm(p, s * 18, -74, hx, hy, s * -7, B, '#8a84a8', 7); if (up) { p.c.globalAlpha = up * 0.7; p.e(hx, hy - 10, 9 + S(m.t * 16) * 2, 11, glow); p.c.globalAlpha = 1; } }
  p.c.globalAlpha = 0.75; for (let i = 0; i < 4; i++) p.e(-26 + i * 17 + m.w(1.1, i) * 5, -1 - Math.abs(m.w(0.9, i)) * 3, 12, 5, '#5b4c86'); p.c.globalAlpha = 1;
}, { fly: 5, leap: 10 });

const kettle = fig(120, 104, (p, m) => {
  const boil = m.s, j = boil * S(m.t * 46) * 2, lid = boil * (6 + Math.abs(S(m.t * 24)) * 8);
  legs(p, 12, -22, INK, 3, 15); boots(p, 16, '#7a4a3c', 9);
  p.at(j, 0, m.w(1) * 0.03, 1, 1, () => {
    p.s('M28 -46Q46 -44 48 -66Q50 -76 58 -72L53 -62Q52 -30 28 -28Z', '#5fb7c4'); p.l('M-32 -60Q-60 -62 -54 -38Q-48 -22 -32 -30', 11); p.l('M-32 -60Q-60 -62 -54 -38Q-48 -22 -32 -30', 5, '#5b3f56');
    p.s('M-34 -28Q-44 -78 0 -80Q44 -78 34 -28Q0 -12 -34 -28Z', m.c(mix('#6fc7d0', '#ff8a72', boil * 0.6))); p.s('M-37 -46Q0 -34 37 -46L36 -36Q0 -24 -36 -36Z', cream, 2.2);
    p.at(0, -lid, 0, 1, 1, () => { p.s('M-24 -74Q0 -96 24 -74Q0 -66 -24 -74Z', '#5fb7c4'); p.e(0, -90, 5.5, 5.5, '#5b3f56', 2.4); });
    p.eyes(m.eyes('dot', 'shut'), 0, -58, 13, 3.2, m.lx, 0, m.t); for (const s of [-1, 1]) p.e(s * 13, -58, 10, 10, 'rgba(255,255,255,.25)', 2.4); p.l('M-3 -58H3', 2.4); p.mouth(m.mouth('flat', 'open'), 0, -42, 6); p.l('M-9 -48q4 -3 9 0q5 -3 9 0', 3.6, '#5b3f56');
  });
  arm(p, -30, -40, -36, -20 + m.w(2) * 2, 6, '#5fb7c4', '#5fb7c4', 6, 5); p.at(30, -30 - boil * 10, 0, 1, 1, () => { p.l('M0 6L14 -22', 3.4); });
  const n = 3 + Math.round(boil * 5); for (let i = 0; i < n; i++) { const q = (m.t * (0.5 + boil) + i / n) % 1; p.c.globalAlpha = (1 - q) * 0.85; p.e(57 + q * 14 + m.w(3, i) * 3, -80 - q * (24 + boil * 26), 4 + q * (8 + boil * 6), 3.6 + q * 7, cream, 1.4, '#b7c9d6'); } p.c.globalAlpha = 1;
});

const owls = fig(116, 116, (p, m) => {
  p.l('M-56 -22Q0 -14 58 -24', 13); p.l('M-56 -22Q0 -14 58 -24', 7, '#8a5f45'); p.s('M50 -24Q58 -40 68 -34Q64 -24 52 -20Z', '#9bc76a', 2.2); p.noodle(-30, -18, -34, -3, 0, '#8a5f45', 5); p.noodle(32, -18, 36, -3, 0, '#8a5f45', 5);
  [[-25, '#c98f5a', '#f3dcb8'], [25, '#7f8fc9', '#dde3f7']].forEach(([x, c, belly], i) => {
    const s = i ? 1 : -1, talk = m.sk ? (Math.floor(m.k * 9) % 2 === i ? 1 : 0) : m.tic(6, 1, i * 3) > 0.2 ? 1 : 0, turn = talk ? -s * 0.16 : s * 0.05;
    p.at(x as number, -26 - talk * Math.abs(S(m.t * 16)) * 4, m.w(1.2, i * 2) * 0.03, 1, 1, () => {
      p.s('M-20 0Q-26 -42 0 -46Q26 -42 20 0Q0 8 -20 0Z', m.c(c as string)); p.s('M-12 -2Q-14 -24 0 -26Q14 -24 12 -2Q0 4 -12 -2Z', belly as string, 2.2); p.l('M-6 -14l3 3l3 -3M0 -8l3 3l3 -3', 2);
      p.at(s * -19, -28, s * (talk ? -1.5 + S(m.t * 18) * 0.4 : 0.1), 1, 1, () => p.s(s < 0 ? 'M0 -4Q12 6 4 22Q-6 14 -5 0Z' : 'M0 -4Q-12 6 -4 22Q6 14 5 0Z', m.c(c as string), 2.4)); p.l('M-8 4v6M-3 5v6M3 5v6M8 4v6', 2.4, gold);
      p.at(0, -42, turn, 1, 1, () => { p.s('M-22 -2Q-26 -26 -20 -40Q-10 -34 0 -34Q10 -34 20 -40Q26 -26 22 -2Q0 10 -22 -2Z', m.c(c as string)); for (const q of [-1, 1]) { p.e(q * 9, -16, 9.5, 9.5, belly as string, 2.4); const e = m.eyes('dot', talk ? 'cross' : 'sleepy'); p.e(q * 9 - s * 2, -16, 4, e === 'shut' ? 0.8 : e === 'sleepy' ? 2 : 4.4); if (e === 'dizzy') p.e(q * 9, -16, 6, 1.2); } if (talk) for (const q of [-1, 1]) p.l(`M${q * 16} -28L${q * 4} -23`, 3); p.s(talk ? 'M-5 -8L0 -11L5 -8L0 4Z' : 'M-4 -8L0 -11L4 -8L0 -1Z', gold, 2.2); });
    });
  });
}, { lean: 0 });

const volcano = fig(118, 116, (p, m) => {
  const hold = m.sk ? during(m.k, 0.05, 0.4, 0.46, 0.52) : m.tic(7, 2) * 0.35, boom = m.sk ? during(m.k, 0.48, 0.53, 0.8, 0.95) : 0;
  p.noodle(-22, -14, -26, -4, 0, '#8a6a7a', 9); p.noodle(22, -14, 26, -4, 0, '#8a6a7a', 9); p.e(-29, -4, 12, 5.5, '#6b4f63', 2.8); p.e(29, -4, 12, 5.5, '#6b4f63', 2.8);
  if (boom) for (let i = 0; i < 9; i++) { const q = (m.t * 1.5 + i / 9) % 1, a = (i - 4) * 0.22; p.at(S(a) * q * 90, -92 - S(q * Math.PI) * 58 * boom, q * 6, boom, boom, () => p.e(0, 0, 8 - q * 3, 9 - q * 3, i % 2 ? '#ffb02e' : '#ff6a45', 2.4)); }
  p.at(S(m.t * 50) * hold * 1.8, 0, 0, 1 + hold * 0.1, 1 + hold * 0.03, () => {
    p.s('M-50 -10Q-32 -40 -22 -88Q0 -96 22 -88Q32 -40 50 -10Q0 4 -50 -10Z', m.c(mix('#a07f92', '#e8675a', hold))); p.s('M-23 -88Q0 -80 23 -88Q21 -74 26 -60Q18 -52 15 -66Q9 -76 6 -56Q0 -44 -5 -62Q-10 -72 -14 -58Q-20 -50 -26 -62Q-20 -76 -23 -88Z', '#ff8a45', 2.6); p.e(0, -88, 22, 6.5, boom ? '#ffe07a' : '#ffb02e', 2.6);
    p.eyes(m.eyes(hold > 0.15 ? 'shut' : 'dot', hold > 0.1 ? 'shut' : 'cross'), 0, -40, 14, 3.4, m.lx, 0, m.t); p.mouth(m.mouth(hold > 0.15 ? 'oh' : 'flat', hold > 0.1 ? 'puff' : 'open'), 0, -23, 9); blush(p, -30, 26, '#ff9d8a');
  });
  for (const s of [-1, 1]) { const cx = boom ? 58 : 38, cy = boom ? -76 : -34 + m.w(1.4) * 2; arm(p, s * 36, -42, s * cx, cy, s * (boom ? 8 : -9), m.c('#a07f92'), m.c('#a07f92'), 7, 5.5); }
  if (!boom) for (let i = 0; i < 2; i++) { const q = (m.t * 0.35 + i / 2) % 1; p.c.globalAlpha = 1 - q; p.e(m.w(2, i) * 5, -98 - q * 28, 5 + q * 8, 4 + q * 6, '#c9bfd0', 1.8); p.c.globalAlpha = 1; }
}, { lean: 0 });

const echo = fig(120, 100, (p, m) => {
  // he's only ever an outline, several times
  for (let i = 3; i >= 0; i--) {
    const d = i * (9 + m.s * 9), a = [0.95, 0.5, 0.28, 0.15][i], q = m.t - i * 0.25, y = S(q * 2.2 + m.seed) * (m.calm ? 0 : 3) - m.s * Math.abs(S(q * 7)) * 14; p.c.globalAlpha = a;
    p.at((i - 1) * d * 0.9 - 6, y, S(q * 1.4) * 0.04, 1 - i * 0.05, 1 - i * 0.05, () => { p.noodle(-10, -30, -13, -4, 3, '#cfd8ff', 6); p.noodle(10, -30, 13, -4, -3, '#cfd8ff', 6); p.s('M-24 -28Q-30 -104 0 -106Q30 -104 24 -28Q0 -18 -24 -28Z', ['#dfe6ff', '#c9d4ff', '#b6c4fb', '#a4b4f5'][i]); const h = S(q * 2.4) * 8 - m.s * 34; p.noodle(-22, -64, -38, -44 + h, 6, '#dfe6ff', 6); p.noodle(22, -64, 38, -44 - (m.s ? -h : h), -6, '#dfe6ff', 6); p.eyes(m.eyes('dot', 'happy'), 0, -76, 10, 3.2, m.lx, 0, m.t); p.mouth(m.mouth('oh', 'open'), 0, -58, 7, 0.7 + Math.max(0, S(q * 9)) * 0.5); });
  }
  p.c.globalAlpha = 1;
});

const egg = fig(98, 72, (p, m) => {
  const twitch = m.tic(3.6, 0.45) + m.tic(5.3, 0.3), shake = (twitch + m.s) * S(m.t * 44) * 0.09, crack = m.s;
  p.e(0, -4, 34, 10, '#b98f57', 2.8); for (let i = 0; i < 7; i++) p.l(`M${-34 + i * 11} ${-6 + (i % 2) * 5}l12 ${i % 2 ? -5 : 5}`, 2.6, '#8a6a3c');
  p.at(0, -8, shake + m.w(1) * 0.02, 1, 1, () => {
    if (crack > 0.1) p.at(0, -58 - crack * 6, 0, 1, 1, () => { p.eyes('wide', 0, 0, 9, 2.8, 0, 0, m.t); });
    p.s('M0 -76Q30 -60 28 -26Q24 2 0 2Q-24 2 -28 -26Q-30 -60 0 -76Z', crack > 0.1 ? 'rgba(0,0,0,0)' : m.c('#fff3da'), crack > 0.1 ? 0 : 2.8);
    if (crack > 0.1) { p.s('M-29 -36L-18 -44L-9 -34L0 -46L10 -34L19 -44L29 -36Q28 2 0 2Q-28 2 -29 -36Z', '#fff3da'); p.at(0, -crack * 18, crack * 0.25, 1, 1, () => p.s('M-28 -42L-18 -50L-9 -40L0 -52L10 -40L19 -50L28 -42Q26 -66 0 -78Q-26 -66 -28 -42Z', '#fff3da')); }
    for (const [x, y, r] of [[-12, -28, 5], [10, -18, 6], [14, -36, 3.6], [-6, -10, 3.6]]) p.e(x, y, r, r * 0.9, '#8fd0c4'); if (twitch > 0.3) p.l('M-8 -56l5 6l-3 5l6 6', 2.2);
  });
});

/** what was in it */
const chick = fig(124, 104, (p, m) => {
  const Y = '#ffd95a', f = m.s;
  p.l('M-10 -18V-4M10 -18V-4', 5, INK); p.l('M-10 -18V-4M10 -18V-4', 2, '#ff9d3c'); p.l('M-18 -2h16M2 -2h16', 4.6, '#ff9d3c');
  p.s('M0 -92Q42 -90 42 -50Q40 -14 0 -14Q-40 -14 -42 -50Q-42 -90 0 -92Z', m.c(Y)); for (const s of [-1, 1]) p.at(s * 38, -58, s * (-0.2 - f * 1.4 + m.w(3) * 0.1 + f * S(m.t * 26) * 0.5), s, 1, () => p.s('M0 -8Q22 -8 26 14Q12 14 0 8Z', '#ffc93c', 2.4));
  p.eyes(m.eyes('dot', 'happy'), 0, -62, 14, 3.6, m.lx, 0, m.t); p.s('M-8 -54L0 -58L8 -54L0 -44Z', '#ff9d3c', 2.4); blush(p, -52, 24, '#ffa58f'); p.at(0, -92, m.w(2) * 0.1, 1, 1, () => { p.s('M-26 4H26V-2H-26Z', '#3a2946', 2.4); p.s('M-17 -2V-28H17V-2Z', '#3a2946'); p.s('M-17 -8H17V-2H-17Z', '#ef5d7b', 0); });
});

const lamppost = fig(148, 62, (p, m) => {
  const on = m.calm ? 1 : m.tic(6.4, 0.24) > 0.4 ? 0.35 : 1, big = 1 + m.s * 0.7;
  p.at(0, 0, m.w(0.8) * 0.03, 1, 1, () => {
    p.c.globalAlpha = 0.28 * on; p.e(0, -112, 46 * big, 46 * big, '#ffe58a'); p.c.globalAlpha = 0.2 * on; p.s('M-14 -100L-46 0H46L14 -100Z', '#ffe58a', 0); p.c.globalAlpha = 1;
    p.s('M-14 0Q-12 -10 -6 -12H6Q12 -10 14 0Z', '#4a5a72'); p.s('M-4.5 -10L-3.5 -92H3.5L4.5 -10Z', '#4a5a72'); p.s('M-7 -52H7V-46H-7Z', '#4a5a72', 2.4);
    p.s('M-18 -92L-22 -122H22L18 -92Z', mix('#8a7a52', '#ffe58a', on)); p.s('M-27 -120Q0 -148 27 -120Q0 -114 -27 -120Z', '#4a5a72'); p.e(0, -138, 4, 4, '#4a5a72', 2.4); p.s('M-20 -92H20V-86H-20Z', '#4a5a72', 2.4);
    p.eyes(m.eyes('sleepy', 'happy'), 0, -108, 8, 2.8, m.lx, 0, m.t); p.mouth(m.mouth('side', 'smile'), 0, -98, 5);
    const w = m.s ? -84 + S(m.t * 12) * 8 : -36; arm(p, -5, -66, -26, w, 6, '#4a5a72', '#4a5a72', 4, 4.5); arm(p, 5, -66, 24, -34 + m.w(1.2) * 2, -6, '#4a5a72', '#4a5a72', 4, 4.5); p.at(24, -28 + m.w(1.2) * 2, 0, 1, 1, () => { p.s('M-6 0H8V14H-6Z', cream, 2); p.l('M8 3q6 3 0 7', 2); });
  });
  if (!m.calm) { const a = m.t * 2.6; p.e(C(a) * 34, -114 + S(a * 1.7) * 16, 2.6, 2.2, '#fff', 1.4); }
}, { squash: false, lean: 0 });

const hat = fig(136, 92, (p, m) => {
  const grab = m.s, lift = grab * 26;
  // the wizard. Don't mind him.
  legs(p, 9, -26, '#7f6fb0', 6, 13); boots(p, 13, '#5b4a80', 9); p.s('M-16 -56Q0 -62 16 -56L24 -14Q0 -6 -24 -14Z', '#8f7fc4'); for (const s of [-1, 1]) arm(p, s * 15, -52, s * 26, -26 + m.w(3, s) * 2, s * -5, '#8f7fc4', '#ffd9b8', 6, 5); p.e(0, -62, 17, 15, m.c('#ffd9b8'), 2.8); p.eyes('dot', 0, -58, 7, 2.2, -m.lx * 2, 0, m.t); p.mouth('oh', 0, -51, 3.4); p.s('M-12 -52Q0 -38 12 -52Q9 -26 0 -24Q-9 -26 -12 -52Z', '#eef0f6', 2.4);
  p.at(0, -70 - lift, m.w(1.3) * 0.08 + grab * m.w(9) * 0.08, 1 + grab * 0.12, 1 + grab * 0.12, () => {
    p.s('M-28 -6Q-26 -34 -14 -50Q-6 -68 20 -72Q10 -58 18 -42Q28 -22 28 -6Z', m.c('#4f8a6d')); p.s('M-44 0Q-22 -16 0 -14Q22 -16 44 0Q22 12 0 11Q-22 12 -44 0Z', m.c('#4f8a6d')); p.e(22, -72, 5, 5, gold, 2.4);
    p.eyes(m.eyes('sleepy', 'cross'), -1, -34, 10, 3.3, m.lx, 0, m.t); if (grab > 0.2) { p.s('M-30 -8Q0 -20 30 -8Q22 10 0 11Q-22 10 -30 -8Z', '#7c2440', 2.6); for (let i = -2; i < 3; i++) p.s(`M${i * 10 - 4} -12L${i * 10} -4L${i * 10 + 4} -12Z`, cream, 1.8); } else p.mouth(m.mouth('side'), 0, -17, 9);
    p.l('M-20 -56l-6 -3M-14 -62l-3 -6', 2);
  });
});

const sun = fig(134, 122, (p, m) => {
  const r = m.t * (0.25 + m.s * 1.2), big = 1 + m.s * 0.12;
  p.at(0, -70, 0, big, big, () => {
    p.c.globalAlpha = 0.3; p.e(0, 0, 62, 62, '#ffe27a'); p.c.globalAlpha = 1; for (let i = 0; i < 12; i++) p.at(0, 0, r + (i * TAU) / 12, 1, 1, () => p.s('M-7 -40Q0 -46 7 -40L0 ' + (i % 2 ? -58 : -53) + 'Z', '#ffb02e', 2.4)); p.e(0, 0, 41, 41, m.c('#ffd24a'), 2.8);
    p.eyes(m.eyes(m.tic(6, 1.4) > 0.3 ? 'shut' : 'sleepy', 'happy'), 0, -7, 14, 3.6, m.lx, 0, m.t); p.mouth(m.mouth(m.tic(6, 1.4) > 0.3 ? 'open' : 'smile', 'open'), 0, 11, 9, 0.9); blush(p, 5, 26, '#ff9d5c'); p.s('M-5 40H5L8 50L4 66H-4L-8 50Z', '#ef5d7b', 2.4); p.s('M-7 38H7L4 46H-4Z', '#ef5d7b', 2.4);
  });
  for (const s of [-1, 1]) { const hy = s < 0 ? -42 + m.w(1.7) * 3 - m.s * 50 : -46 + m.w(1.4) * 2 - m.s * 44; arm(p, s * 38, -60, s * 56, hy, s * -8, '#ffd24a', cream, 6, 5.5); } p.at(-56, -50 + m.w(1.7) * 3 - m.s * 50, 0, 1, 1, () => { p.s('M-8 -8H6V6H-8Z', cream, 2.2); p.l('M-8 -5q-6 3 0 7', 2); p.l('M-4 -12q2 -3 0 -6M2 -12q2 -3 0 -6', 1.8, '#b98f57'); }); legs(p, 10, -30, '#ffb02e', 5, 14); boots(p, 16, '#7a4a3c', 9);
}, { lean: 0 });

const ghost = fig(126, 90, (p, m) => {
  p.c.globalAlpha = 0.93; const c = p.c, sp = 5 + m.s * 9; c.beginPath(); c.moveTo(-30, -10); c.bezierCurveTo(-38, -60, -34, -108, 0, -110); c.bezierCurveTo(34, -108, 38, -60, 30, -10); for (let i = 0; i <= 12; i++) c.lineTo(30 - i * 5, -8 + S(i * 1.57 + m.t * sp) * 5); c.closePath(); c.fillStyle = m.c('#f1f4ff'); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke(); p.c.globalAlpha = 1;
  p.eyes(m.eyes('sleepy', 'wide'), 0, -76, 12, 3.6, m.lx, 0, m.t); p.mouth(m.mouth('flat', 'open'), 0, -58, 8, 0.9 + S(m.t * 20) * 0.2); p.l('M-22 -88q7 -5 13 -1M22 -88q-7 -5 -13 -1', 2.4); p.s('M-12 -42L0 -36L12 -42V-30L0 -36L-12 -30Z', '#ef5d7b', 2.4);
  for (const s of [-1, 1]) arm(p, s * 28, -62, s * (44 + m.s * 4), (s < 0 ? -44 : -52) + m.w(1.6, s) * 4 - m.s * 34, s * -8, '#f1f4ff', '#f1f4ff', 6, 5); p.at(-45, -52 + m.w(1.6, -1) * 4 - m.s * 34, 0, 1, 1, () => { if (m.s < 0.2) { p.s('M-14 2Q0 8 14 2L10 -4H-10Z', cream, 2); p.s('M-8 -4V-12H8V-4Z', '#8fd0c4', 2.2); } });
}, { fly: 7, bob: 0.03 });

export const TOWER: Record<string, Figure> = { mage, moon, dragon, warlock, kettle, owls, volcano, echo, egg, chick, lamppost, hat, sun, ghost };
