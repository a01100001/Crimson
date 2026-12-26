// The one who isn't looking. There's a window, there's a curtain, and there's
// a pair of glasses in the only part of it that isn't shut.
import { arm, blush, cream, during, fig, INK, key, mix, type Figure } from './rig';
const S = Math.sin;
const ROSE = '#e58aa0', ROSED = '#c2607c', WOOD = '#b9834f', WOODD = '#8f6038', WALL = '#f3dcc0';

/** half a curtain, from its rail to its hem; `x` is how far it's been pulled to the side */
const half = (s: number, x: number, sway: number) => { const e = s * (6 + x * 20), o = s * 37; return `M${o} -112H${e}Q${e + s * 4} -84 ${(e - s * 2 + sway).toFixed(1)} -46L${o} -44Z`; };
export const neighbour: Figure = fig(150, 112, (p, m) => {
  const k = m.sk ? m.k : 0, peek = m.sk ? during(k, 0.1, 0.24, 0.78, 0.9) : m.tic(5.4, 1.9) * 0.5, lens = m.sk ? during(k, 0.26, 0.36, 0.7, 0.78) : 0, sway = m.w(1.5) * 2.5 + (m.sk ? S(m.t * 30) * 2 * during(k, 0, 0.04, 0.08, 0.12) : 0);
  // the wall that she's lent us, and two feet that aren't there
  for (const s of [-1, 1]) p.s(`M${s * 26 - 11} 0Q${s * 26 - 11} -9 ${s * 26} -9Q${s * 26 + 12} -9 ${s * 26 + 12} 0Z`, '#c79ae0');
  p.s('M-46 -134Q0 -148 46 -134V-10Q0 -4 -46 -10Z', m.c(WALL)); p.l('M-40 -126h12M24 -20h14M-38 -24h9M30 -128h9', 2, '#d9b992');
  p.s('M-38 -120H38V-42H-38Z', '#4b3566'); p.e(0, -58, 34, 22, '#6a4c8a');
  // her
  const up = 5 - peek * 7; p.at(m.sk ? key(k, [0.3, 0], [0.42, -6], [0.56, 6], [0.7, 0]) : m.lx * 0.5, up, 0, 1, 1, () => {
    p.s('M-27 -42Q-28 -66 0 -66Q28 -66 27 -42Z', '#8fb8a0'); p.s('M-19 -70Q-22 -96 0 -97Q22 -96 19 -70Q15 -56 0 -56Q-15 -56 -19 -70Z', m.c('#ffd9b8'));
    p.s('M-21 -78Q-25 -104 0 -106Q25 -104 21 -78Q15 -92 0 -92Q-15 -92 -21 -78Z', '#d8d2e2'); for (const [x, y] of [[-15, -99], [0, -104], [15, -99]]) p.at(x, y, 0.2, 1, 1, () => { p.s('M-7 -4H7V4H-7Z', '#ff9ad5', 2.2); p.l('M-3 -4v8M3 -4v8', 1.4, '#c2607c'); }); // she's been in curlers since the spring
    const e = m.eyes('dot', 'wide'); for (const s of [-1, 1]) p.e(s * 8.5, -77, 7.6, 7.2, 'rgba(255,255,255,.75)', 2.4); p.l('M-1 -77h2', 2.4); p.eyes(e === 'wide' ? 'dot' : e, 0, -77, 8.5, 3, m.lx * 0.8, 0, m.t); blush(p, -67, 14, '#f59ab0', 0, 4); p.mouth(m.mouth('side', 'oh'), 0, -63, 4.4);
  });
  if (lens > 0.02) p.at(0, -78 + (1 - lens) * 30, S(m.t * 2) * 0.05, lens, lens, () => { arm(p, -30, 26, -17, 8, -4, '#8fb8a0', '#ffd9b8', 7, 6); arm(p, 30, 26, 17, 8, 4, '#8fb8a0', '#ffd9b8', 7, 6); p.s('M-5 -5H5V6H-5Z', '#3a3338', 2.4); for (const s of [-1, 1]) { p.s(`M${s * 4} -9H${s * 22}L${s * 25} 11H${s * 2}Z`, '#4a4458', 2.6); p.e(s * 13.5, 1, 9, 9, mix('#8fe8ff', '#ffffff', 0.3 + 0.3 * S(m.t * 7 + s)), 2.4); p.e(s * 13.5 + 2.5, -2, 2.6, 2.6, cream); } });
  // the curtain. It moved by itself
  for (const s of [-1, 1]) { const x = peek * (s > 0 ? 1 : 0.8); p.s(half(s, x, sway * s), m.c(ROSE)); p.l(`M${s * (30 - x * 1)} -110Q${s * 31} -78 ${s * 30 + sway * 0.4} -48M${s * (20 + x * 6)} -110Q${s * (21 + x * 6)} -78 ${s * (20 + x * 6) + sway * 0.7} -47`, 2, ROSED); for (let i = 0; i < 3; i++) p.e(s * (15 + i * 8 + x * 5), -96 + i * 17, 2, 2, cream); }
  p.s('M-45 -124H45V-114H-45Z', WOOD); p.e(-46, -119, 5, 5, WOODD, 2.4); p.e(46, -119, 5, 5, WOODD, 2.4); p.s('M-46 -46H46V-37H-46Z', WOOD); p.l('M-38 -41.500h30M4 -41.500h26', 1.6, WOODD);
  // a plant that has seen just as much
  p.at(32, -46, m.w(1.1) * 0.05, 1, 1, () => { p.l('M0 -10Q-2 -20 -8 -24M0 -10Q1 -22 8 -26M0 -10V-27', 4.6); p.l('M0 -10Q-2 -20 -8 -24M0 -10Q1 -22 8 -26M0 -10V-27', 2, '#79c267'); p.s('M-8 -12H8L6 0H-6Z', '#e2745c', 2.4); });
  if (m.sk && k > 0.3 && k < 0.75) for (const s of [-1, 1]) p.l(`M${s * 54} ${-96 + S(m.t * 12) * 3}l${s * 12} -6M${s * 55} -80h${s * 13}`, 3.2, cream); void INK;
}, { bob: 0.006, lean: 0.008 });
