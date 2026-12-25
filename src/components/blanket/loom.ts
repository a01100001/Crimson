// Drawing the back of the blanket: the net, the stitches so far, and a line
// around a day.
import type { Blanket, Yarn } from '@/lib/blanket';
import { dayOf, dye, girth, open, path, share, type PictureFile } from '@/lib/stitch';

const CLOTH = '#221628';
/** stitches of cream around it */
export const EDGE = 3;

export function loom(picture: PictureFile, b: Pick<Blanket, 'rows' | 'days'>, width: number) {
  const { w, h } = picture, all = w * h, pic = open(picture), way = path(w, h);
  const u = width / (w + 2 * EDGE), high = Math.round(u * (h + 2 * EDGE));
  const r = Math.min(3, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
  const at = (k: number): [number, number] => [((way[k] % w) + EDGE + 0.5) * u, (Math.floor(way[k] / w) + EDGE + 0.5) * u];
  // a stitch of each colour is drawn once and then stamped: there are thousands of them
  const stamps = new Map<string, HTMLCanvasElement>(), size = Math.ceil(u * r) + 2;
  const stamp = (yarn: Yarn, tone: number): HTMLCanvasElement => {
    const key = yarn + tone;
    let c = stamps.get(key);
    if (c) return c;
    stamps.set(key, (c = document.createElement('canvas')));
    c.width = c.height = size;
    const g = c.getContext('2d'), s = girth(tone) * u * r;
    if (!g) return c;
    const ball = (x: number, y: number, rad: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
    ball(size / 2, size / 2, s, dye(yarn, tone));
    // it's wool: a bit of light on the upper side of each one
    if (u * r >= 7) ball(size / 2 - s * 0.18, size / 2 - s * 0.22, s * 0.52, dye(yarn, Math.min(15, tone + 2)));
    return c;
  };
  /** stitches from..to */
  const dots = (g: CanvasRenderingContext2D, from: number, to: number) => {
    const side = size / r;
    for (let k = from; k < to; k++) {
      const row = b.rows[dayOf(all, b.days, k)];
      if (!row) return;
      const [x, y] = at(k);
      g.drawImage(stamp(row.yarn, pic.tones[way[k]]), x - side / 2, y - side / 2, side, side);
    }
  };
  const start = (c: HTMLCanvasElement) => {
    const g = c.getContext('2d');
    if (!g) return;
    c.width = Math.round(width * r);
    c.height = Math.round(high * r);
    g.setTransform(r, 0, 0, r, 0, 0);
    g.fillStyle = CLOTH;
    g.fillRect(0, 0, width, high);
    // the edge is there from the first day, and so is the net he works on
    for (let y = 0; y < h + 2 * EDGE; y++) for (let x = 0; x < w + 2 * EDGE; x++) {
      const edge = x < EDGE || y < EDGE || x >= w + EDGE || y >= h + EDGE;
      g.fillStyle = edge ? dye('cream', (x + y) % 2 ? 13 : 11) : 'rgba(241,228,203,.13)';
      g.beginPath();
      g.arc((x + 0.5) * u, (y + 0.5) * u, u * (edge ? 0.46 : 0.11), 0, 7);
      g.fill();
    }
    return g;
  };
  /** a line around one day */
  const mark = (g: CanvasRenderingContext2D, day: number, color: string, dash: number[] = []) => {
    const [from, to] = share(all, b.days, day), mine = new Set<number>();
    for (let k = from; k < to; k++) mine.add(way[k]);
    g.save();
    g.strokeStyle = color;
    g.lineWidth = Math.max(1.6, u * 0.45);
    g.lineCap = 'round';
    g.setLineDash(dash);
    g.beginPath();
    for (const p of mine) {
      const x = ((p % w) + EDGE) * u, y = (Math.floor(p / w) + EDGE) * u, col = p % w;
      if (!mine.has(p - w)) { g.moveTo(x, y); g.lineTo(x + u, y); }
      if (!mine.has(p + w)) { g.moveTo(x, y + u); g.lineTo(x + u, y + u); }
      if (col === 0 || !mine.has(p - 1)) { g.moveTo(x, y); g.lineTo(x, y + u); }
      if (col === w - 1 || !mine.has(p + 1)) { g.moveTo(x + u, y); g.lineTo(x + u, y + u); }
    }
    g.stroke();
    g.restore();
  };
  /** the day at a point, in pixels from the top left */
  const dayAt = (px: number, py: number): number | undefined => {
    const x = Math.floor(px / u) - EDGE, y = Math.floor(py / u) - EDGE;
    return x < 0 || y < 0 || x >= w || y >= h ? undefined : dayOf(all, b.days, way.indexOf(y * w + x));
  };
  return { all, u, high, start, dots, mark, dayAt };
}
