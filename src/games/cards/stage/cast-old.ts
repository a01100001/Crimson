// Somebody who has owned everything for longer than anybody can remember.
// He isn't in a hurry. The whole joke is how long he takes, so his moments
// have names, and the page that puts words next to him uses the same ones.
import { arm, cream, during, fig, gold, INK, key, mix, steelD, wood, type Figure } from './rig';
const S = Math.sin;

/** when things happen in his performance, from 0 to 1 */
export const OLD = { breath: 0.08, eye: 0.34, says: 0.46, done: 0.64, slam: 0.7, shut: 0.78 } as const;

const G = '#b7ab7e', GD = '#93865a', robe = '#7d2340', robeD = '#5e1830', shell = '#8a5f3c', shellD = '#6d4629', hair = '#f3efe6';
export const tortoise: Figure = fig(148, 112, (p, m) => {
  const k = m.sk ? m.k : 0, on = m.sk;
  // up, very slowly; down, all at once; and out again when he feels like it
  const up = on ? key(k, [OLD.breath, 0], [OLD.eye, 1], [OLD.says, 0.86], [OLD.done, 1], [OLD.slam - 0.03, 1], [OLD.slam, 0]) : m.w(0.7) * 0.05;
  const down = on ? key(k, [OLD.slam - 0.03, 0], [OLD.slam, 1], [0.9, 1], [1, 0]) : 0;
  const lid = on ? key(k, [OLD.slam, 0], [OLD.slam + 0.025, 1], [0.88, 1], [0.93, 0]) : 0;
  const talk = on && k > OLD.says && k < OLD.done, puff = on ? during(k, OLD.breath, OLD.eye - 0.04, OLD.eye, OLD.says) : 0, jolt = on ? during(k, OLD.slam, OLD.slam + 0.012, OLD.slam + 0.02, OLD.slam + 0.07) : 0;
  p.at(0, 0, jolt * S(m.t * 60) * 0.02, 1 + puff * 0.05, 1 - jolt * 0.05, () => {
    // the shell, which is also the bank
    p.s('M-52 -14Q-62 -92 0 -97Q62 -92 52 -14Q30 -4 0 -4Q-30 -4 -52 -14Z', shell); p.l('M-49 -60Q-36 -52 -34 -36M49 -60Q36 -52 34 -36M-53 -34L-36 -34M53 -34L36 -34M-33 -86L-30 -72M33 -86L30 -72', 2.4, shellD); p.l('M-46 -72Q-32 -90 -12 -92', 2.6, '#b98a5c');
    // slippers, from the days when there were rabbits
    for (const s of [-1, 1]) { p.s(`M${s * 8} 0Q${s * 7} -13 ${s * 22} -13Q${s * 38} -12 ${s * 38} 0Z`, '#d9a441'); p.e(s * 25, -10, 4.4, 4.4, cream, 2); }
    // the dressing gown
    p.s('M-35 -80Q0 -92 35 -80Q44 -44 39 -10Q0 2 -39 -10Q-44 -44 -35 -80Z', m.c(robe)); p.s('M-15 -84Q0 -78 15 -84L3 -36L0 -30L-3 -36Z', '#e3d5a4', 2.4); p.l('M-10 -72h20M-7 -61h14M-4 -50h8', 2, '#c3b27c');
    p.s('M-15 -86Q-28 -82 -25 -66L-2 -31L3 -37L-9 -66Z', '#c99a3a', 2.6); p.s('M15 -86Q28 -82 25 -66L2 -31L-3 -37L9 -66Z', '#c99a3a', 2.6);
    p.s('M-41 -36Q0 -24 41 -36L41 -27Q0 -15 -41 -27Z', robeD, 2.4); p.s('M-3 -27Q-14 -18 -10 -7L-4 -9L0 -22L7 -8L12 -11Q8 -22 3 -27Z', '#c99a3a', 2.2); p.l('M23 -58h12v9q-6 5 -12 0Z', 2.2, gold); p.l('M29 -55v5M27 -52.500h4', 1.8, gold);
    // his tea, and what he does with that hand when he's making a point
    const wave = talk ? during(k, OLD.says, OLD.says + 0.03, OLD.done - 0.05, OLD.done) : 0, flick = wave * S(m.t * 15) * 5;
    arm(p, 33, -70, 48 + wave * 9, -44 - wave * 34 + flick, -8, robe, G, 11, 7);
    if (!wave) p.at(49, -46, 0.12 + m.w(1.1) * 0.04, 1, 1, () => { p.s('M-7 -14H7L5 0Q0 5 -5 0Z', 'rgba(255,253,244,.75)', 2.2); p.s('M-6 -8H6L5 0Q0 4 -5 0Z', '#b5502a', 0); });
    else p.l(`M${60} ${-86 + flick}l5 -7M${64} ${-78 + flick}l8 -3`, 2.2);
    arm(p, -33, -70, -50, -46, 8, robe, G, 11, 7); const bang = jolt * 5; p.l(`M-51 ${-52 - bang}V${-bang}`, 8); p.l(`M-51 ${-52 - bang}V${-bang}`, 3.6, wood); p.e(-51, -56 - bang, 7, 6, gold, 2.6); p.e(-51, -48 - bang, 7, 6, G, 2.6);
    // the neck comes out of the collar, and it keeps coming
    const h = 86 + 28 * up + puff * 3, sway = on ? S(m.t * 0.9) * 0.02 : m.w(0.55) * 0.03, lean = talk ? 0.1 : 0;
    if (down < 0.96) {
      const c = p.c; c.save(); c.beginPath(); c.rect(-80, -260, 160, 178); c.clip(); // whatever isn't out yet is in there
      p.at(0, down * 74, sway + lean * 0.5, 1, 1, () => {
        const neck = m.c(G), top = -h - 4;
        p.s(`M-11 -70Q-9 ${Math.round(-70 - (h - 70) / 2)} -10 ${Math.round(top)}H10Q9 ${Math.round(-70 - (h - 70) / 2)} 11 -70Z`, neck);
        for (let i = 0; i < 6; i++) { const y = Math.round(-82 - i * 8); if (y > top) p.l(`M-9 ${y}Q0 ${y + 5} 9 ${y}`, 1.8, GD); }
        p.at(0, -h, lean, 1, 1, () => {
          p.s('M-28 -14Q-30 -39 0 -40Q30 -39 28 -14Q31 -3 21 3Q0 13 -21 3Q-31 -3 -28 -14Z', neck); p.l('M-12 -36Q0 -39 11 -36M-8 -31.500Q0 -34 8 -31.500', 1.8, GD); p.e(-19, -33, 2.4, 1.7, GD); p.e(20, -30, 3, 2, GD); // spots, for each century
          p.s('M-13 6Q-9 20 -3 9Q1 24 5 9Q10 18 13 6Q0 12 -13 6Z', neck, 2.2); // he's had this chin since the Ottomans
          p.l('M-16 -7q3 5 7 4M16 -7q-3 5 -7 4', 1.8, GD);
          // one eye is plenty
          const open = on ? key(k, [OLD.eye, 0], [OLD.eye + 0.05, 1], [OLD.done + 0.02, 1], [OLD.slam, 0.4]) : 0, soft = m.eyes('sleepy', 'cross') === 'happy', bad = m.eyes('sleepy', 'cross');
          if (bad === 'dizzy' || bad === 'happy') p.eyes(bad, 0, -17, 13, 3, 0, 0, m.t);
          else if (on) { p.l('M-18 -16.500Q-12.500 -13 -7 -16.500', 3); if (open < 0.12) p.l('M7 -16.500Q12.500 -13 18 -16.500', 3); else { p.e(12.5, -17, 7.4, 7.2 * open, '#fffdf4', 2.6); p.e(12.5 + m.lx * 0.4, -16.5, 2.5, Math.min(2.7, 6 * open)); p.l(`M4.500 ${(-17 - 7 * open + 2).toFixed(1)}L20.500 ${(-17 - 7 * open - 1).toFixed(1)}`, 3); } }
          else { p.l(`M-18 -17.500H-7M7 -17.500H18`, 3); if (bad !== 'shut') { p.e(-12.5 + m.lx * 0.6, -15, 2.6, 2.1); p.e(12.5 + m.lx * 0.6, -15, 2.6, 2.1); } }
          const cross = talk ? 1 : open; for (const s of [-1, 1]) p.at(s * 13, -26 - (s > 0 ? open * 5 : 0), s * (0.1 - cross * (s > 0 ? -0.05 : 0.42)) , s, 1, () => p.s('M-10 3Q-9 -4 1 -5Q10 -6 13 0Q8 0 9 4Q4 1 2 5Q-2 1 -4 5Q-6 2 -10 3Z', hair, 2.2));
          // the beak
          const gape = talk ? 0.45 + 0.55 * Math.abs(S(m.t * 13)) : puff * 0.35;
          if (gape > 0.08) { p.s('M-9 -3Q0 -8 9 -3Q8 6 0 8Q-8 6 -9 -3Z', '#7c2440', 2.6); p.e(1, 4.5, 4.500, 2.400 * gape, '#ff8d9d'); p.s('M-10 -4Q0 -13 10 -4Q3 -3 0 1Q-3 -3 -10 -4Z', mix(G, '#e8d9a0', 0.4), 2.2); }
          else { p.l(soft ? 'M-9 -3Q0 4 9 -3' : 'M-10 0Q-5 -5 0 -2Q5 -5 10 0', 2.8); p.l('M-2 -9l-1 2M2 -9l1 2', 1.8); }
          if (puff > 0.4) for (const s of [-1, 1]) p.l(`M${s * 34} -8q${s * 7} -4 ${s * 12} 1M${s * 36} 0q${s * 5} -2 ${s * 8} 2`, 2.2, steelD);
        });
      });
      c.restore(); p.s('M-17 -85Q0 -77 17 -85L15 -79Q0 -71 -15 -79Z', '#c99a3a', 2.4);
    }
    // the door. It's solid gold, and it's got a bell that nobody's allowed to ring
    if (lid > 0.02) p.at(0, -83, 0, 1, 1, () => {
      if (lid < 0.98) p.at(18, 0, (1 - lid) * 1.7, 1, 1, () => p.s('M-37 -5H1V3H-37Z', gold)); else { p.s('M-21 3Q-22 -15 0 -16Q22 -15 21 3Q0 9 -21 3Z', gold); p.l('M-14 -5Q-10 -11 -2 -12', 2.4, '#ffe9ae'); p.e(0, -19, 3.6, 3.6, gold, 2.4); p.l('M-8 -2h16', 2.4, mix(gold, INK, 0.45)); }
    });
    if (jolt > 0.05) p.l('M-32 -98l-9 -7M0 -110v-11M32 -98l9 -7', 3, steelD);
  });
}, { squash: false, bob: 0.012, lean: 0.01 });
