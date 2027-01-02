'use client';
// A new version finds its way onto the phone by itself.
//
// An app on the Home Screen is hardly ever started afresh: the phone wakes up the
// page it already has, days old. So the app asks which version is live when it
// opens, when it comes back to the front and every quarter of an hour, and takes
// the new one at a quiet moment: right at the start, before she has touched
// anything, or when she comes back to it after a while. Never while she is in
// the middle of something (a sheet open, a letter half written, a film or a song
// playing, a match going on, a box she is typing in). Then the one line stays up
// and the next quiet moment does it.
//
// Nothing that is kept on the phone is touched: her log, the list of things still
// to send and the copies all live in the phone's own storage, which a reload
// doesn't clear.
//
// A version that doesn't start on this phone is not taken twice: the page that
// was loaded with it goes back to the last one that did (see freshBootScript and
// the worker), and that build is left alone until a newer one is live.
import { useEffect } from 'react';

/** the build this page was loaded with; empty on a developer's machine */
export const BUILD = process.env.NEXT_PUBLIC_BUILD ?? '';

import { OK, PIN } from './freshBoot';
export { freshBootScript } from './freshBoot';
const TRIED = 'crimson.fresh.tried'; // this session: how often it has reloaded to reach which build
const CHUNK = 'crimson.fresh.chunk'; // this session: a missing script file has already led to one reload

function read(k: string, where: 'local' | 'session' = 'local'): string {
  try {
    return (where === 'local' ? localStorage : sessionStorage).getItem(k) ?? '';
  } catch {
    return '';
  }
}
function keep(k: string, v: string, where: 'local' | 'session' = 'local') {
  try {
    (where === 'local' ? localStorage : sessionStorage).setItem(k, v);
  } catch {
    /* a phone with no room: the next try simply comes later */
  }
}

/** A build that broke on this phone. */
export const pinned = () => read(PIN);

/** Which build is live; '' when there is no answer or an odd one. */
export async function liveBuild(): Promise<string> {
  try {
    const r = await fetch('/version', { cache: 'no-store' });
    const live = r.ok ? ((await r.json()) as { build?: unknown }).build : '';
    return typeof live === 'string' ? live : '';
  } catch {
    return '';
  }
}

/** The live build when it is newer than this page's, else ''. Not knowing (no internet, an odd answer) counts as no, and so does the one that broke here. */
export async function newer(mine = BUILD): Promise<string> {
  if (!mine) return '';
  const live = await liveBuild();
  return live && live !== mine && live !== pinned() ? live : '';
}
export async function newerBuild(mine = BUILD): Promise<boolean> {
  return !!(await newer(mine));
}

/** How often this session has already reloaded to reach `to`. */
export function tries(to: string): number {
  try {
    const t = JSON.parse(read(TRIED, 'session') || 'null') as { to?: string; n?: number } | null;
    return t && t.to === to ? Number(t.n) || 0 : 0;
  } catch {
    return 0;
  }
}

// ---- Is she in the middle of something?
const holds = new Set<symbol>();
const checks = new Set<() => boolean>();

/** Holds new versions back until the returned function is called. */
export function hold(): () => void {
  const k = Symbol('hold');
  holds.add(k);
  return () => void holds.delete(k);
}
/** Holds new versions back while `on`. */
export function useHold(on: boolean) {
  useEffect(() => (on ? hold() : undefined), [on]);
}
/** A question asked each time: something outside the page (a song, a film) that is still going. */
export function busyWhen(f: () => boolean): () => void {
  checks.add(f);
  return () => void checks.delete(f);
}

export function isBusy(doc: Document = document): boolean {
  if (holds.size) return true;
  for (const f of checks) {
    try {
      if (f()) return true;
    } catch {
      /* a question that can't be answered doesn't stop anything */
    }
  }
  const a = doc.activeElement as HTMLElement | null;
  if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return true;
  if ([...doc.querySelectorAll('textarea')].some((t) => t.value.trim() !== '')) return true;
  if (doc.querySelector('[aria-modal="true"], dialog[open]')) return true;
  if ([...doc.querySelectorAll<HTMLMediaElement>('audio, video')].some((m) => !m.paused && !m.ended)) return true;
  return false;
}

// ---- When
export const SOON = 20_000; // "right at the start": this long after the page was loaded
export const AWAY = 30_000; // "after a while": at least this long in the background

export interface Moment {
  /** open: the first look after the page was loaded; back: it came to the front again; tick: now and then */
  when: 'open' | 'back' | 'tick';
  newer: boolean;
  busy: boolean;
  /** she has touched or typed something since the moment this look is about */
  touched: boolean;
  /** ms since the page was loaded */
  since: number;
  /** ms it was in the background before it came back (back only) */
  away: number;
  /** the app lock: null when there is none, else how long in the background locks it again */
  lockAfter: number | null;
  /** how often this session has already reloaded for the same build */
  tries: number;
}

/** now: take it at once. later: keep the line up and wait for a quiet moment. no: nothing new. */
export function decide(m: Moment): 'now' | 'later' | 'no' {
  if (!m.newer) return 'no';
  // two reloads that didn't bring it: something in between (no internet, the
  // phone's own copy) keeps it away; the line stays and a tap can still try
  if (m.tries >= 2) return 'later';
  if (m.busy || m.touched) return 'later';
  // with a lock, a fresh start asks for it again: only when it would ask anyway
  if (m.when === 'open') return m.since <= SOON && m.lockAfter === null ? 'now' : 'later';
  if (m.when === 'back') return m.away >= AWAY && (m.lockAfter === null || m.away > m.lockAfter) ? 'now' : 'later';
  return 'later';
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

// ---- What has to finish before the page goes
// The sign-in is renewed now and then: the server hands out a new key and the
// old one stops working. A page that is reloaded in the middle of that never
// writes the new key down, and the next start comes with a key that the server
// has already thrown away, which signs her out. So a reload waits for it.
const settles = new Set<() => Promise<unknown>>();
export function beforeReload(f: () => Promise<unknown>): () => void {
  settles.add(f);
  return () => void settles.delete(f);
}
export const SETTLE = 8000;
/** Everything that was still being written down is done (or it has taken too long). */
export async function settle(ms = SETTLE): Promise<void> {
  const all = [...settles].map((f) => { try { return Promise.resolve(f()).catch(() => undefined); } catch { return undefined; } });
  await Promise.race([Promise.all(all), wait(ms)]);
}

/** The newest worker first, then the newest page, on the screen she was on. Nothing that is stored here is touched, and the sign-in is left whole. */
export async function refresh(tab?: string, to?: string): Promise<void> {
  if (to) keep(TRIED, JSON.stringify({ to, n: tries(to) + 1 }), 'session');
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  await Promise.race([reg?.update().catch(() => undefined), wait(4000)]);
  await settle();
  go.to(tab && /^[a-z]+$/.test(tab) && tab !== 'today' ? `/?tab=${tab}` : '/');
}
/** how the page goes; a test puts something else here */
export const go = { to: (url: string) => location.replace(url) };

// ---- A script file that is no longer there
// After an update the site only has the new version's files. A page that was
// loaded before it and now needs a part it hadn't fetched yet can't get it, and
// that part of the app stays blank. One reload puts the new version in its place.
export function isChunkError(e: unknown): boolean {
  const x = e as { name?: unknown; message?: unknown } | null;
  const t = typeof e === 'string' ? e : `${String(x?.name ?? '')} ${String(x?.message ?? '')}`;
  return /ChunkLoadError|Loading (CSS )?chunk \S+ failed|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(t);
}
/** true when it reloads (once a session) */
export function recoverFromChunk(e: unknown, tab?: string): boolean {
  if (!isChunkError(e) || read(CHUNK, 'session')) return false;
  keep(CHUNK, '1', 'session');
  if (read(CHUNK, 'session') !== '1') return false; // no storage: better no reload than a loop
  void refresh(tab);
  return true;
}
export function watchChunks(tab: () => string | undefined): () => void {
  const onErr = (e: ErrorEvent) => void recoverFromChunk(e.error ?? e.message, tab());
  const onRej = (e: PromiseRejectionEvent) => void recoverFromChunk(e.reason, tab());
  window.addEventListener('error', onErr);
  window.addEventListener('unhandledrejection', onRej);
  return () => {
    window.removeEventListener('error', onErr);
    window.removeEventListener('unhandledrejection', onRej);
  };
}

// ---- A version that doesn't start
/** The app has started with this build: it is the one to go back to from now on. */
export function started(build = BUILD) {
  if (!build) return;
  (window as unknown as { __crimsonUp?: string }).__crimsonUp = build;
  keep(OK, build);
}
/** Back to the last version that started here, if the phone still has it. false: there is none to go back to. */
export function goBack(): boolean {
  const f = (window as unknown as { __crimsonBack?: (asked?: boolean) => boolean }).__crimsonBack;
  return f ? f(true) : false;
}
