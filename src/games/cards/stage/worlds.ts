// Three places to fight in. Each paints a sky and six terraces once, and a few
// things that never stop moving, on every frame.
import { clamp, during, INK, lerp, mix, TAU, type Pen } from './pen';

/** W and H are the whole map; the screen shows part of it. Cards stand between x0 and x0 + w. */
export interface Land { W: number; H: number; top: number; rows: { y0: number; y1: number }[]; mid: number; x0: number; w: number; VW: number; VH: number }
/** the three layers have the same colours in every world */
export const LAYER: Record<RowKind, [string, string]> = { mud: ['#c27a4e', '#7d4a30'], tower: ['#9b83ee', '#5a45a8'], court: ['#ffc63d', '#b97a10'] };
export type RowKind = 'court' | 'tower' | 'mud';
export const KIND: RowKind[] = ['court', 'tower', 'mud', 'mud', 'tower', 'court'];
export interface World {
  id: string; name: string;
  ui: { bg: string; panel: string; text: string; accent: string; line: string };
  /** notes of its little tune, and how it sounds */
  tune: { root: number; scale: number[]; tempo: number; voice: 'pluck' | 'bell' | 'reed' };
  sky(p: Pen, L: Land): void;
  live(p: Pen, L: Land, t: number): void;
  /** `pre` paints whatever lies behind a row, just before the row goes down */
  land(p: Pen, L: Land, pre: (row: number) => void): void;
  river: [string, string];
  front(p: Pen, L: Land, t: number, n: number): void;
}
const S = Math.sin, C = Math.cos;
const rnd = (i: number, s = 1) => { const x = S(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const grad = (p: Pen, L: Land, stops: string[], h = L.H) => { const g = p.c.createLinearGradient(0, 0, 0, h); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); p.c.fillStyle = g; p.c.fillRect(0, 0, L.W, L.H); };
/** a soft wavy top edge, filled down to y1 */
function band(p: Pen, W: number, y: number, y1: number, fill: string, wave = 5, ph = 0, line = 2.6, ink = INK) {
  const c = p.c; c.beginPath(); c.moveTo(-6, y1 + 16); c.lineTo(-6, y);
  for (let x = -6; x <= W + 6; x += 12) c.lineTo(x, y + S(x * 0.021 + ph) * wave + S(x * 0.052 + ph * 2) * wave * 0.4);
  c.lineTo(W + 6, y1 + 16); c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = ink; c.lineWidth = line; c.stroke(); }
}
const edge = (x: number, y: number, wave = 5, ph = 0) => y + S(x * 0.021 + ph) * wave + S(x * 0.052 + ph * 2) * wave * 0.4;
/** something repeated along a row */
const along = (W: number, step: number, fn: (x: number, i: number) => void, from = 0) => { for (let x = from, i = 0; x < W + step; x += step, i++) fn(x, i); };

/* ------------------------------------------------ 1. a picnic that got out of hand */
const picnic: World = {
  id: 'picnic', river: ['#e2445c', '#ff9aa8'], name: 'The Picnic at the End of the World',
  ui: { bg: '#ffd9cf', panel: '#fff6ea', text: '#4a2b52', accent: '#ef5d7b', line: '#e9b5b5' },
  tune: { root: 262, scale: [0, 2, 4, 7, 9, 12, 14, 16], tempo: 0.27, voice: 'pluck' },
  sky(p, L) {
    const { W, top } = L; grad(p, L, ['#8edbe0', '#c9efdc', '#ffe9c6', '#ffd0c4'], top * 1.5);
    p.e(W * 0.78, top * 0.42, 34, 34, '#fff3b8'); p.e(W * 0.78, top * 0.42, 24, 24, '#ffe58a');
    // cake cliffs, far away and a bit sad
    const cake = (x: number, w: number, h: number, a: string, b: string, c: string) => { const y = top + 16; p.s(`M${x} ${y}V${y - h}H${x + w}V${y}Z`, a, 0); p.s(`M${x} ${y - h * 0.62}H${x + w}V${y - h * 0.46}H${x}Z`, b, 0); let d = `M${x - 3} ${y - h - 4}H${x + w + 3}V${y - h + 6}`; for (let i = 0; i < 5; i++) { const q = x + w + 3 - ((w + 6) / 5) * i; d += `q${-(w + 6) / 10} ${8 + ((i * 7) % 3) * 5} ${-(w + 6) / 5} 0`; void q; } p.s(d + 'Z', c, 0); };
    cake(W * 0.02, 74, 66, '#f3c18f', '#fff3df', '#f9a8bd'); cake(W * 0.17, 60, 40, '#eab07f', '#fff3df', '#fbd0dc'); cake(W * 0.86, 90, 48, '#e7a97b', '#fff3df', '#b9e3cf');
    p.e(W * 0.37, top + 14, 46, 40, '#a4e2c4'); p.e(W * 0.355, top - 6, 7, 10, '#d5f5e4');
    // what used to be here: a traffic light, up to its waist in pudding
    p.at(W * 0.27, top + 10, -0.16, 0.9, 0.9, () => { p.s('M-3 0V-34H3V0Z', '#9aa3b5', 2); p.s('M-9 -70H9V-32H-9Z', '#5d6680', 2.4); p.e(0, -62, 4.6, 4.6, '#ef6a6a'); p.e(0, -51, 4.6, 4.6, '#6d7690'); p.e(0, -40, 4.6, 4.6, '#6d7690'); });
  },
  live(p, L, t) {
    const { W, top } = L;
    // a castle in a teapot. Somebody's home: it steams.
    p.at(W * 0.58, top + 14, S(t * 0.8) * 0.012, 1, 1 + S(t * 1.6) * 0.012, () => {
      p.s('M44 -46Q76 -52 78 -78Q82 -90 92 -86L84 -72Q82 -30 46 -22Z', '#f7f0e4', 2.6); p.s('M-42 -56Q-78 -66 -76 -34Q-72 -10 -40 -16L-42 -26Q-62 -24 -64 -38Q-64 -52 -42 -46Z', '#f7f0e4', 2.6);
      p.s('M-50 0Q-60 -62 0 -66Q60 -62 50 0Z', '#fffaf0', 2.6); p.s('M-52 -26Q0 -12 52 -26L51 -14Q0 0 -51 -14Z', '#f59ab0', 0); p.s('M-38 -60Q0 -86 38 -60Q0 -48 -38 -60Z', '#f59ab0', 2.6); p.e(0, -82, 7, 7, '#f5bf4f', 2.6);
      p.s('M-8 0V-20Q-8 -30 0 -30T8 -20V0Z', '#7a4a63', 2.2); for (const s of [-1, 1]) p.s(`M${s * 26 - 5} -30V-42Q${s * 26} -50 ${s * 26 + 5} -42V-30Z`, S(t * 0.4) > 0.3 ? '#ffe58a' : '#8ab8c9', 2.2);
      for (const s of [-1, 1]) { p.l(`M${s * 34} -58V-86`, 2.4); const f = S(t * 4 + s) * 4; p.s(`M${s * 34} -86Q${s * 34 + 10} ${-90 + f} ${s * 34 + 20} ${-82 + f}Q${s * 34 + 10} ${-78 + f} ${s * 34} -74Z`.replace(/(\d+\.\d)\d+/g, '$1'), '#6fc7c9', 2); }
    });
    for (let i = 0; i < 4; i++) { const k = (t * 0.22 + i / 4) % 1; p.c.globalAlpha = (1 - k) * 0.75; p.e(W * 0.58 + 88 + S(k * 5 + i) * 7 + k * 10, top - 74 - k * 54, 6 + k * 11, 5 + k * 9, '#fffdf6'); } p.c.globalAlpha = 1;
    // meringue clouds that would rather not be looked at
    for (let i = 0; i < 3; i++) { const x = ((t * (5 + i * 2) + i * 190) % (W + 160)) - 80, y = 24 + i * 22; p.at(x, y, 0, 0.55 + i * 0.12, 0.5 + i * 0.12, () => { p.s('M-44 12Q-60 8 -50 -6Q-46 -20 -28 -14Q-24 -36 0 -30Q12 -46 26 -26Q50 -28 46 -6Q58 8 40 12Z', '#fffdf6', 0); if (i === 1) { p.eyes((t * 0.7) % 5 < 0.15 ? 'shut' : 'dot', 0, -8, 9, 2.6, -2, 0, t); p.mouth('flat', 0, 1, 4); } }); }
  },
  land(p, L, pre) {
    const { W, rows } = L;
    rows.forEach(({ y0, y1 }, i) => { pre(i);
      const k = KIND[i], my = i > 2, y = y0 + 8;
      if (k === 'court') {
        // a tablecloth, with nobody sitting at it
        band(p, W, y, y1, my ? '#f7a3b5' : '#f3b4c6', 3, i); const c = p.c; c.save(); c.beginPath(); c.rect(0, y + 5, W, y1 - y); c.clip(); c.globalAlpha = 0.55; along(W, 36, (x, q) => { for (let r = 0; r < 5; r++) if ((q + r) % 2) { c.fillStyle = '#fff6ee'; c.fillRect(x, y + 6 + r * 20, 36, 20); } }); c.restore();
        along(W, 30, (x) => p.s(`M${x} ${y - 1}q15 13 30 0Z`, '#fffdf6', 2));
      } else if (k === 'tower') {
        // sponge, with biscuit battlements
        band(p, W, y, y1, my ? '#f2c78e' : '#edc79c', 2, i); along(W, 46, (x, q) => { p.s(`M${x + 6} ${y + 4}V${y - 9}Q${x + 6} ${y - 12} ${x + 9} ${y - 12}H${x + 28}Q${x + 31} ${y - 12} ${x + 31} ${y - 9}V${y + 4}Z`, '#e0a765', 2.2); p.e(x + 14, y - 5, 1.4); p.e(x + 23, y - 5, 1.4); if (q % 2) p.e(x + 20, y + 26, 3, 2, '#d9a566'); else p.e(x + 34, y + 40, 4, 2.4, '#d9a566'); });
        band(p, W, y + (y1 - y) * 0.62, y1, '#fff3df', 3, i * 2, 0); band(p, W, y + (y1 - y) * 0.74, y1, my ? '#ee92a6' : '#f0a5b9', 3, i * 2, 0);
      } else {
        // the Mud is pudding
        band(p, W, y, y1, my ? '#8f5a49' : '#a06a58', 6, i * 1.7); along(W, 88, (x, q) => { p.e(x + 30 + (q % 2) * 14, y + 30 + (q % 3) * 7, 26, 6, my ? '#7a4a3c' : '#8b594a'); p.e(x + 24 + (q % 2) * 14, y + 28 + (q % 3) * 7, 8, 1.8, '#c08d78'); });
        along(W, 60, (x, q) => { const e = edge(x + 14, y, 6, i * 1.7); if (q % 3 === 0) { p.l(`M${x + 14} ${e + 2}v-13`, 4.4); p.l(`M${x + 14} ${e + 2}v-13`, 1.8, '#fff6ee'); p.e(x + 14, e - 15, 5, 5, ['#7ed0c4', '#f7c74f', '#ef7f95'][q % 3 ? 1 : (q / 3) % 3 | 0], 2); } });
      }
    });
  },
  front(p, L, t, n) { // sprinkles, falling for no reason
    const col = ['#ef5d7b', '#f7c74f', '#6fc7c9', '#a4d46a', '#b69cf0'];
    for (let i = 0; i < n * 0.55; i++) { const v = 14 + rnd(i) * 16, y = ((t * v + rnd(i, 2) * L.H) % (L.H + 20)) - 10, x = rnd(i, 3) * L.W + S(t * 0.9 + i) * 14; p.at(x, y, t * (1 + rnd(i, 4)) + i, 1, 1, () => { p.c.fillStyle = col[i % 5]; p.c.beginPath(); p.c.roundRect(-5, -1.8, 10, 3.6, 1.8); p.c.fill(); }); }
  },
};

/* ------------------------------------------------ 2. the winter that never left */
const winter: World = {
  id: 'winter', river: ['#274a9c', '#bfe6ff'], name: 'The Winter That Never Left',
  ui: { bg: '#1d2b52', panel: '#e9f3fb', text: '#22305a', accent: '#5a6fe0', line: '#9fb6d8' },
  tune: { root: 220, scale: [0, 3, 5, 7, 10, 12, 15, 17], tempo: 0.42, voice: 'bell' },
  sky(p, L) {
    const { W, top } = L; grad(p, L, ['#131c40', '#2a3c78', '#5b74b5', '#a9c4e2'], top * 1.35);
    for (let i = 0; i < 46; i++) p.e(rnd(i, 5) * W, rnd(i, 6) * top * 0.8, 0.7 + rnd(i, 7) * 1.1, undefined, '#e9f3ff');
    // blocks of flats, leaning on each other. One light's still on.
    const flat = (x: number, w: number, h: number, r: number, c: string, lit: number) => p.at(x, top + 18, r, 1, 1, () => { p.s(`M${-w / 2} 0V${-h}H${w / 2}V0Z`, c, 0); p.s(`M${-w / 2 - 2} ${-h}Q0 ${-h - 9} ${w / 2 + 2} ${-h}V${-h + 4}H${-w / 2 - 2}Z`, '#e6f1fb', 0); for (let a = 0; a < 3; a++) for (let b = 0; b < h / 15 - 1; b++) { const id = a + b * 3; p.c.fillStyle = id === lit ? '#ffd873' : '#23315f'; p.c.fillRect(-w / 2 + 6 + a * ((w - 12) / 3), -h + 10 + b * 14, (w - 24) / 3, 7); } });
    flat(W * 0.09, 44, 96, -0.09, '#445a94', -1); flat(W * 0.21, 38, 66, 0.07, '#3b4f86', 4); flat(W * 0.93, 50, 82, 0.1, '#445a94', -1);
    p.e(W * 0.5, top + 30, W * 0.42, 34, '#7f9ccb');
  },
  live(p, L, t) {
    const { W, top } = L, c = p.c;
    // the northern lights
    c.save(); c.globalCompositeOperation = 'lighter'; for (let j = 0; j < 3; j++) { c.beginPath(); const y = top * (0.16 + j * 0.13); for (let x = 0; x <= W; x += 14) c.lineTo(x, y + S(x * 0.013 + t * 0.35 + j * 2) * 13 + S(x * 0.03 - t * 0.2) * 5); for (let x = W; x >= 0; x -= 14) c.lineTo(x, y + 22 + j * 5 + S(x * 0.013 + t * 0.35 + j * 2 + 0.5) * 15); c.closePath(); c.fillStyle = ['rgba(90,240,190,.20)', 'rgba(130,130,255,.18)', 'rgba(255,120,210,.12)'][j]; c.fill(); } c.restore();
    // a big wheel, still going round. Nobody's got off since the ice came.
    const R = 48, x = W * 0.72, y = top - 34; p.at(x, y, 0, 1, 1, () => { p.l('M0 0L-24 58M0 0L24 58', 5, '#8fa6d0'); });
    p.at(x, y, t * 0.12, 1, 1, () => { c.strokeStyle = '#c4d6ee'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 8; i++) { c.moveTo(0, 0); c.lineTo(C((i * TAU) / 8) * R, S((i * TAU) / 8) * R); } c.stroke(); });
    for (let i = 0; i < 8; i++) { const a = t * 0.12 + (i * TAU) / 8; p.at(x + C(a) * R, y + S(a) * R, S(t * 1.4 + i) * 0.16, 1, 1, () => { p.s('M-7 2H7L5 13H-5Z', ['#ef8a9d', '#f7cf6f', '#8fd0c4', '#b7a4ee'][i % 4], 1.8); p.l('M0 0V3', 1.6); if (i === 2) { p.e(-2, 0, 1.1); p.e(3, 0, 1.1); } }); }
    // a whale in the ice, thinking it over
    p.at(W * 0.41, top + 12, S(t * 0.5) * 0.015, 1, 1, () => { p.s('M-64 8Q-62 -34 -14 -38Q38 -38 52 -8Q60 -12 58 -26Q68 -22 70 -12Q80 -16 86 -10Q78 6 56 8Z', '#6d86bd', 2.4, '#2b3b6e'); p.s('M-62 4Q-40 -8 -4 -4Q30 0 44 8H-64Z', '#dbe8f5', 0); p.e(-38, -14, 2.8, (t * 0.6) % 6 < 0.2 ? 0.5 : 3.2, '#1d2b52'); p.l('M-56 -4q10 5 20 1', 2.2, '#2b3b6e'); });
    const b = (t * 0.25) % 1; if (b < 0.45) { c.globalAlpha = 1 - b * 2.2; for (const s of [-1, 0, 1]) p.e(W * 0.41 - 14 + s * b * 40, top - 34 - b * 70 + Math.abs(s) * b * 26, 3.4, 4.6, '#dff0ff'); c.globalAlpha = 1; }
  },
  land(p, L, pre) {
    const { W, rows } = L, ink = '#22305a';
    rows.forEach(({ y0, y1 }, i) => { pre(i);
      const k = KIND[i], my = i > 2, y = y0 + 8;
      const cap = (h: number, wave: number) => { band(p, W, y - 1, y + h, '#f6fbff', wave, i * 1.3, 2.6, ink); };
      if (k === 'court') { // a ballroom floor under the ice
        band(p, W, y, y1, my ? '#8fb4e0' : '#a2bfe2', 2, i, 2.6, ink); along(W, 52, (x, q) => { p.s(`M${x} ${y + 22}l26 -11l26 11l-26 11Z`, q % 2 ? '#b9d4f0' : '#7fa5d6', 0); p.s(`M${x - 26} ${y + 34}l26 -11l26 11l-26 11Z`, q % 2 ? '#7fa5d6' : '#a9c9ec', 0); }); cap(9, 2); along(W, 74, (x, q) => p.s(`M${x + 20} ${y + 7}h12l-6 ${16 + (q % 3) * 6}Z`, '#e4f3ff', 1.8, ink));
      } else if (k === 'tower') { // frozen battlements
        band(p, W, y, y1, my ? '#6f86c4' : '#8296ca', 1, i, 2.6, ink); along(W, 50, (x, q) => { p.s(`M${x + 5} ${y + 5}V${y - 11}H${x + 33}V${y + 5}Z`, my ? '#7c93d0' : '#8fa3d4', 2.2, ink); p.s(`M${x + 2} ${y - 9}Q${x + 19} ${y - 21} ${x + 36} ${y - 9}Q${x + 28} ${y - 4} ${x + 19} ${y - 7}T${x + 2} ${y - 9}Z`, '#f6fbff', 2, ink); if (q % 2) p.l(`M${x + 12} ${y + 24}h18M${x + 30} ${y + 38}h16`, 2, '#5a70ae'); });
      } else { // the Mud's frozen over
        band(p, W, y, y1, my ? '#4f73a6' : '#6485b2', 4, i * 1.7, 2.6, ink); along(W, 96, (x, q) => { p.e(x + 36, y + 34 + (q % 2) * 9, 32, 7, '#a9d4ee'); p.l(`M${x + 16} ${y + 33 + (q % 2) * 9}l16 3l8 -4l14 4`, 1.6, '#e9f7ff'); }); cap(7, 4);
        along(W, 128, (x, q) => { if (q % 2) { p.l(`M${x + 20} ${y + 2}V${y - 20}`, 3.4, ink); p.s(`M${x + 8} ${y - 30}h24v13h-24Z`, '#f7cf6f', 2, ink); p.l(`M${x + 13} ${y - 23}h13`, 2, ink); } });
      }
    });
  },
  front(p, L, t, n) { for (let i = 0; i < n; i++) { const v = 16 + rnd(i) * 30, z = 0.7 + rnd(i, 9) * 2; p.c.globalAlpha = 0.85; p.e(((rnd(i, 3) * L.W + S(t * 0.6 + i) * 18 - t * 9 * z) % L.W + L.W) % L.W, ((t * v + rnd(i, 2) * L.H) % (L.H + 10)) - 5, z, z, '#fff'); } p.c.globalAlpha = 1; },
};

/* ------------------------------------------------ 3. a forest that doesn't sleep */
const forest: World = {
  id: 'forest', river: ['#2f8f86', '#b6f0c4'], name: 'The Forest That Doesn’t Sleep',
  ui: { bg: '#2a1a3f', panel: '#fbe9cf', text: '#3d2347', accent: '#e8743b', line: '#c99b6c' },
  tune: { root: 196, scale: [0, 2, 3, 7, 9, 12, 14, 15], tempo: 0.34, voice: 'reed' },
  sky(p, L) {
    const { W, top } = L; grad(p, L, ['#1d1436', '#432457', '#a1445a', '#f0935a'], top * 1.3);
    for (let i = 0; i < 40; i++) p.e(rnd(i, 5) * W, rnd(i, 6) * top * 0.7, 0.7 + rnd(i, 7) * 1.2, undefined, '#ffe9c0');
    for (let i = 0; i < 9; i++) { const x = (i / 8) * W, h = 40 + rnd(i, 3) * 34; p.s(`M${x.toFixed(0)} ${top + 20}l-5 ${-h.toFixed(0)}l10 0l-5 ${h.toFixed(0)}Z`, '#5e2c55', 0); p.e(x, top + 16 - h, 24 + rnd(i, 4) * 12, 20 + rnd(i, 8) * 8, i % 2 ? '#7a3357' : '#8d3d55'); }
    // the road sign to somewhere that isn't there any more
    p.at(W * 0.3, top + 14, 0.13, 1, 1, () => { p.s('M-2.5 0V-42H2.5V0Z', '#8b6f7f', 2); p.s('M-24 -54H20L30 -44L20 -34H-24Z', '#6f9d8b', 2.4); p.l('M-16 -44h26', 3, '#e9f0dc'); });
  },
  live(p, L, t) {
    const { W, top } = L;
    // the moon's trying to get some sleep
    const by = p.c.createRadialGradient(W * 0.6, top * 0.45, 20, W * 0.6, top * 0.45, 96); by.addColorStop(0, 'rgba(255,233,170,.55)'); by.addColorStop(1, 'rgba(255,233,170,0)'); p.c.fillStyle = by; p.c.fillRect(0, 0, W, top * 1.4);
    const wake = during(t % 13, 8, 8.4, 9.8, 10.4);
    p.at(W * 0.6, top * 0.45, S(t * 0.4) * 0.05, 1, 1 + S(t * 1.1) * 0.02, () => { p.e(0, 0, 44, 44, '#ffeab0', 2.6); p.e(-24, -18, 7, 6, '#f2cf83'); p.e(24, 20, 9, 7, '#f2cf83'); p.e(20, -26, 4, 4, '#f2cf83'); p.eyes(wake > 0.5 ? 'sleepy' : 'shut', 0, -3, 14, 3.6, 3, 0, t); p.mouth(wake > 0.5 ? 'flat' : 'oh', 0, 14, wake > 0.5 ? 6 : 5, 0.8 + S(t * 1.1) * 0.35); if (wake < 0.5) for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; p.c.globalAlpha = Math.sin(k * Math.PI); p.at(34 + k * 34 + S(k * 7) * 5, -20 - k * 34, 0, 0.5 + k * 0.7, 0.5 + k * 0.7, () => p.l('M-5 -5H5L-5 5H5', 3, '#fff3cf')); } p.c.globalAlpha = 1; });
    // three trees, who all saw what you did
    const tree = (x: number, h: number, s: number) => { const sway = S(t * 0.7 + x) * 0.03, look = S(t * 0.33 + x) * 3, shut = (t * 0.8 + x * 0.1) % 6 < 0.2; p.at(x, top + 24, sway, s, 1, () => { p.s(`M-13 0Q-8 ${-h * 0.5} -15 ${-h}H15Q8 ${-h * 0.5} 15 0Z`, '#6b4258', 2.6); p.noodle(12, -h * 0.55, 36, -h * 0.86 + S(t * 1.1 + x) * 4, 8, '#6b4258', 5); p.s(`M-40 ${-h + 8}Q-58 ${-h - 12} -36 ${-h - 26}Q-34 ${-h - 52} -6 ${-h - 46}Q14 ${-h - 64} 30 ${-h - 42}Q56 ${-h - 40} 48 ${-h - 14}Q56 ${-h + 8} 30 ${-h + 8}Q10 ${-h + 18} -6 ${-h + 8}Q-24 ${-h + 18} -40 ${-h + 8}Z`, '#e8743b', 2.6); p.e(-16, -h - 24, 11, 8, '#f59a4a'); p.e(18, -h - 18, 8, 6, '#c9522f'); for (const q of [-1, 1]) { p.e(q * 5.4, -h * 0.62, 4.6, shut ? 0.8 : 5, '#fff6dc', 2); if (!shut) p.e(q * 5.4 + look * 0.5, -h * 0.62, 1.8, 2.2); } p.mouth('flat', 0, -h * 0.42, 4); }); };
    tree(W * 0.07, 62, 1); tree(W * 0.94, 54, -1);
  },
  land(p, L, pre) {
    const { W, rows } = L;
    rows.forEach(({ y0, y1 }, i) => { pre(i);
      const k = KIND[i], my = i > 2, y = y0 + 8;
      const shroom = (x: number, yy: number, s: number, c: string) => p.at(x, yy, 0, s, s, () => { p.e(0, -8, 26, 16, 'rgba(255,200,110,.16)'); p.s('M-4 0Q-3 -9 -5 -13H5Q3 -9 4 0Z', '#ffeccb', 2); p.s('M-14 -11Q-12 -27 0 -27T14 -11Q0 -7 -14 -11Z', c, 2.2); p.e(-5, -18, 2.4, 2, '#fff6dc'); p.e(4, -21, 2, 1.6, '#fff6dc'); });
      if (k === 'court') { // a carpet of leaves, and it's been brushed
        band(p, W, y, y1, my ? '#a13f4e' : '#8f3f58', 3, i); along(W, 22, (x, q) => p.at(x + 6, y + 18 + ((q * 13) % 26), q * 1.3, 1, 1, () => p.s('M-6 0Q0 -7 7 0Q0 6 -6 0Z', ['#e8743b', '#f0a94b', '#c9523f'][q % 3], 0))); along(W, 40, (x, q) => p.at(x + 12, edge(x + 12, y, 3, i) + 1, 0, 1, 1, () => { p.l('M0 0V-12', 2); p.e(0, -14, 3.2, 3.8, q % 2 ? '#ffd873' : '#ffb35c', 1.8); }));
      } else if (k === 'tower') { // roots and planks: a tower that grew
        band(p, W, y, y1, my ? '#6b4a72' : '#5c4270', 2, i); along(W, 48, (x, q) => { p.s(`M${x + 4} ${y + 5}V${y - 10}Q${x + 18} ${y - 17 + (q % 2) * 4} ${x + 32} ${y - 10}V${y + 5}Z`, my ? '#7d5a80' : '#6d4f80', 2.2); p.l(`M${x + 12} ${y - 4}q6 4 12 0`, 1.6, '#4a3158'); p.l(`M${x + 8} ${y + 24 + (q % 2) * 12}q12 -6 26 2`, 2, '#4a3158'); });
      } else { // a proper bog
        band(p, W, y, y1, my ? '#4b5a3c' : '#435243', 6, i * 1.7); along(W, 92, (x, q) => { p.e(x + 34, y + 33 + (q % 2) * 8, 30, 6.5, my ? '#36462f' : '#334035'); p.e(x + 26, y + 31 + (q % 2) * 8, 9, 1.8, '#8ea56a'); }); along(W, 74, (x, q) => { const e = edge(x + 12, y, 6, i * 1.7); if (q % 2) shroom(x + 12, e + 3, 0.8, ['#ef6a55', '#f0a94b'][(q >> 1) % 2]); else p.l(`M${x + 8} ${(e + 3).toFixed(0)}q-3 -10 -6 -13M${x + 11} ${(e + 3).toFixed(0)}q1 -12 1 -17M${x + 14} ${(e + 3).toFixed(0)}q3 -8 7 -11`, 2, '#7f9a5a'); });
      }
    });
  },
  front(p, L, t, n) {
    for (let i = 0; i < n * 0.35; i++) { const v = 12 + rnd(i) * 12, y = ((t * v + rnd(i, 2) * L.H) % (L.H + 20)) - 10; p.at(rnd(i, 3) * L.W + S(t * 0.8 + i * 2) * 26, y, S(t * 1.6 + i) * 1.2 + i, 1, 0.5 + Math.abs(S(t * 1.3 + i)) * 0.5, () => p.s('M-7 0Q0 -8 8 0Q0 7 -7 0Z', ['#e8743b', '#f0a94b', '#c9523f', '#8d3d55'][i % 4], 0)); }
    for (let i = 0; i < n * 0.4; i++) { const a = clamp(S(t * (0.7 + rnd(i) * 0.8) + i * 2.1)); if (a <= 0.02) continue; const x = rnd(i, 11) * L.W + S(t * 0.31 + i) * 30, y = lerp(L.top * 0.7, L.H, rnd(i, 12)) + C(t * 0.43 + i * 3) * 18; p.c.globalAlpha = a * 0.3; p.e(x, y, 6.5, 6.5, '#ffe27a'); p.c.globalAlpha = a; p.e(x, y, 1.8, 1.8, '#fff6c4'); } p.c.globalAlpha = 1;
  },
};

export const WORLDS: World[] = [picnic, winter, forest];
export { mix };
