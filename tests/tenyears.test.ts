// Ten years of the regular log (periods, day logs, pill entries) on one phone:
// written with no network, read back after a reload, sent once the network
// comes back, with nothing lost, doubled or written over. The dates are made up.
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { addDays } from '@/lib/dates';
import { idbKV, wipeLocal } from '@/lib/kv-idb';
import { dayRecords, pillRows, type PillConfig } from '@/lib/pill';
import type { DoseEvent } from '@/lib/types';
import { MemoryKV, Vault } from '@/lib/vault';
import { makeCopy, readCopy, restoreCopy } from '@/lib/logCopy';
import { writeOwn } from '@/lib/sharing';
import { FakeServer } from './fake-server';

const FIRST = '2017-01-02';
const DAYS = 3652;
const cfg: PillConfig = { enabled: true, type: '21-7', packStart: FIRST, time: '09:00' };

/** the same "random" every run */
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

async function fill(v: Vault) {
  const r = rng(7);
  let periods = 0, logs = 0, doses = 0;
  for (let i = 0; i < DAYS; i++) {
    const d = addDays(FIRST, i);
    if (i % 28 === 21) {
      await v.put('period', { start: d, end: addDays(d, 4) }, { naturalKey: d });
      periods++;
    }
    await v.put('log', { date: d, energy: Math.floor(r() * 5), moods: r() < 0.3 ? ['calm'] : undefined, note: r() < 0.1 ? 'a short made-up note' : undefined }, { naturalKey: d });
    logs++;
    if (i % 28 < 21) {
      const late = r() < 0.05;
      await v.put('doseEvent', { date: d, status: late ? 'late' : 'taken', takenAt: `${d}T09:0${i % 10}:00.000Z`, loggedAt: `${d}T09:0${i % 10}:00.000Z`, source: 'tap' });
      doses++;
      if (r() < 0.02) {
        // a correction is a new entry, never an edit
        await v.put('doseEvent', { date: d, status: 'missed', loggedAt: `${d}T22:00:00.000Z`, source: 'edit' });
        doses++;
      }
    }
  }
  return { periods, logs, doses };
}

describe('ten years of the log', () => {
  it('is written offline, survives a reload, and syncs once without doubles', async () => {
    await wipeLocal();
    const keys = await deriveKeys('made up passphrase', newSalt(), 1000);
    const server = new FakeServer();
    server.down = true; // no internet the whole time
    const phone = new Vault(idbKV, keys, server.remote());
    await phone.load();
    const t0 = performance.now();
    await writeOwn(phone, { pill: cfg, defaultCycle: 28 });
    const n = await fill(phone);
    const tWrite = performance.now() - t0;
    expect(await phone.pending()).toBe(n.periods + n.logs + n.doses + 1);

    // the app is closed and opened again, still offline
    phone.stop();
    const again = new Vault(idbKV, keys, server.remote());
    const t1 = performance.now();
    await again.load();
    const tLoad = performance.now() - t1;
    expect(again.list('period').filter((x) => x.data.start)).toHaveLength(n.periods);
    expect(again.list('log')).toHaveLength(n.logs);
    expect(again.list('doseEvent')).toHaveLength(n.doses);

    const events = again.list('doseEvent').map((x) => ({ ...x.data, id: x.id })) as (DoseEvent & { id: string })[];
    const t2 = performance.now();
    const rows = pillRows(cfg, events, FIRST, addDays(FIRST, DAYS - 1));
    const tRows = performance.now() - t2;
    expect(rows).toHaveLength(DAYS);
    expect(rows[0].date).toBe(FIRST); // the very first day is still there
    expect(dayRecords(events).size).toBe(rows.filter((x) => x.status !== 'pill-free' && x.status !== 'not logged').length);

    // the network comes back
    server.down = false;
    const t3 = performance.now();
    await again.sync();
    const tSync = performance.now() - t3;
    expect(again.lastSyncError).toBeUndefined();
    expect(server.rows.size).toBe(n.periods + n.logs + n.doses + 1);
    expect(await again.pending()).toBe(0);
    // a second round sends nothing again and changes nothing
    const before = server.clock;
    await again.sync();
    expect(server.clock).toBe(before);
    expect(again.list('doseEvent')).toHaveLength(n.doses);

    // a new phone (or the same one after its storage was wiped) gets all of it back
    await wipeLocal();
    const fresh = new Vault(idbKV, keys, server.remote());
    await fresh.load();
    await fresh.sync();
    expect(fresh.list('doseEvent')).toHaveLength(n.doses);
    expect(fresh.list('log')).toHaveLength(n.logs);

    // No server, no internet, nobody to ask: only the copy she kept. It brings back every entry.
    const t4 = performance.now();
    const text = JSON.stringify(makeCopy(fresh), null, 1);
    const tCopy = performance.now() - t4;
    const alone = new Vault(new MemoryKV(), keys);
    await alone.load();
    const got = await restoreCopy(alone, readCopy(text));
    expect(got).toMatchObject({ periods: n.periods, days: n.logs, pill: n.doses, settings: true, skipped: 0 });
    expect(alone.list('doseEvent').map((x) => x.id).sort()).toEqual(fresh.list('doseEvent').map((x) => x.id).sort());
    expect(pillRows(cfg, alone.list('doseEvent').map((x) => ({ ...x.data, id: x.id })), FIRST, addDays(FIRST, DAYS - 1))).toEqual(rows);
    // twice is harmless
    expect(await restoreCopy(alone, readCopy(text))).toMatchObject({ periods: 0, days: 0, pill: 0, had: n.periods + n.logs + n.doses });

    let bytes = 0;
    for (const k of await idbKV.keys()) bytes += JSON.stringify(await idbKV.get(k)).length;
    console.log(JSON.stringify({ ...n, writeMs: Math.round(tWrite), loadMs: Math.round(tLoad), rowsMs: Math.round(tRows), syncMs: Math.round(tSync), storedKB: Math.round(bytes / 1024), copyKB: Math.round(text.length / 1024), copyMs: Math.round(tCopy) }));
    fresh.stop();
    again.stop();
  }, 600_000);
});
