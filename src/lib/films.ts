// Short films of the two of them. The files travel only in the family file and
// are stored like the guest book's photos: encrypted, in pieces, fetched after
// everything else and decrypted only when one is about to play. A phone that
// has none simply doesn't show any.
import { b64, unb64 } from './crypto';
import { photoId, type Vault } from './vault';

/** kiss: on the silhouette. him, her: the two of them in costume. full: when the silhouette is filled in. */
export const FILMS = ['kiss', 'him', 'her', 'full'] as const;
export type FilmName = (typeof FILMS)[number];

export interface FilmInfo {
  name: FilmName;
  /** tells one cut from the next */
  id: string;
  type: string;
  bytes: number;
  /** where the picture ends and its music begins; none = a silent film */
  music?: number;
  parts: string[];
  /** two pictures, for phones that ask for less motion: before and after */
  first: string;
  still: string;
  /** seconds; the part that is played when the whole film has been seen today */
  short?: [number, number];
}
export interface FilmFile extends Omit<FilmInfo, 'id' | 'bytes' | 'parts' | 'music'> { data: string; sound?: string }

const PART = 210_000; // bytes; one record holds about 280 KB once it is encoded
const MAX = 6 * 1024 * 1024;
const BASE64 = /^[A-Za-z0-9+/]+=*$/;
const PICTURE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

/** The films in a family file. One that can't be used is left out. */
export function parseFilms(raw: unknown): FilmFile[] {
  if (!raw || typeof raw !== 'object') return [];
  const out: FilmFile[] = [];
  for (const name of FILMS) {
    const f = (raw as Record<string, Record<string, unknown> | undefined>)[name];
    if (!f || typeof f !== 'object') continue;
    const { type, data, sound, first, still, short } = f;
    if (typeof type !== 'string' || !/^video\/(mp4|webm)$/.test(type)) continue;
    if (typeof data !== 'string' || !data || data.length > (MAX * 4) / 3 || !BASE64.test(data)) continue;
    if (![first, still].every((p) => typeof p === 'string' && p.length < 160_000 && PICTURE.test(p))) continue;
    const cut = Array.isArray(short) && short.length === 2 && short.every((x) => typeof x === 'number' && x >= 0 && x < 60) && short[0] < short[1] ? (short as [number, number]) : undefined;
    out.push({ name, type, data, first: first as string, still: still as string, ...(typeof sound === 'string' && sound.length < 800_000 && BASE64.test(sound) ? { sound } : {}), ...(cut ? { short: cut } : {}) });
  }
  return out;
}

export function findFilm(vault: Vault, name: FilmName): FilmInfo | undefined {
  return vault.list('fokusImage').find((x) => x.data.film?.name === name)?.data.film;
}

export async function saveFilms(vault: Vault, films: FilmFile[], from: 'tracker' | 'partner'): Promise<void> {
  const at = new Date().toISOString();
  for (const { data, sound, ...info } of films) {
    const picture = unb64(data), tune = sound ? unb64(sound) : undefined;
    const bytes = new Uint8Array(picture.length + (tune?.length ?? 0));
    bytes.set(picture);
    if (tune) bytes.set(tune, picture.length);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const id = Array.from(hash.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
    const old = findFilm(vault, info.name);
    let parts = old?.id === id && (await readFilm(vault, old)) ? old.parts : undefined;
    if (!parts) {
      parts = [];
      for (let i = 0; i < bytes.length; i += PART) parts.push(await vault.put('fokusImage', { dataUrl: '', part: b64(bytes.subarray(i, i + PART)), at, from }, { id: photoId() }));
    }
    // the pieces first, then the note that says they belong together
    await vault.put('fokusImage', { dataUrl: '', at, from, film: { ...info, id, bytes: bytes.length, ...(tune ? { music: picture.length } : {}), parts } }, { naturalKey: `film:${info.name}` });
    for (const p of old?.parts ?? []) if (!parts.includes(p)) await vault.remove('fokusImage', p);
  }
}

/** The whole film, or nothing while pieces of it are still on their way. */
export async function readFilm(vault: Vault, film: FilmInfo): Promise<{ picture: Blob; music?: Blob } | undefined> {
  const parts = await Promise.all(film.parts.map((id) => vault.read('fokusImage', id)));
  if (!parts.length || parts.some((p) => !p?.part)) return undefined;
  const blob = new Blob(parts.map((p) => unb64(p!.part!)), { type: film.type });
  if (blob.size !== film.bytes) return undefined;
  return film.music ? { picture: blob.slice(0, film.music, film.type), music: blob.slice(film.music) } : { picture: blob };
}
