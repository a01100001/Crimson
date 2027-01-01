// A new version finds its way onto the phone by itself, at a quiet moment, and
// one that doesn't start there is not taken twice.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { en } from '@/i18n/en';

const h = vi.hoisted(() => { process.env.NEXT_PUBLIC_BUILD = 'aaaaaaa'; return { live: 'aaaaaaa', refreshed: [] as unknown[][], tab: 'us' }; });
vi.mock('@/components/AppContext', () => ({ useApp: () => ({ s: en, tab: h.tab }) }));
vi.mock('@/lib/fresh', async (orig) => ({ ...(await orig<object>()), refresh: async (...a: unknown[]) => void h.refreshed.push(a) }));
import { Fresh } from '@/components/Fresh';
import { decide, freshBootScript, hold, busyWhen, isBusy, isChunkError, newer, newerBuild, recoverFromChunk, type Moment } from '@/lib/fresh';

beforeEach(() => { h.live = 'aaaaaaa'; h.refreshed = []; localStorage.clear(); sessionStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); document.body.innerHTML = ''; });
const net = (f: () => unknown) => vi.stubGlobal('fetch', vi.fn(async () => f()));
const live = () => net(() => Response.json({ build: h.live }));
const clock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] });
const settle = () => act(() => vi.advanceTimersByTimeAsync(10));
const away = async (ms: number) => {
  let state: DocumentVisibilityState = 'hidden';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => state);
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(ms); });
  state = 'visible';
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(10); });
};

// ---- when
const m = (x: Partial<Moment>): Moment => ({ when: 'open', newer: true, busy: false, touched: false, since: 2000, away: 0, lockAfter: null, tries: 0, ...x });
it('takes a new version at once only at a quiet moment', () => {
  expect(decide(m({ newer: false }))).toBe('no');
  expect(decide(m({}))).toBe('now'); // right at the start
  expect(decide(m({ since: 25_000 }))).toBe('later'); // she has been at it a while
  expect(decide(m({ touched: true }))).toBe('later');
  expect(decide(m({ busy: true }))).toBe('later');
  expect(decide(m({ lockAfter: 120_000 }))).toBe('later'); // a fresh start would ask for the lock again
  expect(decide(m({ when: 'back', since: 9e6, away: 45_000 }))).toBe('now'); // back after a while
  expect(decide(m({ when: 'back', since: 9e6, away: 5_000 }))).toBe('later'); // only looked away for a moment
  expect(decide(m({ when: 'back', since: 9e6, away: 45_000, lockAfter: 120_000 }))).toBe('later');
  expect(decide(m({ when: 'back', since: 9e6, away: 200_000, lockAfter: 120_000 }))).toBe('now'); // it locks anyway
  expect(decide(m({ when: 'back', away: 45_000, busy: true }))).toBe('later');
  expect(decide(m({ when: 'tick', since: 9e6 }))).toBe('later'); // never under her fingers
  expect(decide(m({ tries: 2 }))).toBe('later'); // two reloads didn't bring it: no loop
});

it('counts her as busy with a sheet open, a box in use, words typed, a film or a song, or a match', () => {
  expect(isBusy()).toBe(false);
  document.body.innerHTML = '<div role="dialog" aria-modal="true"></div>';
  expect(isBusy()).toBe(true);
  document.body.innerHTML = '<textarea></textarea><input id="i">';
  expect(isBusy()).toBe(false);
  (document.querySelector('textarea') as HTMLTextAreaElement).value = 'Dear Foküs,';
  expect(isBusy()).toBe(true);
  document.body.innerHTML = '<input id="i">';
  (document.getElementById('i') as HTMLInputElement).focus();
  expect(isBusy()).toBe(true);
  document.body.innerHTML = '';
  const let_go = hold();
  expect(isBusy()).toBe(true);
  let_go();
  let song = true;
  const off = busyWhen(() => song);
  expect(isBusy()).toBe(true);
  song = false;
  expect(isBusy()).toBe(false);
  off();
});

// ---- the app
it('takes a newer version by itself when it opens, back on the screen she was on', async () => {
  clock();
  h.live = 'bbbbbbb';
  live();
  render(<Fresh />);
  await settle();
  expect(h.refreshed).toEqual([['us', 'bbbbbbb']]);
  expect(screen.getByRole('status').textContent).toBe(en.fresh.going);
});

it('says nothing while it is the newest, waits while she is busy, and takes it when she comes back after a while', async () => {
  clock();
  live();
  document.body.innerHTML = '<div role="dialog" aria-modal="true"></div>';
  render(<Fresh />, { container: document.body.appendChild(document.createElement('div')) });
  await settle();
  expect(screen.queryByRole('status')).toBeNull();
  h.live = 'bbbbbbb';
  await act(() => vi.advanceTimersByTimeAsync(15 * 60_000)); // the quarter-hour look
  expect(screen.getByRole('button', { name: /newer Crimson/ })).toBeTruthy();
  expect(h.refreshed).toEqual([]); // the sheet is open
  document.querySelector('[aria-modal]')?.remove();
  await away(5_000);
  expect(h.refreshed).toEqual([]); // only a moment away
  await away(60_000);
  expect(h.refreshed).toEqual([['us', 'bbbbbbb']]);
});

it('leaves it to her tap once she has started on something, and the tap takes it', async () => {
  clock();
  net(async () => { await new Promise((r) => setTimeout(r, 500)); return Response.json({ build: 'bbbbbbb' }); });
  render(<Fresh />);
  await act(async () => { fireEvent.pointerDown(window); await vi.advanceTimersByTimeAsync(600); });
  expect(h.refreshed).toEqual([]);
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: /newer Crimson/ })));
  expect(h.refreshed).toEqual([['us', 'bbbbbbb']]);
});

it('takes no answer, an odd one, or the version that broke on this phone for no news', async () => {
  net(() => { throw new TypeError('offline'); });
  expect(await newerBuild()).toBe(false);
  net(() => new Response('<html>', { status: 200 }));
  expect(await newerBuild()).toBe(false);
  net(() => Response.json({ build: '' }));
  expect(await newerBuild()).toBe(false);
  net(() => Response.json({ build: 'ccccccc' }));
  expect(await newer()).toBe('ccccccc');
  localStorage.setItem('crimson.pin', 'ccccccc');
  expect(await newer()).toBe('');
});

it('a part of the app that is no longer on the site brings one reload, never a loop', () => {
  expect(isChunkError(new Error('Loading chunk 812 failed.'))).toBe(true);
  expect(isChunkError({ name: 'ChunkLoadError', message: 'x' })).toBe(true);
  expect(isChunkError(new TypeError('Importing a module script failed.'))).toBe(true);
  expect(isChunkError(new Error('Cannot read properties of undefined'))).toBe(false);
  expect(recoverFromChunk(new Error('Loading chunk 9 failed.'), 'us')).toBe(true);
  expect(recoverFromChunk(new Error('Loading chunk 9 failed.'), 'us')).toBe(false);
  expect(h.refreshed).toEqual([]); // the real refresh is inside the module: only the count is checked here
});

// ---- a version that doesn't start
function boot(ok: string | null) {
  const store: Record<string, string> = ok ? { 'crimson.ok': ok } : {}, said: unknown[] = [], went: string[] = [];
  const timers: (() => void)[] = [];
  const win: Record<string, unknown> = {};
  const ctx = {
    window: win, document: { visibilityState: 'visible' },
    localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v) },
    sessionStorage: { getItem: () => null, setItem() {} },
    navigator: { serviceWorker: { controller: { postMessage: (x: unknown) => said.push(x) } } },
    location: { replace: (u: string) => went.push(u) },
    setInterval: (f: () => void) => { timers.push(f); return 1; }, clearInterval: () => void timers.splice(0),
    setTimeout: (f: () => void) => f(),
  };
  runInNewContext(freshBootScript('bbbbbbb'), ctx);
  return { store, said, went, win, beat: (n: number) => { for (let i = 0; i < n; i++) timers.forEach((f) => f()); } };
}
it('goes back to the last version that started on this phone when a new one does not start', () => {
  const first = boot(null); // the first version ever here: nothing to go back to
  first.beat(30);
  expect(first.said).toEqual([]);
  const fine = boot('aaaaaaa');
  fine.beat(10);
  fine.win.__crimsonUp = 'bbbbbbb';
  fine.beat(30);
  expect(fine.said).toEqual([]);
  const stuck = boot('aaaaaaa');
  stuck.beat(24);
  expect(stuck.said).toEqual([]);
  stuck.beat(1);
  expect(stuck.said).toEqual([{ type: 'pin', bad: 'bbbbbbb' }]);
  expect(stuck.store['crimson.pin']).toBe('bbbbbbb');
  expect(stuck.went).toEqual(['/']);
});

// ---- the worker
function worker(net: (url: string) => Response | Promise<Response>) {
  const on: Record<string, (e: unknown) => void> = {}, stores = new Map<string, Map<string, Response>>();
  const key = (r: unknown) => (typeof r === 'string' ? r : new URL((r as { url: string }).url).pathname);
  const open = async (n: string) => {
    const c = stores.get(n) ?? new Map<string, Response>();
    stores.set(n, c);
    return {
      match: async (r: unknown) => c.get(key(r))?.clone(),
      put: async (r: unknown, v: Response) => void c.set(key(r), v),
      delete: async (r: unknown) => c.delete(key(r)),
      keys: async () => [...c.keys()].map((k) => ({ url: 'https://x.test' + k })),
    };
  };
  const caches = { open, keys: async () => [...stores.keys()], delete: async (n: string) => stores.delete(n), match: async (r: unknown) => { for (const c of stores.values()) { const x = c.get(key(r)); if (x) return x.clone(); } return undefined; } };
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    URL, Date, Object, String, Array, Math, JSON, Number, Set, Headers, Response, Promise,
    fetch: async (r: { url: string }) => net(r.url), caches,
    self: { location: { origin: 'https://x.test' }, addEventListener: (n: string, f: (e: unknown) => void) => (on[n] = f), clients: { claim: async () => {} } },
  });
  const go = async (path: string, mode = 'navigate') => {
    const waits: Promise<unknown>[] = [];
    let answer: Promise<Response> | undefined;
    on.fetch({ request: { method: 'GET', url: 'https://x.test' + path, mode }, waitUntil: (p: Promise<unknown>) => waits.push(p), respondWith: (p: Promise<Response>) => (answer = p) });
    const r = await answer;
    await Promise.all(waits);
    await Promise.all(waits); // what the first ones started
    return r ? await r.text() : undefined;
  };
  const tell = async (data: unknown) => { const waits: Promise<unknown>[] = []; on.message({ data, waitUntil: (p: Promise<unknown>) => waits.push(p) }); await Promise.all(waits); };
  return { go, tell, stores };
}
const pageOf = (b: string, status = 200) => new Response(`page ${b}`, { status, headers: b ? { 'x-crimson-build': b } : {} });

it('keeps the newest page, and the one before it, for when there is no internet or the site is broken', async () => {
  let site: () => Response | Promise<Response> = () => pageOf('aaaaaaa');
  const w = worker(() => site());
  expect(await w.go('/')).toBe('page aaaaaaa');
  site = () => pageOf('bbbbbbb');
  expect(await w.go('/?tab=us')).toBe('page bbbbbbb');
  expect(await (await w.stores.get('dongu-shell-v1')!.get('/__shell-prev'))?.clone().text()).toBe('page aaaaaaa');
  site = () => { throw new TypeError('offline'); };
  expect(await w.go('/')).toBe('page bbbbbbb');
  site = () => new Response('gone', { status: 404 });
  expect(await w.go('/')).toBe('page bbbbbbb');
});

it('serves the last version in place of one that did not start here, until the site has another', async () => {
  let site = () => pageOf('aaaaaaa');
  const w = worker(() => site());
  await w.go('/');
  site = () => pageOf('bbbbbbb');
  await w.go('/');
  await w.tell({ type: 'pin', bad: 'bbbbbbb' });
  await w.tell({ type: 'pin', bad: '<script>' }); // anything odd is ignored
  expect(await w.go('/')).toBe('page aaaaaaa');
  expect(await w.go('/')).toBe('page aaaaaaa'); // and it doesn't overwrite the good copy
  site = () => pageOf('ccccccc');
  expect(await w.go('/')).toBe('page ccccccc');
  site = () => pageOf('bbbbbbb');
  expect(await w.go('/')).toBe('page bbbbbbb'); // the pin is gone once another version came
});

it('asks for a redrawn picture again once a day, but never for a build file', async () => {
  const asked: string[] = [];
  let t = Date.now();
  vi.spyOn(Date, 'now').mockImplementation(() => t);
  const w = worker((u) => { asked.push(new URL(u).pathname); return new Response(`v${asked.length}`); });
  await w.go('/icons/paw-192.png', 'no-cors');
  await w.go('/_next/static/chunks/a.js', 'no-cors');
  t += 3_600_000;
  expect(await w.go('/icons/paw-192.png', 'no-cors')).toBe('v1');
  expect(asked).toEqual(['/icons/paw-192.png', '/_next/static/chunks/a.js']);
  t += 86_400_000;
  expect(await w.go('/icons/paw-192.png', 'no-cors')).toBe('v1'); // this time the old one, the new one is fetched behind it
  expect(await w.go('/_next/static/chunks/a.js', 'no-cors')).toBe('v2');
  expect(asked).toEqual(['/icons/paw-192.png', '/_next/static/chunks/a.js', '/icons/paw-192.png']);
  expect(await w.go('/icons/paw-192.png', 'no-cors')).toBe('v3');
});
