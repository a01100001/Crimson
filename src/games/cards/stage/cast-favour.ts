import { arm, blush, boots, clamp, cream, crown, during, fig, gold, INK, key, legs, mix, sparkles, steel, TAU, wood, type Figure } from './rig';
const S = Math.sin, C = Math.cos;
const steam = (p: import('./pen').Pen, m: import('./rig').Mo, x: number, y: number, n = 3) => { for (let i = 0; i < n; i++) { const q = (m.t * 0.4 + i / n) % 1; p.c.globalAlpha = S(q * Math.PI) * 0.8; p.l(`M${x - 12 + i * 12} ${(y - q * 26).toFixed(0)}q5 -6 0 -12t0 -10`, 3.4, cream); } p.c.globalAlpha = 1; };

const chocolate = fig(134, 104, (p, m) => {
  legs(p, 13, -18, '#7a4a3c', 6, 15); p.s('M-28 0Q-28 -12 -15 -11Q-4 -10 -4 0Z', '#ff9fb8'); p.s('M28 0Q28 -12 15 -11Q4 -10 4 0Z', '#ff9fb8'); p.e(-20, -10, 4, 4, cream, 2); p.e(20, -10, 4, 4, cream, 2);
  p.l('M32 -64Q58 -66 54 -44Q50 -28 32 -32', 12); p.l('M32 -64Q58 -66 54 -44Q50 -28 32 -32', 6, '#ef5d7b'); p.s('M-34 -82H34L30 -20Q0 -8 -30 -20Z', m.c('#ef5d7b')); p.s('M-32 -48Q0 -40 32 -48L31 -38Q0 -30 -31 -38Z', cream, 2.2);
  steam(p, m, 0, -96); p.e(0, -82, 34, 9, '#7a4a3c', 2.8); [[-16, -86, '#fff'], [4, -89, '#ffd9e4'], [18, -84, '#fff']].forEach(([x, y, c], i) => p.at(x as number, (y as number) + m.w(2, i) * 1.4 - m.s * Math.abs(S(m.t * 9 + i)) * 14, m.w(1.4, i) * 0.2, 1, 1, () => p.s('M-8 -6Q0 -9 8 -6V6Q0 9 -8 6Z', c as string, 2.2)));
  p.eyes(m.eyes('dot', 'happy'), 0, -64, 12, 3.4, m.lx, 0, m.t); p.mouth(m.mouth('smile', 'open'), 0, -53, 6); blush(p, -56, 21, '#ffb3c4');
  for (const s of [-1, 1]) arm(p, s * 32, -58, s * (44 + m.s * 10), -40 - m.s * 30 + m.w(1.6, s) * 2, s * -7, '#ef5d7b', cream, 6, 6); p.at(-46 - m.s * 10, -42 - m.s * 30, -0.4, 1, 1, () => { p.l('M0 6V-34', 6.4); p.l('M0 6V-34', 2.8, '#ffb0c0'); p.l('M0 -2l0 0M0 -14l0 0M0 -26l0 0', 4, '#e2445c'); });
  if (m.s) for (let i = 0; i < 5; i++) { const q = (m.t * 0.7 + i / 5) % 1; p.at((i - 2) * 24, -96 - q * 44, 0, m.s * (1 - q), m.s * (1 - q), () => p.s('M0 8C-16 -2 -9 -12 0 -5C9 -12 16 -2 0 8Z', '#ff6f91', 2)); }
});

const fort = fig(118, 134, (p, m) => {
  const peek = m.tic(5, 1.6), up = m.s;
  p.s('M-58 0V-44H-46V0Z', '#b9834f'); p.s('M58 0V-44H46V0Z', '#b9834f'); p.l('M0 0V-104', 7); p.l('M0 0V-104', 3, wood);
  p.s(`M0 -96Q-26 -62 -62 -44L-58 -6Q-40 0 -28 -4L0 ${-70 - up * 6}L28 -4Q40 0 58 -6L62 -44Q26 -62 0 -96Z`, m.c('#8fb8f0')); for (const [x, y] of [[-34, -44], [-44, -22], [36, -42], [44, -20], [-16, -70], [18, -68]]) p.s(`M${x} ${y - 6}l2 4l4 1l-3 3l1 4l-4 -2l-4 2l1 -4l-3 -3l4 -1Z`, '#ffe58a', 0);
  p.s('M0 -66L-26 -2H26Z', '#3a2946', 2.4); p.c.globalAlpha = 0.8; p.e(0, -18, 13, 12, '#ffd87a'); p.c.globalAlpha = 1; p.eyes(m.eyes(peek > 0.3 ? 'wide' : 'dot', 'cross'), 0, -26, 7, 2.6, m.lx, 0, m.t); if (m.sk) p.mouth('grit', 0, -14, 6);
  p.at(0, -104, 0, 1, 1, () => { const f = m.w(4) * 3; p.s(`M0 0Q14 ${(-4 + f).toFixed(0)} 26 2Q14 ${(10 + f).toFixed(0)} 0 12Z`, '#ef5d7b', 2.4); }); p.s('M-66 -46H-36V-34H-66Z', '#ffd163', 2.4); p.s('M-68 -4Q-58 -14 -44 -10Q-36 -4 -40 0H-66Z', '#ff9fb8', 2.4);
  for (const s of [-1, 1]) { const h = up; if (h) p.at(s * 30, -10 - h * 14, s * 0.3 + S(m.t * 12) * 0.12, h, h, () => { p.s('M-13 -10Q0 -15 13 -10V8Q0 13 -13 8Z', cream, 2.4); }); }
}, { lean: 0, bob: 0.01 });

/** nobody knows where the rest of him is */
const hands = fig(126, 124, (p, m) => {
  const sk = m.s; for (const s of [-1, 1]) {
    const cr = m.sk ? during(m.k, 0.1, 0.18, 0.22, 0.3) : m.tic(7, 0.8), kn = m.sk && m.k > 0.3 && m.k < 0.88 ? 1 : 0; p.at(s * (32 - cr * 14), -6 - (kn ? Math.max(0, S(m.t * 11 + (s > 0 ? Math.PI : 0))) * 20 : 0) + m.w(1.8, s) * 2, s * (0.1 - cr * 0.3), -s * 1, 1, () => {
      p.s('M-20 0H16V-22H-20Z', '#5b8fd6'); p.s('M-24 -18H20V-30H-24Z', cream, 2.6); const fg = (x: number, l: number, r: number) => p.at(x, -66, r + (kn ? S(m.t * 11 + x) * 0.12 : m.w(1.5, x) * 0.03), 1, 1, () => p.s(`M-6 14V${-l}Q-6 ${-l - 8} 0 ${-l - 8}T6 ${-l}V14Z`, m.c('#ffcfae'), 2.8));
      fg(-15, 26, -0.16); fg(-4, 34, -0.04); fg(7, 30, 0.08); fg(17, 18, 0.22); p.s('M-23 -28V-56Q-23 -66 -12 -66H14Q24 -66 24 -54Q24 -36 17 -28Z', m.c('#ffcfae')); p.s('M-20 -58H22V-50H-20Z', m.c('#ffcfae'), 0); p.at(-22, -42, -0.9 - cr * 0.3, 1, 1, () => p.s('M-6 6V-20Q-6 -28 0 -28T7 -20V10Z', m.c('#ffcfae'), 2.8)); p.s('M-19 -50H4V-34H-19Z', m.c('#ffcfae'), 0);
      p.eyes(m.eyes('happy', 'happy'), 2, -47, 8, 2.9, 0, 0, m.t); p.mouth(m.mouth('smile', 'smile'), 2, -38, 5); blush(p, -40, 14, '#ff9f9f', 2, 4); }); }
  if (sk) for (let i = 0; i < 3; i++) p.at((i - 1) * 40, -112 - S(m.t * 7 + i) * 8, 0, sk, sk, () => p.l('M-6 0q6 -9 12 0', 3, cream));
}, { lean: 0 });

const letter = fig(108, 104, (p, m) => {
  const open = m.s, f = m.w(3);
  for (const s of [-1, 1]) p.at(s * 36, -56, s * (f * 0.2 - 0.1 - open * S(m.t * 18) * 0.3), s, 1, () => p.s('M0 6Q10 -26 34 -28Q30 -20 32 -14Q24 -12 25 -4Q14 -4 13 4Q6 6 0 12Z', cream, 2.4));
  if (open) p.s(`M-30 -40V${(-64 - open * 38).toFixed(0)}H30V-40Z`, '#fff5dc'), p.l(`M-20 ${(-56 - open * 38).toFixed(0)}h34M-20 ${(-48 - open * 38).toFixed(0)}h40M-20 ${(-40 - open * 38).toFixed(0)}h22`, 2.6, '#c98fa8');
  p.s('M-40 -72H40V-18H-40Z', m.c('#ffdfe6')); p.l('M-40 -18L-8 -44M40 -18L8 -44', 2.4); if (open < 0.3) p.s('M-40 -72L0 -38L40 -72Z', '#ffcbd7'); else p.l('M-40 -72L0 -38L40 -72', 2.6);
  p.at(0, open < 0.3 ? -44 : -40, 0, 1 + m.w(4) * 0.06, 1 + m.w(4) * 0.06, () => p.s('M0 12C-22 -3 -13 -17 0 -7C13 -17 22 -3 0 12Z', '#ef5d7b')); p.eyes(m.eyes('dot', 'happy'), 0, -28, 20, 3, m.lx, 0, m.t); p.mouth(m.mouth('smile', 'open'), 0, -23, 4); blush(p, -22, 29, '#ff8fa8');
}, { fly: 14, squash: false });

const tickets = fig(122, 112, (p, m) => {
  const walk = m.sk ? S(m.t * 14) * 8 : 0; for (const s of [-1, 1]) p.at(s * 22, 0, s * 0.05 + m.w(1.4, s) * 0.03, 1, 1, () => {
    const col = s < 0 ? '#ffd163' : '#8fd0c4'; p.noodle(-7, -26, -9 - walk * s, -4, 2, col, 5); p.noodle(7, -26, 9 + walk * s, -4, -2, col, 5); p.e(-11 - walk * s, -3, 7, 4, '#7a4a3c', 2.2); p.e(11 + walk * s, -3, 7, 4, '#7a4a3c', 2.2);
    p.s('M-19 -104H19V-72Q13 -69 13 -65T19 -58V-26H-19V-58Q-13 -61 -13 -65T-19 -72Z', m.c(col)); p.l('M-13 -65H13', 2, cream); p.l('M-10 -42h20M-10 -35h12', 2.2, '#7a5a48'); p.eyes(m.eyes('dot', 'happy'), 0, -88, 7.5, 2.9, -s * 1.8, 0, m.t); p.mouth(m.mouth('smile', 'open'), 0, -78, 5); blush(p, -81, 13, '#ff9f8f', 0, 3.6);
    if (s < 0) p.at(0, -104, -0.06, 1, 1, () => { p.s('M-24 2Q0 -8 24 2Q12 4 11 -9Q0 -16 -11 -9Q-12 4 -24 2Z', '#f0e0b8', 2.4); }); else { p.s('M-14 -92H14V-85Q9 -81 4 -86Q0 -88 -4 -86Q-9 -81 -14 -85Z', '#2f2140', m.sk ? 2 : 0); } });
  p.noodle(-4, -62, 4, -62, -9 - m.w(2) * 2, '#ffe0a0', 5); arm(p, -40, -64, -52, -36, 6, '#ffd163', '#ffd163', 5, 5); p.at(-54, -28, m.w(1.6) * 0.08, 1, 1, () => { p.s('M-14 -4H12V18H-14Z', '#b9683f'); p.l('M-6 -4v-5h10v5', 2.4); p.s('M-9 4l6 -2l2 6l-6 2Z', '#8fd0c4', 1.4); }); arm(p, 40, -64, 52, -52 - m.s * 40 + m.w(3) * 2, -6, '#8fd0c4', '#8fd0c4', 5, 5); if (m.s) p.s('M50 -98Q58 -108 66 -100Q74 -94 66 -88Z', cream, 1.8);
});

const box = fig(118, 98, (p, m) => {
  const jump = m.tic(3.4, 0.4), op = m.sk ? during(m.k, 0.3, 0.4, 0.86, 0.96) : 0, sh = ((m.sk && m.k < 0.32 ? 1 : 0) + jump) * S(m.t * 48) * 0.06;
  p.at(0, -jump * 5, sh, 1, 1, () => {
    if (op) { p.c.globalAlpha = op; for (let i = 0; i < 7; i++) p.at(0, -56, (i - 3) * 0.24 + m.w(1) * 0.1, 1, 1, () => p.s('M-5 0L-13 -84H13L5 0Z', i % 2 ? 'rgba(255,226,122,.55)' : 'rgba(255,160,190,.45)', 0)); p.c.globalAlpha = 1; p.eyes('wide', 0, -64 - op * 8, 11, 3, S(m.t * 7) * 2, 0, m.t); }
    p.s('M-36 -56H36V0H-36Z', m.c('#b69cf0')); p.s('M-7 -56H7V0H-7Z', '#ffd24a', 2.4); if (!op) { p.eyes(m.eyes(jump > 0.2 ? 'wide' : 'dot'), 0, -28, 19, 3, m.lx, 0, m.t); p.mouth(jump > 0.2 ? 'oh' : m.mouth('smile'), 0, -14, 5); }
    p.at(-op * 30, -56 - op * 34, -op * 0.8, 1, 1, () => { p.s('M-41 -16H41V0H-41Z', '#a386ea'); p.s('M-7 -16H7V0H-7Z', '#ffd24a', 2.4); for (const s of [-1, 1]) p.at(s * 2, -16, s * (0.1 + m.w(2.2, s) * 0.06), s, 1, () => p.s('M0 0Q8 -28 26 -20Q32 -6 0 0Z', '#ffd24a')); p.e(0, -17, 5.5, 5, '#ffd24a', 2.4); });
  });
}, { lean: 0 });

const kazoo = fig(118, 104, (p, m) => {
  const toot = m.s, puffy = toot * (0.5 + 0.5 * S(m.t * 22));
  legs(p, 14, -30, INK, 3, 17); boots(p, 18, '#c2374e', 10);
  p.at(0, -58, -0.16 + m.w(1.6) * 0.04 - toot * 0.2, 1 + puffy * 0.08, 1 - puffy * 0.04, () => {
    p.s('M-44 -14Q-50 0 -44 14L18 20Q30 20 40 12V-12Q30 -20 18 -20Z', m.c('#ef5d7b')); p.e(42, 0, 6, 12, '#8d2340', 2.6); p.e(4, -20, 12, 7, gold, 2.6); p.s('M-7 -26H15V-36H-7Z', gold, 2.6); p.e(4, -36, 11, 3.4, cream, 2.2); p.eyes(m.eyes('dot', 'shut'), -14, -2, 10, 3.2, m.lx, 0, m.t); p.mouth(m.mouth('smile', 'puff'), -14, 9, 6); blush(p, 6, 19, '#ffb3c4', -14, 4 + puffy * 3); p.at(-22, -18, -0.12, 1, 1, () => crown(p, 13, 12));
    if (toot) for (let i = 0; i < 4; i++) { const q = (m.t * 1.3 + i / 4) % 1; p.at(54 + q * 44, S(q * 9 + i) * 14, 0.1, toot * (1 - q * 0.6), toot * (1 - q * 0.6), () => { p.e(0, 6, 5, 4, INK); p.l('M4 6V-12Q12 -10 12 -2', 3); }); }
  });
  arm(p, -34, -54, -46, -34 - toot * 34, 6, '#ef5d7b', cream, 5, 5.5); arm(p, 26, -42, 40, -28 + m.w(2) * 2, -5, '#ef5d7b', cream, 5, 5.5);
});

const door = fig(142, 90, (p, m) => {
  const kn = m.sk ? 1 : m.tic(6, 1), j = kn * S(m.t * 40) * (m.sk ? m.s * 2.4 : 1.2), ajar = m.sk ? during(m.k, 0.3, 0.4, 0.7, 0.82) : 0;
  p.s('M-38 0V-120Q-38 -132 -26 -132H26Q38 -132 38 -120V0Z', '#7a4a3c'); p.s('M-29 0V-122H29V0Z', '#ffcf7a', 2.4); if (ajar) { p.c.globalAlpha = 0.8; p.e(-20, -60, 7, 40, '#ff8fb0'); p.c.globalAlpha = 1; }
  p.at(29 + j * 0.4, 0, 0, 1 - ajar * 0.26, 1, () => { p.s('M-58 0V-122H0V0Z', m.c('#e2596b')); p.s('M-50 -112H-32V-72H-50ZM-26 -112H-8V-72H-26ZM-50 -32H-32V-10H-50ZM-26 -32H-8V-10H-26Z', '#c9455a', 2.2); p.e(-50, -52, 5, 5, gold, 2.4); p.eyes(m.eyes('shut', 'wide'), -29, -58, 11, 3.2, 0, 0, m.t); p.mouth(m.mouth('side', 'oh'), -29, -45, 6); blush(p, -50, 17, '#ff9fb0', -29); });
  p.at(-22 + j, -52, m.w(2) * 0.1 + j * 0.06, 1, 1, () => { p.l('M0 0V10', 2); p.s('M-13 10H13V32H-13Z', cream, 2.4); p.s('M0 27C-8 21 -5 15 0 18C5 15 8 21 0 27Z', '#ef5d7b', 1.6); }); p.e(-44, -4, 8, 4, '#8fd0c4', 2); p.e(46, -3, 9, 4, '#ffd163', 2);
  if (m.s) for (let i = 0; i < 4; i++) { const q = (m.t * 0.9 + i / 4) % 1; p.at(-26 + (i - 1.5) * 26, -124 - q * 30, 0, m.s * (1 - q), m.s * (1 - q), () => p.s('M0 8C-16 -2 -9 -12 0 -5C9 -12 16 -2 0 8Z', '#ff6f91', 2)); }
}, { lean: 0, bob: 0.006 });

export const FAVOUR: Record<string, Figure> = { chocolate, fort, hands, letter, tickets, box, kazoo, door };
