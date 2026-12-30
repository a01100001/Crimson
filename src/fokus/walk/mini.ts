import { thing, type Season } from '../yard/farm';
import { Px } from '../yard/px';
import type { Land } from './place';

/** A place, seen from very high up: for the map. */
const made = new Map<string, Px>();
export function mini(l: Land, season: Season, k = 5): Px {
  const s = l.season ?? season, key = `${l.id}|${s}|${k}`, old = made.get(key);
  if (old) return old;
  const big = new Px(l.box.x1 - l.box.x0, l.box.y1 - l.box.y0), g = l.afar(s);
  big.d.set(g.d);
  for (const t of l.layout(s).sort((a, b) => (a.low ? -1 : a.y) - (b.low ? -1 : b.y))) big.blit(thing(t.n, s), t.x - l.box.x0, t.y - l.box.y0);
  const o = new Px(Math.floor(big.w / k), Math.floor(big.h / k));
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
    let r = 0, a = 0, b = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const c = big.d[(y * k + j) * big.w + x * k + i]; r += c & 255; a += (c >> 8) & 255; b += (c >> 16) & 255; }
    const n = k * k;
    o.d[y * o.w + x] = (0xff000000 | (Math.round(b / n) << 16) | (Math.round(a / n) << 8) | Math.round(r / n)) >>> 0;
  }
  made.set(key, o);
  return o;
}
