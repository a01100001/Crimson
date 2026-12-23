import { describe, expect, it } from 'vitest';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { MemoryKV, Vault, type Remote, type Row } from '@/lib/vault';

/** A fake server with the same semantics as the Supabase table: LWW by server time. */
class FakeServer {
  rows = new Map<string, Row>();
  clock = 0;
  listeners = new Set<(r: Row) => void>();
  notified: string[] = [];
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
          const stored = { ...r, updated_at: new Date(Date.UTC(2030, 0, 1) + ++this.clock * 1000).toISOString() };
          this.rows.set(r.id, stored);
          for (const l of this.listeners) l(stored);
          return stored;
        });
      },
      subscribe: (fn) => {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
      },
      notifyPartner: async (id) => {
        this.notified.push(id);
      },
    };
  }
}

async function pair() {
  const salt = newSalt();
  const kA = await deriveKeys('bizim ortak parolamız', salt, 1000);
  const kB = await deriveKeys('bizim ortak parolamız', salt, 1000);
  const server = new FakeServer();
  const her = new Vault(new MemoryKV(), kA, server.remote());
  const him = new Vault(new MemoryKV(), kB, server.remote());
  return { server, her, him };
}

describe('vault sync', () => {
  it('syncs encrypted records between the two phones', async () => {
    const { server, her, him } = await pair();
    await her.put('log', { date: '2026-12-23', flow: 'orta', symptoms: ['kramp'] }, { naturalKey: '2026-12-23' });
    await her.sync();
    for (const r of server.rows.values()) {
      expect(r.ct).not.toContain('orta');
      expect(r.id).not.toContain('2026');
    }
    await him.sync();
    expect(him.list('log')[0].data).toEqual({ date: '2026-12-23', flow: 'orta', symptoms: ['kramp'] });
  });

  it('updates the same day instead of duplicating it', async () => {
    const { her, him } = await pair();
    await her.put('log', { date: '2026-12-23', flow: 'az' }, { naturalKey: '2026-12-23' });
    await her.put('log', { date: '2026-12-23', flow: 'yog' }, { naturalKey: '2026-12-23' });
    await her.sync();
    await him.sync();
    expect(him.list('log')).toHaveLength(1);
    expect(him.list('log')[0].data.flow).toBe('yog');
  });

  it('propagates deletes', async () => {
    const { her, him } = await pair();
    const id = await her.put('note', { text: 'seni seviyorum', when: 'any' });
    await her.sync();
    await him.sync();
    expect(him.list('note')).toHaveLength(1);
    await her.remove('note', id);
    await her.sync();
    await him.sync();
    expect(him.list('note')).toHaveLength(0);
  });

  it('works offline and catches up later', async () => {
    const { server, her, him } = await pair();
    server.down = true;
    await her.put('period', { start: '2026-12-24' }, { naturalKey: '2026-12-24' });
    await her.sync();
    expect(her.lastSyncError).toBe('offline');
    expect(await her.pending()).toBe(1);
    server.down = false;
    await her.sync();
    expect(await her.pending()).toBe(0);
    await him.sync();
    expect(him.list('period')[0].data.start).toBe('2026-12-24');
  });

  it('delivers partner signals live and notifies', async () => {
    const { server, her, him } = await pair();
    him.startLive();
    let changes = 0;
    him.on(() => changes++);
    const id = await her.put('signal', { code: 'su', label: 'Sıcak su torbası lazım', at: new Date().toISOString(), from: 'tracker' });
    await her.notifyPartner(id);
    expect(server.notified).toEqual([id]);
    await new Promise((r) => setTimeout(r, 10));
    expect(him.list('signal')[0].data.code).toBe('su');
    expect(changes).toBeGreaterThan(0);
  });

  it('ignores rows encrypted with another key (stranger or tampering)', async () => {
    const { server, him } = await pair();
    const other = new Vault(new MemoryKV(), await deriveKeys('tamamen baska parola', newSalt(), 1000), server.remote());
    await other.put('note', { text: 'x', when: 'any' });
    await other.sync();
    await him.sync();
    expect(him.list('note')).toHaveLength(0);
  });

  it('survives a reload from local storage', async () => {
    const salt = newSalt();
    const keys = await deriveKeys('yerel mod parolası', salt, 1000);
    const kv = new MemoryKV();
    const v1 = new Vault(kv, keys);
    await v1.put('period', { start: '2026-11-26', end: '2026-11-30' }, { naturalKey: '2026-11-26' });
    const v2 = new Vault(kv, keys);
    await v2.load();
    expect(v2.list('period')[0].data.end).toBe('2026-11-30');
  });
});
