import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import facts from '@/fokus/data/facts.json';
import hot from '@/fokus/data/hot.json';
import linesJson from '@/fokus/data/lines.json';
import tales from '@/fokus/data/tales.json';
import { choose, factFor, freshFokus, lineId, subjects, withExtra, type Lines, type Moment } from '@/fokus/brain';
import { answer } from '@/fokus/chat';
import { doing, trips } from '@/fokus/life';
import { parseTales } from '@/fokus/stories';
import { MOODS, SYMPTOMS } from '@/lib/content';
import { addDays } from '@/lib/dates';
import { comfortTime, helloTimes } from '@/lib/fokusSync';
import { MemoryKV, Vault, type Remote, type Row } from '@/lib/vault';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { parsePack, withPack } from '@/components/fokus/FokusTools';
import { cleanTurns, PERSONA, readAnswer } from '@shared/fokus';
import { reminderPayload } from '@shared/logic';

const lines = linesJson as unknown as Lines;
const base: Moment = { minutes: 600, weekday: 2, moods: [], symptoms: [] };

describe('what he says', () => {
  it('has at least 1,700 different lines, 200 for the hot button, and an id for each', () => {
    const all = Object.values(lines).flat();
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBeGreaterThanOrEqual(1700);
    expect(hot.length).toBeGreaterThanOrEqual(200);
    expect(new Set(all.map(lineId)).size).toBe(all.length);
  });
  it('has something to say for every mood, symptom, phase and part of the day', () => {
    for (const k of MOODS) expect(lines[`mood.${k}`]?.length, k).toBeGreaterThan(5);
    for (const k of SYMPTOMS) expect(lines[`sym.${k}`]?.length, k).toBeGreaterThan(5);
    for (const phase of ['menstrual', 'follicular', 'ovulation', 'luteal', 'late', 'pillActive', 'pillBreak'])
      for (const h of [3, 9, 14, 20, 23]) for (const [k] of subjects({ ...base, minutes: h * 60, weekday: h % 7, phase })) expect(lines[k]?.length, k).toBeGreaterThan(3);
  });
  it('never repeats a line while there is a new one', () => {
    const seen = new Set<string>();
    const n = lines.any.length + lines.ata.length;
    for (let i = 0; i < n; i++) {
      const x = choose(lines, [['any', 1], ['ata', 1]], seen)!;
      expect(x.repeat).toBe(false);
      expect(seen.has(x.id)).toBe(false);
      seen.add(x.id);
    }
    expect(choose(lines, [['any', 1], ['ata', 1]], seen)!.repeat).toBe(true);
  });
  it('uses the lines that Ata adds', () => {
    const l = withExtra(lines, [{ key: 'any', text: 'Tell her about the soup.' }]);
    expect(l.any).toContain('Tell her about the soup.');
    expect(lines.any).not.toContain('Tell her about the soup.');
  });
  it('keeps health and moods off the lock screen, and always says pill for the pill', () => {
    for (const k of ['push.hello', 'push.story']) for (const t of lines[k]) expect(t).not.toMatch(/pill|period|cramp|bleed|hormone|pms|mood|\bsad\b|\{/i);
    for (const k of ['pill.push', 'pill.nudge']) for (const t of lines[k]) expect(t).toMatch(/pill/i);
  });
  it('spaces show facts: the two favourites sooner, the rest about weekly, none twice', () => {
    const st = { ...freshFokus(), fact: '2026-12-20', factsSeen: [] as string[] };
    expect(factFor(facts, st, '2026-12-21')).toBeNull();
    for (let i = 0; i < 40; i++) expect(['Adventure Time', 'Over the Garden Wall']).toContain(factFor(facts, st, '2026-12-22')!.topic);
    const topics = new Set(Array.from({ length: 400 }, () => factFor(facts, st, '2026-12-27')!.topic));
    expect(topics.has('Game of Thrones')).toBe(true);
    expect(factFor(facts, { ...st, factsSeen: facts.map((f) => lineId(f.text)) }, '2027-02-01')).toBeNull();
  });
});

describe('his day', () => {
  it('is the same on both phones and adds up over a year', () => {
    let out = 0;
    for (let i = 0, d = '2026-01-01'; i < 365; i++, d = addDays(d, 1)) {
      expect(doing(d, 3 * 60).asleep).toBe(true);
      expect(doing(d, 13 * 60 + 20)).toEqual(doing(d, 13 * 60 + 20));
      const t = trips(d);
      out += t.length;
      for (const x of t) {
        const w = doing(d, x.from + 1);
        expect(w.spot).toBe('out');
        expect(w.back).toBe(x.to);
      }
    }
    expect(out).toBeGreaterThan(250);
  });
});

describe('talking to him', () => {
  const a = (t: string) => answer(t, 'Ata');
  it('drops the act when she may be in danger', () => {
    for (const t of ['I want to die', "i don't want to be here", 'I wanna kill myself', 'everyone would be better off without me', 'I’ve been thinking about suicide', 'I want to end it all']) {
      const r = a(t);
      expect(r.serious, t).toBe(true);
      expect(r.text).toMatch(/112/);
      expect(r.acts?.[0].act.sos).toBe(true);
    }
    expect(a('he hits me').serious).toBe(true);
    expect(a('I died laughing at that').serious).toBeUndefined();
  });
  it('never advises on the pill or on medicine', () => {
    for (const t of ['I forgot my pill yesterday', 'took two pills by mistake', 'can I get pregnant if I threw up after the pill?', 'what dose of ibuprofen should I take']) {
      const r = a(t);
      expect(r.serious, t).toBe(true);
      expect(r.text).toMatch(/pharmacist/);
    }
    expect(a('where is my pill history').acts?.[0].act.go).toBe('pill');
  });
  it('knows its way around the app and hears a feeling', () => {
    expect(a('where can I see the calendar?').acts?.[0].act.go).toBe('calendar');
    expect(a('how do I change the notifications?').acts?.[0].act.go).toBe('settings');
    expect(a('tell me a story').acts?.[0].act.tale).toBe(true);
    expect(a('I had an awful day').key).toBe('chat.sad');
    expect(a('ata is so annoying').key).toBe('chat.angry');
    expect(a('my arm hurts, tell me about yours').key).toBe('chat.pain');
    expect(a('are you a robot').key).toBe('chat.ai');
    expect(a('qwerty zxcv').key).toBe('chat.unknown');
  });
  it('has lines for everything he can hear', () => {
    const src = readFileSync('src/fokus/chat.ts', 'utf8');
    for (const [, k] of src.matchAll(/'((?:chat|mood|interest|push)\.\w+|hungry)'/g)) expect(lines[k]?.length, k).toBeGreaterThan(1);
  });
});

describe('tales', () => {
  const all = parseTales(tales.src);
  it('each has a question, two answers, an ending and a way of looking at her', () => {
    expect(all.length).toBeGreaterThanOrEqual(6);
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    for (const t of all) {
      expect(t.ask && t.lead && t.question && t.moral && t.trophy.name, t.id).toBeTruthy();
      expect(t.choices.map((c) => !!c.later && c.shots.length > 0)).toEqual([true, true]);
      expect(t.end.length).toBeGreaterThan(0);
    }
  });
  it('can show him as he was: with his tail, all his whiskers, a hat, or an eye shut', () => {
    const f = (l: string) => parseTales(`=== x | film | X\nden mid | ${l}@0 | tail:push@1 | tailjar@2 | c`)[0].shots[0].fox!;
    expect(f('tw:idle')).toMatchObject({ tail: true, whole: true, hat: false, shut: 0, sword: false });
    expect(f('hs:guard')).toMatchObject({ hat: true, sword: true, tail: false });
    expect([f('o:stare').shut, f('z:hug').shut, f(':sit').shut]).toEqual([1, 2, 0]);
  });
  it('take private names from the family file and never need them', () => {
    expect(tales.src).toMatch(/\{queen\}/);
    expect(JSON.stringify(parseTales(tales.src, { queen: 'Queen Test' }))).toContain('Queen Test');
    expect(JSON.stringify(all)).not.toMatch(/\{(queen|lord|squire)\}/);
  });
  it('reads a family file and refuses nonsense', () => {
    const p = parsePack(JSON.stringify({ names: { queen: 'Q' }, lines: { any: ['Hi.', '', 3] }, tales: '=== x | comic | X\nask: a\nlead: b\nden mid | :sit@0 | - | - | c' }));
    expect(p.lines).toEqual({ any: ['Hi.'] });
    expect(parseTales(p.tales!)[0].shots[0].cap).toBe('c');
    for (const bad of ['[]', '{}', 'null', 'nope']) expect(() => parsePack(bad)).toThrow();
    // a small file goes on top; a whole one takes the place of what's there
    const more = parsePack(JSON.stringify({ add: true, cards: { sock: { name: 'S' }, dad: { quote: 'q' } } })), old = { ...p, cards: { dad: { name: 'D' } } };
    expect(withPack(old, more)).toEqual({ ...old, cards: { dad: { name: 'D', quote: 'q' }, sock: { name: 'S' } } }); expect(withPack(old, p)).toEqual(p); expect(withPack(undefined, more).cards).toEqual(more.cards);
  });
});

describe('the lock screen', () => {
  const push = async (cfg: object, data: object) => {
    const shown: { title: string; o: { body: string; icon: string; data: { url: string } } }[] = [];
    const on: Record<string, (e: unknown) => void> = {};
    const self = { addEventListener: (k: string, f: (e: unknown) => void) => (on[k] = f), registration: { showNotification: async (title: string, o: never) => void shown.push({ title, o }) } };
    const caches = { open: async () => ({ match: async () => ({ json: async () => cfg }) }) };
    vm.runInNewContext(readFileSync('public/sw.js', 'utf8'), { self, caches, console, URL, Promise, Object, Date, Math, String, Array, Response });
    let done: Promise<unknown> = Promise.resolve();
    on.push({ data: { json: () => data }, waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
    return shown[0];
  };
  const cfg = { name: 'Crimson', pillLines: ['Pill time, captain.'], nudgeLines: ['Me again. The pill.'], helloLines: ['Psst.'], storyLines: ['Got five minutes?'], storyUntil: 0 };
  it('says plainly that it is pill time when she wants that, and stays neutral otherwise', async () => {
    expect(await push(cfg, reminderPayload('pill', 'A little reminder'))).toMatchObject({ title: 'Pill time', o: { body: 'Pill time, captain.', data: { url: '/' } } });
    expect((await push(cfg, reminderPayload('pill_nudge', 'x'))).o.body).toBe('Me again. The pill.');
    expect(await push({ name: 'Notes' }, reminderPayload('pill', 'A little reminder'))).toMatchObject({ title: 'Notes', o: { body: 'A little reminder' } });
    expect((await push({ ...cfg, pillLines: ['Wrong line'] }, reminderPayload('pill', 'A little reminder'))).o.body).toBe('A little reminder');
  });
  it('uses the new name and paw on a phone that saved its settings before the rename, and leaves the discreet look alone', async () => {
    expect(await push({ name: 'Old', icon: '/icons/seker-192.png' }, { k: 'signal' })).toMatchObject({ title: 'Crimson', o: { icon: '/icons/paw-192.png' } });
    expect(await push({ name: 'Notes', icon: '/icons/notes-192.png' }, { k: 'signal' })).toMatchObject({ title: 'Notes', o: { icon: '/icons/notes-192.png' } });
  });
  it('never marks the message that goes to the partner', () => {
    expect(reminderPayload('pill_partner', 'x')).toEqual({ k: 'reminder', l: 'x' });
    expect(reminderPayload('daily', 'x')).toEqual({ k: 'reminder', l: 'x' });
  });
  it('lets him say hello, with a story after a rough day', async () => {
    expect(await push(cfg, { k: 'fokus' })).toMatchObject({ title: 'Foküs', o: { body: 'Psst.', data: { url: '/?tab=fokus' } } });
    expect((await push({ ...cfg, storyUntil: Date.now() + 1000 }, { k: 'fokus' })).o.body).toBe('Got five minutes?');
  });
  it('uses the words that belong to the hour, and only then', async () => {
    const own = (from: number, show = 'alarm') => ({ ...cfg, special: [{ from: Date.now() + from, to: Date.now() + from + 7.2e6, line: 'Important announcement.', show }] });
    const x = await push(own(-60000), { k: 'fokus' }) as unknown as { title: string; o: Record<string, unknown> };
    expect(x).toMatchObject({ title: 'Foküs', o: { body: 'Important announcement.', tag: 'fokus', silent: true, icon: '/fokus/notes/alarm-1.webp', data: { url: '/?tab=fokus&show=alarm' } } });
    expect((await push(own(3.6e6), { k: 'fokus' })).o.body).toBe('Psst.');
    expect((await push(own(-8e6), { k: 'fokus' })).o.body).toBe('Psst.');
    expect((await push(own(-60000, 'x&tab=us'), { k: 'fokus' })).o.data.url).toBe('/?tab=fokus');
    const pill = await push(own(-60000), reminderPayload('pill', 'A little reminder')) as unknown as { title: string; o: Record<string, unknown> };
    expect(pill).toMatchObject({ title: 'Pill time', o: { tag: 'pill' } });
    expect(pill.o.silent).toBeUndefined();
  });
  it('takes her to the story that the line promised', async () => {
    const stories = { 'Psst.': 'any', 'The door.': 'door', 'Odd.': 'x&tab=us' };
    const url = async (l: string) => (await push({ ...cfg, helloLines: [l], stories }, { k: 'fokus' })).o.data.url;
    expect(await url('The door.')).toBe('/?tab=fokus&story=door');
    expect(await url('Psst.')).toBe('/?tab=fokus&story=any');
    expect(await url('Nothing.')).toBe('/?tab=fokus');
    expect(await url('Odd.')).toBe('/?tab=fokus');
  });
  it('plans about three hellos a week, in the daytime and away from the pill', () => {
    const t = helloTimes('2026-01-01', 364, '14:00');
    expect(t.length / 52).toBeGreaterThan(2);
    expect(t.length / 52).toBeLessThan(4);
    for (const x of t) {
      expect(x.minutes).toBeGreaterThanOrEqual(600);
      expect(x.minutes).toBeLessThanOrEqual(1260);
      expect(Math.abs(x.minutes - 840)).toBeGreaterThanOrEqual(60);
    }
    expect(comfortTime(new Date(2026, 0, 5, 15, 0)).getHours()).toBe(17);
    expect(comfortTime(new Date(2026, 0, 5, 22, 30))).toEqual(new Date(2026, 0, 6, 11, 10));
    expect(comfortTime(new Date(2026, 0, 5, 1, 30))).toEqual(new Date(2026, 0, 5, 11, 10));
  });
});

describe('a server without the new setup', () => {
  it('still gets every pill entry, and his records wait on the phone', async () => {
    const got: Row[] = [];
    const remote: Remote = {
      pull: async () => [],
      push: async (rows) => {
        if (rows.some((r) => r.kind.startsWith('fokus'))) throw new Error('records_kind_check');
        got.push(...rows);
        return rows;
      },
    };
    const v = new Vault(new MemoryKV(), await deriveKeys('our secret moon 2026', newSalt()), remote);
    await v.put('fokusState', freshFokus());
    await v.put('doseEvent', { date: '2026-12-24', status: 'taken', loggedAt: 'x', source: 'tap' });
    await v.sync();
    await v.sync();
    expect(got.map((r) => r.kind)).toContain('doseEvent');
    expect(await v.pending()).toBe(1);
    expect(v.lastSyncError).toBeUndefined();
  });
});

describe('the optional AI', () => {
  it('is sent a few short turns and nothing else', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'x'.repeat(900) }));
    expect(cleanTurns([...many, { role: 'user', content: 'hi', extra: 1 }])!.length).toBe(8);
    expect(cleanTurns([{ role: 'user', content: 'x'.repeat(900) }])![0].content.length).toBe(500);
    for (const bad of [null, [], [{ role: 'system', content: 'x' }], [{ role: 'user', content: 3 }], [{ role: 'assistant', content: 'x' }]]) expect(cleanTurns(bad)).toBeNull();
    expect(PERSONA).toMatch(/doctor or a pharmacist/);
    expect(readAnswer({ choices: [{ message: { content: '<think>hm</think> Hello,\n friend. ' } }] })).toBe('Hello, friend.');
    expect(readAnswer({})).toBeNull();
  });
});

describe('the couple’s own corner', () => {
  it('keeps their private words out of everything that is published', () => {
    const src = ['content/fokus/tales/01-first-six.txt', 'content/fokus/tales/02-second-shelf.txt', 'src/fokus/data/lines.json', 'src/fokus/data/tales.json', 'src/i18n/en.ts', 'src/i18n/ar.ts'].map((f) => readFileSync(f, 'utf8')).join('\n');
    // written backwards, so that this file doesn't publish them either
    for (const w of ['someer', 'cismim', 'smeem', 'aveem', 'amatemat']) expect(src.toLowerCase()).not.toContain([...w].reverse().join('').toLowerCase());
  });
});

describe('the AI half of the chat', () => {
  it('tells the model who is writing, and keeps her persona as the default', async () => {
    const { personaFor, PERSONA_HIM } = await import('@shared/fokus');
    expect(personaFor('her')).toBe(PERSONA);
    expect(personaFor(undefined)).toBe(PERSONA);
    expect(personaFor('anything')).toBe(PERSONA);
    expect(personaFor('him')).toContain(PERSONA);
    expect(personaFor('him')).toContain(PERSONA_HIM);
  });
  it('logs only a provider error code, never free text', async () => {
    const { errorCode } = await import('@shared/fokus');
    expect(errorCode({ error: { type: 'invalid_request_error', code: 'model_not_found', message: 'secret words' } })).toBe('invalid_request_error model_not_found');
    expect(errorCode({ error: { code: 'she said something long and personal' } })).toBe('unknown');
    expect(errorCode(null)).toBe('unknown');
  });
});
