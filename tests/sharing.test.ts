import { describe, expect, it } from 'vitest';
import { blankets } from '@/lib/blanket';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { choiceOf, coloursOf, ownOf, PRIVATE_KINDS, splitPrefs, writeChoice, writeColours, writeOwn } from '@/lib/sharing';
import type { RecordKind } from '@/lib/types';
import { MemoryKV, Vault, type Row } from '@/lib/vault';
import { gather } from '@/lib/yearfilm';
import { FakeServer, pair } from './fake-server';

/** a week of hers, of every private kind, with something ordinary next to it */
async function week(her: Vault) {
  await her.put('period', { start: '2030-03-01' }, { naturalKey: '2030-03-01' });
  await her.put('log', { date: '2030-03-02', moods: ['lonely', 'hot'], note: 'mine' }, { naturalKey: '2030-03-02' });
  await her.put('doseEvent', { date: '2030-03-02', status: 'taken', loggedAt: '2030-03-02T09:00:00Z', source: 'tap' });
  await her.put('jokeState', { round: 1, seen: ['m1'], picks: { '2030-03-02': 'm1' }, roundStartedAt: '2030-03-01T00:00:00Z' });
  await writeOwn(her, { defaultCycle: 31, pill: { enabled: true, type: '21-7', packStart: '2030-03-01', time: '09:00' } });
  await her.put('signal', { code: 'kiss', at: '2030-03-02T10:00:00Z', from: 'tracker' });
  await her.sync();
}
const mine = (v: Vault) => [...PRIVATE_KINDS].reduce((n, k) => n + v.list(k as RecordKind).length, 0);
/** what is really lying on the phone, encrypted or not */
const onDisk = (kv: MemoryKV) => [...kv.map.values()].filter((x) => PRIVATE_KINDS.has((x as Row)?.kind)).length;

async function phones() {
  const keys = await deriveKeys('our shared words', newSalt(), 1000);
  const server = new FakeServer(), kv = new MemoryKV();
  const his = () => new Vault(kv, keys, server.remote(), { his: true });
  return { server, kv, his, him: his(), her: new Vault(new MemoryKV(), keys, server.remote()) };
}

describe('what he sees is hers to decide', () => {
  it('until she has answered, nothing of it reaches his phone, and the rest does', async () => {
    const { her, him, kv } = await phones();
    await week(her); await him.sync();
    expect(him.list('signal')).toHaveLength(1);
    expect([mine(him), onDisk(kv)]).toEqual([0, 0]);
    expect(choiceOf(him)).toBeUndefined();
    expect(JSON.stringify(await him.exportPlain())).not.toMatch(/2030-03-01|mine|packStart/);
  });

  it('never even asks the server for it', async () => {
    const { server, her, him } = await pair('none');
    await week(her);
    const got: string[] = [];
    const real = server.remote();
    const v = new Vault(new MemoryKV(), (him as unknown as { keys: never }).keys, { ...real, pull: async (s, w) => { const r = await real.pull(s, w); got.push(...r.map((x) => x.kind)); return r; } }, { his: true });
    await v.sync();
    expect(got).toContain('signal');
    expect(got.filter((k) => PRIVATE_KINDS.has(k as RecordKind))).toEqual([]);
  });

  it('a yes brings all of it, also what is older than his last visit; a no takes it all away', async () => {
    const { her, him, kv } = await phones();
    await week(her); await him.sync();
    await writeChoice(her, 'all'); await her.sync(); await him.sync();
    expect(mine(him)).toBe(5);
    expect(ownOf(him).defaultCycle).toBe(31);
    await writeChoice(her, 'none'); await her.sync(); await him.sync();
    expect([mine(him), onDisk(kv)]).toEqual([0, 0]);
    expect(him.list('signal')).toHaveLength(1);
    expect(mine(her)).toBe(5); // hers is untouched
    await writeChoice(her, 'all'); await her.sync(); await him.sync();
    expect(mine(him)).toBe(5);
  });

  it('works while his app is open, both ways', async () => {
    const { her, him, kv } = await phones();
    him.startLive();
    const settle = async () => { await her.sync(); await new Promise((r) => setTimeout(r, 60)); await him.sync(); };
    await week(her); await settle();
    expect(mine(him)).toBe(0);
    await writeChoice(her, 'all'); await settle();
    expect(mine(him)).toBe(5);
    await her.put('log', { date: '2030-03-03', moods: ['mutlu'] }, { naturalKey: '2030-03-03' }); await settle();
    expect(him.list('log')).toHaveLength(2);
    await writeChoice(her, 'colours'); await settle();
    expect([mine(him), onDisk(kv)]).toEqual([0, 0]);
  });

  it('a phone that was cut off halfway puts it right when it opens again', async () => {
    const { her, him, his, kv } = await phones();
    await writeChoice(her, 'all'); await week(her); await him.sync();
    const left = structuredClone([...kv.map.entries()].filter(([, x]) => PRIVATE_KINDS.has((x as Row)?.kind)));
    await writeChoice(her, 'none'); await her.sync(); await him.sync();
    for (const [k, x] of left) kv.map.set(k, x); // as if the clearing out had never finished
    const again = his();
    await again.load();
    expect([mine(again), onDisk(kv)]).toEqual([0, 0]);
  });

  it('a yes that the database hears later still brings everything', async () => {
    const { server, her, him } = await phones();
    await week(her);
    const real = him as unknown as { remote: ReturnType<FakeServer['remote']> };
    const pull = real.remote.pull;
    real.remote.pull = (s) => pull(s, PRIVATE_KINDS); // the database still says no
    await writeChoice(her, 'all'); await her.sync(); await him.sync();
    expect(mine(him)).toBe(0);
    real.remote.pull = pull;
    await new Promise((r) => setTimeout(r, 5));
    await writeChoice(her, 'all'); await her.sync(); await him.sync(); // what her phone does once the database has it
    expect(mine(him)).toBe(5);
    void server;
  });

  it('with "just the blanket" he has the wool and not one word more', async () => {
    const { her, him } = await pair('colours');
    await week(her);
    await writeColours(her, { start: '2030-03-01', days: { '2030-03-02': 'sea' } }); await her.sync(); await him.sync();
    expect(mine(him)).toBe(0);
    const c = coloursOf(him)!;
    const [b] = blankets(c.start, [], '2030-03-04', { role: 'partner' }, c.days);
    expect(b.rows.map((r) => [r.yarn, r.moods])).toEqual([['cream', []], ['sea', []], ['cream', []]]);
    const film = gather(him, { day: '2030-03-05', from: '2030-03-01', to: '2030-03-04', year: 2030 }, { role: 'partner' });
    expect(film.rows.map((r) => r.yarn)).toEqual(['cream', 'sea', 'cream', 'cream']);
    await writeColours(her, undefined); await her.sync(); await him.sync();
    expect(coloursOf(him)).toBeUndefined();
  });

  it('her own settings never travel with the shared ones', () => {
    const { own, shared } = splitPrefs({ herName: 'A', pill: undefined, defaultCycle: 30, luteal: 12, meterTarget: 5 });
    expect(Object.keys(own).sort()).toEqual(['defaultCycle', 'luteal', 'pill']);
    expect(shared).toEqual({ herName: 'A', meterTarget: 5 });
  });
});
