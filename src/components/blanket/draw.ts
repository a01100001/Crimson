// The wool. Garter stitch drawn with a pen: every ridge is a row of little
// bumps that lean on the ones below. A strip of each colour is drawn once and
// then stamped, so a whole year costs no more than a few pictures.
import { YARNS, type Yarn } from '@/lib/blanket';
import type { Row } from '@/lib/blanket';

type G = CanvasRenderingContext2D;
export const mix = (a: string, b: string, k: number): string => {
  const p = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};
const wob = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x) - 0.5; };

/** One ridge, `n` stitches wide, each `u` pixels; every colour has a few that differ a little. */
function strip(yarn: Yarn, n: number, u: number, take: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.ceil(n * u);
  c.height = Math.ceil(u * 1.5); // the bumps hang over the ridge below
  const g = c.getContext('2d');
  if (!g) return c;
  const base = YARNS[yarn], dark = mix(base, '#1d0f24', 0.42), deep = mix(base, '#1d0f24', 0.6), light = mix(base, '#fffaf0', 0.3);
  g.fillStyle = deep;
  g.fillRect(0, 0, c.width, Math.ceil(u));
  g.lineCap = 'round';
  const bump = (x: number, y: number, up: number, i: number) => {
    const w = u * 0.52, h = u * 0.3 * up, jx = wob(i, take) * u * 0.08, jy = wob(i, take + 7) * u * 0.07;
    const line = (dy: number, width: number, color: string) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x - w + jx, y + h * 0.55 + jy + dy);
      g.quadraticCurveTo(x + jx, y - h + jy + dy, x + w + jx, y + h * 0.55 + jy + dy);
      g.stroke();
    };
    line(u * 0.07, u * 0.44, dark);
    line(0, u * 0.36, base);
    if (u > 5) line(-u * 0.08, u * 0.1, light);
  };
  // the row that went there, and on top of it the one that came back
  for (let i = -1; i <= n; i++) bump((i + 0.5) * u, u * 0.3, -1, i);
  for (let i = -1; i <= n + 1; i++) bump(i * u, u * 0.72, 1, i + 50);
  if (u > 8) {
    // a few hairs, because it's wool
    g.strokeStyle = light;
    g.globalAlpha = 0.35;
    g.lineWidth = Math.max(0.6, u * 0.035);
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 + wob(i, take + 3)) * u, y = u * (0.5 + wob(i, take + 4) * 0.7);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + u * 0.15, y - u * 0.18, x + u * (0.25 + wob(i, 9) * 0.3), y - u * 0.05);
      g.stroke();
    }
  }
  return c;
}

const TAKES = 3;
export class Cloth {
  private strips = new Map<string, HTMLCanvasElement>();
  constructor(readonly n: number, readonly u: number) {}
  get(yarn: Yarn, i: number): HTMLCanvasElement {
    const take = ((i * 7) % TAKES + TAKES) % TAKES, key = yarn + take;
    let s = this.strips.get(key);
    if (!s) this.strips.set(key, (s = strip(yarn, this.n, this.u, take)));
    return s;
  }
  /** One ridge with its upper edge at y. `part` 0..1 is how much of it is there, from the right, the way she'd knit it. */
  ridge(g: G, yarn: Yarn, i: number, x: number, y: number, w: number, h: number, part = 1) {
    if (part <= 0) return;
    const s = this.get(yarn, i);
    if (!s.width) return;
    const cut = Math.round(s.width * (1 - part));
    if (cut >= s.width) return;
    // the height of the picture is one and a half ridges, so that they overlap
    g.drawImage(s, cut, 0, s.width - cut, s.height, x + (cut / s.width) * w, y, w * (1 - cut / s.width), h * 1.5);
  }
}

/** a hand-made edge is never quite straight */
export const sway = (i: number, u: number) => Math.sin(i * 0.55) * u * 0.12 + Math.sin(i * 0.17 + 1) * u * 0.18;

/** The whole of it, in its real proportions: cast on at the bottom, today at the top. */
export function drawWhole(g: G, w: number, h: number, rows: Row[], days: number, opts: { grid: string; border: number; upTo?: number; cloth: Cloth; /** there's something behind it already */ over?: boolean }) {
  const total = days + 2 * opts.border, u = h / total;
  const n = Math.min(rows.length, opts.upTo ?? rows.length);
  if (!opts.over) {
    g.clearRect(0, 0, w, h);
    // the part that's still to come
    g.save();
    g.strokeStyle = opts.grid;
    g.setLineDash([5, 6]);
    g.lineWidth = 1.5;
    g.strokeRect(1.5, 1.5, w - 3, h - 3);
    g.restore();
  }
  const full = Math.floor(n);
  const line = (i: number, yarn: Yarn, part = 1) => opts.cloth.ridge(g, yarn, i, 0, h - (i + 1) * u, w, u, part);
  // from the top down, so that each one hangs over the one before it
  if (rows.length >= days && n >= days) for (let i = total - 1; i >= days + opts.border; i--) line(i, 'cream');
  if (n > full && rows[full]) line(full + opts.border, rows[full].yarn, n - full);
  for (let i = full - 1; i >= 0; i--) line(i + opts.border, rows[i].yarn);
  for (let i = opts.border - 1; i >= 0; i--) line(i, 'cream');
  // the sides, once it's finished
  if (rows.length >= days && n >= days) {
    const b = (opts.border / total) * h;
    g.fillStyle = YARNS.cream;
    for (const x of [0, w - b]) { g.fillStyle = YARNS.cream; g.fillRect(x, 0, b, h); g.fillStyle = mix(YARNS.cream, '#1d0f24', 0.22); for (let k = 0; k < opts.border; k++) g.fillRect(x + (k * b) / opts.border, 0, Math.max(0.5, b / opts.border / 3), h); }
  }
}

/** The needle the work hangs on, with a loop for every stitch. `at` is where the knitting is, from the right. */
export function drawNeedle(g: G, x: number, y: number, w: number, u: number, n: number, yarn: Yarn, next: Yarn, at: number, t: number) {
  const wood = g.createLinearGradient(0, y - u * 0.5, 0, y + u * 0.5);
  wood.addColorStop(0, '#f0d6a8');
  wood.addColorStop(0.45, '#d2a467');
  wood.addColorStop(1, '#8d5f35');
  const needle = (x0: number, y0: number, x1: number, y1: number) => {
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(20,8,26,.28)';
    g.lineWidth = u * 0.62;
    g.beginPath(); g.moveTo(x0, y0 + u * 0.35); g.lineTo(x1, y1 + u * 0.35); g.stroke();
    g.strokeStyle = wood;
    g.lineWidth = u * 0.56;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  const edge = x + w * (1 - at);
  // what hasn't been knitted yet hangs one ridge lower, by the necks of its stitches
  if (at > 0 && at < 1) for (let i = 0; i < n; i++) {
    const cx = x + (i + 0.5) * (w / n);
    if (cx > edge) continue;
    for (const [d, c] of [[0.5, mix(YARNS[yarn], '#1d0f24', 0.5)], [0.3, YARNS[yarn]]] as const) {
      g.strokeStyle = c;
      g.lineWidth = u * d;
      g.beginPath(); g.moveTo(cx - u * 0.22, y); g.lineTo(cx - u * 0.1, y + u * 1.45); g.moveTo(cx + u * 0.22, y); g.lineTo(cx + u * 0.1, y + u * 1.45); g.stroke();
    }
  }
  needle(x - u * 1.6, y, x + w + u * 0.9, y);
  g.fillStyle = '#b3403c';
  g.beginPath(); g.arc(x + w + u * 1.2, y, u * 0.62, 0, 7); g.fill();
  const loop = (cx: number, color: string) => {
    g.strokeStyle = mix(color, '#1d0f24', 0.45);
    g.lineWidth = u * 0.42;
    g.beginPath(); g.ellipse(cx, y + u * 0.14, u * 0.3, u * 0.62, 0, Math.PI * 0.95, Math.PI * 2.05); g.stroke();
    g.strokeStyle = color;
    g.lineWidth = u * 0.3;
    g.beginPath(); g.ellipse(cx, y + u * 0.12, u * 0.3, u * 0.6, 0, Math.PI * 0.95, Math.PI * 2.05); g.stroke();
  };
  for (let i = 0; i < n; i++) {
    const cx = x + (i + 0.5) * (w / n);
    loop(cx, YARNS[cx > edge ? next : yarn]);
  }
  // the other needle, busy where the new row is growing
  if (at > 0 && at < 1) {
    const d = Math.sin(t * 22) * u * 0.35;
    needle(edge - u * 0.2, y - u * 0.1 + d * 0.4, edge + u * 6.4, y - u * 4.2 + d);
    g.strokeStyle = YARNS[next];
    g.lineWidth = u * 0.3;
    g.beginPath(); g.moveTo(edge, y); g.bezierCurveTo(edge + u * 2, y - u * 3 + d, edge + u * 5, y + u * 1.5, x + w + u * 3, y - u * 3); g.stroke();
  }
}

/** A ball of it, for the shopping list and the key. */
export function drawBall(g: G, x: number, y: number, r: number, yarn: Yarn, turn = 0) {
  const base = YARNS[yarn];
  const shade = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  shade.addColorStop(0, mix(base, '#fffaf0', 0.28));
  shade.addColorStop(0.65, base);
  shade.addColorStop(1, mix(base, '#1d0f24', 0.35));
  g.save();
  g.fillStyle = shade;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.clip();
  g.strokeStyle = mix(base, '#1d0f24', 0.3);
  g.lineWidth = Math.max(0.7, r * 0.06);
  g.translate(x, y);
  g.rotate(turn);
  for (let k = 0; k < 3; k++) {
    g.rotate(1.15);
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.ellipse(i * r * 0.2 + (k - 1) * r * 0.25, 0, r * 0.28, r * 1.05, 0, k % 2 ? 1.6 : 4.8, k % 2 ? 4.6 : 7.7); g.stroke(); }
  }
  g.restore();
}
