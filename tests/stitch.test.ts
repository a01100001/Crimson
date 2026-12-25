import { describe, expect, it } from 'vitest';
import { YARN_ORDER, YARNS } from '@/lib/blanket';
import { b64 } from '@/lib/crypto';
import { dayOf, dye, lightness, open, parsePictures, path, pictureFor, savePictures, share } from '@/lib/stitch';
import { pair } from './fake-server';

/** a made-up picture: a slope from dark to light */
const slope = (w: number, h: number, from = 0) => {
  const bytes = new Uint8Array(Math.ceil((w * h) / 2)), tone = (i: number) => (Math.floor(((i % w) / w) * 16) + from) % 16;
  for (let i = 0; i < w * h; i++) bytes[i >> 1] |= i % 2 ? tone(i) : tone(i) << 4;
  return { w, h, dots: b64(bytes) };
};

describe('the back of the blanket', () => {
  it('goes over every stitch once, from the bottom to the top', () => {
    for (const [w, h] of [[105, 140], [140, 105], [41, 43]]) {
      const p = path(w, h);
      expect(new Set(p).size).toBe(w * h);
      expect(Math.min(...p)).toBe(0);
      expect(Math.floor(p[0] / w)).toBeGreaterThanOrEqual(h - 5);
      expect(Math.floor(p[w * h - 1] / w)).toBeLessThan(5);
      // the next one is always next to the last one
      for (let k = 1; k < p.length; k++) {
        const [a, b] = [p[k - 1], p[k]], far = Math.max(Math.abs((a % w) - (b % w)), Math.abs(Math.floor(a / w) - Math.floor(b / w)));
        if (far > 1) expect(far).toBeLessThanOrEqual(9);
      }
    }
  });

  it('shares the picture out over the whole year, leap years too', () => {
    for (const days of [365, 366]) for (const all of [105 * 140, 41 * 43]) {
      expect(share(all, days, 0)[0]).toBe(0);
      expect(share(all, days, days - 1)[1]).toBe(all);
      for (let i = 0; i < days; i++) {
        const [a, b] = share(all, days, i);
        expect(b - a).toBeGreaterThan(0);
        if (all === 14700) expect([40, 41]).toContain(b - a);
        for (let k = a; k < b; k++) expect(dayOf(all, days, k)).toBe(i);
      }
    }
  });

  it('keeps a tone equally light in every colour, so that a face stays a face', () => {
    const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2104542553 * Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) + 0.793617785 * Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) - 0.0040720468 * Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); };
    for (const y of YARN_ORDER) for (let t = 0; t < 16; t++) expect(Math.abs(light(dye(y, t)) - lightness(t)), `${y} ${t}`).toBeLessThan(0.012);
    // and in the middle no two yarns can be mistaken for one another
    for (const t of [5, 9]) expect(new Set(YARN_ORDER.map((y) => dye(y, t))).size).toBe(Object.keys(YARNS).length);
  });

  it('reads the stitches back, and refuses what isn’t a picture', () => {
    const p = slope(41, 43);
    expect(parsePictures([p])).toEqual([p]);
    const o = open(p);
    expect([o.tones[0], o.tones[40], o.tones[41 * 43 - 1]]).toEqual([0, 15, 15]);
    expect(parsePictures([{ ...p, w: 42 }, { ...p, dots: '<script>' }, { ...p, w: 4000 }, null, 7])).toEqual([]);
    expect(parsePictures('x')).toEqual([]);
  });

  it('gives each blanket the next picture, on both phones, and starts again at the end', async () => {
    const { her, him } = await pair();
    const [a, b, c] = [slope(40, 40), slope(40, 40, 3), slope(40, 40, 7)];
    await savePictures(him, [a, b, c], 'partner');
    await him.sync(); await her.sync();
    for (const v of [him, her]) expect([1, 2, 3, 4].map((n) => pictureFor(v, n)?.dots)).toEqual([a.dots, b.dots, c.dots, a.dots]);
    await savePictures(him, [b], 'partner');
    await him.sync(); await her.sync();
    expect([1, 2].map((n) => pictureFor(her, n)?.dots)).toEqual([b.dots, b.dots]);
    expect(her.list('fokusImage')).toHaveLength(1);
  });
});
