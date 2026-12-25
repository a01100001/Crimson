import { deriveKeys, newSalt } from '@/lib/crypto';
import { writeChoice, type Sees } from '@/lib/sharing';
import { MemoryKV, Vault, type Remote, type Row } from '@/lib/vault';

/** A fake server with the same semantics as the Supabase table: LWW by server time. */
export class FakeServer {
  rows = new Map<string, Row>();
  clock = 0;
  listeners = new Set<(r: Row) => void>();
  notified: string[] = [];
  down = false;
  /** phones the server still knows; empty = all of them */
  forgot = false;
  /** Back to how it was: everything after this moment is gone. */
  rollBack(rows: Map<string, Row> = new Map()) {
    this.rows = new Map(rows);
  }
  files = new Map<string, Uint8Array<ArrayBuffer>>();
  /** the box for songs hasn't been set up yet */
  noBox = false;
  remote(): Remote {
    return {
      pull: async (since, without) => {
        if (this.down) throw new Error('offline');
        return [...this.rows.values()].filter((r) => (!since || r.updated_at > since) && !without?.has(r.kind));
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
      check: async (last) => {
        if (this.down) throw new Error('offline');
        if (this.forgot) return 'out';
        const row = last && this.rows.get(last.id);
        return !last || (row && row.updated_at >= last.at) ? 'ok' : 'back';
      },
      index: async () => [...this.rows.values()].map((r) => ({ id: r.id, at: r.updated_at })),
      subscribe: (fn) => {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
      },
      putFile: async (id, b) => {
        if (this.down || this.noBox) throw new Error('Bucket not found');
        this.files.set(id, b);
      },
      getFile: async (id) => {
        const f = this.files.get(id);
        if (this.down || !f) throw new Error('Object not found');
        return f;
      },
      dropFile: async (id) => {
        if (this.down || this.noBox) throw new Error('Bucket not found');
        this.files.delete(id);
      },
      notifyPartner: async (id) => {
        this.notified.push(id);
      },
    };
  }
}

/** `sees`: what she has answered; undefined = she hasn't yet */
export async function pair(sees?: Sees) {
  const salt = newSalt();
  const kA = await deriveKeys('bizim ortak parolamız', salt, 1000);
  const kB = await deriveKeys('bizim ortak parolamız', salt, 1000);
  const server = new FakeServer();
  const her = new Vault(new MemoryKV(), kA, server.remote());
  const him = new Vault(new MemoryKV(), kB, server.remote(), { his: true });
  if (sees) {
    await writeChoice(her, sees);
    await her.sync();
    await him.sync();
  }
  return { server, her, him };
}
