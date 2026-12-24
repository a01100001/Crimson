// What everybody has in common: they breathe, blink, look about, and take
// everything personally. A figure only says what's different about itself.
import { clamp, during, INK, key, mix, TAU, type Eyes, type Mouth, type Pen } from './pen';

export type Act = 'idle' | 'arrive' | 'skill' | 'hit' | 'cheer' | 'leave' | 'sit' | 'sick' | 'wet' | 'glad';
export interface Doing { t: number; act: Act; k: number; seed: number; calm?: boolean; swag?: number }
export interface Figure { draw(p: Pen, d: Doing): void; h: number; wide: number }
export interface Mo {
  t: number; k: number; sk: boolean; calm: boolean; seed: number;
  /** how far into the performance: 0, up to 1, and back */
  s: number;
  /** a slow swing, -1 to 1, at a speed of your choice */
  w(speed: number, ph?: number): number;
  /** something that happens now and then: 0, and briefly 1 */
  tic(every: number, len?: number, ph?: number): number;
  /** where he's looking */
  lx: number;
  eyes(usual?: Eyes, skill?: Eyes): Eyes; mouth(usual?: Mouth, skill?: Mouth): Mouth;
  /** a colour, unless he's feeling sick */
  c(col: string): string;
}
export const steel = '#b9c4d6', steelD = '#8d9bb4', gold = '#f5bf4f', cream = '#fffdf4', skin = '#ffd9b8', wood = '#b9834f', leaf = '#79c267';
const S = Math.sin;
interface Opt { bob?: number; lean?: number; leap?: number; fly?: number; squash?: boolean }

export function fig(h: number, wide: number, fn: (p: Pen, m: Mo, d: Doing) => void, o: Opt = {}): Figure {
  return {
    h, wide,
    draw(p, d) {
      const { t, act, k, seed } = d, sk = act === 'skill', calm = !!d.calm;
      const sick = act === 'sick' ? during(k, 0, 0.12, 0.8, 1) : 0, wet = act === 'wet' ? during(k, 0, 0.1, 0.9, 1) : 0, hit = act === 'hit' ? during(k, 0, 0.12, 0.3, 0.8) : 0, glad = act === 'cheer' || act === 'glad' ? during(k, 0, 0.1, 0.9, 1) : 0;
      const w = (sp: number, ph = 0) => (calm ? 0 : S(t * sp + seed + ph));
      const tic = (every: number, len = 0.8, ph = 0) => { if (calm) return 0; const q = (t + seed * 1.7 + ph) % every; return q > every - len ? S(((q - every + len) / len) * Math.PI) : 0; };
      const shut = !calm && (t * 0.9 + seed * 1.7) % 3.7 < 0.13;
      const m: Mo = {
        t: calm ? 0 : t, k, sk, calm, seed, s: sk ? during(k, 0.12, 0.3, 0.72, 0.92) : 0, w, tic, lx: calm ? 0 : S(t * 0.6 + seed) * 1.8,
        eyes: (usual = 'dot', skill = 'wide') => (sick > 0.3 ? 'dizzy' : hit > 0.2 ? 'shut' : wet > 0.3 ? 'sleepy' : glad > 0.3 ? 'happy' : sk && k > 0.08 && k < 0.92 ? skill : shut && usual !== 'shut' && usual !== 'happy' ? 'shut' : usual),
        mouth: (usual = 'flat', skill = 'open') => (sick > 0.3 ? 'wavy' : hit > 0.2 ? 'oh' : wet > 0.3 ? 'sad' : glad > 0.3 ? 'open' : sk && k > 0.08 && k < 0.92 ? skill : usual),
        c: (col) => (sick ? mix(col, '#a4cc62', sick * 0.6) : col),
      };
      const sq = (o.squash === false ? 0 : sk ? key(k, [0, 0], [0.12, -0.15], [0.22, 0.12], [0.32, 0], [0.86, 0], [0.93, -0.08], [1, 0]) : 0) + (hit ? -hit * 0.14 : 0) + wet * -0.05 + (glad ? S(t * 14) * 0.07 * glad : 0);
      const leap = (sk && o.leap ? Math.max(0, S(clamp((k - 0.16) / 0.3) * Math.PI)) * o.leap : 0) + Math.abs(S(t * 7)) * 12 * glad, fly = o.fly ? o.fly + (calm ? 0 : S(t * 1.6 + seed) * 5) : 0, br = calm ? 0 : S(t * 2.6 + seed) * (o.bob ?? 0.018);
      p.at(hit * S(t * 60) * 3, -leap - fly, (sick ? S(t * 4) * 0.09 * sick : 0) + (o.lean === 0 ? 0 : w(0.9) * (o.lean ?? 0.02)), 1 - sq * 0.7 - br, 1 + sq + br, () => fn(p, m, d));
    },
  };
}

// ---- bits that many of them wear
export const boots = (p: Pen, x = 15, col = steelD, w = 12) => { for (const s of [-1, 1]) p.s(`M${s * x - w} 0Q${s * x - w} -10 ${s * x} -10Q${s * x + w} -10 ${s * x + w} 0Z`, col); };
export const legs = (p: Pen, x = 10, y = -34, col = steel, w = 8, foot = 14, bend = 3) => { p.noodle(-x, y, -foot, -5, bend, col, w); p.noodle(x, y, foot, -5, -bend, col, w); };
/** an arm with a hand on the end; gives back nothing, holds everything */
export const arm = (p: Pen, x: number, y: number, hx: number, hy: number, bend: number, col: string, hand = cream, w = 8, r = 6) => { p.noodle(x, y, hx, hy, bend, col, w); p.e(hx, hy, r, r, hand, p.w); };
export const blush = (p: Pen, y: number, gap: number, col = '#f59ab0', x = 0, r = 5) => { p.e(x - gap, y, r, r * 0.65, col); p.e(x + gap, y, r, r * 0.65, col); };
export function blade(p: Pen, len = 60, w = 5, hilt = gold) { p.s(`M${-w} 0V${-len}L0 ${-len - w * 1.7}L${w} ${-len}V0Z`, '#e9f1f7'); p.l(`M0 -5V${-len + 4}`, 1.8, '#a9bccd'); p.s('M-3 0H3V14H-3Z', '#8a5a3c'); p.s(`M${-w * 2.4} -3H${w * 2.4}V4H${-w * 2.4}Z`, hilt); }
export const crown = (p: Pen, w = 18, h = 16, col = '#f7c74f') => { p.s(`M${-w} 0L${-w - 2} ${-h}L${-w * 0.45} ${-h * 0.45}L0 ${-h * 1.2}L${w * 0.45} ${-h * 0.45}L${w + 2} ${-h}L${w} 0Z`, col); p.e(0, -h * 0.34, 2.6, 2.6, '#ef5d7b'); };
export const sparkles = (p: Pen, m: Mo, r: number, y: number, col = '#ffe58a', n = 5) => { if (!m.s) return; for (let i = 0; i < n; i++) { const a = m.t * 2.4 + (i * TAU) / n, z = m.s * (0.6 + 0.4 * S(m.t * 9 + i * 2)); p.at(Math.cos(a) * r, y + S(a) * r * 0.55, a, z, z, () => p.s('M0 -8Q1 -1 8 0Q1 1 0 8Q-1 1 -8 0Q-1 -1 0 -8Z', col, 1.8)); } };
export const eyeBangle = (p: Pen, x: number, y: number, iris: string, chain: string, glow = 0) => { if (glow) { p.c.globalAlpha = glow * 0.5; p.e(x, y, 16 + S(glow * 9) * 3, 16, '#ffe58a'); p.c.globalAlpha = 1; } p.e(x, y, 6.6, 5.6, chain, 2.2); p.e(x, y, 3.4, 3.4, iris); p.e(x, y, 1.5, 1.5, INK); };
export { clamp, during, INK, key, mix, TAU };
export type { Eyes, Mouth, Pen };
