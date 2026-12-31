'use client';
// Sends one pack or leaflet photo to be read, when that is switched on.
// Off until Ata has set an AI service on the server himself (the same three
// settings as Foküs's chat) and NEXT_PUBLIC_FOKUS_AI is on. Everything else on
// the pill screens works without it: the photo is still kept, encrypted.
import { aiPossible } from './fokusAi';
import { cleanRead, type PhotoKind, type PhotoRead } from './pillPlus';
import { sb } from './supabase';

export type ReadResult = { ok: true; read: PhotoRead } | { ok: false; why: 'off' | 'offline' | 'failed' | 'unclear' };

type Reader = (kind: PhotoKind, jpeg: string) => Promise<ReadResult>;
let override: Reader | undefined;
/** For the preview page and tests: a reader that runs in the page. */
export function setReader(r: Reader | undefined) {
  override = r;
}

export function readingPossible(): boolean {
  return !!override || aiPossible();
}

export async function readPhoto(kind: PhotoKind, jpeg: string): Promise<ReadResult> {
  if (override) return override(kind, jpeg);
  if (!aiPossible()) return { ok: false, why: 'off' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, why: 'offline' };
  try {
    const { data, error } = await sb().functions.invoke('pill-photo', { body: { kind, image: jpeg } });
    if (error) {
      const status = (error as { context?: { status?: number } }).context?.status;
      return { ok: false, why: status === 501 ? 'off' : 'failed' };
    }
    const read = cleanRead((data as { read?: unknown } | null)?.read, kind);
    return read ? { ok: true, read } : { ok: false, why: 'unclear' };
  } catch {
    return { ok: false, why: navigator.onLine === false ? 'offline' : 'failed' };
  }
}

export function bytesOf(dataUrl: string): Uint8Array<ArrayBuffer> {
  const b = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

export function dataUrlOf(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/jpeg;base64,${btoa(s)}`;
}
