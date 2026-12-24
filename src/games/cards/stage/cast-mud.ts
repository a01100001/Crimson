import { arm, blade, blush, boots, clamp, cream, during, eyeBangle, fig, gold, INK, key, legs, mix, sparkles, steel, steelD, TAU, wood, type Figure } from './rig';
const S = Math.sin;

/** him: a mustard hoodie under the armour, a short beard, and all of the shopping */
const knight = fig(134, 96, (p, m) => {
  const up = m.s, strain = m.tic(7, 1.6);
  legs(p, 10, -34, '#4a5468', 9, 14); boots(p, 15, '#e9e4dc');
  p.s('M-25 -82Q0 -92 25 -82L28 -30Q0 -20 -28 -30Z', '#efad2f'); p.s('M-23 -80Q0 -70 23 -80L22 -46Q0 -36 -22 -46Z', steel); p.l('M0 -76V-42', 2, steelD); p.s('M-16 -36Q0 -28 16 -36L18 -27Q0 -20 -18 -27Z', '#d9951f', 2.4);
  // bags, all of them, on one arm
  const bx = -40, by = -52 + strain * 6 - up * 26;
  arm(p, -24, -76, bx, by, 8, '#efad2f', '#ecc0a0');
  [['#fff6dc', -12, 26, 0], ['#8fd0c4', 6, 30, 1], ['#f59ab0', -3, 36, 2]].forEach(([c, x, h, i]) => p.at(bx + (x as number) * 0.6, by + 4, m.w(2, i as number) * 0.14, 1, 1, () => { p.l(`M-6 ${(h as number) * 0.35}Q0 -8 6 ${(h as number) * 0.35}`, 2.2); p.s(`M-12 ${(h as number) * 0.35}H12L10 ${h}H-10Z`, c as string, 2.4); }));
  p.at(0, -84, m.w(1.2) * 0.05, 1, 1, () => {
    p.s('M-26 -46Q-42 -40 -38 -16Q-46 -4 -36 4Q-44 14 -30 15Q-22 18 -22 2H22Q22 18 30 15Q44 14 36 4Q46 -4 38 -16Q42 -40 26 -46Z', '#2c1d1c');
    p.s('M-29 -8Q-34 -52 0 -54Q34 -52 29 -8Q22 10 0 10Q-22 10 -29 -8Z', m.c('#ecc0a0'));
    p.s('M-29 -14Q-25 -2 -17 -6Q-12 -12 0 -12Q12 -12 17 -6Q25 -2 29 -14Q30 15 0 16Q-30 15 -29 -14Z', '#4a3026'); p.s('M-11 -5Q0 -9 11 -5Q10 5 0 5Q-10 5 -11 -5Z', m.c('#ecc0a0'), 0); // the beard
    p.s('M-26 -44Q-33 -56 -12 -60Q4 -66 20 -59Q33 -54 27 -42Q12 -50 -2 -48Q-16 -50 -26 -44Z', '#2c1d1c');
    for (const s of [-1, 1]) p.l(`M${s * 7} -36q${s * 6} -4 ${s * 12} -1`, 4, '#2c1d1c');
    p.eyes(m.eyes(strain > 0.3 ? 'shut' : 'dot', 'happy'), 0, -26, 12, 3.3, m.lx, 0, m.t); for (const s of [-1, 1]) if (m.eyes() === 'dot' && !m.sk && strain <= 0.3) p.e(s * 12 + m.lx + 0.8, -27, 1.5, 1.5, '#a9d2ea'); p.mouth(m.mouth(strain > 0.3 ? 'grit' : 'smile', 'open'), 0, -3, 7); p.e(0, -17, 4, 3.2, '#e0a78a', 2);
    if (strain > 0.3) p.s('M34 -40Q40 -32 34 -29Q28 -32 34 -40Z', '#9fdcff', 1.8);
  });
  const hx = 38, hy = -52 - up * 44 + m.w(1.6) * 2; arm(p, 24, -76, hx, hy, -8, '#efad2f', '#ecc0a0'); eyeBangle(p, hx - 2, hy + 7 - up * 2, '#7a4426', '#cfd5dd', up);
  p.at(hx, hy - 2, 0.3 - up * 0.3, 1, 1, () => blade(p, 46));
  sparkles(p, m, 46, -70, '#ffe58a');
});

const beetroot = fig(128, 92, (p, m) => {
  const chop = m.sk ? key(m.k, [0.1, 0], [0.32, -1.5], [0.44, 1.1], [0.6, 1.1], [0.8, 0]) : 0, sorry = m.sk && m.k > 0.55;
  legs(p, 12, -20, '#8c2450', 6, 14); boots(p, 15, '#6b4b34', 10);
  for (const [r, c] of [[-0.5, '#6cb95c'], [0, '#7fcb6b'], [0.5, '#6cb95c']] as const) p.at(0, -98, r + m.w(1.7, r * 4) * 0.07, 1, 1, () => { p.s('M-3 4Q-13 -18 0 -38Q13 -18 3 4Z', c); p.l('M0 2V-26', 2, '#c03a68'); });
  p.s('M0 -102Q42 -98 40 -60Q36 -24 0 -12Q-36 -24 -40 -60Q-42 -98 0 -102Z', m.c('#b52f63')); p.l('M0 -12q3 8 -3 12', 3);
  p.s('M-39 -68Q-40 -101 0 -102Q40 -101 39 -68Q0 -54 -39 -68Z', '#3a2946'); for (const s of [-1, 1]) p.e(s * 15, -76, 8.5, 6.5, '#ffeedd', 2);
  p.eyes(m.eyes('dot', sorry ? 'wet' : 'cross'), 0, -76, 15, 2.8, m.lx * 0.7, 0, m.t); p.mouth(m.mouth('smile', sorry ? 'wavy' : 'grit'), 0, -48, 7); blush(p, -54, 22, '#e2698f');
  if (chop) p.at(34, -44, chop, 1, 1, () => { p.l('M0 6V-46', 9); p.l('M0 6V-46', 4, wood); p.s('M2 -48Q30 -58 28 -26Q14 -34 2 -28Z', '#e9f1f7'); });
  // the knitting, whenever he isn't
  const a = m.sk && m.k > 0.1 && m.k < 0.82 ? 1 : 0, n = m.w(9) * 3;
  if (!a) { p.s('M-20 -40Q0 -46 20 -40L23 -14Q0 -8 -23 -14Z', '#ffd163'); p.l('M-20 -32q5 4 10 0t10 0t10 0t10 0M-21 -23q5 4 10 0t10 0t10 0t12 0', 2, '#dd8f3c'); p.l(`M-30 ${-54 + n}L14 -36M30 ${-54 - n}L-14 -36`, 5); p.l(`M-30 ${-54 + n}L14 -36M30 ${-54 - n}L-14 -36`, 2, cream); }
  arm(p, -37, -58, a ? -46 : -20, a ? -34 : -40 + n, a ? 6 : -10, '#b52f63', '#b52f63'); arm(p, 37, -58, a ? 34 : 20, a ? -44 : -40 - n, a ? -6 : 10, '#b52f63', '#b52f63');
});

/** half of him is still a drawing */
const unfinished = fig(134, 84, (p, m) => {
  const c = p.c, done = clamp(0.5 + (m.sk ? during(m.k, 0.2, 0.5, 1.1, 1.2) * 0.14 : 0));
  const all = (ink: boolean) => {
    const f = (x: string) => (ink ? x : '#fffaf0'), w = ink ? 2.8 : 1.6, i = ink ? INK : '#8b9bc0';
    p.s('M-20 -34H-8V-6H-20Z', f(steel), w, i); p.s('M8 -34H20V-6H8Z', f(steel), w, i); p.s('M-28 0Q-28 -9 -15 -9Q-5 -9 -5 0Z', f(steelD), w, i); p.s('M28 0Q28 -9 15 -9Q5 -9 5 0Z', f(steelD), w, i);
    p.s('M-24 -82Q0 -92 24 -82L26 -32Q0 -22 -26 -32Z', f('#ef6a7c'), w, i); p.s('M0 -68l5 10l11 1l-8 8l2 11l-10 -5l-10 5l2 -11l-8 -8l11 -1Z', f('#ffe08a'), w, i);
    p.s('M-28 -80Q-33 -132 0 -134Q33 -132 28 -80Q0 -70 -28 -80Z', f(steel), w, i); p.s('M-28 -112H28V-97H-28Z', ink ? INK : '#fffaf0', ink ? 0 : w, i); p.s('M0 -133Q-6 -152 16 -154Q12 -146 22 -142Q18 -132 6 -131Z', f('#ff9d3c'), w, i); p.l('M-24 -88h48', w, i);
  };
  c.save(); c.beginPath(); c.rect(-60, -170, 60 + (done - 0.5) * 80, 180); c.clip(); all(true); p.e(-13 + m.lx, -104.5, 5.6, m.eyes() === 'shut' ? 0.8 : 5, cream); p.e(-12 + m.lx * 1.4, -104, 2.3, 2.3); c.restore();
  c.save(); c.beginPath(); c.rect((done - 0.5) * 80, -170, 80, 180); c.clip(); c.globalAlpha = 0.93; all(false); c.setLineDash([3, 4]); p.e(13, -104.5, 5, 4.4, 'rgba(0,0,0,0)', 1.5, '#8b9bc0'); c.restore();
  arm(p, -23, -76, -40, -46 + m.w(1.5) * 3 - m.s * 30, 8, steel, steelD); p.at(-41, -48 + m.w(1.5) * 3 - m.s * 30, -0.25, 1, 1, () => blade(p, 56));
  c.save(); c.globalAlpha = 0.9; c.beginPath(); c.moveTo(23, -76); c.quadraticCurveTo(42, -70, 38, -44 - m.w(1.5) * 3); c.setLineDash([4, 5]); c.strokeStyle = '#8b9bc0'; c.lineWidth = 2; c.stroke(); c.restore();
  // somebody's pencil comes by
  const v = m.sk ? during(m.k, 0.08, 0.2, 0.75, 0.95) : m.tic(8, 1.8); if (v > 0.02) p.at(20 + m.w(16) * 7 * v + (1 - v) * 60, -70 + m.w(11) * 20 - (1 - v) * 50, 0.7, 1, 1, () => { p.s('M-5 -44H5V-6L0 6L-5 -6Z', '#ffd24a'); p.s('M-5 -6H5L0 6Z', '#ffe9c8', 2); p.s('M-5 -54H5V-44H-5Z', '#ff8fa3', 2.2); });
}, { squash: false });

const goat = fig(116, 100, (p, m) => {
  const chew = m.w(7) * 2, sk = m.s, burp = m.sk && m.k > 0.62 && m.k < 0.85;
  for (const x of [-26, -12, 12, 26]) { p.noodle(x, -30, x + m.w(1, x) * 1, -5, 0, '#fbf3e4', 6); p.s(`M${x - 6} 0V-8H${x + 6}V0Z`, '#6b5a60', 2.4); }
  p.s('M-36 -34Q-40 -64 -10 -64H16Q40 -62 36 -34Q0 -20 -36 -34Z', m.c('#fbf3e4')); p.at(-36, -56, -0.6 + m.w(8) * 0.3, 1, 1, () => p.s('M4 6Q-12 0 -10 -14Q4 -12 8 0Z', '#fbf3e4'));
  p.at(26, -64, m.w(1.3) * 0.06 + sk * -0.25, 1 + sk * 0.08, 1 + sk * 0.08, () => {
    for (const s of [-1, 1]) { p.s(s < 0 ? 'M-10 -34Q-26 -50 -16 -64Q-14 -48 -2 -38Z' : 'M10 -34Q26 -50 16 -64Q14 -48 2 -38Z', '#cbb08d'); p.at(s * 20, -24, s * (0.3 + m.tic(5, 0.5) * 0.4), 1, 1, () => p.s(`M0 -5Q${s * 18} -8 ${s * 22} 4Q${s * 8} 8 0 5Z`, '#fbf3e4')); }
    p.s('M-20 -34Q0 -44 20 -34Q22 -10 14 4Q0 12 -14 4Q-22 -10 -20 -34Z', m.c('#fbf3e4')); p.s(`M-11 -2Q0 -8 11 -2Q13 12 0 ${13 + chew * 0.6}Q-13 12 -11 -2Z`, '#f3cdbb');
    p.eyes(m.eyes('dot', burp ? 'wide' : 'happy'), 0, -22, 12, 3.2, m.lx, 0, m.t); p.s('M-6 12Q0 32 6 12Z', '#e8dcc6', 2.4); p.mouth(m.mouth('flat', burp ? 'oh' : 'open'), chew, burp ? 5 : 4, 6, 0.7 + S(m.t * 18) * 0.3);
    if (!m.sk) p.l(`M8 6q10 ${-2 + chew} 14 4M20 9l5 -4`, 2.6, '#6fa65a');
  });
  if (burp) p.at(66, -74, 0, 1, 1, () => { for (let i = 0; i < 3; i++) p.e(i * 11, -i * 8 - m.w(12, i) * 3, 5 + i * 2, 5 + i * 2, '#d8f3a0', 2, '#5f8a3e'); });
});

const cactus = fig(122, 104, (p, m) => {
  const hug = m.s, x = 44 - hug * 20, want = m.tic(6, 1.6) * 8;
  p.s('M-20 0L-25 -22H25L20 0Z', '#d9784d'); p.s('M-28 -30H28V-19H-28Z', '#e88c5e');
  p.s('M-23 -30V-86Q-23 -112 0 -112T23 -86V-30Z', m.c('#6cc48c')); p.l('M-10 -34V-52M9 -38V-50M-12 -96v-7M11 -97v-6', 2.4, '#4aa06d');
  for (const s of [-1, 1]) { p.noodle(s * 20, -56, s * x, -74 - hug * 6 - want, s * -14, m.c('#6cc48c'), 13); p.e(s * x, -78 - hug * 6 - want, 7.5, 7.5, m.c('#6cc48c'), 2.8); p.l(`M${s * (x + 7)} ${-80 - want}l${s * 6} -3M${s * (x + 3)} ${-87 - want}l${s * 3} -6`, 2); }
  p.l('M-24 -64l-6 -2M24 -44l6 -2M-24 -42l-6 1M-6 -112l-2 -6M8 -111l3 -6', 2);
  p.at(0, -112, m.w(2) * 0.1, 1, 1, () => { for (let i = 0; i < 5; i++) p.at(0, -6, (i * TAU) / 5, 1, 1, () => p.e(0, -6, 4.4, 5.6, '#ff8fb0', 2.2)); p.e(0, -6, 3.6, 3.6, '#ffd24a', 2); });
  p.eyes(m.eyes('wet', 'happy'), 0, -80, 10, 3, 0, 0, m.t); p.mouth(m.mouth('smile', 'open'), 0, -65, 6); blush(p, -70, 16);
  if (hug) for (let i = 0; i < 4; i++) { const q = (m.t * 0.8 + i / 4) % 1; p.at((i - 1.5) * 20, -112 - q * 40, 0, hug * (1 - q), hug * (1 - q), () => p.s('M0 8C-16 -2 -9 -12 0 -5C9 -12 16 -2 0 8Z', '#ff6f91', 2)); }
});

/** a sword who has seen enough */
const sword = fig(140, 56, (p, m) => {
  const soup = m.s, bendy = m.w(1.4) * 0.04 + soup * m.w(6) * 0.08;
  p.at(0, -34, bendy, 1, 1, () => {
    p.s('M-14 0V-66Q-14 -78 0 -98Q14 -78 14 -66V0Z', '#e9f1f7'); p.l('M0 -12V-84', 2, '#a9bccd');
    if (soup > 0.05) p.at(0, -88, 0, 0.3 + soup, 0.3 + soup, () => { p.e(0, -8, 17, 21, '#e9f1f7', 2.8); p.e(0, -8, 11, 14, '#ffb45c'); p.e(-3, -11, 2.4, 2.4, '#ff6f5e'); p.e(4, -4, 2.4, 2.4, '#79c267'); });
    p.eyes(m.eyes('sleepy', 'happy'), 0, -44, 6.5, 2.7, m.lx * 0.5, 0, m.t); p.mouth(m.mouth('sad', 'smile'), 0, -32, 5);
    p.s('M-26 -5H26V5H-26Z', gold); arm(p, -24, 0, -34, 14 - soup * 40 + m.w(2) * 2, 5, gold, gold, 5, 4.5); arm(p, 24, 0, 34, 14 - soup * 40 - m.w(2) * 2, -5, gold, gold, 5, 4.5); p.s('M-6 5H6V20H-6Z', '#8a5a3c');
  });
  p.noodle(-3, -14, -10, -4, 2, '#8a5a3c', 4); p.noodle(3, -14, 10, -4, -2, '#8a5a3c', 4); p.e(-12, -3, 7, 4, gold, 2.4); p.e(12, -3, 7, 4, gold, 2.4);
}, { lean: 0.05 });

const weekend = fig(96, 118, (p, m) => {
  const wake = m.s, z = (m.t * 0.4) % 1;
  // a deckchair, a hat and somebody else's war
  p.l('M-46 0L10 -46M46 0L-14 -20', 9); p.l('M-46 0L10 -46M46 0L-14 -20', 4, wood); p.s('M-40 -12Q-6 -2 34 -52L44 -44Q4 10 -44 -2Z', '#6fc7c9');
  p.at(0, -wake * 6, -wake * 0.12, 1, 1, () => {
    p.noodle(-26, -20, -52, -8, -5, steel, 8); p.noodle(-22, -26, -50, -18, -5, steel, 8); p.s('M-60 -14Q-64 0 -52 0L-48 -8Z', '#ef6a7c', 2.4); p.s('M-60 -24Q-64 -10 -52 -10L-48 -18Z', '#ef6a7c', 2.4);
    p.s('M-28 -14Q-34 -38 -8 -42L22 -58L38 -38L10 -12Q-10 0 -28 -14Z', steel); p.s('M-14 -34L4 -42L14 -24L-4 -14Z', '#ffd24a', 2.4);
    p.at(38, -58, 0.42 + m.w(1.2) * 0.04, 1, 1, () => { p.e(0, 0, 21, 20, m.c('#ffcaa6'), 2.8); p.s('M-19 -6H19V3Q12 8 5 2Q0 -2 -5 2Q-12 8 -19 3Z', '#2f2140', 2); p.l('M-14 -3l5 0M6 -3l5 0', 1.8, '#8fd0f0'); p.mouth(m.mouth('oh', 'smile'), 0, 12, 4.5, 0.8 + m.w(1.6) * 0.3); p.s('M-32 -12Q0 -24 32 -12Q14 -10 13 -26Q0 -34 -13 -26Q-14 -10 -32 -12Z', '#f0cf86'); p.l('M-14 -16Q0 -22 14 -16', 3.6, '#ef6a7c'); });
    arm(p, 6, -40, -18 - wake * 6, -60 - wake * 14, 8, steel, steelD); p.at(-20 - wake * 6, -66 - wake * 14, -0.1 + m.w(2) * 0.05, 1, 1, () => { p.s('M-8 -12H8L5 8H-5Z', '#ffb45c'); p.l('M3 -12L9 -24', 3, '#ef6a7c'); p.e(-8, -13, 5, 5, '#ffd24a', 2); });
  });
  if (!m.calm && !m.sk) { p.c.globalAlpha = S(z * Math.PI); p.at(54 + z * 12, -86 - z * 24, 0, 0.6 + z * 0.5, 0.6 + z * 0.5, () => p.l('M-5 -5H5L-5 5H5', 3)); p.c.globalAlpha = 1; }
}, { bob: 0.03, lean: 0 });

const cavalry = fig(94, 84, (p, m) => {
  const g = m.sk ? m.t * 26 : 0, run = m.sk && m.k > 0.15 && m.k < 0.85 ? 1 : 0, y = run ? Math.abs(S(g * 0.5)) * 14 : m.tic(4, 0.5) * 6;
  p.at(0, -y, run ? S(g * 0.5) * 0.12 : 0, 1, 1, () => {
    [-16, -7, 9, 18].forEach((x, i) => { const s = run ? S(g + i * 1.6) * 9 : 0; p.noodle(x, -20, x + s, -4, 0, '#c78a5a', 6); p.e(x + s, -2, 5, 3.4, '#5b3a30', 2.2); });
    p.at(-24, -34, 0.5 + m.w(5) * 0.3 + run * 0.5, 1, 1, () => p.s('M2 -4Q-18 -6 -16 18Q-4 14 6 4Z', '#5b3a30'));
    p.s('M-26 -26Q-28 -46 -8 -46H12Q28 -44 24 -24Q0 -14 -26 -26Z', m.c('#c78a5a')); p.s('M-20 -44H12L16 -26Q-4 -18 -24 -28Z', '#7a5bd0', 2.4); p.l('M-20 -30q4 5 8 0t8 0t8 0t8 0', 2.2, '#ffd24a');
    p.at(20, -44, m.w(1.7) * 0.05 - run * 0.1, 1, 1, () => { p.s('M-14 6Q-14 -26 4 -32Q22 -32 26 -14Q30 0 16 2Q8 2 6 8Z', m.c('#c78a5a')); p.s('M-14 4Q-26 -20 -8 -34Q0 -38 4 -32Q-6 -20 -8 6Z', '#5b3a30'); p.s('M2 -30Q0 -42 8 -44Q12 -36 10 -30Z', '#c78a5a', 2.4); p.eyes(m.eyes('cross', 'cross'), 11, -16, 6.5, 2.6, 1, 0, m.t); p.mouth(m.mouth('grit', 'open'), 18, -4, 5); p.at(5, -40, -0.1, 1, 1, () => { p.s('M-14 4Q-14 -14 2 -14T16 2Z', steel, 2.4); p.s('M0 -13Q-6 -30 -20 -28Q-14 -22 -18 -14Q-8 -10 0 -13Z', '#ef6a6a', 2.4); }); });
  });
  if (run) for (let i = 0; i < 3; i++) p.e(-40 - i * 10 - (m.t * 60 % 10), -4 - i * 3, 5 - i, 4 - i, cream, 1.6);
});

const troll = fig(138, 112, (p, m) => {
  const give = m.s, g = '#9dc07a';
  p.noodle(-18, -26, -20, -6, 0, m.c(g), 14); p.noodle(18, -26, 20, -6, 0, m.c(g), 14); p.e(-23, -5, 14, 6.5, m.c(g), 2.8); p.e(23, -5, 14, 6.5, m.c(g), 2.8);
  // the sack: other people's things
  p.s('M10 -96Q58 -104 56 -52Q54 -26 24 -28Z', '#c79a6b'); p.l('M30 -98l8 -18M42 -92l14 -12', 5); p.l('M30 -98l8 -18', 2, '#ef6a6a'); p.s('M50 -112l12 -4l2 12l-10 2Z', '#8fd0f0', 2.2);
  p.s('M-34 -80Q-44 -24 -30 -18Q0 -8 30 -18Q44 -24 34 -80Q0 -96 -34 -80Z', m.c(g)); p.s('M-32 -42Q0 -30 32 -42L33 -17Q0 -6 -33 -17Z', '#8a6a48'); p.s('M-9 -36H9V-20H-9Z', '#ffd163', 2.2);
  p.at(0, -84, m.w(1) * 0.05, 1, 1, () => {
    for (const s of [-1, 1]) p.at(s * 27, -22, s * (0.2 + m.w(2.4) * 0.05), 1, 1, () => p.s(`M0 -7Q${s * 22} -14 ${s * 24} 2Q${s * 10} 8 0 7Z`, m.c(g)));
    p.s('M-30 -4Q-36 -46 0 -46Q36 -46 30 -4Q24 12 0 12Q-24 12 -30 -4Z', m.c(g)); for (let i = -2; i < 3; i++) p.at(i * 7, -44, i * 0.2 + m.w(2, i) * 0.06, 1, 1, () => p.s('M-3 2L0 -13L4 2Z', '#5b7a3f', 2.2));
    p.eyes(m.eyes('dot', 'happy'), 0, -26, 11, 3.2, m.lx, 0, m.t); p.s('M-9 -18Q0 -28 9 -18Q12 -6 0 -5Q-12 -6 -9 -18Z', '#8bb066'); p.mouth(m.mouth('smile', 'open'), 0, 1, 10); p.s('M-9 1V-6H-4V2Z', cream, 1.8); p.s('M9 1V-6H4V2Z', cream, 1.8);
  });
  arm(p, -33, -74, -46, -34 + m.w(1.4) * 2, 8, m.c(g), m.c(g), 12, 8);
  const hx = 40 - give * 6, hy = -40 - give * 26; arm(p, 33, -74, hx, hy, -9, m.c(g), m.c(g), 12, 8); p.at(hx, hy - 10, m.w(2.5) * 0.1, 1, 1, () => { p.s('M-8 6V-10Q-8 -16 -4 -16T0 -10V-16Q0 -22 4 -22T8 -16V-4Q14 -10 16 -4Q14 6 8 10H-4Z', '#ef8aa0', 2.4); });
});

/** what a small round vacuum cleaner sees in the mirror */
const vacuum = fig(136, 124, (p, m) => {
  const flex = m.s, a = '#5f6f98', b = '#3f4a6b', suck = m.s * (0.5 + 0.5 * S(m.t * 30));
  p.s('M-26 -30L-34 0H-10L-4 -30Z', b); p.s('M26 -30L34 0H10L4 -30Z', b);
  for (const s of [-1, 1]) { const hy = -76 - flex * 26 + m.w(1.6) * 2; p.noodle(s * 34, -78, s * 52, -58 - flex * 10, s * -6, a, 17); p.noodle(s * 52, -58 - flex * 10, s * (46 - flex * 4), hy - 8, s * -8, a, 15); p.e(s * 48, -62 - flex * 12, 13 + flex * 5, 11 + flex * 4, a, 2.8); p.e(s * (46 - flex * 4), hy - 12, 11, 11, b, 2.8); }
  p.e(0, -60, 44, 37, a, 2.8); p.e(0, -63, 34, 27, b, 2.4); p.s('M-28 -72Q-14 -84 -1 -74V-58Q-16 -50 -28 -58Z', '#7b8bb5', 2.4); p.s('M28 -72Q14 -84 1 -74V-58Q16 -50 28 -58Z', '#7b8bb5', 2.4); p.l('M-16 -42q16 7 32 0', 2.4);
  p.at(0, -92, m.w(1) * 0.05, 1, 1, () => { p.s('M-22 6Q-26 -22 0 -24Q26 -22 22 6Q0 14 -22 6Z', a); p.s('M-17 -12H17V0H-17Z', '#141a30', 2); const g = m.eyes('dot', 'cross'); const h = g === 'shut' ? 0.8 : 3.4; p.e(-7 + m.lx, -6, 4, h, '#5ff0c8'); p.e(7 + m.lx, -6, 4, h, '#5ff0c8'); if (g === 'dizzy') p.e(0, -6, 3, 3, '#ff6f5e'); p.l('M-6 6h12', 2.4); p.e(0, -27, 4.5, 4.5, m.w(5) > 0 ? '#ff5d73' : '#8a2f45', 2.2); });
  for (const s of [-1, 1]) p.at(s * 30, -10, m.t * (m.sk ? 20 : 3) * s, 1, 1, () => { p.l('M0 0L14 0M0 0L-7 12M0 0L-7 -12', 4.4); p.l('M0 0L14 0M0 0L-7 12M0 0L-7 -12', 1.8, cream); p.e(0, 0, 4.5, 4.5, '#ff5d73', 2); });
  if (suck) for (let i = 0; i < 6; i++) { const q = (m.t * 1.6 + i / 6) % 1, s = i % 2 ? 1 : -1; p.c.globalAlpha = m.s; p.e(s * (90 * (1 - q) + 6), -8 - q * 12, 4 * (1 - q) + 1, 3, '#cdbfca', 1.6); p.c.globalAlpha = 1; }
});

export const MUD: Record<string, Figure> = { knight, beetroot, unfinished, goat, cactus, sword, weekend, cavalry, troll, vacuum };
