'use client';
// The one record player in the house. It outlives the screens: leave his room
// and it waits where it was, come back and it goes on from there.
import { useSyncExternalStore } from 'react';
import { soundOn } from '@/lib/sound';
import { soundOf, type Disc } from '@/lib/vinyl';
import { busyWhen } from '@/lib/fresh';
import type { Vault } from '@/lib/vault';
import { forSong } from '@/lib/audio-session';

export interface Playing {
  disc?: Disc;
  /** the needle is down and the record turns */
  on: boolean;
  /** crackling, while the song is being fetched */
  wait: boolean;
  /** it hasn't come over from the other phone yet */
  missing: boolean;
}
const IDLE: Playing = { on: false, wait: false, missing: false };
let now: Playing = IDLE;
const fans = new Set<() => void>();
const set = (p: Partial<Playing>) => { now = { ...now, ...p }; for (const f of fans) f(); };
export const playing = () => now;
export const usePlaying = () => useSyncExternalStore((f) => { fans.add(f); return () => fans.delete(f); }, () => now, () => IDLE);

const HEARD = 'fk-records';
export function heard(): string[] {
  try { return (JSON.parse(localStorage.getItem(HEARD) ?? '[]') as string[]).filter((x) => typeof x === 'string'); } catch { return []; }
}
const remember = (id: string) => { try { localStorage.setItem(HEARD, JSON.stringify([...heard().filter((x) => x !== id), id].slice(-300))); } catch { /* then he forgets */ } };

/** The sound of a needle in an empty groove. */
let dust: string | undefined;
function crackle(): string {
  if (dust) return dust;
  const rate = 11025, n = rate * 2, b = new DataView(new ArrayBuffer(44 + n * 2));
  const word = (at: number, s: string) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  word(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); word(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); word(36, 'data'); b.setUint32(40, n * 2, true);
  let pop = 0, low = 0;
  for (let i = 0; i < n; i++) {
    if (Math.random() < 0.0011) pop = (Math.random() - 0.5) * 0.9;
    pop *= 0.72;
    low = low * 0.9 + (Math.random() - 0.5) * 0.012;
    b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pop + low)) * 32767, true);
  }
  return (dust = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })));
}

// a song that is playing is never cut off by a new version
busyWhen(() => now.on);

let el: HTMLAudioElement | undefined, url: string | undefined, turn = 0, next: (() => void) | undefined, held = false;
function audio(): HTMLAudioElement {
  if (el) return el;
  el = new Audio();
  el.addEventListener('playing', () => { forSong(true); if (now.disc && !now.wait) set({ on: true }); });
  // also when a phone call or the headphones did it
  el.addEventListener('pause', () => { if (!now.wait) forSong(false); if (!now.wait && !el!.ended) set({ on: false }); });
  el.addEventListener('ended', () => { if (now.wait) return; const n = next; if (n) n(); else stop(); });
  el.addEventListener('error', () => { if (now.disc && !now.wait) stop(); });
  const m = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined;
  try {
    m?.setActionHandler('play', () => resume());
    m?.setActionHandler('pause', () => pause());
    m?.setActionHandler('stop', () => stop());
  } catch { /* an older phone */ }
  return el;
}

/**
 * Puts a record on. Call it from the tap itself: the needle goes down at once,
 * and that is also what makes an iPhone allow the song that comes after it.
 * `then`: what to do when the song is over; without it the player stops.
 */
export function play(vault: Vault, disc: Disc, then?: () => void): 'muted' | undefined {
  if (!soundOn()) return 'muted';
  const a = audio(), t = ++turn, began = Date.now();
  next = then;
  held = false;
  set({ disc, on: true, wait: true, missing: false });
  a.loop = true;
  a.volume = 0.6;
  a.src = crackle();
  forSong(true); // set inside the tap, so an iPhone on silent still plays the record
  void a.play().catch(() => undefined);
  void (async () => {
    const song = await soundOf(vault, disc);
    if (t !== turn) return;
    if (!song) { a.pause(); return set({ on: false, wait: false, missing: true }); }
    await new Promise((ok) => setTimeout(ok, Math.max(0, 900 - (Date.now() - began))));
    if (t !== turn) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(song);
    a.loop = false;
    a.volume = 1;
    a.src = url;
    const go = now.on; // she may have lifted the needle while it was crackling
    set({ wait: false });
    if (go) await a.play().catch(() => { if (t === turn) set({ on: false }); });
    remember(disc.id);
    try { if (navigator.mediaSession) navigator.mediaSession.metadata = new MediaMetadata({ title: disc.title, artist: disc.band, ...(disc.cover ? { artwork: [{ src: disc.cover }] } : {}) }); } catch { /* nothing on the lock screen, then */ }
  })();
  return undefined;
}

export function pause(): void {
  if (!now.disc) return;
  held = false;
  el?.pause();
  set({ on: false });
}
export function resume(): 'muted' | undefined {
  if (!now.disc || now.missing) return undefined;
  if (!soundOn()) return 'muted';
  set({ on: true });
  forSong(true);
  void el?.play().catch(() => set({ on: false }));
  return undefined;
}
/** The record goes back into its sleeve. */
export function stop(): void {
  turn++;
  next = undefined;
  held = false;
  set(IDLE_ALL);
  el?.pause();
  forSong(false);
  if (el?.src) { el.removeAttribute('src'); el.load(); }
  if (url) { URL.revokeObjectURL(url); url = undefined; }
  try { if (navigator.mediaSession) navigator.mediaSession.metadata = null; } catch { /* fine */ }
}
const IDLE_ALL = { disc: undefined, on: false, wait: false, missing: false };

/** Quiet while something else has the floor (a story, a film), and then on again. */
export function hold(on: boolean): void {
  if (on && now.on) { pause(); held = true; }
  else if (!on && held) { held = false; resume(); }
}
