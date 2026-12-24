// The people who came with the wedding, and a bird. In here they're only
// drawings: who they are is in the family file.
import { arm, blush, boots, clamp, cream, during, fig, gold, INK, key, legs, mix, TAU, type Figure, type Mo, type Pen } from './rig';
const S = Math.sin, C = Math.cos;

/** a döner, about 60 long, held in the middle */
export function doner(p: Pen, z = 1) {
  p.at(0, 0, 0, z, z, () => {
    p.s('M-30 -9Q-34 -20 -22 -19Q-18 -27 -8 -21Q0 -28 9 -21Q20 -27 23 -18Q34 -18 30 -7Z', '#79c267', 2.4); for (const [x, y, c] of [[-20, -13, '#ef5a5a'], [-5, -16, '#b5693c'], [8, -15, '#ef5a5a'], [20, -12, '#b5693c'], [-12, -12, '#b5693c'], [14, -10, '#fffdf4']] as const) p.e(x, y, 6.5, 4.6, c, 2);
    p.s('M-34 -8Q0 -2 34 -8Q33 12 14 14H-14Q-33 12 -34 -8Z', '#f0c27c', 2.8); p.s('M-24 0Q0 7 24 0L17 14H-17Z', cream, 2.2); p.l('M-12 5l3 7M0 6v7M12 5l-3 7', 1.6, '#c9b9c9');
  });
}
/** loose black curls, one ball after another */
const curls = (p: Pen, m: Mo, l: readonly (readonly [number, number, number])[], a = '#241a22', b = '#382833') => l.forEach(([x, y, r], i) => p.e(x + m.w(1.7, i) * 1.5, y + m.w(1.3, i * 2) * 0.8, r, r, i % 2 ? b : a, 2.6));

const cheeks = fig(130, 104, (p, m) => {
  // she fills up, and up, and lets go
  const full = m.sk ? key(m.k, [0, 0], [0.12, 0.3], [0.42, 1], [0.47, 1.12], [0.52, -0.25], [0.6, 0.35], [0.68, -0.1], [0.8, 0]) : m.tic(6, 1.2) * 0.22, D = '#dcb98c', H = '#1f1720', puff = 1 + full * 0.75, roll = m.sk ? during(m.k, 0.46, 0.5, 0.74, 0.84) : 0;
  p.at(0, -roll * Math.abs(S(m.k * 40)) * 46, roll * S(m.k * 30) * 0.5, 1, 1, () => {
    boots(p, 11, '#f6efe4', 9); p.s('M-17 -52Q0 -58 17 -52L30 -10Q0 0 -30 -10Z', D); p.l('M-23 -30Q0 -22 23 -30M-27 -18Q0 -10 27 -18', 2, '#bd9766'); p.s('M-26 -52Q0 -40 26 -52L24 -42Q0 -30 -24 -42Z', '#e9caa0', 2.4);
    p.at(0, -58, m.w(1.2) * 0.05, 1, 1, () => {
      p.s('M-31 -20Q-38 -62 0 -62Q38 -62 31 -20Q36 4 24 14Q30 -6 24 -20H-24Q-30 -6 -24 14Q-36 4 -31 -20Z', H); p.e(0, -66, 12, 9, H, 2.8);
      p.s('M-27 -16Q-29 -46 0 -46Q29 -46 27 -16Q22 12 0 12Q-22 12 -27 -16Z', m.c('#f7cfae'));
      p.s('M0 -48Q-20 -46 -29 -18Q-34 -54 0 -54Q34 -54 29 -18Q20 -46 0 -48Z', H, 2.2);
      for (const s of [-1, 1]) { p.e(s * (21 + full * 9), -6, 12.5 * puff, 11.5 * puff, mix('#f7cfae', '#ffa6a0', clamp(0.35 + full * 0.5)), 2.6); p.e(s * (22 + full * 10), -5, 7 * puff, 5.4 * puff, '#ff8f97'); p.e(s * (19 + full * 9), -9 - full * 3, 2.4, 1.8, '#fff3ee'); p.e(s * 33, 6 + full * 8, 2.8, 2.8, gold, 1.6); }
      p.eyes(m.eyes('dot', full > 0.6 ? 'cross' : 'happy'), 0, -21, 11, 3.4, m.lx, 0, m.t); for (const s of [-1, 1]) p.l(`M${s * 6} -31q${s * 6} -4 ${s * 12} 0`, 2.8); if (full > 0.35) p.mouth('puff', 0, -2, 4); else p.mouth(m.mouth('smile', 'open'), 0, -3, 5);
    });
    for (let i = 0; i < 3; i++) p.l(`M${-11 - i * 2} -49Q0 ${-36 + i * 6} ${11 + i * 2} -49`, 2.2, '#e8a94f');
    const y = full > 0.3 ? -58 : -30; arm(p, -22, -46, full > 0.3 ? -30 : -34, y + m.w(1.6) * 2, 7, '#e9caa0', '#f7cfae', 7); arm(p, 22, -46, full > 0.3 ? 30 : 34, y - m.w(1.6) * 2, -7, '#e9caa0', '#f7cfae', 7);
  });
  if (m.sk && m.k > 0.46 && m.k < 0.7) for (let i = 0; i < 6; i++) { const q = (m.k - 0.46) / 0.24, a = (i * TAU) / 6; p.l(`M${(C(a) * (40 + q * 40)).toFixed(0)} ${(-66 + S(a) * (34 + q * 34)).toFixed(0)}l${(C(a) * 13).toFixed(0)} ${(S(a) * 11).toFixed(0)}`, 3.4, '#ff8f97'); }
}, { lean: 0.03 });

const dj = fig(148, 104, (p, m) => {
  const beat = S(m.t * (m.sk ? 13 : 5.2)), nod = m.calm ? 0 : beat * (m.sk ? 9 : 4), G = ['#8dff9f', '#ff8fc0', '#8fd0f0', '#ffd24a'], play = m.s;
  if (play) for (let i = 0; i < 3; i++) { const q = (m.t * 1.4 + i / 3) % 1; p.c.globalAlpha = (1 - q) * play; p.c.strokeStyle = G[(i + Math.floor(m.t * 4)) % 4]; p.c.lineWidth = 6; p.c.beginPath(); p.c.ellipse(0, -74, 40 + q * 66, 40 + q * 50, 0, 0, TAU); p.c.stroke(); } p.c.globalAlpha = 1;
  legs(p, 9, -34, '#a9adb8', 10, 13); boots(p, 14, '#4a3a34', 10);
  p.s('M-21 -76Q0 -84 21 -76L22 -32Q0 -26 -22 -32Z', '#2b2932'); p.l('M9 -62h6', 2.4, '#8b8898');
  p.at(0, -80 + nod * 0.5, nod * 0.014, 1, 1, () => {
    curls(p, m, [[-34, -6, 15], [34, -6, 15], [-39, -24, 16], [39, -24, 16], [-34, -44, 17], [34, -44, 17], [-18, -58, 17], [18, -58, 17], [0, -62, 17], [-31, 10, 12], [31, 10, 12]]);
    p.s('M-22 -12Q-24 -42 0 -42Q24 -42 22 -12Q15 12 0 13Q-15 12 -22 -12Z', m.c('#e2b48f')); curls(p, m, [[-19, -40, 10], [-7, -45, 10], [7, -45, 10], [19, -40, 10]]);
    p.l('M-15 -25l10 1M5 -24l10 -1', 3.4); p.eyes(m.eyes('sleepy', 'shut'), 0, -17, 9.5, 3.2, m.lx, 0, m.t); p.l('M0 -13q-3 6 1 7', 2.2, '#a8734f'); p.l('M-8 -1Q0 -5 8 -1', 2.4, '#4a3538'); p.mouth(m.mouth('side', 'smile'), 0, 3, 5); p.e(0, 10, 3.4, 2, '#4a3538');
    p.c.strokeStyle = INK; p.c.lineWidth = 11; p.c.beginPath(); p.c.arc(0, -26, 37, Math.PI * 1.02, -Math.PI * 0.02); p.c.stroke(); p.c.strokeStyle = '#ef5d7b'; p.c.lineWidth = 5.5; p.c.stroke(); for (const s of [-1, 1]) { p.e(s * 34, -18, 9, 14, '#ef5d7b', 2.8); p.e(s * 36, -18, 5, 9, '#ff9fb4'); }
  });
  arm(p, -20, -70, play > 0.3 ? -46 : -13, play > 0.3 ? -104 + nod * 2 : -42, 8, '#2b2932', '#e2b48f', 8); arm(p, 20, -70, play > 0.3 ? 40 : 16, play > 0.3 ? -56 - nod * 2 : -42, -8, '#2b2932', '#e2b48f', 8);
  const n = m.t * 0.7; for (let i = 0; i < 2; i++) { const q = (n + i * 0.5) % 1; p.c.globalAlpha = S(q * Math.PI); p.at((i ? 1 : -1) * (44 + q * 14), -112 - q * 26, S(q * 7) * 0.3, 1, 1, () => { p.e(-2, 6, 4.6, 3.6); p.l('M2 6V-9Q9 -7 9 0', 2.6); }); } p.c.globalAlpha = 1;
}, { lean: 0.03 });

const father = fig(146, 104, (p, m) => {
  const bite = m.sk ? during(m.k, 0.08, 0.18, 0.3, 0.4) : m.tic(6.5, 1.6), give = m.sk ? during(m.k, 0.42, 0.52, 0.82, 0.95) : 0, R = '#d8283a', N = '#27305e';
  legs(p, 11, -36, '#8b8d96', 13, 14); for (const s of [-1, 1]) p.e(s * 14, -13, 5, 7, '#dba57f', 2.4); boots(p, 15, '#23202c', 12);
  p.s('M-26 -86Q0 -96 26 -86L30 -34Q0 -22 -30 -34Z', R); p.e(14, -64, 5.5, 5.5, N, 2); p.s('M-13 -91L0 -76L13 -91L9 -95H-9Z', N, 2.4); p.l('M-13 -89L0 -74L13 -89', 2, cream);
  p.at(0, -92, m.w(1) * 0.04 + bite * 0.06, 1, 1, () => {
    p.s('M-27 -12Q-30 -50 0 -50Q30 -50 27 -12Q21 12 0 12Q-21 12 -27 -12Z', m.c('#dba57f'));
    p.s('M-28 -22Q-33 -56 -8 -57Q10 -63 25 -51Q33 -42 28 -22Q26 -36 17 -41Q0 -46 -17 -41Q-26 -36 -28 -22Z', '#eceaf0');
    p.s('M-28 -14Q-23 -4 -14 -8Q0 -14 14 -8Q23 -4 28 -14Q28 17 0 18Q-28 17 -28 -14Z', '#f4f2f6'); p.l('M-15 7l3 5M-4 10v5M7 9l-2 5M16 5l-4 5', 1.8, '#bfbac8');
    p.eyes(m.eyes('dot', give > 0.3 ? 'happy' : 'shut'), 0, -25, 11, 3.1, m.lx, bite ? 1 : 0, m.t); for (const s of [-1, 1]) p.l(`M${s * 5} -35q${s * 7} -5 ${s * 13} 0`, 3.6, '#b9b4c2');
    // glasses, down on his nose, so that he can look at you over them
    for (const s of [-1, 1]) { p.c.beginPath(); p.c.roundRect(s * 12 - 9, -23, 18, 12, 4); p.c.fillStyle = 'rgba(255,255,255,.28)'; p.c.fill(); p.c.strokeStyle = INK; p.c.lineWidth = 3; p.c.stroke(); } p.l('M-3 -19h6M-21 -20l-7 -5M21 -20l7 -5', 2.8); p.e(0, -13, 4.6, 3.6, '#c98f69', 2);
    p.mouth(bite > 0.3 ? (S(m.t * 16) > 0 ? 'oh' : 'flat') : m.mouth('smile', 'open'), 0, 1, 5);
  });
  const hx = 34 - bite * 22 + give * 22, hy = -54 - bite * 30 - give * 14 + m.w(1.5) * 2;
  if (bite > 0.2) { p.at(hx, hy, -0.5 - bite * 0.3, 0.86, 0.86, () => doner(p)); for (let i = 0; i < 4; i++) { const q = (m.t * 1.8 + i / 4) % 1; p.e(hx - 12 + i * 7, hy + 4 + q * 40, 2.4, 2.4, ['#79c267', '#b5693c', '#ef5a5a', '#f0c27c'][i]); } } else p.at(hx + 6, hy - 6, -0.24 + give * 0.2, 0.92, 0.92, () => doner(p));
  arm(p, -25, -80, give ? -44 : -34, give ? -96 : -46 + m.w(1.3) * 2, 8, R, '#dba57f', 9); arm(p, 25, -80, hx, hy + 4, -8, R, '#dba57f', 9); p.l('M-30 -64l-8 -3', 2, cream);
  if (give > 0.2) for (let i = 0; i < 3; i++) p.l(`M${hx + 34 + i * 3} ${(hy - 26 + i * 12).toFixed(0)}l11 ${(i - 1) * 5}`, 3, '#ffb45c');
}, { lean: 0.02 });

/** it's stuffed, it's tied at both ends, and it's very polite */
const osban = fig(108, 84, (p, m) => {
  const O = '#c98a52';
  legs(p, 9, -20, O, 5, 12); boots(p, 13, '#8a4a34', 8);
  p.at(0, -54, 0.12 + m.w(2.2) * 0.06, 1, 1 + m.w(4) * 0.02, () => {
    p.s('M-9 -44L-15 -55L-4 -51L2 -58L6 -50L16 -52L9 -43Z', '#e0ab72', 2.4); p.s('M-8 38L-13 47L-3 44L3 50L7 43L15 45L9 37Z', '#e0ab72', 2.4);
    p.s('M0 -45Q33 -44 31 -12Q28 6 30 16Q29 40 0 40Q-29 40 -30 16Q-28 6 -31 -12Q-33 -44 0 -45Z', m.c(O)); p.l('M-28 3Q0 10 28 3', 2.4, '#8f5a34'); p.s('M-22 -28Q-17 -39 -6 -40Q-16 -32 -17 -22Z', '#e8b684', 0);
    for (const [x, y, c] of [[-18, 20, '#79c267'], [14, 26, '#79c267'], [20, -26, '#79c267'], [-6, 30, '#fff0d2'], [21, 14, '#fff0d2'], [-22, -14, '#fff0d2'], [3, -34, '#fff0d2'], [-10, 16, '#e2574c']] as const) p.e(x, y, 2.8, 2, c);
    p.eyes(m.eyes('dot', 'happy'), 0, -16, 10, 3.2, m.lx, 0, m.t); p.mouth(m.mouth('smile', 'open'), 0, -4, 6); blush(p, -8, 19, '#f0866a');
  });
  arm(p, -29, -58, -40, -44 - m.w(3) * 3, 6, O, O, 5, 5); arm(p, 29, -58, 40, -64 + m.w(6) * 5, -6, O, O, 5, 5);
  for (const s of [-1, 1]) { const q = (m.t * 0.6 + (s + 1) / 4) % 1; p.c.globalAlpha = S(q * Math.PI) * 0.6; p.l(`M${s * 12} ${(-110 - q * 16).toFixed(0)}q6 -6 0 -12t0 -12`, 3, '#fff'); } p.c.globalAlpha = 1;
});

const mother = fig(144, 108, (p, m) => {
  const stir = m.sk ? during(m.k, 0.05, 0.14, 0.4, 0.46) : 0, up = m.sk ? during(m.k, 0.44, 0.5, 0.8, 0.94) : 0, H = '#3b2019', H2 = '#5a3022', B = '#5c1f45';
  p.s('M-24 -90Q-46 -60 -36 -26Q-22 -34 -18 -70ZM24 -90Q46 -60 36 -26Q22 -34 18 -70Z', H);
  boots(p, 11, '#3a1830', 9); p.s('M-18 -78Q0 -86 18 -78L35 -6Q0 4 -35 -6Z', B); p.s('M-20 -78Q-40 -58 -36 -40L-24 -40L-14 -64Z', B); p.s('M20 -78Q40 -58 36 -40L24 -40L14 -64Z', B);
  // silver, sewn on by hand
  p.s('M-12 -80L0 -58L12 -80Q0 -76 -12 -80Z', '#f0c3a2', 2.2); p.l('M-15 -78Q-14 -58 0 -48Q14 -58 15 -78', 2.2, '#cfd6e6'); for (const [x, y] of [[-14, -66], [14, -66], [-8, -54], [8, -54], [0, -44], [-5, -36], [5, -36], [0, -27]]) { p.e(x, y, 2.4, 2.4, '#eef2fa'); p.e(x - 3.4, y + 2, 1.2, 1.2, '#cfd6e6'); p.e(x + 3.4, y + 2, 1.2, 1.2, '#cfd6e6'); } p.l('M-8 -76Q0 -66 8 -76', 1.8, '#eef2fa'); p.e(0, -69, 2.4, 3, '#eef2fa', 1.4);
  p.at(0, -88, m.w(1) * 0.04, 1, 1, () => {
    p.s('M-29 6Q-36 -50 0 -52Q36 -50 29 6Q22 16 19 -8H-19Q-22 16 -29 6Z', H); p.s('M-23 -14Q-26 -44 0 -44Q26 -44 23 -14Q17 10 0 10Q-17 10 -23 -14Z', m.c('#f0c3a2'));
    p.s('M2 -47Q-22 -42 -26 -14Q-32 -52 2 -53Q32 -52 26 -14Q20 -40 2 -47Z', H2, 2.4);
    for (const s of [-1, 1]) { p.e(s * 10, -21, 6.6, 3.6, '#d98a6a'); p.l(`M${s * 4} -28q${s * 6} -5 ${s * 13} -1`, 2.4); p.e(s * 25, 2, 2.4, 3.4, '#eef2fa', 1.5); } p.eyes(m.eyes('dot', 'happy'), 0, -18, 10, 3.2, m.lx, 0, m.t); p.l('M0 -14q-3 5 1 6', 2, '#c08a6a'); p.mouth(m.mouth('smile', 'open'), 0, -2, 6); blush(p, -8, 16, '#f29a86');
  });
  // the pot
  const px = 30, py = -28; p.at(px, py, m.w(5) * 0.02 + stir * m.w(20) * 0.05, 1, 1, () => { p.s('M-26 -14H26V10Q24 22 0 22Q-24 22 -26 10Z', '#c4ccd8'); p.l('M-26 -6h-9M26 -6h9', 5); p.e(0, -14, 26, 7, '#7a3a2a', 2.8); p.e(-6, -14, 9, 3, '#c98a52'); p.e(10, -13, 7, 2.6, '#c98a52'); for (let i = 0; i < 3; i++) { const q = (m.t * 0.6 + i / 3) % 1; p.c.globalAlpha = S(q * Math.PI) * 0.7; p.e(-12 + i * 12 + S(q * 6 + i) * 4, -24 - q * 40, 6 + q * 7, 5 + q * 6, '#fff7ec'); } p.c.globalAlpha = 1; if (up) p.at(0, -34 - up * 60, m.t * 5, up * 0.42, up * 0.42, () => osban.draw(p, { t: m.t, act: 'cheer', k: 0.5, seed: 1 })); });
  const sx = px - 6 + S(m.t * (stir ? 14 : 2)) * 8; arm(p, 22, -72, sx, -72 - up * 26, -6, B, '#f0c3a2', 8); p.l(`M${sx.toFixed(0)} ${(-72 - up * 26).toFixed(0)}L${(px - 2 + S(m.t * (stir ? 14 : 2)) * 5).toFixed(0)} ${(-40 - up * 30).toFixed(0)}`, 6.5); p.l(`M${sx.toFixed(0)} ${(-72 - up * 26).toFixed(0)}L${(px - 2 + S(m.t * (stir ? 14 : 2)) * 5).toFixed(0)} ${(-40 - up * 30).toFixed(0)}`, 3, '#b9834f');
  arm(p, -22, -72, -38, up ? -98 : -48 + m.w(1.4) * 2, 8, B, '#f0c3a2', 8); p.e(up ? -36 : -37, up ? -90 : -56, 5.4, 3, '#eef2fa', 1.8);
});

const brother = fig(142, 90, (p, m) => {
  const call = m.sk ? during(m.k, 0.08, 0.2, 0.84, 0.95) : m.tic(8, 2.2), W = '#f7f4f4', K = '#f2c4a4';
  legs(p, 9, -36, '#34405e', 10, 13); boots(p, 14, '#f7f4ee', 11);
  p.s('M-24 -82Q0 -92 24 -82L25 -34Q0 -26 -25 -34Z', W); p.s('M-12 -87L0 -76L12 -87L9 -92H-9Z', W, 2.4); p.s('M-3 -76H3V-58H-3Z', '#b9743c', 2); p.e(14, -66, 2.4, 2.4, '#b9743c');
  p.at(0, -88, m.w(0.9) * 0.04, 1, 1, () => {
    for (const s of [-1, 1]) p.e(s * 25, -16, 5, 7, K, 2.6); p.s('M-24 -14Q-27 -46 0 -46Q27 -46 24 -14Q20 12 0 13Q-20 12 -24 -14Z', m.c(K));
    p.s('M-25 -20Q-30 -53 0 -55Q30 -53 25 -20Q24 -32 18 -38Q0 -42 -18 -38Q-24 -32 -25 -20Z', '#2a2226'); p.s('M-17 4Q0 15 17 4Q14 13 0 14Q-14 13 -17 4Z', 'rgba(90,70,72,.4)', 0);
    p.l('M-17 -26L-5 -24M5 -24L17 -26', 5.4, '#2a2226'); p.eyes(m.eyes('dot', 'cross'), 0, -17, 10, 3.2, m.lx, 0, m.t); p.l('M0 -13q-3 5 1 6', 2, '#c08a6a'); p.mouth(m.mouth(call > 0.4 ? (S(m.t * 11) > 0 ? 'oh' : 'flat') : 'flat', S(m.t * 11) > 0 ? 'open' : 'flat'), 0, 1, 5);
  });
  arm(p, -23, -76, -33, -44 + m.w(1.3) * 2, 6, W, K, 9); const hx = 30 - call * 3, hy = -50 - call * 52; arm(p, 23, -76, hx, hy, -9 - call * 8, W, K, 9); p.at(hx + 1, hy - 4, 0.15 - call * 0.25, 1, 1, () => { p.s('M-6 -14H6V12H-6Z', '#2f3550', 2.4); p.s('M-3.500 -10H3.500V7H-3.500Z', '#8fd8ff', 0); });
  if (call > 0.4) for (let i = 0; i < 3; i++) { const q = (m.t * 1.3 + i / 3) % 1; p.c.globalAlpha = (1 - q) * call; p.c.strokeStyle = '#8fd0f0'; p.c.lineWidth = 3.4; p.c.beginPath(); p.c.arc(hx + 8, hy - 8, 10 + q * 24, -0.9, 0.7); p.c.stroke(); } p.c.globalAlpha = 1;
});

const bird = fig(120, 104, (p, m) => {
  const O = '#f58a3c', rant = m.s, j = rant * m.w(26) * 2;
  for (const s of [-1, 1]) { p.l(`M${s * 10} -20V-4`, 6); p.l(`M${s * 10} -20V-4`, 2.6, '#e9b04a'); p.l(`M${s * 10} -4l-8 4M${s * 10} -4l8 4M${s * 10} -4v4`, 3.4); }
  p.s('M-34 -40Q-56 -44 -60 -32Q-50 -34 -48 -26Q-40 -30 -30 -28Z', '#d8602e');
  p.at(j * 0.4, -58, m.w(1.2) * 0.03 + rant * 0.1, 1 + rant * 0.06, 1 - rant * 0.03, () => {
    p.s('M0 -52Q40 -50 42 0Q42 42 0 42Q-42 42 -42 0Q-40 -50 0 -52Z', m.c(O)); p.s('M-30 14Q0 -6 30 14Q26 39 0 39Q-26 39 -30 14Z', '#ffd08a', 0); p.s('M-6 -50Q-12 -66 -2 -64Q-2 -74 8 -66Q16 -68 8 -50Z', '#d8602e', 2.6);
    // one goes that way, the other one goes this way
    const e = m.eyes('dot', 'dot'), shut = e === 'shut' || e === 'happy'; for (const s of [-1, 1]) { const r = (s < 0 ? 15 : 12.5) + rant * 2.5; p.e(s * 17, -20 + (s < 0 ? 0 : 3), r, shut ? 3 : r, '#fffdf4', 2.8); if (!shut) p.e(s * 17 + (s < 0 ? -5 : 5) + m.w(3, s) * 1.4, -20 + (s < 0 ? 5 : -3) + j, 4.4, 4.8); }
    const o = rant ? 0.5 + Math.abs(S(m.t * 17)) * 0.8 : 0.12 + m.tic(4, 0.4) * 0.4; p.s(`M-10 ${(-2 + o * 3).toFixed(0)}Q0 ${(2 + o * 26).toFixed(0)} 10 ${(-2 + o * 3).toFixed(0)}Z`, '#3c3040', 2.6); p.s('M-13 0Q-8 -17 0 -15Q8 -17 13 0Q0 6 -13 0Z', '#4d4254', 2.6);
    p.s('M-9 25L0 19L9 25L0 31Z', '#c2374e', 2.2); p.s('M-1 24L-17 17V32ZM1 24L17 17V32Z', '#c2374e', 2.4);
  });
  p.s('M-38 -66Q-54 -52 -46 -36Q-36 -36 -32 -50Z', '#d8602e'); const f = rant * m.w(15) * 0.35; p.at(37, -62, rant ? -1.1 + f : 0.1 + m.w(1.6) * 0.06, 1, 1, () => { p.s('M-4 -4Q18 0 15 24Q2 24 -5 10Z', '#d8602e'); if (rant) p.s('M8 20Q9 40 14 39Q19 36 15 18Z', '#d8602e', 2.6); });
  if (rant) for (let i = 0; i < 3; i++) p.l(`M${58 + i * 4} ${-92 + i * 15}l12 ${(i - 1) * 5}`, 3.6, '#ef5a5a');
}, { lean: 0.02 });

const mum = fig(140, 104, (p, m) => {
  const give = m.sk ? during(m.k, 0.12, 0.3, 0.78, 0.94) : m.tic(7, 1.6) * 0.3, K = '#f6cdb0', H = '#efe3cb', H2 = '#fbf4e4';
  p.s('M-29 -78Q-36 -100 -26 -108Q-38 -70 -24 -66ZM29 -78Q36 -100 26 -108Q38 -70 24 -66Z', H); boots(p, 11, '#f7f1ea', 9);
  p.s('M-18 -74Q0 -82 18 -74L33 -10Q0 0 -33 -10Z', '#2f2a3a'); // black, with white flowers all over it
  for (const [x, y, r] of [[-8, -60, 5], [9, -54, 5.5], [-14, -40, 6], [4, -36, 5], [18, -30, 6], [-22, -20, 6], [-4, -18, 6], [13, -14, 5]] as const) { for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 + x; p.e(x + C(a) * r * 0.62, y + S(a) * r * 0.62, r * 0.46, r * 0.46, '#fdf8f8'); } p.e(x, y, r * 0.28, r * 0.28, '#b9a6b4'); }
  p.l('M-16 -72L20 -26', 7.4); p.l('M-16 -72L20 -26', 3.6, '#f2a7a0'); p.s('M12 -34H32V-18H12Z', '#f2a7a0', 2.4); p.s('M-12 -77Q0 -66 12 -77L8 -81H-8Z', K, 2.2);
  p.at(0, -84, m.w(1.1) * 0.05, 1, 1, () => {
    p.s('M-30 2Q-38 -26 -28 -42Q-16 -58 4 -56Q30 -54 32 -30Q36 -10 29 3Q24 10 20 -4H-20Q-24 10 -30 2Z', H); p.s('M-23 -14Q-26 -42 0 -42Q26 -42 23 -14Q17 10 0 11Q-17 10 -23 -14Z', m.c(K));
    p.s('M-26 -16Q-32 -52 4 -54Q32 -50 27 -16Q25 -34 9 -43Q-6 -24 -26 -16Z', H2, 2.6); p.l('M-18 -34Q-6 -38 2 -47M14 -48Q22 -42 25 -32', 1.8, '#d8c8a8');
    p.eyes(m.eyes('dot', 'happy'), 0, -16, 10, 3.2, m.lx, 0, m.t); for (const s of [-1, 1]) { p.l(`M${s * 5} -25q${s * 6} -4 ${s * 12} 0`, 2.2, '#b59a7e'); p.e(s * 24, 2, 2.4, 2.4, '#fdf8f8', 1.4); } p.l('M0 -12q-3 5 1 6', 2, '#c99a7c'); p.mouth(m.mouth('smile', 'open'), 0, -1, 6); blush(p, -7, 16, '#f59a94');
  });
  // her glasses, on a string, where she can't find them
  p.l('M-11 -72Q0 -48 11 -72', 1.6, '#f2a7a0'); for (const s of [-1, 1]) p.e(s * 6, -56, 5, 4, 'rgba(255,255,255,.5)', 2.2, '#f2a7a0');
  // the cardigan
  const hy = -46 - give * 26, sw = m.w(2.4) * 0.05; arm(p, -20, -70, -34, -44 - give * 40 + m.w(1.4) * 2, 7, K, K, 8); arm(p, 20, -70, 36, hy, -7, K, K, 8);
  p.at(38, hy - 2, sw + give * m.w(9) * 0.08, 0.9 + give * 0.25, 0.9 + give * 0.25, () => { p.s('M-14 0L-24 30L-16 33L-9 18V44H11V18L18 33L26 30L16 0Q1 8 -14 0Z', '#ff9ad5'); p.l('M1 5V44', 2.2); for (const y of [14, 25, 36]) p.e(5, y, 1.8, 1.8, cream); p.l('M-9 38h20', 2, '#fff'); });
  if (give > 0.4) for (let i = 0; i < 4; i++) { const q = (m.t * 0.8 + i / 4) % 1; p.c.globalAlpha = S(q * Math.PI) * give; p.at(38 + (i - 1.5) * 15, hy - 14 - q * 34, S(q * 6 + i) * 0.4, 0.7, 0.7, () => p.s('M0 8C-16 -2 -9 -12 0 -5C9 -12 16 -2 0 8Z', '#ff9ad5', 2)); } p.c.globalAlpha = 1;
});

const dad = fig(142, 104, (p, m) => {
  const call = m.sk ? during(m.k, 0.06, 0.18, 0.88, 0.97) : m.tic(8, 2.6), talk = call > 0.4 ? S(m.t * 11) : 0, N = '#24407e', K = '#efb898', sip = m.sk ? 0 : m.tic(8, 1.4, 4);
  legs(p, 11, -36, '#efe6d6', 14, 14); boots(p, 15, '#5d3b28', 11);
  p.s('M-27 -84Q0 -94 27 -84L31 -34Q0 -22 -31 -34Z', N); p.s('M-13 -89L0 -72L13 -89L10 -94H-10Z', K, 2.2); p.s('M-15 -90L-3 -72L-16 -76ZM15 -90L3 -72L16 -76Z', '#1b3166', 2.4); p.e(0, -66, 1.8, 1.8, cream); p.e(0, -58, 1.8, 1.8, cream);
  p.at(0, -90, m.w(0.9) * 0.04 + talk * 0.02, 1, 1, () => {
    for (const s of [-1, 1]) p.e(s * 27, -18, 5.5, 8, K, 2.6); p.s('M-26 -14Q-30 -54 0 -54Q30 -54 26 -14Q22 13 0 14Q-22 13 -26 -14Z', m.c(K)); p.s('M-13 -47Q-4 -53 5 -50Q-4 -46 -9 -39Z', '#ffe3d2', 0);
    p.s('M-15 -5Q0 -11 15 -5Q16 13 0 14Q-16 13 -15 -5Z', '#c8bdb8', 0); p.s('M-7 -2Q0 -5 7 -2Q7 5 0 5Q-7 5 -7 -2Z', K, 0);
    p.l('M-18 -28L-5 -25M5 -25L18 -28', 5, '#4a3b3a'); p.eyes(m.eyes('dot', S(m.t * 1.7) > 0 ? 'sleepy' : 'dot'), 0, -19, 10.5, 3.1, m.lx, 0, m.t); p.s('M-4 -13Q0 -20 4 -13Q5 -7 0 -7Q-5 -7 -4 -13Z', '#e5a684', 2); p.l('M-9 -40q9 -3 18 0', 1.8, '#cf9474'); p.mouth(call > 0.4 ? (talk > 0 ? 'oh' : 'flat') : m.mouth('side', 'open'), 0, 1, 5);
  });
  // tea in one hand, always. It has never been spilled.
  const gx = -38 + sip * 24, gy = -50 - sip * 34; arm(p, -26, -78, gx, gy, 8, N, K, 9); p.at(gx - 2, gy - 6, sip * 0.5, 1, 1, () => { p.s('M-11 7Q0 11 11 7L9 3H-9Z', '#eef4fa', 2); p.s('M-7 3Q-10 -4 -5 -8Q-8 -14 -8 -19H8Q8 -14 5 -8Q10 -4 7 3Z', '#c8452c', 2.4); p.s('M-8 -19H8L7 -15H-7Z', '#eef4fa', 1.8); p.l('M-4 -1Q-6 -4 -3 -7', 1.6, '#ffb08f'); });
  for (let i = 0; i < 2; i++) { const q = (m.t * 0.5 + i / 2) % 1; p.c.globalAlpha = S(q * Math.PI) * 0.7; p.l(`M${gx - 4 + i * 6} ${(gy - 30 - q * 16).toFixed(0)}q5 -5 0 -10`, 2.6, '#fff'); } p.c.globalAlpha = 1;
  const hx = 34 - call * 5, hy = -48 - call * 58; arm(p, 26, -78, hx, hy, -9 - call * 9, N, K, 9); p.e(hx + 3, hy + 3, 1.8, 1.8, gold); p.at(hx - 1, hy - 5, -call * 0.22, 1, 1, () => p.s('M-5 -14H5V13H-5Z', '#23263c', 2.4));
  if (call > 0.4) for (let i = 0; i < 3; i++) { const q = (m.t * 1.2 + i / 3) % 1; p.c.globalAlpha = (1 - q) * call; p.c.strokeStyle = '#5fd8ff'; p.c.lineWidth = 3.6; p.c.beginPath(); p.c.arc(hx + 6, hy - 8, 10 + q * 28, -1, 0.8); p.c.stroke(); } p.c.globalAlpha = 1;
}, { lean: 0.02 });

export const FAMILY: Record<string, Figure> = { mum, dad, cheeks, dj, father, osban, mother, brother, bird };
