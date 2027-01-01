'use client';
// Which film is on. There is only ever one: whatever is tapped while it runs
// doesn't start another, and nothing waits in a queue.
import { useSyncExternalStore } from 'react';
import { todayLocal } from '@/lib/dates';
import { reducedMotion } from '@/lib/fx';
import { findFilm, readFilm, type FilmInfo, type FilmName } from '@/lib/films';
import { filmsLeft, sawFilm } from '@/lib/filmWeek';
import { decode } from '@/lib/sound';
import { busyWhen } from '@/lib/fresh';
import type { Vault } from '@/lib/vault';

/** frame: inside the silhouette's own frame. stage: over the whole screen. */
export type Place = 'frame' | 'stage';
/** a film that has been opened: the picture is always silent, its music is played beside it */
export interface Reel { url: string; music?: AudioBuffer }
export interface Showing { film: FilmInfo; place: Place; from: number; to?: number; reel?: Reel; ready?: boolean; claimed?: boolean; /** where on the screen he bursts out of */ origin?: DOMRect; end: (seen: boolean) => void }

let now: Showing | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());
const listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useShowing = (place: Place) => { const s = useSyncExternalStore(listen, () => now, () => null); return s?.ready && s.place === place ? s : null; };
export const filmOn = () => now !== null;
busyWhen(filmOn); // a film is never cut off by a new version

// Films that have been opened stay open, so that the next one starts at once.
let reels = new Map<string, Promise<Reel | undefined>>(), owner: Vault | undefined;
async function open(vault: Vault, film: FilmInfo): Promise<Reel | undefined> {
  const f = await readFilm(vault, film);
  if (!f) return undefined;
  const music = f.music && (await decode(await f.music.arrayBuffer()));
  return { url: URL.createObjectURL(f.picture), ...(music ? { music } : {}) };
}
function reelOf(vault: Vault, film: FilmInfo): Promise<Reel | undefined> {
  if (owner !== vault) {
    for (const r of reels.values()) void r.then((x) => x && URL.revokeObjectURL(x.url));
    reels = new Map();
    owner = vault;
  }
  const have = reels.get(film.id);
  if (have) return have;
  const map = reels, p = open(vault, film).catch(() => undefined);
  map.set(film.id, p);
  // pieces may still be coming in from the other phone: look again next time
  void p.then((r) => r || map.delete(film.id));
  return p;
}
export function warmFilm(vault: Vault, name: FilmName) {
  const f = findFilm(vault, name);
  if (f && !reducedMotion()) void reelOf(vault, f);
}

const KEY = 'dongu.films';
/** The first time each day it runs from beginning to end, after that only the best part. */
function seenToday(name: FilmName): boolean {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string>, today = todayLocal();
    if (all[name] === today) return true;
    localStorage.setItem(KEY, JSON.stringify({ ...all, [name]: today }));
  } catch {
    /* private mode: always the whole one */
  }
  return false;
}

/**
 * How a film on her phone goes with the week's three (lib/filmWeek.ts).
 * ask: she wanted one, so when they're used up she hears why not.
 * answer: the same, but it stands for his answer, which she still gets.
 * quiet: a surprise that simply doesn't come. earned: always plays, and counts.
 * free: always plays and doesn't count. Without a rule nothing is written down.
 */
export type Rule = 'ask' | 'answer' | 'quiet' | 'earned' | 'free';
export interface Opts { rule?: Rule; /** where on the screen he bursts out of */ origin?: DOMRect; /** from the shelf: the whole film, every time */ whole?: boolean }

export interface Refusal { vault: Vault; answer: boolean; at: number }
let no: Refusal | null = null;
export const useRefusal = () => useSyncExternalStore(listen, () => no, () => null);
export const refused = () => no !== null;
export function closeRefusal() { if (no) { no = null; tell(); } }

/**
 * Plays a film if this phone has it. Resolves when it is over, with whether
 * there was anything to see; never rejects and never holds a screen up.
 */
export async function startFilm(vault: Vault, name: FilmName, place: Place, { rule, origin, whole }: Opts = {}): Promise<boolean> {
  const film = findFilm(vault, name);
  if (!film) return false;
  if ((rule === 'ask' || rule === 'answer' || rule === 'quiet') && !filmsLeft(vault)) {
    if (rule !== 'quiet' && !no) { no = { vault, answer: rule === 'answer', at: Date.now() }; tell(); }
    return false;
  }
  if (now) {
    if (place !== 'stage' || now.place === 'stage') return false;
    now.end(true);
  }
  let done!: (seen: boolean) => void;
  const over = new Promise<boolean>((r) => { done = r; });
  // only what she has really seen is hers to keep
  if (rule) void over.then((seen) => (seen ? sawFilm(vault, name, rule !== 'free') : undefined)).catch(() => undefined);
  const mine: Showing = { film, place, from: 0, origin, end: (seen) => { if (now && now.end === mine.end) { now = null; tell(); } done(seen); } };
  now = mine;
  const reel = reducedMotion() ? undefined : await Promise.race([reelOf(vault, film), new Promise<undefined>((r) => setTimeout(() => r(undefined), 4000))]);
  if (now !== mine) return over;
  if (!reel && !reducedMotion()) { mine.end(false); return over; }
  const cut = !whole && seenToday(name) ? film.short : undefined;
  const show: Showing = { ...mine, reel, ready: true, from: cut?.[0] ?? 0, to: cut?.[1] };
  now = show;
  tell();
  // the screen it was meant for may have gone in the meantime
  setTimeout(() => { if (!show.claimed) show.end(false); }, 600);
  return over;
}
