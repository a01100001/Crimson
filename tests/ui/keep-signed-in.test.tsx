// A new version never signs her out: the sign-in lives where a reload doesn't
// reach, under a name that doesn't change, and a reload waits for a sign-in that
// is being renewed to be written down.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const S = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.example'; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'k';
  return { opts: null as null | { auth?: Record<string, unknown> }, renewing: null as null | Promise<void> };
});
vi.mock('@supabase/supabase-js', async (orig) => ({
  ...(await orig<typeof import('@supabase/supabase-js')>()),
  createClient: (_u: string, _k: string, opts: { auth?: Record<string, unknown> }) => {
    S.opts = opts;
    // like the real one: a question about the session waits until a renewal in progress has been written down
    return { auth: { getSession: async () => { await S.renewing; return { data: { session: JSON.parse(localStorage.getItem('dongu.auth') ?? 'null') }, error: null }; } } };
  },
}));
import { AUTH_KEY, sb } from '@/lib/supabase';
import { go, refresh, SETTLE } from '@/lib/fresh';

const went: string[] = [];
const was = go.to;
beforeEach(() => { went.length = 0; go.to = (u) => void went.push(u); localStorage.clear(); sessionStorage.clear(); S.renewing = null; });
afterEach(() => { go.to = was; vi.useRealTimers(); });

it('keeps the sign-in on the phone, renewed by itself, under the same name as always', () => {
  sb();
  expect(AUTH_KEY).toBe('dongu.auth'); // a new name would sign out every phone
  expect(S.opts?.auth).toMatchObject({ persistSession: true, autoRefreshToken: true, storageKey: 'dongu.auth' });
});

it('an update waits until a sign-in being renewed is written down, and touches nothing that is kept', async () => {
  sb();
  localStorage.setItem('dongu.auth', '{"refresh_token":"old"}');
  localStorage.setItem('fk-walk', '{"bag":{"seed:carrot":2}}');
  let done: () => void = () => undefined;
  S.renewing = new Promise<void>((r) => { done = () => { localStorage.setItem('dongu.auth', '{"refresh_token":"new"}'); r(); }; });
  const p = refresh('fokus', 'bbbbbbb');
  await new Promise((r) => setTimeout(r, 30));
  expect(went).toEqual([]); // the new key isn't written down yet, so the page stays
  done();
  await p;
  expect(went).toEqual(['/?tab=fokus']);
  expect(localStorage.getItem('dongu.auth')).toBe('{"refresh_token":"new"}');
  expect(localStorage.getItem('fk-walk')).toBe('{"bag":{"seed:carrot":2}}');
});

it('a renewal that never ends doesn\'t keep the new version away for ever', async () => {
  sb();
  vi.useFakeTimers();
  S.renewing = new Promise<void>(() => undefined);
  const p = refresh();
  await vi.advanceTimersByTimeAsync(SETTLE - 100);
  expect(went).toEqual([]);
  await vi.advanceTimersByTimeAsync(200);
  await p;
  expect(went).toEqual(['/']);
});

it('neither the worker nor the site clears what the phone keeps', () => {
  const sw = readFileSync('public/sw.js', 'utf8'), conf = readFileSync('next.config.mjs', 'utf8');
  expect(sw).not.toMatch(/localStorage|indexedDB|Clear-Site-Data|unregister/i);
  expect(conf).not.toMatch(/Clear-Site-Data/i);
  // the worker throws away old copies of pages and files, nothing else
  expect(sw.match(/caches\.delete\(/g)?.length).toBe(1);
});
