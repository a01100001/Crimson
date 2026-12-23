import { describe, expect, it } from 'vitest';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { allStarts, dayRecords, dosesFrom, packDay, pillRows, pillStatus, startFor, toCsv, trailFor, unloggedDueDays, type PillConfig } from '@/lib/pill';
import type { DoseEvent } from '@/lib/types';
import { MemoryKV, Vault, type Remote, type Row } from '@/lib/vault';

const cfg: PillConfig = { enabled: true, type: '21-7', packStart: '2026-12-01', time: '09:00' };
const ev = (date: string, status: DoseEvent['status'], loggedAt: string, extra: Partial<DoseEvent> = {}): DoseEvent => ({ date, status, loggedAt, source: 'tap', takenAt: status === 'taken' || status === 'late' ? loggedAt : undefined, ...extra });

describe('pill log: append-only events', () => {
  it('newest event wins, older ones stay as the trail, cleared removes the state but not the trail', () => {
    const events = [
      ev('2026-12-05', 'taken', '2026-12-05T07:02:00Z'),
      ev('2026-12-05', 'late', '2026-12-05T12:00:00Z', { source: 'edit' }),
      ev('2026-12-06', 'taken', '2026-12-06T07:00:00Z'),
      ev('2026-12-06', 'cleared', '2026-12-06T07:01:00Z', { source: 'edit' }),
    ];
    const recs = dayRecords(events);
    expect(recs.get('2026-12-05')?.status).toBe('late');
    expect(recs.get('2026-12-05')?.trail).toHaveLength(2);
    expect(recs.has('2026-12-06')).toBe(false);
    expect(trailFor(events, '2026-12-06').map((e) => e.status)).toEqual(['taken', 'cleared']);
    expect(dosesFrom(events)).toHaveLength(1);
  });

  it('back-filled entries keep the real taken time separate from when they were logged', () => {
    const e = ev('2026-11-10', 'taken', '2026-12-23T19:00:00Z', { takenAt: '2026-11-10T06:00:00Z', source: 'backfill' });
    const r = dayRecords([e]).get('2026-11-10')!;
    expect(r.at).toBe('2026-11-10T06:00:00Z');
    expect(r.trail[0].loggedAt).toBe('2026-12-23T19:00:00Z');
  });
});

describe('pack history', () => {
  const withOld: PillConfig = { ...cfg, packs: [{ start: '2026-10-06', type: '24-4' }] };
  it('uses the pack that governed each date', () => {
    expect(allStarts(withOld).map((p) => p.start)).toEqual(['2026-10-06', '2026-12-01']);
    expect(startFor(withOld, '2026-11-15').type).toBe('24-4');
    expect(packDay(withOld, '2026-10-30')).toMatchObject({ day: 25, kind: 'placebo' }); // 24+4
    expect(packDay(withOld, '2026-12-22')).toMatchObject({ day: 22, kind: 'break' }); // 21+7
  });
  it('finds the unlogged pill days of a past pack for "mark whole pack"', () => {
    const days = unloggedDueDays(withOld, [ev('2026-10-07', 'missed', '2026-10-07T20:00:00Z')], '2026-10-06', '2026-12-23');
    expect(days).toHaveLength(27); // 28 pill days (24 active + 4 placebo) minus the one logged
    expect(days).not.toContain('2026-10-07');
  });
  it('builds report rows and CSV with pack boundaries', () => {
    const rows = pillRows(cfg, [ev('2026-12-02', 'taken', '2026-12-02T07:00:00Z'), ev('2026-12-03', 'missed', '2026-12-03T22:00:00Z')], '2026-11-20', '2026-12-23');
    expect(rows[0].date).toBe('2026-12-01'); // nothing before the first known pack
    expect(rows.find((r) => r.date === '2026-12-03')?.status).toBe('missed');
    expect(rows.find((r) => r.date === '2026-12-22')?.status).toBe('pill-free');
    expect(rows.find((r) => r.date === '2026-12-04')?.status).toBe('not logged');
    const csv = toCsv(rows);
    expect(csv.split('\n')[0]).toBe('date,pack_start,pack_day,pill_kind,status,taken_at,logged_at,source,edits');
    expect(csv).toContain('2026-12-03,2026-12-01,3,active,missed,,2026-12-03T22:00:00Z,tap,0');
  });
});

class FakeServer {
  rows = new Map<string, Row>();
  n = 0;
  down = false;
  remote(): Remote {
    return {
      pull: async (since) => {
        if (this.down) throw new Error('offline');
        return [...this.rows.values()].filter((r) => !since || r.updated_at > since);
      },
      push: async (rows) => {
        if (this.down) throw new Error('offline');
        return rows.map((r) => {
          const st = { ...r, updated_at: new Date(Date.UTC(2030, 0, 1) + ++this.n * 1000).toISOString() };
          this.rows.set(r.id, st);
          return st;
        });
      },
    };
  }
}

describe('pill log sync: nothing is lost', () => {
  it('two phones logging offline both keep every entry after syncing', async () => {
    const salt = newSalt();
    const server = new FakeServer();
    const kvA = new MemoryKV();
    const a = new Vault(kvA, await deriveKeys('shared pill pass', salt, 1000), server.remote());
    const b = new Vault(new MemoryKV(), await deriveKeys('shared pill pass', salt, 1000), server.remote());
    server.down = true;
    await a.put('doseEvent', ev('2026-12-23', 'taken', '2026-12-23T07:00:00Z'));
    await b.put('doseEvent', ev('2026-12-23', 'late', '2026-12-23T11:00:00Z', { source: 'edit' }));
    await a.put('doseEvent', ev('2026-12-22', 'taken', '2026-12-22T07:00:00Z'));

    // phone A restarts while still offline: the queued entries survive
    const a2 = new Vault(kvA, await deriveKeys('shared pill pass', salt, 1000), server.remote());
    await a2.load();
    expect(await a2.pending()).toBe(2);
    expect(a2.list('doseEvent')).toHaveLength(2);

    server.down = false;
    await a2.sync();
    await b.sync();
    await a2.sync();
    for (const v of [a2, b]) {
      const events = v.list('doseEvent').map((x) => x.data);
      expect(events).toHaveLength(3);
      const today = dayRecords(events).get('2026-12-23')!;
      expect(today.status).toBe('late'); // newest wins
      expect(today.trail.map((e) => e.status)).toEqual(['taken', 'late']); // both kept
    }
    expect(await a2.pending()).toBe(0);
    expect(pillStatus({ ...cfg, type: '28' }, dosesFrom(b.list('doseEvent').map((x) => x.data)), '2026-12-23').streak).toBe(2);
  });
});
