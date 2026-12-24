// Everything in the card game is drawn live, by hand, on one canvas: thin ink,
// flat colour, soft arms without elbows. This is the pen.
export const INK = '#2f2140';
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const back = (t: number) => { const x = clamp(t) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
/** value on a timeline of [time, value] stops */
export function key(k: number, ...st: [number, number][]): number {
  if (k <= st[0][0]) return st[0][1];
  for (let i = 1; i < st.length; i++) if (k <= st[i][0]) return lerp(st[i - 1][1], st[i][1], ease((k - st[i - 1][0]) / (st[i][0] - st[i - 1][0] || 1)));
  return st[st.length - 1][1];
}
/** 0 to 1 and back between a and d, held from b to c */
export const during = (k: number, a: number, b: number, c: number, d: number) => (k < a || k > d ? 0 : k < b ? ease((k - a) / (b - a)) : k <= c ? 1 : 1 - ease((k - c) / (d - c)));

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixed = new Map<string, string>();
export function mix(a: string, b: string, t: number): string {
  const q = Math.round(t * 20) / 20, id = a + b + q;
  let v = mixed.get(id);
  if (!v) mixed.set(id, (v = '#' + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * q).toString(16).padStart(2, '0')).join('')));
  return v;
}

const paths = new Map<string, Path2D>();
const P2 = (d: string) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };

export type Eyes = 'dot' | 'shut' | 'happy' | 'wide' | 'sleepy' | 'cross' | 'dizzy' | 'wet';
export type Mouth = 'flat' | 'smile' | 'sad' | 'oh' | 'open' | 'wavy' | 'grit' | 'puff' | 'none' | 'side';

export class Pen {
  w = 3;
  constructor(public c: CanvasRenderingContext2D) {}
  /** a shape with an ink line */
  s(d: string, fill: string, w = this.w, ink = INK) { const p = P2(d), c = this.c; c.fillStyle = fill; c.fill(p); if (w) { c.strokeStyle = ink; c.lineWidth = w; c.stroke(p); } }
  /** a line */
  l(d: string, w = this.w, col = INK) { const c = this.c; c.strokeStyle = col; c.lineWidth = w; c.stroke(P2(d)); }
  e(x: number, y: number, rx: number, ry = rx, fill = INK, w = 0, ink = INK) { const c = this.c; c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, TAU); c.fillStyle = fill; c.fill(); if (w) { c.strokeStyle = ink; c.lineWidth = w; c.stroke(); } }
  at(x: number, y: number, r: number, sx: number, sy: number, fn: () => void) { const c = this.c; c.save(); c.translate(x, y); if (r) c.rotate(r); if (sx !== 1 || sy !== 1) c.scale(sx, sy); fn(); c.restore(); }
  /** neon: the same line three times, wide and faint to thin and white. Call it on something dark. */
  neon(path: () => void, col: string, w = 3, a = 1) {
    const c = this.c; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; const g = c.globalAlpha * a;
    for (const [k, q] of [[6, 0.1], [3.4, 0.2], [1.8, 0.5]] as const) { c.globalAlpha = g * q; c.lineWidth = w * k; c.beginPath(); path(); c.stroke(); }
    c.globalAlpha = g; c.lineWidth = w * 0.7; c.strokeStyle = '#ffffff'; c.beginPath(); path(); c.stroke(); c.restore();
  }
  /** a soft light */
  light(x: number, y: number, r: number, col: string, a = 1) { const c = this.c, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
  /** an arm or a leg: a soft tube from a to b that sags to one side */
  noodle(x0: number, y0: number, x1: number, y1: number, bend: number, fill: string, w = 9, ink = INK) {
    const c = this.c, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / d) * bend, cy = my + (dx / d) * bend;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1);
    c.strokeStyle = ink; c.lineWidth = w + this.w * 2; c.stroke(); c.strokeStyle = fill; c.lineWidth = w; c.stroke();
  }
  eyes(kind: Eyes, x: number, y: number, gap: number, r = 3.4, lookX = 0, lookY = 0, t = 0) {
    const c = this.c;
    for (const k of [-1, 1]) {
      const ex = x + k * gap, ey = y;
      if (kind === 'dot') this.e(ex + lookX, ey + lookY, r, r * 1.15);
      else if (kind === 'shut') this.l2(ex - r * 1.5, ey, ex, ey + r * 1.3, ex + r * 1.5, ey);
      else if (kind === 'happy') this.l2(ex - r * 1.5, ey + r * 0.6, ex, ey - r * 2, ex + r * 1.5, ey + r * 0.6);
      else if (kind === 'sleepy') { this.e(ex + lookX, ey + r * 0.4, r, r * 0.8); c.beginPath(); c.moveTo(ex - r * 1.7, ey - r * 0.2); c.lineTo(ex + r * 1.7, ey - r * 0.2); c.strokeStyle = INK; c.lineWidth = this.w; c.stroke(); }
      else if (kind === 'cross') { this.e(ex + lookX, ey + 1, r, r); c.beginPath(); c.moveTo(ex - k * r * 1.9, ey - r * 0.6); c.lineTo(ex + k * r * 1.6, ey - r * 2.3); c.strokeStyle = INK; c.lineWidth = this.w * 1.15; c.stroke(); }
      else if (kind === 'dizzy') { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * 0.75 + t * 9 * k, q = (i / 16) * r * 2.3; c.lineTo(ex + Math.cos(a) * q, ey + Math.sin(a) * q); } c.strokeStyle = INK; c.lineWidth = this.w * 0.75; c.stroke(); }
      else { this.e(ex, ey, r * 2.5, r * 2.6, '#fffdf4', this.w); this.e(ex + lookX * 1.5, ey + lookY * 1.5, r * (kind === 'wet' ? 1.6 : 0.95), r * (kind === 'wet' ? 1.8 : 1.05)); if (kind === 'wet') { this.e(ex + 1.5, ey - 2.4, r * 0.55, r * 0.55, '#fff'); this.e(ex - 1.8, ey + 2.2, r * 0.32, r * 0.32, '#fff'); this.e(ex, ey + r * 2.2, r * 1.9, r * 0.7, '#8fd8ff'); } }
    }
  }
  private l2(a: number, b: number, cx: number, cy: number, d: number, e: number) { const c = this.c; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(cx, cy, d, e); c.strokeStyle = INK; c.lineWidth = this.w; c.stroke(); }
  mouth(kind: Mouth, x: number, y: number, w = 8, open = 1) {
    const c = this.c; c.strokeStyle = INK; c.lineWidth = this.w;
    if (kind === 'none') return;
    if (kind === 'flat') { c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.stroke(); }
    else if (kind === 'side') { c.beginPath(); c.moveTo(x - w * 0.4, y + 1); c.quadraticCurveTo(x + w * 0.8, y + 2, x + w, y - 3); c.stroke(); }
    else if (kind === 'smile') this.l2(x - w, y - 1, x, y + w * 0.9, x + w, y - 1);
    else if (kind === 'sad') this.l2(x - w, y + 3, x, y - w * 0.8, x + w, y + 3);
    else if (kind === 'wavy') { c.beginPath(); c.moveTo(x - w, y); for (let i = 1; i <= 8; i++) c.lineTo(x - w + (i / 8) * w * 2, y + (i % 2 ? -2.4 : 2.4)); c.stroke(); }
    else if (kind === 'puff') { this.e(x, y, 2.6, 2.6, INK); }
    else if (kind === 'oh') this.e(x, y, w * 0.55, w * 0.75 * open, '#7c2440', this.w);
    else if (kind === 'grit') { c.beginPath(); c.roundRect(x - w, y - w * 0.45, w * 2, w * 0.9, w * 0.4); c.fillStyle = '#fffdf4'; c.fill(); c.stroke(); c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(x - w + i * w * 0.5, y - w * 0.45); c.lineTo(x - w + i * w * 0.5, y + w * 0.45); } c.lineWidth = this.w * 0.6; c.stroke(); }
    else { // a great big open one, with a tongue and two teeth
      const h = w * 1.5 * open; c.beginPath(); c.moveTo(x - w, y - h * 0.3); c.quadraticCurveTo(x, y - h * 0.48, x + w, y - h * 0.3); c.bezierCurveTo(x + w * 1.1, y + h, x - w * 1.1, y + h, x - w, y - h * 0.3); c.closePath();
      c.fillStyle = '#7c2440'; c.fill(); c.save(); c.clip(); this.e(x + 1, y + h * 0.62, w * 0.75, h * 0.34, '#ff8d9d'); c.fillStyle = '#fffdf4'; c.fillRect(x - w * 0.42, y - h * 0.5, w * 0.84, h * 0.3); c.restore(); c.stroke();
    }
  }
}
