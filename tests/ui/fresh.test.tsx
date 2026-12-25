// An app that stays open has to hear about a newer one by itself.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { en } from '@/i18n/en';

const h = vi.hoisted(() => { process.env.NEXT_PUBLIC_BUILD = 'aaaaaaa'; return { live: 'aaaaaaa', refreshed: 0 }; });
vi.mock('@/components/AppContext', () => ({ useApp: () => ({ s: en }) }));
vi.mock('@/lib/fresh', async (orig) => ({ ...(await orig<object>()), refresh: async () => void h.refreshed++ }));
import { Fresh } from '@/components/Fresh';
import { newerBuild } from '@/lib/fresh';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const net = (f: () => unknown) => vi.stubGlobal('fetch', vi.fn(async () => f()));

it('says nothing while it is the newest, and one line when it no longer is', async () => {
  vi.useFakeTimers();
  net(() => Response.json({ build: h.live }));
  render(<Fresh />);
  await act(() => vi.advanceTimersByTimeAsync(10));
  expect(screen.queryByRole('status')).toBeNull();
  h.live = 'bbbbbbb';
  await act(() => vi.advanceTimersByTimeAsync(61_000));
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(10); });
  const line = screen.getByRole('button', { name: /newer Crimson/ });
  expect(h.refreshed).toBe(0); // never by itself
  await act(async () => void fireEvent.click(line));
  expect(h.refreshed).toBe(1);
});

it('takes no answer, or an odd one, for no news', async () => {
  net(() => { throw new TypeError('offline'); });
  expect(await newerBuild()).toBe(false);
  net(() => new Response('<html>', { status: 200 }));
  expect(await newerBuild()).toBe(false);
  net(() => Response.json({ build: '' }));
  expect(await newerBuild()).toBe(false);
});

it('the worker keeps the page it has just fetched for when there is no internet', async () => {
  const on: Record<string, (e: unknown) => void> = {}, kept: string[] = [];
  let used = false;
  const page = { ok: true, clone: () => { if (used) throw new TypeError('body used'); return { text: 'new page' }; } };
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    URL, Date, Object, String, Array, Math, JSON, fetch: async () => page,
    caches: { open: async () => ({ put: async (k: string, v: { text: string }) => void kept.push(`${k} ${v.text}`) }), match: async () => undefined },
    self: { location: { origin: 'https://x.test' }, addEventListener: (n: string, f: (e: unknown) => void) => (on[n] = f) },
  });
  const waits: Promise<unknown>[] = [];
  let answer: Promise<unknown> = Promise.resolve();
  on.fetch({ request: { method: 'GET', url: 'https://x.test/', mode: 'navigate' }, waitUntil: (p: Promise<unknown>) => waits.push(p), respondWith: (p: Promise<unknown>) => (answer = p.then((r) => { used = true; return r; })) });
  expect(await answer).toBe(page);
  await Promise.all(waits);
  expect(kept).toEqual(['/ new page']);
});
