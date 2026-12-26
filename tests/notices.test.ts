// What his notifications say, and what the server learns from them (nothing).
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';
import lines from '@/fokus/data/lines.json';
import { codeFor, HINTS, hintOf, voiceFor, type Voice } from '@/lib/notices';
import { BIG } from '@/lib/came';
import { partnerPayload } from '../supabase/functions/_shared/logic';

const L = lines as Record<string, string[]>;
const ids = (secret: string) => ({ idFor: async (_k: 'signal', n: string) => { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret + n)); return Buffer.from(h).toString('hex').slice(0, 32); } });
type Note = { title: string; body: string; icon: string; tag: string; image?: string; silent?: boolean; requireInteraction?: boolean; data: { url: string } };

let box: Record<string, string> = {};
let clock: Date | undefined;
beforeEach(() => { box = {}; clock = undefined; });
function phone(cfg: object) {
  box['/__sw-config'] = JSON.stringify(cfg);
  const on: Record<string, (e: unknown) => void> = {}, notes: Note[] = [];
  class At extends Date { constructor(...a: []) { super(...(clock ? [clock.getTime()] as unknown as [] : a)); } }
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    URL, Date: At, Object, String, Array, Math, JSON, Promise, RegExp,
    Response: class { constructor(public t: string) {} },
    caches: { open: async () => ({ match: async (k: string) => (box[k] ? { json: async () => JSON.parse(box[k]) } : undefined), put: async (k: string, r: { t: string }) => void (box[k] = r.t) }) },
    self: { addEventListener: (n: string, f: (e: unknown) => void) => (on[n] = f), registration: { showNotification: async (title: string, o: Omit<Note, 'title'>) => void notes.push({ title, ...o }) }, clients: { matchAll: async () => [] } },
  });
  return async (d: object) => { let done: Promise<unknown> = Promise.resolve(); on.push({ data: { json: () => d }, waitUntil: (p: Promise<unknown>) => (done = p) }); await done; return notes.at(-1)!; };
}
const base = { name: 'Crimson', icon: '/icons/paw-192.png', texts: { signal: 'New sign', gift: 'Something is waiting for you', sos: 'Come home', claim: 'Someone is collecting', reminder: 'A little reminder', jokes: 'Time for something new', pill: 'Pill time' } };
const us = ids('ours');
let him: Voice, her: Voice;
beforeEach(async () => { him = await voiceFor(us, 'partner', L); her = await voiceFor(us, 'tracker', L); });

describe('what happened', () => {
  it('is only told for harmless things; her buttons, the hot one and sealed letters stay a sign', () => {
    expect(hintOf({ code: 'kiss' }, 'signal')).toBe('kiss');
    expect(hintOf({ code: 'kiss' }, 'gift')).toBe('full');
    expect(hintOf({ code: 'letter' }, 'signal')).toBe('read');
    for (const c of ['su', 'cik', 'sar', 'yal', 'hot', 'sos', 'letters', 'capsule', 'toString', 'my own button']) expect(hintOf({ code: c }, 'signal'), c).toBeUndefined();
    expect(hintOf({ code: 'kiss' }, 'sos')).toBeUndefined();
    expect(hintOf(undefined, 'signal')).toBeUndefined();
  });
  it('travels as a code that another couple, or the server, can’t read', async () => {
    const a = await codeFor(us, 'kiss');
    expect(partnerPayload('signal', a)).toEqual({ k: 'signal', h: a });
    expect(JSON.stringify(partnerPayload('signal', a))).not.toMatch(/kiss/);
    expect(await codeFor(ids('theirs'), 'kiss')).not.toBe(a);
    for (const bad of ['kiss', '', 4, null, undefined, `${a}0`, { a }]) expect(partnerPayload('gift', bad)).toEqual({ k: 'gift' });
    expect(new Set(Object.keys(him.codes)).size).toBe(HINTS.length);
  });
});

describe('on his phone', () => {
  it('shows the face and says the line that belong to it', async () => {
    const push = phone({ ...base, voice: him }), h = async (x: 'kiss' | 'note' | 'read' | 'cards' | 'full' | 'wish' | 'stock') => codeFor(us, x);
    clock = new Date(2027, 0, 9, 15);
    expect(await push({ k: 'signal', h: await h('note') })).toMatchObject({ title: 'Foküs', icon: '/fokus/notes/note-1.webp', image: '/fokus/notes/note-1w.webp', tag: 'note', data: { url: '/?tab=us' } });
    expect(L['push.to.him.note']).toContain((await push({ k: 'signal', h: await h('note') })).body);
    expect(await push({ k: 'signal', h: await h('cards') })).toMatchObject({ icon: '/fokus/notes/cards-1.webp', data: { url: '/?tab=games' } });
    expect(await push({ k: 'gift', h: await h('full') })).toMatchObject({ icon: '/fokus/notes/claim-1.webp', tag: 'full' });
    const plain = await push({ k: 'signal' });
    expect(plain.icon).toBe('/fokus/notes/sign-1.webp');
    expect(L['push.to.him.sign']).toContain(plain.body);
    // a code that doesn't belong there, or that nobody knows, is a sign like any other
    expect((await push({ k: 'signal', h: await h('full') })).tag).toBe('signal');
    expect((await push({ k: 'signal', h: '0'.repeat(32) })).tag).toBe('signal');
    expect((await push({ k: 'claim' })).icon).toBe('/fokus/notes/claim-1.webp');
  });
  it('counts the kisses of the day, and starts again tomorrow', async () => {
    const push = phone({ ...base, voice: him }), k = { k: 'signal', h: await codeFor(us, 'kiss') };
    clock = new Date(2027, 0, 9, 15);
    expect(L['push.to.him.kiss']).toContain((await push(k)).body);
    expect((await push(k)).body).toMatch(/2/);
    expect((await push(k)).body).toMatch(/3/);
    clock = new Date(2027, 0, 10, 23, 30);
    expect(L['push.to.him.kiss.late']).toContain((await push(k)).body);
  });
  it('doesn’t repeat a line before all the others have had their turn, not even after a restart', async () => {
    const all = L['push.to.him.claim'], seen: string[] = [];
    for (let i = 0; i < all.length; i++) seen.push((await phone({ ...base, voice: him })({ k: 'claim' })).body);
    expect(new Set(seen).size).toBe(all.length);
    expect((await phone({ ...base, voice: him })({ k: 'claim' })).body).not.toBe(seen.at(-1));
  });
});

describe('the shelf that has to be counted', () => {
  it('a list from her opens on his Today', async () => {
    const n = await phone({ ...base, voice: him })({ k: 'signal', h: await codeFor(us, 'stock') });
    expect(n).toMatchObject({ title: 'Foküs', icon: '/fokus/notes/sign-1.webp', tag: 'stock', data: { url: '/?tab=today' } });
    expect(L['push.to.him.stock']).toContain(n.body);
  });
  it('so does the morning of the check, in the words that his phone has kept', async () => {
    const at = Date.now() - 5 * 60_000, special = [{ from: at - 60_000, to: at + 8_100_000, line: L['push.stock'][0], show: 'cupboard' }];
    const push = phone({ ...base, voice: him, special });
    expect(await push({ k: 'fokus' })).toMatchObject({ title: 'Foküs', body: L['push.stock'][0], data: { url: '/?tab=today' } });
    // anything else of his still opens at his place
    expect((await phone({ ...base, voice: him, special: [{ ...special[0], show: 'talk' }] })({ k: 'fokus' })).data.url).toBe('/?tab=fokus&show=talk');
  });
});

describe('the ones that matter', () => {
  it('a call for help always says Come home in its title and stays on the screen', async () => {
    const push = phone({ ...base, voice: him });
    for (let i = 0; i < 10; i++) {
      const n = await push({ k: 'sos', h: await codeFor(us, 'kiss') });
      expect(n).toMatchObject({ title: 'Come home', tag: 'sos', icon: '/fokus/notes/sos-1.webp', requireInteraction: true });
      expect(L['push.to.sos']).toContain(n.body);
      expect(n.silent).toBeUndefined();
    }
  });
  it('a pill reminder has a picture of its own that nothing else uses, and without her yes it stays plain', async () => {
    const say = { ...base, voice: her, pillLines: ['Pill time, captain.'], nudgeLines: ['Me again. The pill.'] };
    expect(await phone(say)({ k: 'reminder', l: 'x', p: 'pill' })).toMatchObject({ title: 'Pill time', body: 'Pill time, captain.', icon: '/fokus/notes/pill-1.webp', tag: 'pill' });
    expect(await phone({ ...base, voice: her })({ k: 'reminder', l: 'My label', p: 'pill' })).toMatchObject({ title: 'Crimson', body: 'My label', icon: '/icons/paw-192.png' });
    const push = phone(say), pics = new Set<string>();
    for (let i = 0; i < 30; i++) pics.add((await push({ k: 'test' })).icon);
    for (const k of ['signal', 'gift', 'claim', 'jokes', 'fokus']) pics.add((await push({ k })).icon);
    expect(pics.size).toBeGreaterThan(10);
    for (const p of pics) expect(p).not.toMatch(/pill|sos|alarm/);
  });
  it('a reminder keeps the label she chose', async () => {
    expect(await phone({ ...base, voice: her })({ k: 'reminder', l: 'My label' })).toMatchObject({ title: 'My label', icon: '/fokus/notes/bell-1.webp', data: { url: '/' } });
  });
  it('without his voice, and in the discreet look, everything is as plain as before', async () => {
    const push = phone({ ...base, name: 'Notes', icon: '/icons/notes-192.png' });
    for (const [k, body] of [['signal', 'New sign'], ['gift', 'Something is waiting for you'], ['sos', 'Come home'], ['claim', 'Someone is collecting']]) {
      const n = await push({ k, h: him && Object.keys(him.codes)[0] });
      expect(n).toMatchObject({ title: 'Notes', body, icon: '/icons/notes-192.png' });
      expect(n.image).toBeUndefined();
    }
  });
});

it('every picture is there, and small enough for a phone on the move', () => {
  const sw = readFileSync('public/sw.js', 'utf8'), list = (n: string) => runInNewContext(`(${sw.match(new RegExp(`const ${n} = ([^;]+);`))![1]})`) as string[];
  const faces = new Set([...Object.values(list('FACES')), ...Array.from(list('TRY')), 'hello', 'story', 'pill', 'alarm']);
  for (const f of faces) expect(existsSync(`public/fokus/notes/${f}-1.webp`), f).toBe(true);
  for (const f of Array.from(list('WIDE'))) expect(readFileSync(`public/fokus/notes/${f}-1w.webp`).length, f).toBeLessThan(40_000);
});
it('there are enough lines for both of them, and they fit on a lock screen', () => {
  const need = ['signal', 'gift', 'cards', 'sos', 'reminder', 'test'];
  for (const v of [him, her]) for (const k of need) expect(v.lines[k]?.length, k).toBeGreaterThan(4);
  for (const k of ['kiss', 'kiss.more', 'kiss.late', 'note', 'read', 'full', 'wish', 'claim', 'jokes']) expect(him.lines[k]?.length, k).toBeGreaterThan(4);
  for (const [k, v] of Object.entries(L)) if (k.startsWith('push.to.')) for (const t of v) {
    expect(t.length, t).toBeLessThan(115);
    expect(/\{/.test(t), t).toBe(k === 'push.to.him.kiss.more');
    expect(t).not.toMatch(/fuck|shit|arse|bastard|damn|hell\b/i);
  }
});

describe('on an iPhone', () => {
  const tap = (n: Note) => n.data as unknown as { url: string; pic?: string; line?: string };
  it('says in the title what Android shows in a picture; the pill and SOS each have a sign of their own', async () => {
    const push = phone({ ...base, ios: true, voice: her, pillLines: ['Pill time, captain.'], helloLines: ['Psst.'] });
    expect((await push({ k: 'gift' })).title).toBe('Foküs 🎁');
    expect((await push({ k: 'signal', h: await codeFor(us, 'cards') })).title).toBe('Foküs 🃏');
    expect((await push({ k: 'sos' })).title).toBe('Come home 🚨');
    expect((await push({ k: 'reminder', l: 'x', p: 'pill' })).title).toBe('Pill time ⏰');
    expect((await push({ k: 'fokus' })).title).toBe('Foküs 🦊');
    expect((await phone({ ...base, ios: true })({ k: 'gift' })).title).toBe('Crimson');
    expect((await phone({ ...base, voice: her })({ k: 'gift' })).title).toBe('Foküs');
  });
  it('a tap brings him in big with the same words, but never before the pill or a call for help', async () => {
    const push = phone({ ...base, ios: true, voice: her, pillLines: ['Pill time, captain.'], helloLines: ['Psst.'] });
    const g = await push({ k: 'gift' });
    expect(tap(g)).toEqual({ url: '/?tab=us', pic: 'gift', line: g.body });
    for (const d of [{ k: 'sos' }, { k: 'reminder', p: 'pill', l: 'x' }, { k: 'reminder', l: 'x' }, { k: 'fokus' }]) expect(tap(await push(d)).pic).toBeUndefined();
  });
  it('has him on the home screen in its own icon, except in the discreet look', async () => {
    expect(readFileSync('src/app/layout.tsx', 'utf8')).toMatch(/look === 'none' \? 'fox' : d\.icon/);
    expect(existsSync('public/icons/fox-180.png')).toBe(true);
  });
  it('the page and the worker mean the same big pictures, and all of them are there', () => {
    const sw = readFileSync('public/sw.js', 'utf8').match(/const BIG = (\[[^\]]+\])/)![1].replace(/'/g, '"');
    expect(JSON.parse(sw)).toEqual([...BIG]);
    for (const f of BIG) expect(readFileSync(`public/fokus/notes/${f}-1b.webp`).length, f).toBeLessThan(90_000);
    const css = readFileSync('src/app/globals.css', 'utf8');
    for (const f of BIG) if (f !== 'sign') expect(css).toContain(`.came-${f} `);
  });
});
