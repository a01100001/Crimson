// The cast. Everybody stands on (0,0) and is about 130 high. They get a pose
// from what they are doing, and draw themselves in it.
import { MUD } from './cast-mud';
import { TOWER } from './cast-tower';
import { COURT } from './cast-court';
import { FAVOUR } from './cast-favour';
import { FAMILY } from './cast-family';
import { tortoise } from './cast-old';
import { LATE } from './cast-late';
import { neighbour } from './cast-window';
import { FOOT } from './cast-foot';
import { clamp, during, INK, key, mix, TAU, type Eyes, type Mouth, type Pen } from './pen';
import type { Doing, Figure } from './rig';
export type { Act, Doing, Figure } from './rig';

const steel = '#b9c4d6', steelD = '#8d9bb4', skin = '#ffd9b8';
const blink = (t: number, s: number) => (t * 0.9 + s * 1.7) % 3.7 < 0.13;
const S = Math.sin;

/** squash and stretch about the feet */
function body(p: Pen, d: Doing, sq: number, lean: number, hop: number, fn: () => void) {
  const br = d.calm ? 0 : S(d.t * 2.6 + d.seed) * 0.018;
  p.at(0, -hop, lean, 1 - sq * 0.7 - br, 1 + sq + br, fn);
}

const pfft: Figure = {
  h: 132, wide: 84,
  draw(p, d) {
    const { t, act, k, seed } = d, sk = act === 'skill';
    // a small one gets out every few seconds. It always does.
    const leak = d.calm ? 0 : during((t + seed * 2.3) % 5.2, 4.2, 4.45, 4.6, 5.1);
    const swell = sk ? key(k, [0, 0], [0.12, 0.25], [0.2, 0.18], [0.36, 0.85], [0.44, 0.8], [0.47, -0.22], [0.6, 0.05], [1, 0]) : leak * 0.1;
    const shake = sk && k < 0.45 ? S(t * 60) * 2.2 * k : 0;
    const hop = sk ? key(k, [0.44, 0], [0.5, 34], [0.62, 0], [0.66, 6], [0.7, 0]) : act === 'hit' ? key(k, [0, 0], [0.2, 10], [0.5, 0]) : 0;
    const eyes: Eyes = sk ? (k < 0.14 ? 'wide' : k < 0.46 ? 'shut' : k < 0.6 ? 'wide' : 'happy') : leak > 0.2 ? 'wide' : blink(t, seed) ? 'shut' : 'dot';
    const mouth: Mouth = sk ? (k < 0.14 ? 'oh' : k < 0.46 ? 'grit' : k < 0.6 ? 'open' : 'puff') : leak > 0.2 ? 'side' : 'flat';
    const face = sk ? mix(skin, '#ff6f5e', during(k, 0.12, 0.36, 0.44, 0.52)) : skin;
    body(p, d, sk ? key(k, [0, 0], [0.3, -0.1], [0.44, -0.16], [0.5, 0.16], [0.64, -0.07], [0.74, 0]) : -leak * 0.03, sk ? shake * 0.01 : S(t * 1.3 + seed) * 0.025, hop, () => {
      p.noodle(-13, -34, -16, -5, 3, steel, 9); p.noodle(13, -34, 17, -5, -3, steel, 9);
      p.s('M-30 0Q-30 -10 -18 -10Q-8 -10 -8 0Z', steelD); p.s('M8 0Q8 -10 20 -10Q31 -10 31 0Z', steelD);
      // the arm that points somewhere else
      const whistle = sk && k > 0.6;
      p.noodle(-26, -68, -42 - swell * 14, sk && k < 0.46 ? -44 : -40, 10, steel, 9); p.e(-43 - swell * 14, sk && k < 0.46 ? -42 : -37, 6.5, 6.5, '#fffdf4', 3);
      p.at(shake, -52, 0, 1 + swell * 0.72, 1 + swell * 0.36, () => {
        p.s('M-24 -28Q-44 6 -32 20Q0 32 32 20Q44 6 24 -28Q0 -38 -24 -28Z', steel, 3 / (1 + swell * 0.5));
        p.s('M-15 -30H15L18 12L0 22L-18 12Z', '#a7d46a', 3 / (1 + swell * 0.5));
        p.l('M-7 2q-7 -1 -5 -7q1 -6 7 -4q4 -7 10 -1q7 0 6 6q-1 6 -7 5Z', 2.4, '#fffdf4');
        if (swell > 0.4) p.l('M-28 -8l-6 -3M-30 4l-7 0M28 -8l6 -3M30 4l7 0', 2.4);
      });
      p.at(shake * 1.4, -78 - swell * 7, sk ? 0 : S(t * 1.1 + seed) * 0.05, 1 + swell * 0.12, 1 - swell * 0.05, () => {
        p.at(4, -54, S(t * 3 + seed) * 0.16 + (hop > 5 ? -0.5 : 0), 1, 1, () => p.s('M0 0Q-8 -26 14 -28Q10 -18 22 -14Q20 0 6 2Z', '#ef6a6a'));
        p.s('M-34 0Q-42 -58 0 -58Q42 -58 34 0Q0 11 -34 0Z', steel);
        p.s('M-25 -6Q-29 -38 0 -39Q29 -38 25 -6Q0 3 -25 -6Z', face);
        p.eyes(eyes, 0, -23, 11, 3.2, sk ? 0 : S(t * 0.7 + seed) * 1.6, sk && k < 0.14 ? 2 : 0, t);
        if (sk && k > 0.14 && k < 0.5) { p.e(-17, -13, 6 + swell * 3, 5 + swell * 3, '#ff8f84'); p.e(17, -13, 6 + swell * 3, 5 + swell * 3, '#ff8f84'); }
        // the moustache goes wherever the air goes
        const m = sk ? during(k, 0.44, 0.48, 0.6, 0.7) * 6 : leak * 2;
        p.l(m > 2 ? 'M0 -14Q-8 -22 -17 -20M0 -14Q8 -22 17 -20' : 'M0 -15Q-7 -10 -14 -14q-3 -3 -1 -5M0 -15Q7 -10 14 -14q3 -3 1 -5', 3.2, '#8a5a3c');
        p.mouth(mouth, 0, mouth === 'open' ? -8 : -7, mouth === 'open' ? 8 : 6);
        p.s('M-36 -30Q-36 -62 0 -62Q36 -62 36 -30Q0 -44 -36 -30Z', steelD);
      });
      const lift = whistle ? key(k, [0.6, 0], [0.7, 1], [0.94, 1], [1, 0]) : during((t + seed) % 9, 6.5, 7, 8, 8.4) * (sk ? 0 : 0.8);
      p.noodle(26 + swell * 8, -68, 42 + swell * 12, -40 - lift * 54, -10 - lift * 8, steel, 9); p.e(43 + swell * 12, -38 - lift * 58, 6.5, 6.5, '#fffdf4', 3);
      if (lift > 0.5) p.l('M44 -98v-11', 6, '#fffdf4'), p.l('M41 -99v-9q3 -5 6 0v9', 2.6);
    });
  },
};

export function sword(p: Pen, len = 96, w = 8) {
  p.s(`M${-w} 0V${-len}L0 ${-len - 14}L${w} ${-len}V0Z`, '#e9f1f7'); p.l(`M0 -6V${-len + 4}`, 2, '#a9bccd');
  p.s('M-3.5 0H3.5V20H-3.5Z', '#8a5a3c'); p.s('M-19 -4H19V4H-19Z', '#f5bf4f'); p.e(0, 23, 5, 5, '#f5bf4f', 3);
}

const fokus: Figure = {
  h: 138, wide: 96,
  draw(p, d) {
    const { t, act, k, seed } = d, sk = act === 'skill';
    const yawn = sk || d.calm ? 0 : during((t + seed) % 11, 7, 7.7, 8.6, 9.2);
    const spin = sk ? key(k, [0.3, 0], [0.34, 0.1], [0.56, 1]) * TAU * 2 : 0;
    const arm = sk ? key(k, [0, 0.22], [0.2, 0.5], [0.3, -0.5], [0.34, -0.9], [0.56, -1.4], [0.62, 1.45], [0.84, 1.45], [0.94, -0.1], [1, 0.22]) : 0.22 + S(t * 1.4 + seed) * 0.03;
    const eyes: Eyes = sk ? (k < 0.3 ? 'cross' : k < 0.58 ? 'wide' : k < 0.86 ? 'dizzy' : 'sleepy') : yawn > 0.3 ? 'shut' : blink(t, seed) ? 'shut' : 'sleepy';
    const mouth: Mouth = sk ? (k < 0.3 ? 'flat' : k < 0.58 ? 'open' : k < 0.86 ? 'wavy' : 'flat') : yawn > 0.3 ? 'open' : 'flat';
    const flip = sk && spin > 0.1 && spin < TAU * 2 - 0.1 ? Math.cos(spin) : 1;
    body(p, d, sk ? key(k, [0, 0], [0.2, -0.14], [0.32, 0.12], [0.6, -0.14], [0.68, 0]) : yawn * 0.05, sk ? key(k, [0, 0], [0.2, -0.18], [0.34, 0.1], [0.6, 0.12], [0.86, S(t * 5) * 0.07], [1, 0]) : S(t * 0.9 + seed) * 0.02, sk ? key(k, [0.2, 0], [0.4, 20], [0.58, 0]) : 0, () => {
      const c = p.c; c.save(); c.scale(Math.abs(flip) < 0.18 ? 0.18 : flip, 1);
      // his shield, on his back
      p.at(38, -52, 0.22, 1, 1, () => { p.s('M-22 -28Q0 -36 22 -28V4Q20 24 0 34Q-20 24 -22 4Z', '#6f9ee0'); p.s('M0 -14l4 9l10 1l-7 7l2 10l-9 -5l-9 5l2 -10l-7 -7l10 -1Z', '#f5bf4f', 2.4); });
      p.s('M-34 0V-22Q-20 -30 -6 -22V0Z', steelD); p.s('M34 0V-22Q20 -30 6 -22V0Z', steelD); p.s('M-40 0Q-40 -10 -24 -10H-5V0Z', steel); p.s('M40 0Q40 -10 24 -10H5V0Z', steel);
      p.s('M-38 -74Q0 -92 38 -74L33 -28Q0 -14 -33 -28Z', steel); p.l('M0 -82V-24', 2.4, steelD); p.s('M-34 -38Q0 -26 34 -38L33 -28Q0 -14 -33 -28Z', '#8a5a3c'); p.s('M-7 -35H7V-22H-7Z', '#f5bf4f', 2.6);
      // the head: ears first, and one of them hears something
      p.at(0, -82 - yawn * 3, S(t * 0.8 + seed) * 0.05 - yawn * 0.14, 1, 1, () => {
        const tw = d.calm ? 0 : during((t * 1.1 + seed) % 4.3, 3.8, 3.9, 3.95, 4.1) * 0.3;
        for (const s of [-1, 1]) p.at(s * 17, -26, s * (0.12 + (s > 0 ? tw : 0)) + (sk && k > 0.3 && k < 0.6 ? s * 0.5 : 0), s, 1, () => { p.s('M-13 6Q-6 -34 8 -46Q20 -22 15 6Z', '#fdfaff'); p.s('M-5 2Q0 -22 7 -32Q13 -16 9 2Z', '#f3bccf', 0); });
        p.s('M0 -34Q22 -34 32 -16L48 2L36 3L40 13L25 14Q14 24 0 24Q-14 24 -25 14L-40 13L-36 3L-48 2L-32 -16Q-22 -34 0 -34Z', '#fdfaff');
        p.eyes(eyes, 0, -6, 15, 3.8, sk ? 0 : S(t * 0.5 + seed) * 2, 0, t);
        p.e(0, 6, 5.2, 4, INK); p.mouth(mouth, 0, mouth === 'open' ? 15 : 14, mouth === 'open' ? 7 : 5, sk ? 1 : yawn);
        p.l('M-20 9L-40 13M-20 12L-37 20M20 9L40 13M20 12L37 20', 1.8);
      });
      p.s('M-31 -74Q0 -56 31 -74L35 -62Q0 -44 -35 -62Z', steel);
      p.e(-38, -66, 14, 12, steel, 3); p.e(38, -66, 14, 12, steel, 3);
      // both hands on it: one is his, one used to be a toaster
      const hx = Math.sin(arm) * 34 - 34, hy = -Math.cos(arm) * 6 - 26;
      p.at(hx, hy, arm - 0.38, 1, 1, () => p.at(0, 0, 0, 1.12, 1.12, () => sword(p)));
      p.noodle(40, -60, hx + 6, hy + 11, 16, '#f7f1ea', 9); c.save(); c.setLineDash([5, 9]); c.lineCap = 'butt'; p.noodle(40, -60, hx + 6, hy + 11, 16, '#e2574c', 5, 'rgba(0,0,0,0)'); c.restore();
      p.noodle(-40, -60, hx - 2, hy + 4, -8, '#3d3249', 9); p.e(hx, hy + 4, 7, 7, '#3d3249', 3); p.e(hx + 3, hy + 15, 6.5, 6.5, '#6b7a94', 3);
      c.restore();
    });
  },
};

const dent: Figure = {
  h: 142, wide: 78,
  draw(p, d) {
    const { t, act, k, seed } = d, sk = act === 'skill', sit = act === 'sit' ? 1 : sk ? key(k, [0.5, 0], [0.6, 1], [1, 1]) : 0;
    const peek = sk || sit ? 0 : during((t + seed) % 7, 4.4, 4.8, 6, 6.4);
    const hop = sk ? key(k, [0.08, 0], [0.13, 14], [0.18, 0], [0.24, 0], [0.4, 70], [0.52, 0]) : 0;
    body(p, d, sk ? key(k, [0, 0], [0.2, 0], [0.25, -0.16], [0.36, 0.12], [0.54, -0.18], [0.64, 0.04], [0.7, 0]) : 0, sk ? key(k, [0.24, 0], [0.36, 0.2], [0.5, 0]) : S(t * 1.2 + seed) * 0.03 + peek * 0.12, hop, () => {
      const dy = sit * 20;
      if (sit > 0.5) { p.s('M-20 0L-18 -30H18L20 0', 'rgba(0,0,0,0)'); p.s('M-24 -36H24V-28H-24Z', '#e9a24b'); p.s('M18 -30H25V-80H18Z', '#e9a24b'); }
      if (sit > 0.3) { p.noodle(-9, -40 + 6, -30, -4, -9, steel, 8); p.noodle(9, -34, -12, -3, -9, steel, 8); p.s('M-42 0Q-42 -9 -31 -9Q-23 -9 -23 0Z', steelD); p.s('M-24 0Q-24 -9 -13 -9Q-5 -9 -5 0Z', steelD); }
      else { const run = sk && k > 0.24 && k < 0.52 ? S(t * 30) * 9 : 0; p.noodle(-9, -44, -13 - run, -5, 3, steel, 8); p.noodle(9, -44, 13 + run, -5, -3, steel, 8); p.s(`M-26 0Q-26 -9 -14 -9Q-6 -9 -6 0Z`, steelD); p.s('M6 0Q6 -9 16 -9Q26 -9 26 0Z', steelD); }
      p.at(0, dy, 0, 1, 1, () => {
        p.s('M-17 -86H17L22 -44Q0 -36 -22 -44Z', '#5f8ed0'); p.s('M-9 -86H9V-48L0 -41L-9 -48Z', '#fffdf4'); p.l('M-5 -68l5 -5l5 5M-5 -59l5 -5l5 5', 2.6, '#5f8ed0');
        // the menu: he's brought his own
        const wave = sit ? 0 : S(t * 2.2 + seed) * 5;
        p.noodle(-17, -80, -34, -58 + wave, 8, steel, 8);
        if (!sit) p.at(-36, -58 + wave, -0.2 + wave * 0.02, 1, 1, () => { p.s('M-12 -20H12V12H-12Z', '#fff5dc'); p.l('M-7 -13h14M-7 -6h10M-7 1h13', 2, '#d58f8f'); });
        p.e(-34, -54 + wave, 6, 6, steel, 3);
        p.at(peek * 5, -86, S(t * 1.5 + seed) * 0.05 + peek * 0.1, 1, 1, () => {
          p.at(2, -50, S(t * 3.4 + seed) * 0.2, 1, 1, () => p.s('M-4 2Q-14 -22 6 -26Q4 -16 16 -14Q18 0 5 3Z', '#8fd0f0'));
          p.s('M-27 -46Q0 -56 27 -46L29 2Q0 12 -29 2Z', steel); p.s('M-29 -32H29V-17H-29Z', INK, 0);
          const wide = sk ? 1 : 0.8, lx = S(t * 0.9 + seed) * 2.4 + peek * 3; for (const s of [-1, 1]) { p.e(s * 13, -24.5, 6.5, blink(t, seed) ? 0.8 : 5.4 * wide, '#fffdf4'); if (!blink(t, seed)) p.e(s * 13 + lx, -24.5, 2.4, 2.8, INK); }
          p.s('M-3.5 -50H3.5V-12H-3.5Z', '#f5bf4f', 2.4); p.e(-17, -6, 2, 2, INK); p.e(-10, -5, 2, 2, INK); p.e(17, -6, 2, 2, INK); p.e(10, -5, 2, 2, INK);
          if (sit > 0.8) p.s('M-20 4Q0 12 20 4L10 30Q0 34 -10 30Z', '#fffdf4');
        });
        const clink = sit > 0.8 ? S(t * 9) * 4 : S(t * 2.2 + seed + 1) * 5;
        p.noodle(17, -80, 36, -68 - clink - peek * 14, -9, steel, 8);
        p.at(37, -72 - clink - peek * 14, 0.12, 1, 1, () => { p.l('M0 12V-12M-6 -26v9q6 9 12 0v-9M0 -26v12', 6); p.l('M0 12V-12M-6 -26v9q6 9 12 0v-9M0 -26v12', 2.4, '#e9f1f7'); });
        p.e(37, -66 - clink - peek * 14, 6, 6, steel, 3);
      });
    });
  },
};

const cloud: Figure = {
  h: 128, wide: 104,
  draw(p, d) {
    const { t, act, k, seed } = d, sk = act === 'skill', cry = sk ? during(k, 0.18, 0.28, 0.86, 0.96) : 0;
    const float = d.calm ? 0 : S(t * 1.5 + seed) * 5, sulk = sk ? key(k, [0, 0], [0.16, 1], [0.26, 0.2], [0.9, 0], [1, 0]) : 0;
    const col = mix('#d5d9f2', '#7f86b4', sk ? during(k, 0, 0.2, 0.86, 1) : 0.15);
    const lip = sk ? 0 : during((t + seed) % 6, 4, 4.4, 5.2, 5.6);
    p.at((cry ? S(t * 38) * 1.8 * cry : 0) + S(t * 0.6 + seed) * 3, -26 + float, S(t * 0.8 + seed) * 0.03, 1 + sulk * 0.12 + cry * 0.05, 1 + sulk * 0.12 - cry * 0.06, () => {
      const kick = cry ? S(t * 22) * 9 * cry : S(t * 1.9 + seed) * 2;
      p.noodle(-12, -14, -15 - kick * 0.4, 14, 3 + kick, col, 6); p.noodle(12, -14, 15 - kick * 0.4, 14, -3 + kick, col, 6); p.e(-18 - kick * 0.4, 15, 7, 4.5, '#fffdf4', 3); p.e(18 - kick * 0.4, 15, 7, 4.5, '#fffdf4', 3);
      p.noodle(-42, -40, cry ? -18 : -50, cry ? -38 + S(t * 16) * 3 : -18 + float * 0.6, cry ? -12 : 7, col, 7); p.noodle(42, -40, cry ? 18 : 50, cry ? -38 - S(t * 16) * 3 : -18 - float * 0.6, cry ? 12 : -7, col, 7);
      p.s('M-38 -12Q-58 -14 -54 -34Q-52 -50 -36 -50Q-34 -76 -8 -74Q6 -90 26 -76Q46 -74 44 -52Q60 -48 56 -30Q54 -12 36 -12Z', col);
      p.l('M-28 -50q3 -14 16 -15', 3, '#fffdf4');
      if (cry) { p.eyes(S(t * 6) > 0 ? 'shut' : 'wet', 0, -42, 17, 3.6, 0, 0, t); p.mouth('open', 0, -23, 11, 0.7 + S(t * 26) * 0.3); }
      else { p.eyes(sk ? 'wet' : lip > 0.3 ? 'wet' : blink(t, seed) ? 'shut' : 'dot', 0, -40, 15, 3.6, S(t * 0.6 + seed) * 2, 0, t); p.mouth(sk || lip > 0.3 ? 'wavy' : 'sad', 0, -26, 7); }
      p.e(-29, -31, 5, 3.4, '#f59ab0'); p.e(29, -31, 5, 3.4, '#f59ab0');
    });
  },
};

const bear: Figure = {
  h: 140, wide: 108,
  draw(p, d) {
    const { t, act, k, seed } = d, sk = act === 'skill', fur = '#c98f62', sick = act === 'sick' ? during(k, 0, 0.12, 0.8, 1) : 0, col = mix(fur, '#9bc46a', sick * 0.7);
    const scr = sk || sick ? 0 : during((t + seed) % 8, 5, 5.4, 7, 7.4), jig = sk ? S(t * 9) * 0.06 : 0;
    body(p, d, sk ? S(t * 9) * 0.03 : act === 'hit' ? key(k, [0, 0], [0.15, -0.16], [0.4, 0.05], [0.6, 0]) : sick * -0.05, jig + (sick ? S(t * 4) * 0.08 * sick : S(t * 0.8 + seed) * 0.02), sk ? Math.abs(S(t * 9)) * 6 : 0, () => {
      p.noodle(-20, -20, -23, -5, 0, col, 14); p.noodle(20, -20, 23, -5, 0, col, 14); p.e(-25, -4, 13, 6, col, 3); p.e(25, -4, 13, 6, col, 3);
      p.e(-20, -120, 8, 8, col, 3); p.e(20, -120, 8, 8, col, 3);
      p.s('M-26 -112Q0 -134 26 -112Q34 -84 44 -52Q50 -12 0 -12Q-50 -12 -44 -52Q-34 -84 -26 -112Z', col); p.e(0, -42, 26, 25, mix('#efd0a8', '#cfe39a', sick));
      const n = 5;
      if (sk) for (let i = 0; i < n; i++) { const a = t * 5 + (i * TAU) / n; p.at(Math.cos(a) * 48, -112 - Math.abs(S(a)) * 0 + S(a) * 40 - 14, a * 2, 1, 1, () => { p.l('M0 12V-6', 6); p.l('M0 12V-6', 2.4, '#e9f1f7'); p.e(0, -11, 5, 7, '#e9f1f7', 2.6); }); }
      p.eyes(sick > 0.3 ? 'dizzy' : sk ? 'happy' : blink(t, seed) ? 'shut' : 'dot', 0, -98, 15, 3.4, S(t * 0.5 + seed) * 1.6, 0, t);
      p.e(0, -86, 12, 9, '#efd0a8', 3); p.e(0, -90, 4.4, 3.2, INK); p.mouth(sick > 0.3 ? 'wavy' : sk ? 'smile' : 'flat', 0, -82, 4);
      const up = sk ? 1 : 0;
      p.noodle(-37, -74, up ? -46 : -48, up ? -96 + S(t * 9) * 8 : -40 + S(t * 1.4 + seed) * 2, up ? -10 : 8, col, 11);
      const hx = scr ? 18 : up ? 46 : 48, hy = scr ? -46 + S(t * 18) * 5 : up ? -96 - S(t * 9) * 8 : -46;
      p.noodle(37, -74, hx, hy, scr ? -18 : up ? 10 : -8, col, 11);
      if (!up) for (const s of [-1, 0, 1]) p.at(-49 + s * 5, -44 + S(t * 1.4 + seed) * 2, s * 0.32, 1, 1, () => { p.l('M0 4V-14', 5.6); p.l('M0 4V-14', 2.2, '#e9f1f7'); p.e(0, -19, 4.4, 6, '#e9f1f7', 2.4); });
      p.e(up ? -46 : -48, up ? -98 + S(t * 9) * 8 : -39 + S(t * 1.4 + seed) * 2, 7.5, 7.5, col, 3); p.e(hx, hy, 7.5, 7.5, col, 3);
    });
  },
};

const radishes: Figure = {
  h: 96, wide: 116,
  draw(p, d) {
    const { t, act, k, seed } = d, sk = act === 'skill', sick = act === 'sick' ? during(k, 0, 0.12, 0.8, 1) : 0;
    const X = [-36, 0, 36];
    const hopOf = (i: number) => (sk ? Math.max(0, S(t * 10 - i * 0.9)) * 26 : Math.max(0, S(t * 2.1 + seed - i * 0.7)) * (d.calm ? 0 : 3));
    // forty of them share one spear
    const y = (i: number) => -hopOf(i);
    p.c.beginPath(); p.c.moveTo(-60, y(0) - 34); p.c.quadraticCurveTo(0, y(1) * 2 - 34 - (y(0) + y(2)) / 2, 62, y(2) - 34);
    p.c.strokeStyle = INK; p.c.lineWidth = 9; p.c.stroke(); p.c.strokeStyle = '#b9834f'; p.c.lineWidth = 4; p.c.stroke();
    p.at(62, y(2) - 34, 0.05, 1, 1, () => p.s('M0 -8L22 0L0 8L5 0Z', '#e9f1f7'));
    X.forEach((x, i) => p.at(x, y(i), S(t * 1.6 + i + seed) * 0.05 + (sick ? S(t * 5 + i) * 0.1 : 0), 1, 1 + (sk ? S(t * 10 - i * 0.9) * 0.06 : 0), () => {
      p.noodle(-6, -14, -8, -3, 0, '#fff1ee', 4); p.noodle(6, -14, 8, -3, 0, '#fff1ee', 4); p.e(-10, -2, 6, 3.6, '#7a4a3c', 2.6); p.e(10, -2, 6, 3.6, '#7a4a3c', 2.6);
      for (const s of [-1, 0, 1]) p.at(0, -52, s * 0.55 + S(t * 3 + i * 2 + seed) * 0.12, 1, 1, () => p.s('M0 4Q-10 -14 0 -30Q10 -14 0 4Z', '#79c267', 2.6));
      p.s('M0 -8Q-20 -14 -19 -34Q-17 -54 0 -54Q17 -54 19 -34Q20 -14 0 -8Z', mix(['#f0567a', '#e8486c', '#f56b8a'][i], '#a9cf6d', sick * 0.6)); p.s('M0 -8Q-13 -12 -16 -22Q0 -28 16 -22Q13 -12 0 -8Z', '#fff1ee', 0);
      const scared = d.calm ? 0 : during((t + seed + i * 0.12) % 6.5, 5, 5.1, 5.8, 6);
      p.eyes(sick > 0.3 ? 'dizzy' : sk ? 'cross' : scared ? 'wide' : blink(t + i * 0.4, seed) ? 'shut' : 'dot', 0, -38, 7, 2.6, 0, 0, t);
      p.mouth(sick > 0.3 ? 'wavy' : sk ? 'open' : scared ? 'oh' : 'flat', 0, sk ? -26 : -28, sk ? 5 : 4);
    }));
  },
};

export const CAST: Record<string, Figure> = { ...FOOT, neighbour, pfft, fokus, dent, cloud, bear, radishes, ...MUD, ...TOWER, ...COURT, ...FAVOUR, ...FAMILY, tortoise, ...LATE };
export { clamp };
