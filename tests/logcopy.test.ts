import { describe, expect, it } from 'vitest';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { COPY_KIND, makeCopy, readCopy, restoreCopy } from '@/lib/logCopy';
import { ownOf, writeOwn } from '@/lib/sharing';
import { MemoryKV, Vault } from '@/lib/vault';

const phone = async () => {
  const v = new Vault(new MemoryKV(), await deriveKeys('made up passphrase', newSalt(), 1000));
  await v.load();
  return v;
};

describe('her own copy of the log', () => {
  it('holds periods, days and every pill entry, not her other things', async () => {
    const v = await phone();
    await writeOwn(v, { pill: { enabled: true, type: '24-4', packStart: '2020-03-02', time: '08:30' } });
    await v.put('period', { start: '2020-03-05', end: '2020-03-09' }, { naturalKey: '2020-03-05' });
    await v.put('log', { date: '2020-03-05', flow: 'orta', note: 'made up' }, { naturalKey: '2020-03-05' });
    await v.put('doseEvent', { date: '2020-03-05', status: 'taken', loggedAt: '2020-03-05T08:31:00.000Z', source: 'tap' });
    await v.put('doseEvent', { date: '2020-03-05', status: 'missed', loggedAt: '2020-03-05T21:00:00.000Z', source: 'edit' });
    await v.put('note', { text: 'not part of the log', when: 'any' });
    const c = makeCopy(v);
    expect(c.crimson).toBe(COPY_KIND);
    expect(c.periods).toEqual([{ start: '2020-03-05', end: '2020-03-09' }]); // her settings record is not a period
    expect(c.days).toHaveLength(1);
    expect(c.pill.map((e) => e.status)).toEqual(['taken', 'missed']); // the correction and what it corrects
    expect(c.settings.pill?.type).toBe('24-4');
    expect(JSON.stringify(c)).not.toContain('not part of the log');
  });

  it('only adds what is missing and never writes over what the phone has', async () => {
    const a = await phone();
    await a.put('log', { date: '2021-01-01', flow: 'az' }, { naturalKey: '2021-01-01' });
    await a.put('log', { date: '2021-01-02', flow: 'yog' }, { naturalKey: '2021-01-02' });
    await a.put('doseEvent', { date: '2021-01-01', status: 'taken', loggedAt: '2021-01-01T09:00:00.000Z', source: 'tap' });
    await writeOwn(a, { pill: { enabled: true, type: '21-7', packStart: '2020-12-14', time: '09:00' } });
    const copy = JSON.stringify(makeCopy(a));

    const b = await phone();
    await b.put('log', { date: '2021-01-01', flow: 'lek' }, { naturalKey: '2021-01-01' }); // newer, written here
    await writeOwn(b, { pill: { enabled: true, type: '28', packStart: '2021-01-05', time: '07:00' } });
    const r = await restoreCopy(b, readCopy(copy));
    expect(r).toMatchObject({ days: 1, pill: 1, had: 1, settings: false });
    expect(b.list('log').find((x) => x.data.date === '2021-01-01')?.data.flow).toBe('lek');
    expect(ownOf(b).pill?.type).toBe('28');
    expect(await restoreCopy(b, readCopy(copy))).toMatchObject({ days: 0, pill: 0, had: 3 });
  });

  it('refuses another file and leaves out broken entries', async () => {
    expect(() => readCopy('{"tales":[]}')).toThrow('err.notCopy');
    expect(() => readCopy('not json')).toThrow('err.notCopy');
    const v = await phone();
    const r = await restoreCopy(v, readCopy(JSON.stringify({ crimson: COPY_KIND, v: 1, made: '2026-01-01T00:00:00Z', about: '', settings: {}, periods: [{ start: '2021-13-40' }], days: [{ date: 'x' }], pill: [{ id: 'nope', date: '2021-01-01', status: 'taken', loggedAt: 'now', source: 'tap' }] })));
    expect(r).toMatchObject({ periods: 0, days: 0, pill: 0, skipped: 3 });
    expect(v.list('log')).toHaveLength(0);
  });
});
