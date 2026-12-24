'use client';
import type { Vault } from '@/lib/vault';

// Their own recording, cut into pieces that fit one encrypted record each.
const PART = 210_000; // bytes, about 280 KB once encoded
export const SONG_MAX = 6 * 1024 * 1024;

function b64(u: Uint8Array): string {
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
}

export async function saveSong(vault: Vault, file: File): Promise<void> {
  if (file.size > SONG_MAX) throw new Error('big');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const old = vault.list('fokusSong').map((x) => x.id);
  const song = new Date().toISOString();
  const of = Math.ceil(bytes.length / PART) || 1;
  const type = /^audio\/[\w.+-]+$/.test(file.type) ? file.type : 'audio/mpeg';
  for (let part = 0; part < of; part++) await vault.put('fokusSong', { song, name: file.name.slice(0, 80), type, part, of, data: b64(bytes.subarray(part * PART, (part + 1) * PART)) });
  for (const id of old) await vault.remove('fokusSong', id);
}

/** The newest complete recording, or nothing while pieces are still arriving. */
export function readSong(vault: Vault): { name: string; blob: () => Blob } | undefined {
  const all = vault.list('fokusSong').map((x) => x.data);
  const songs = [...new Set(all.map((x) => x.song))].sort().reverse();
  for (const id of songs) {
    const parts = all.filter((x) => x.song === id).sort((a, b) => a.part - b.part);
    if (parts.length === parts[0].of)
      return {
        name: parts[0].name,
        blob: () => new Blob(parts.map((p) => Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0))), { type: parts[0].type }),
      };
  }
  return undefined;
}
