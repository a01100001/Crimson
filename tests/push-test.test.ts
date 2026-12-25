// The test notification: the button, the server's answers and the worker.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ answer: {} as object, body: null as unknown, saved: 0, invoked: () => undefined as void }));
vi.mock('@/lib/supabase', () => ({
  cloudConfigured: true,
  sb: () => ({
    from: () => ({ upsert: async () => { h.saved++; return { error: null }; } }),
    functions: { invoke: async (_n: string, o: { body: unknown }) => { h.body = o.body; h.invoked(); return h.answer; } },
  }),
}));
import { testPush } from '@/lib/push';

const shown: string[] = [];
const sw = new EventTarget() as EventTarget & { getRegistration: () => Promise<unknown> };
const sub = { endpoint: 'https://push.test/1', toJSON: () => ({ endpoint: 'https://push.test/1', keys: { p256dh: 'p', auth: 'a' } }) };
let on: typeof sub | null = sub;
sw.getRegistration = async () => ({ update: async () => undefined, pushManager: { getSubscription: async () => on }, showNotification: async (t: string, o: { body: string }) => void shown.push(`${t}: ${o.body}`) });
Object.defineProperty(navigator, 'serviceWorker', { value: sw, configurable: true });
const go = () => testPush({ title: 'Crimson', body: 'Just a test.' }, 300);
afterEach(() => { on = sub; h.saved = 0; h.invoked = () => undefined; shown.length = 0; });

it('goes to this phone only and says whether it came through', async () => {
  h.answer = { data: { sent: 1 }, error: null };
  h.invoked = () => void setTimeout(() => sw.dispatchEvent(new MessageEvent('message', { data: { type: 'test' } })), 20);
  expect(await go()).toBe('arrived');
  expect(h.body).toEqual({ test: sub.endpoint });
  expect(h.saved).toBe(1);
  h.invoked = () => undefined;
  expect(await go()).toBe('late');
  expect(shown).toEqual([]);
});

it('says plainly what is wrong', async () => {
  h.answer = { data: { sent: 0 }, error: null };
  await expect(go()).rejects.toThrow('err.pushRefused');
  h.answer = { data: null, error: { context: { status: 500 } } };
  await expect(go()).rejects.toThrow('err.pushServer');
  h.answer = { data: null, error: { context: { status: 400 } } }; // a server from before the test existed
  expect(await go()).toBe('local');
  expect(shown).toEqual(['Crimson: Just a test.']);
  on = null;
  await expect(go()).rejects.toThrow('err.pushOff');
});

it('the worker shows it and tells the open app, and never dresses it up as anything else', async () => {
  const on: Record<string, (e: unknown) => void> = {}, notes: [string, { body: string; tag: string }][] = [], told: unknown[] = [];
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    URL, Date, Object, String, Array, Math, JSON,
    caches: { open: async () => ({ match: async () => undefined }) },
    self: { addEventListener: (n: string, f: (e: unknown) => void) => (on[n] = f), registration: { showNotification: async (t: string, o: never) => void notes.push([t, o]) }, clients: { matchAll: async () => [{ postMessage: (m: unknown) => told.push(m) }] } },
  });
  let done: Promise<unknown> = Promise.resolve();
  const push = (d: object) => { on.push({ data: { json: () => d }, waitUntil: (p: Promise<unknown>) => (done = p) }); return done; };
  await push({ k: 'test' });
  expect(notes[0][0]).toBe('Crimson');
  expect(notes[0][1]).toMatchObject({ body: 'Just a test. It works.', tag: 'test' });
  expect(JSON.stringify(told)).toBe('[{"type":"test"}]');
  await push({ k: 'sos' });
  expect(told.length).toBe(1);
});
