// The record shelf: Ata's songs, what each one is for, and which one goes on.
// The sound itself is a file of its own (see Vault.saveFile); the record in the
// vault only says what it is.
import { songTags } from './tags';
import { photoToDataUrl } from './image';
import type { Item, Vault } from './vault';

/** what a song is good for; none = any day */
export const FEELS = ['soft', 'hug', 'loud', 'party', 'love'] as const;
export type Feel = (typeof FEELS)[number];
export interface Vinyl {
  file: string;
  bytes: number;
  /** tells the same file from another one */
  print: string;
  title: string;
  band: string;
  feels: Feel[];
  /** a small picture from inside the file, if it had one */
  cover?: string;
  at: string;
}
export type Disc = Vinyl & { id: string; type: string };

export const SONG_MAX = 20 * 1024 * 1024;
/** Supabase's free plan holds 1 GB of files; a little stays free. */
export const SHELF_MAX = 900 * 1024 * 1024;

const FEEL_OF: Record<string, Feel> = {
  sakin: 'soft', odak: 'soft', kaygi: 'soft', overwhelmed: 'soft',
  hassas: 'hug', aglamakli: 'hug', lonely: 'hug', nostalgic: 'hug',
  sinirli: 'loud', jealous: 'loud', hangry: 'loud', overit: 'loud',
  enerjik: 'party', mutlu: 'party', silly: 'party', proud: 'party', bored: 'party',
  cuddly: 'love', romantic: 'love', hot: 'love',
};
/** where to look when there's nothing for this one */
const KIN: Record<Feel, Feel[]> = { soft: ['hug', 'love'], hug: ['soft', 'love'], loud: ['party'], party: ['love', 'loud'], love: ['soft', 'party'] };
export const feelsFor = (moods: string[]): Feel[] => [...new Set(moods.map((m) => FEEL_OF[m]).filter(Boolean))];

/** Something for today. `heard`: ids, the latest one last; it isn't picked again while there are others. */
export function pickDisc(discs: Disc[], moods: string[], heard: string[] = [], rnd: () => number = Math.random): Disc | undefined {
  const want = feelsFor(moods);
  const last = heard[heard.length - 1];
  const has = (f: Feel[]) => discs.filter((d) => d.feels.some((x) => f.includes(x)));
  const kin = [...new Set(want.flatMap((f) => KIN[f]))];
  const rounds = want.length ? [has(want), discs.filter((d) => !d.feels.length), has(kin), discs] : [discs];
  // one good song again and again is worse than its neighbour
  const pool = rounds.find((r) => r.some((d) => d.id !== last)) ?? discs;
  const by = pool.filter((d) => d.id !== last || pool.length === 1).sort((a, b) => heard.lastIndexOf(a.id) - heard.lastIndexOf(b.id));
  const old = by.filter((d, i) => i < Math.ceil(by.length / 2) || heard.lastIndexOf(d.id) < 0);
  return old[Math.floor(rnd() * old.length)];
}

export function discs(vault: Vault): Disc[] {
  const out = vault.list('fokusSong').flatMap((x) => (x.data.vinyl ? [{ ...x.data.vinyl, id: x.id, type: x.data.type }] : []));
  const old = oldSong(vault);
  if (old) out.push({ id: OLD, type: old[0].data.type, file: '', bytes: old.reduce((n, p) => n + Math.floor(p.data.data.length * 0.75), 0), print: '', ...nameOf(old[0].data.name), feels: [], at: old[0].data.song });
  return out.sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
}

// ---- the one song that there was before the shelf
export const OLD = 'old';
function oldSong(vault: Vault): Item<'fokusSong'>[] | undefined {
  const all = vault.list('fokusSong').filter((x) => !x.data.vinyl);
  for (const id of [...new Set(all.map((x) => x.data.song))].sort().reverse()) {
    const parts = all.filter((x) => x.data.song === id).sort((a, b) => a.data.part - b.data.part);
    if (parts.length === parts[0].data.of) return parts;
  }
  return undefined;
}

export async function soundOf(vault: Vault, d: Disc): Promise<Blob | undefined> {
  if (d.id === OLD) return new Blob((oldSong(vault) ?? []).map((p) => Uint8Array.from(atob(p.data.data), (c) => c.charCodeAt(0))), { type: d.type });
  const bytes = await vault.openFile(d.file);
  return bytes && new Blob([bytes], { type: d.type });
}

export async function removeDisc(vault: Vault, d: Disc): Promise<void> {
  if (d.id === OLD) {
    for (const x of vault.list('fokusSong').filter((x) => !x.data.vinyl)) await vault.remove('fokusSong', x.id);
    return;
  }
  await vault.remove('fokusSong', d.id);
  await vault.dropFile(d.file);
}

export async function editDisc(vault: Vault, id: string, change: Partial<Pick<Vinyl, 'title' | 'band' | 'feels'>>): Promise<void> {
  const cur = vault.get('fokusSong', id);
  if (cur?.vinyl) await vault.put('fokusSong', { ...cur, vinyl: { ...cur.vinyl, ...change } }, { id });
}

// ---- adding
/** What both an iPhone and an Android phone can play. */
const TYPES: Record<string, string> = { mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', flac: 'audio/flac' };
export const ACCEPT = 'audio/*,.mp3,.m4a,.aac,.wav,.flac';

/** "Band - Title.mp3", which is what most files are called. */
export function nameOf(file: string): { title: string; band: string } {
  const n = file.replace(/\.\w{2,4}$/, '').replace(/_/g, ' ').replace(/\s*[([](official|lyrics?|audio|video|hd|hq|320)[^)\]]*[)\]]/gi, '').replace(/^\d{1,3}\s*[.\-]\s+/, '').trim();
  const m = n.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  return m ? { band: m[1].slice(0, 80), title: m[2].slice(0, 80) } : { band: '', title: n.slice(0, 80) };
}

async function readBytes(f: File): Promise<Uint8Array<ArrayBuffer>> {
  try {
    return new Uint8Array(await f.arrayBuffer());
  } catch {
    // some phones refuse the first way of reading a picked file
    return new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(new Uint8Array(r.result as ArrayBuffer));
      r.onerror = () => no(r.error);
      r.readAsArrayBuffer(f);
    });
  }
}

export type Refusal = 'big' | 'kind' | 'twice' | 'full' | 'read';
export async function addDisc(vault: Vault, file: File, feels: Feel[]): Promise<Refusal | undefined> {
  const type = TYPES[file.name.toLowerCase().match(/\.(\w+)$/)?.[1] ?? ''] ?? Object.values(TYPES).find((t) => t === file.type);
  if (!type) return 'kind';
  if (file.size > SONG_MAX) return 'big';
  const have = discs(vault);
  if (have.reduce((n, d) => n + d.bytes, 0) + file.size > SHELF_MAX) return 'full';
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = await readBytes(file);
  } catch {
    return 'read';
  }
  if (!bytes.length) return 'read';
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const print = Array.from(hash.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
  if (have.some((d) => d.print === print)) return 'twice';
  const tags = songTags(bytes), name = nameOf(file.name), at = new Date().toISOString();
  const cover = tags.cover ? await photoToDataUrl(new File([tags.cover.bytes], 'cover', { type: tags.cover.type }), 260, 0.72).catch(() => undefined) : undefined;
  const id = await vault.saveFile(bytes);
  const vinyl: Vinyl = { file: id, bytes: bytes.length, print, title: tags.title || name.title, band: tags.band || (tags.title ? '' : name.band), feels, at, ...(cover ? { cover } : {}) };
  // an app that hasn't been updated yet looks for pieces, and finds none here
  await vault.put('fokusSong', { song: id, name: vinyl.title, type, part: 0, of: 0, data: '', vinyl });
  return undefined;
}

// ---- a sleeve for a song that came without one
export const PALETTES = [
  ['#c8553d', '#f3d9a4', '#2f3e46'], ['#2a6f6b', '#f0c05a', '#f7ead3'], ['#7a4b8c', '#f2a8b5', '#2b1b3a'], ['#e0a030', '#7b2d26', '#fbeed0'],
  ['#33558b', '#f4e3c1', '#d9654b'], ['#5d7a45', '#f5e6b8', '#3a2b2f'], ['#b23a5b', '#ffd0a8', '#40162a'], ['#27293d', '#8fb8c9', '#f2c6a0'],
] as const;
export const DRAWINGS = 6;
export function sleeve(id: string): { colors: readonly [string, string, string]; drawing: number; turn: number } {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  return { colors: PALETTES[h % PALETTES.length], drawing: (h >>> 8) % DRAWINGS, turn: (h >>> 16) % 360 };
}
