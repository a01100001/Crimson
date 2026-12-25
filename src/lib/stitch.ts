// The back of the blanket. Every row he knits on the front gets forty stitches
// on the back, in the same colour, and over the year they become a picture of
// the two of them. The colour of a stitch is her day; how light or dark it is
// comes from the picture, so the faces can be read whatever kind of year it was.
//
// The app never holds the photograph. What travels in the family file is one
// number from 0 to 15 for every stitch, and it's stored encrypted, like the
// rest of that file. A phone that has none has no back to look at.
import { YARNS, type Yarn } from './blanket';
import { unb64 } from './crypto';
import type { Role } from './types';
import type { Vault } from './vault';

/** As it is in the family file: two stitches to a byte, from the top left. */
export interface PictureFile { w: number; h: number; dots: string }
export interface Picture { w: number; h: number; tones: Uint8Array }

/** A day is a patch, five stitches high. */
const BAND = 5;
const TONES = 16;
const BASE64 = /^[A-Za-z0-9+/]+=*$/;
const MOST = 40;

/** The pictures in a family file, in the order in which they'll be knitted. One that can't be used is left out. */
export function parsePictures(raw: unknown): PictureFile[] {
  if (!Array.isArray(raw)) return [];
  const out: PictureFile[] = [];
  for (const p of raw.slice(0, MOST) as Partial<PictureFile>[]) {
    const { w, h, dots } = p ?? {};
    if (![w, h].every((x) => Number.isInteger(x) && x! >= 40 && x! <= 200)) continue;
    if (typeof dots !== 'string' || !BASE64.test(dots) || dots.length !== Math.ceil(Math.ceil((w! * h!) / 2) / 3) * 4) continue;
    out.push({ w: w!, h: h!, dots });
  }
  return out;
}

export async function savePictures(vault: Vault, list: PictureFile[], from: Role): Promise<void> {
  const at = new Date().toISOString();
  for (const [i, knit] of list.entries()) await vault.put('fokusImage', { dataUrl: '', at, from, knit: { ...knit, no: i + 1 } }, { naturalKey: `knit:${i + 1}` });
  // a shorter list than last time: the rest of the old one goes
  for (const x of vault.list('fokusImage')) if ((x.data.knit?.no ?? 0) > list.length) await vault.remove('fokusImage', x.id);
}

export function open(p: PictureFile): Picture {
  const bytes = unb64(p.dots), tones = new Uint8Array(p.w * p.h);
  for (let i = 0; i < tones.length; i++) tones[i] = i % 2 ? bytes[i >> 1] & 15 : bytes[i >> 1] >> 4;
  return { w: p.w, h: p.h, tones };
}

/** The first blanket gets the first picture; after the last one it starts again. */
export function pictureFor(vault: Vault, blanket: number): PictureFile | undefined {
  const list = vault.list('fokusImage').flatMap((x) => (x.data.knit ? [x.data.knit] : [])).sort((a, b) => a.no - b.no);
  return list.length ? list[(blanket - 1) % list.length] : undefined;
}

/**
 * The way the needle goes: from the bottom up in bands of five, there and back.
 * Entry k is the place (y * w + x) of the k-th stitch. It depends on nothing but
 * the size, so two phones always agree. The faces come last.
 */
export function path(w: number, h: number): Int32Array {
  const out = new Int32Array(w * h);
  let k = 0;
  for (let band = 0, low = h - 1; low >= 0; band++, low -= BAND) {
    const high = Math.min(BAND, low + 1);
    for (let i = 0; i < w; i++) {
      const x = band % 2 ? i : w - 1 - i;
      for (let j = 0; j < high; j++) out[k++] = (low - (i % 2 ? high - 1 - j : j)) * w + x;
    }
  }
  return out;
}

/** The stitches of day i, from..to: the whole picture shared out over 365 days, or 366. */
export const share = (all: number, days: number, i: number): [number, number] => [Math.floor((all * i) / days), Math.floor((all * (i + 1)) / days)];
/** Which day the k-th stitch belongs to. */
export const dayOf = (all: number, days: number, k: number) => Math.floor(((k + 1) * days - 1) / all);

// ------------------------------------------------------------------ the wool

// OKLab, in which two colours with the same L look equally light. That's what
// keeps a cheek one cheek when half of it is a gold day and half a blue one.
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const enc = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
function chromaHue(hex: string): [number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [Math.hypot(A, B), Math.atan2(B, A)];
}
function rgb(L: number, c: number, h: number): number[] {
  const a = c * Math.cos(h), b = c * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** the quiet yarns get a little more colour here, or their days would look like days without a mood */
const LEAST: Partial<Record<Yarn, number>> = { cream: 0, fog: 0.035, moss: 0.055 };
export const lightness = (tone: number) => 0.3 + (tone / (TONES - 1)) * 0.655;
const cache = new Map<string, string>();
/** One yarn, dyed in sixteen shades that go from dark to light in the same steps for every colour. */
export function dye(yarn: Yarn, tone: number): string {
  const key = yarn + tone, had = cache.get(key);
  if (had) return had;
  const L = lightness(tone), [own, h] = chromaHue(YARNS[yarn]);
  let c = Math.max(own, LEAST[yarn] ?? 0.085) * Math.min(1, 0.55 + 1.1 * Math.sin(Math.PI * L ** 0.9));
  let p = rgb(L, c, h);
  while (c > 0.002 && (Math.min(...p) < -0.002 || Math.max(...p) > 1.002)) p = rgb(L, (c *= 0.94), h);
  const out = `#${p.map((x) => Math.round(enc(Math.min(1, Math.max(0, x))) * 255).toString(16).padStart(2, '0')).join('')}`;
  cache.set(key, out);
  return out;
}
/** A light stitch is a little fatter than a dark one, so the picture also reads from across the room. */
export const girth = (tone: number) => 0.28 + 0.21 * (tone / (TONES - 1)) ** 0.7;
