import { describe, expect, it } from 'vitest';
import { capsules, capsulesFor, dropDraft, elapsed, isReady, openedBy, openLetter, saveDraft, saveNote, sealedFor, sealLetter, setCapsule, suggestStart, takeBack, takeNoteBack, nextOpening, isBroken, written, yearAfter } from '@/lib/letters';
import { randomId } from '@/lib/crypto';
import { MemoryKV, Vault } from '@/lib/vault';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { capsuleHello } from '@/lib/fokusSync';
import { FakeServer, pair } from './fake-server';

const swap = async (...v: Vault[]) => { for (const x of [...v, ...v]) await x.sync(); };
const DAY = '2030-06-01';
const draft = (text: string, label = 'Open when it rains') => ({ text, label });

describe('sealed letters', () => {
  it('stay with him as a draft, reach her sealed, and open once', async () => {
    const { her, him } = await pair(), id = randomId();
    await saveDraft(him, id, draft('first try'));
    await swap(him, her);
    expect(sealedFor(her)).toHaveLength(0);
    await saveDraft(him, id, draft('second try'));
    await sealLetter(him, id, draft('the letter'));
    await saveDraft(him, id, draft('a late autosave')); // must not land on the sealed one
    await swap(him, her);
    const [l] = sealedFor(her);
    expect(l).toMatchObject({ id, label: 'Open when it rains' });
    expect(JSON.stringify(l)).not.toContain('the letter');
    expect((await openLetter(her, id, DAY))!.text).toBe('the letter');
    await openLetter(her, id, DAY);
    expect(sealedFor(her)).toHaveLength(0);
    expect(openedBy(her)).toHaveLength(1);
    await swap(her, him);
    expect(written(him)[0].opened).toBeTruthy(); // both of them know, and nobody was asked
    expect(await takeBack(him, id, DAY)).toBe(false); // and neither can undo it
    expect(written(him)[0].sealed).toBeTruthy();
  });

  it('she keeps what she read, whatever he does to it afterwards', async () => {
    const { her, him } = await pair(), id = randomId();
    await sealLetter(him, id, draft('one'));
    await swap(him, her);
    await openLetter(her, id, DAY);
    expect(await takeBack(him, id, DAY)).toBe(true); // his phone hasn't heard yet
    await saveDraft(him, id, draft('two'));
    await swap(him, her);
    expect(written(him).map((l) => [l.text, !!l.opened])).toEqual([['two', false], ['one', true]]); // he knows all the same
    expect(sealedFor(her)).toHaveLength(0);
    expect(openedBy(her).map((o) => o.text)).toEqual(['one']);
    await new Promise((r) => setTimeout(r, 5));
    await sealLetter(him, id, draft('two'));
    await swap(him, her);
    expect(sealedFor(her)).toHaveLength(1); // a new envelope
    await openLetter(her, id, DAY);
    expect(openedBy(her).map((o) => o.text).sort()).toEqual(['one', 'two']);
    await dropDraft(him, id); // a sealed one can't be thrown away
    expect(written(him).map((l) => l.text).sort()).toEqual(['one', 'two']);
  });

  it('with a day on it can’t be opened before, breaks by itself, and stays unread until she reads it', async () => {
    const { her, him } = await pair(), id = randomId();
    await sealLetter(him, id, { ...draft('for that day'), on: '2030-08-17' });
    await swap(him, her);
    expect(sealedFor(her)[0].on).toBe('2030-08-17');
    expect(await openLetter(her, id, '2030-08-16')).toBeUndefined();
    expect(openedBy(her)).toHaveLength(0);
    expect(nextOpening(her, 'tracker', '2030-08-12')).toBe('2030-08-17');
    expect(nextOpening(him, 'partner', '2030-08-12')).toBeUndefined();
    expect(await takeBack(him, id, '2030-08-16')).toBe(true); // still whole
    expect(written(him)[0].on).toBe('2030-08-17');
    await sealLetter(him, id, { ...draft('for that day'), on: '2030-08-17' });
    await swap(him, her);
    for (const l of [sealedFor(her)[0], written(him)[0]]) expect([isBroken(l, '2030-08-16'), isBroken(l, '2030-08-17'), isBroken(l, '2031-01-01')]).toEqual([false, true, true]);
    expect(await takeBack(him, id, '2030-08-17')).toBe(false);
    expect(written(him)[0].opened).toBeUndefined();
    expect((await openLetter(her, id, '2030-08-18'))!.text).toBe('for that day');
    await swap(her, him);
    expect(written(him)[0].opened).toBeTruthy();
  });

  it('sealed before letters had days work as they did', async () => {
    const { her, him } = await pair(), id = randomId();
    await him.put('fokusGift', { text: 'old one', at: '2030-01-01T10:00:00.000Z', letter: { k: 'letter', label: 'Open me', sealed: '2030-01-01T10:00:00.000Z' } }, { id });
    await him.put('fokusGift', { text: 'read long ago', at: '2030-01-02T10:00:00.000Z', letter: { k: 'opened', of: randomId(), seal: 'x', label: 'Gone', told: '2030-01-02' } as never });
    await swap(him, her);
    expect(isBroken(sealedFor(her)[0], '2099-01-01')).toBe(false);
    expect((await openLetter(her, id, DAY))!.text).toBe('old one');
    expect(openedBy(her)).toHaveLength(2);
  });

  it('a new phone gets everything back', async () => {
    const salt = newSalt(), server = new FakeServer(), key = () => deriveKeys('bizim ortak parolamız', salt, 1000);
    const a = new Vault(new MemoryKV(), await key(), server.remote()), id = randomId();
    await sealLetter(a, id, draft('kept'));
    await openLetter(a, id, DAY);
    await a.sync();
    const b = new Vault(new MemoryKV(), await key(), server.remote());
    await b.sync();
    expect(openedBy(b)[0].text).toBe('kept');
  });

  it('are in her backup file, but not in plain sight', async () => {
    const { him } = await pair(), id = randomId();
    await sealLetter(him, id, draft('gizli söz ❤'));
    const file = JSON.stringify(await him.exportPlain());
    expect(file).not.toContain('gizli');
    const b = /"sealedTextBase64":"([^"]+)"/.exec(file)![1];
    expect(Buffer.from(b, 'base64').toString('utf8')).toBe('gizli söz ❤');
    await openLetter(him, id, DAY);
    expect(JSON.stringify(await him.exportPlain())).toContain('gizli');
  });

  it('a draft typed while the last one is still on its way is not lost, even when the phone’s clock is slow', async () => {
    const { him, server } = await pair(), id = randomId();
    him.startLive(); // the server's clock is years ahead of this one
    await saveDraft(him, id, draft('a'));
    await saveDraft(him, id, draft('a b'));
    await saveDraft(him, id, draft('a b c'));
    await swap(him);
    expect(written(him)[0].text).toBe('a b c');
    await him.sync();
    const echo = [...server.rows.values()].find((r) => r.id === id)!;
    server.down = true;
    await saveDraft(him, id, draft('a b c d'));
    for (const l of server.listeners) l(echo); // an old echo arrives late
    await swap(him);
    server.down = false;
    await swap(him);
    expect(written(him)[0].text).toBe('a b c d');
  });
});

describe('sync', () => {
  it('sends what was written while it was already busy sending', async () => {
    const { him, server } = await pair(), ids = [randomId(), randomId(), randomId(), randomId()];
    await Promise.all(ids.map((id, i) => sealLetter(him, id, draft(`letter ${i}`))));
    for (let i = 0; i < 100 && server.rows.size < 4; i++) await new Promise((r) => setTimeout(r, 10));
    expect(server.rows.size).toBe(4); // nobody had to call sync
    expect(await him.waiting(ids[3])).toBe(false);
  });
});

describe('sync, again', () => {
  it('never forgets an entry that was saved while it was ticking off others', async () => {
    const { her, him } = await pair();
    her.startLive(); him.startLive();
    for (let i = 0; i < 12; i++) await sealLetter(him, randomId(), draft(`letter ${i}`)); // each lands in the middle of the last one's round
    await him.sync();
    await her.sync();
    expect(sealedFor(her)).toHaveLength(12);
    expect(await him.pending()).toBe(0);
  });
});

describe('sync, when the phone hiccups', () => {
  it('an entry whose place on the list couldn’t be written goes out with the next one', async () => {
    const { him, server } = await pair(), kv = (him as unknown as { kv: MemoryKV }).kv, set = kv.set.bind(kv);
    let broken = true;
    kv.set = (async (k: string, v: unknown) => { if (broken && k === 'outbox') throw new Error('storage'); return set(k, v); }) as typeof kv.set;
    const a = randomId(), b = randomId(), c = randomId();
    const both = await Promise.allSettled([him.put('signal', { code: 'x', at: '', from: 'partner' }, { id: a }), him.put('signal', { code: 'x', at: '', from: 'partner' }, { id: b })]);
    expect(both.map((x) => x.status)).toEqual(['rejected', 'rejected']); // nobody is told that it worked
    broken = false;
    await him.put('signal', { code: 'x', at: '', from: 'partner' }, { id: c });
    await him.sync();
    expect([...server.rows.keys()].sort()).toEqual([a, b, c].sort());
  });
  it('and without a next one, the next round of sending picks it up', async () => {
    const { him, server } = await pair(), kv = (him as unknown as { kv: MemoryKV }).kv, set = kv.set.bind(kv);
    let broken = true;
    kv.set = (async (k: string, v: unknown) => { if (broken && k === 'outbox') throw new Error('storage'); return set(k, v); }) as typeof kv.set;
    const a = randomId();
    await expect(him.put('signal', { code: 'x', at: '', from: 'partner' }, { id: a })).rejects.toThrow('storage');
    broken = false;
    await him.sync();
    expect([...server.rows.keys()]).toEqual([a]);
  });
  it('one failed write to storage doesn’t stop the ones after it', async () => {
    const { him, server } = await pair(), kv = (him as unknown as { kv: MemoryKV }).kv, get = kv.get.bind(kv);
    let broken = true;
    kv.get = (async (k: string) => { if (broken && k === 'outbox') throw new Error('storage'); return get(k); }) as typeof kv.get;
    const a = randomId(), b = randomId();
    await expect(sealLetter(him, a, draft('one'))).rejects.toThrow('storage');
    broken = false;
    await sealLetter(him, b, draft('two'));
    await him.sync();
    expect([...server.rows.keys()].sort()).toEqual([a, b].sort());
  });
});

describe('the capsule', () => {
  it('knows its days', () => {
    expect(yearAfter('2031-05-09')).toBe('2032-05-09');
    expect(yearAfter('2028-02-29')).toBe('2029-02-28');
    expect(suggestStart('2030-03-01', '05-09')).toBe('2030-05-09');
    expect(suggestStart('2030-06-01', '05-09')).toBe('2031-05-09');
    expect(suggestStart('2030-05-09', '05-09')).toBe('2030-05-09');
    expect(suggestStart('2030-06-01')).toBe('2030-06-01');
    expect(elapsed({ starts: '2030-01-01', opens: '2031-01-01' }, '2030-07-02')).toBeCloseTo(0.5, 1);
  });

  it('says hello that morning, and plans it only when it is near', () => {
    const day = '2031-05-09';
    expect(capsuleHello(day, new Date(2031, 3, 1))).toBeUndefined();
    expect(capsuleHello(day, new Date(2031, 4, 2))).toEqual(new Date(2031, 4, 9, 10, 0));
    expect(capsuleHello(day, new Date(2031, 4, 9, 12))).toBeUndefined();
    expect(capsuleHello(undefined, new Date())).toBeUndefined();
  });

  it('is shut once both notes are in, and opens a year later', async () => {
    const { her, him } = await pair();
    await setCapsule(him, 'partner', '2030-05-01');
    await setCapsule(him, 'partner', '2030-05-09', capsules(him)[0].id);
    const id = capsules(him)[0].id;
    await saveNote(him, id, 'partner', 'his', true);
    await setCapsule(him, 'partner', '2030-06-01', id); // too late to move it
    await swap(him, her);
    expect(capsulesFor(her, 'tracker', '2030-05-08')).toHaveLength(0); // a surprise until the day
    const c = capsulesFor(her, 'tracker', '2030-05-09')[0];
    expect(c).toMatchObject({ starts: '2030-05-09', opens: '2031-05-09', closed: false });
    await saveNote(her, id, 'tracker', 'hers, a draft');
    await saveNote(her, id, 'tracker', 'hers', true);
    await takeNoteBack(her, id, 'tracker', '2030-05-10'); // he hadn't been seen writing? his is in: shut
    expect(capsules(her)[0].closed).toBe(true);
    expect(JSON.stringify(await her.exportPlain())).not.toContain('"hers"');
    await swap(her, him);
    for (const v of [her, him]) {
      expect(isReady(capsules(v)[0], '2031-05-08')).toBe(false);
      expect(isReady(capsules(v)[0], '2031-05-09')).toBe(true);
      expect(capsules(v)[0].notes).toMatchObject({ tracker: { text: 'hers' }, partner: { text: 'his' } });
    }
  });

  it('a note can come back out while it is alone in there', async () => {
    const { him } = await pair();
    await setCapsule(him, 'partner', '2030-05-09');
    const id = capsules(him)[0].id;
    await saveNote(him, id, 'partner', 'his', true);
    await saveNote(him, id, 'partner', 'typed over it');
    expect(capsules(him)[0].notes.partner).toMatchObject({ text: 'his' });
    await takeNoteBack(him, id, 'partner', '2030-05-10');
    expect(capsules(him)[0].notes.partner!.sealed).toBeUndefined();
    expect(capsules(him)[0].notes.partner!.text).toBe('his');
  });
});
