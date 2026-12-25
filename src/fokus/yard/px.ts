// A very small paint box for pixel pictures. No canvas in here: everything is
// drawn into an array of colours, so it looks the same on every phone and can
// be tested without one.

/** '#rrggbb' to the byte order a canvas wants */
export const C = (h: string): number => {
  const n = parseInt(h.slice(1), 16);
  return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
/** k = 0 keeps a, k = 1 gives b */
export const blend = (a: number, b: number, k: number): number => {
  const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s;
  return (0xff000000 | f(0) | f(8) | f(16)) >>> 0;
};
/** darker (toward violet) below 1, lighter (toward cream) above it */
const INK = C('#2b1d3f');
const SUN = C('#fff3cf');
export const tone = (c: number, k: number) => (k < 1 ? blend(c, INK, 1 - k) : blend(c, SUN, k - 1));
export const rnd = (i: number, j = 0): number => {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** soft noise, 0..1, about `s` pixels per bump */
export function noise(x: number, y: number, s: number, seed = 0): number {
  const u = x / s, v = y / s, i = Math.floor(u), j = Math.floor(v);
  const a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
  const f = (k: number, l: number) => rnd(i + k + seed * 101, j + l + seed * 57);
  return (f(0, 0) * (1 - p) + f(1, 0) * p) * (1 - q) + (f(0, 1) * (1 - p) + f(1, 1) * p) * q;
}

export interface Blit { flip?: boolean; rot?: number; tint?: number; k?: number; alpha?: number; /** rows cut off at the bottom (standing in water, a hole) */ sink?: number }

export class Px {
  readonly d: Uint32Array;
  /** where its feet are */
  ox = 0;
  oy = 0;
  constructor(readonly w: number, readonly h: number) {
    this.d = new Uint32Array(w * h);
  }
  at(ox: number, oy: number): this { this.ox = ox; this.oy = oy; return this; }
  clear() { this.d.fill(0); }
  get(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[y * this.w + x]; }
  dot(x: number, y: number, c: number) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  /** only where something is painted already */
  over(x: number, y: number, c: number) { if (this.get(Math.round(x), Math.round(y))) this.dot(x, y, c); }
  box(x: number, y: number, w: number, h: number, c: number) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c); }
  oval(cx: number, cy: number, rx: number, ry: number, c: number, only = false) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) only ? this.over(x, y, c) : this.dot(x, y, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      if (t <= 1) this.dot(x, y, c);
      else this.oval(x, y, t / 2, t / 2, c);
    }
  }
  poly(p: [number, number][], c: number) {
    const ys = p.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs: number[] = [];
      for (let i = 0; i < p.length; i++) {
        const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.dot(x, y, c);
    }
  }
  /** a picture typed as text: every letter is a colour, a dot is nothing */
  text(rows: string[], key: Record<string, number>, x = 0, y = 0) {
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (key[r[i]] !== undefined) this.dot(x + i, y + j, key[r[i]]); });
  }
  /** a dark line round everything that is painted */
  outline(c: number | ((under: number) => number)) {
    const s = this.d.slice(), { w, h } = this;
    const g = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : s[y * w + x]);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (!s[y * w + x]) {
          const n = g(x, y - 1) || g(x - 1, y) || g(x + 1, y) || g(x, y + 1);
          if (n) this.d[y * w + x] = typeof c === 'number' ? c : c(n);
        }
    return this;
  }
  /** copy another picture so that its feet stand on x, y */
  blit(s: Px, x: number, y: number, o: Blit = {}) {
    x = Math.round(x); y = Math.round(y);
    const a = o.alpha ?? 1, k = o.k ?? 0;
    if (a <= 0) return;
    const put = (tx: number, ty: number, c: number) => {
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return;
      const i = ty * this.w + tx;
      if (k) c = blend(c, o.tint!, k);
      this.d[i] = a < 1 ? (this.d[i] ? blend(this.d[i], c, a) : c) : c;
    };
    if (!o.rot) {
      const bottom = s.h - (o.sink ?? 0);
      for (let j = 0; j < bottom; j++) {
        const ty = y - s.oy + j;
        if (ty < 0 || ty >= this.h) continue;
        for (let i = 0; i < s.w; i++) {
          const c = s.d[j * s.w + i];
          if (c) put(o.flip ? x + s.ox - i : x - s.ox + i, ty, c);
        }
      }
      return;
    }
    const cs = Math.cos(o.rot), sn = Math.sin(o.rot), r = Math.ceil(Math.hypot(Math.max(s.ox, s.w - s.ox), Math.max(s.oy, s.h - s.oy)));
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        let u = i * cs + j * sn;
        const v = -i * sn + j * cs;
        if (o.flip) u = -u;
        const c = s.get(Math.round(u + s.ox), Math.round(v + s.oy));
        if (c) put(x + i, y + j, c);
      }
  }
}
