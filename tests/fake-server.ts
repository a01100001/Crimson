import { deriveKeys, newSalt } from '@/lib/crypto';
import { MemoryKV, Vault, type Remote, type Row } from '@/lib/vault';

/** A fake server with the same semantics as the Supabase table: LWW by server time. */
export class FakeServer {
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

export async function pair() {
  const salt = newSalt();
  const kA = await deriveKeys('bizim ortak parolamız', salt, 1000);
  const kB = await deriveKeys('bizim ortak parolamız', salt, 1000);
  const server = new FakeServer();
  const her = new Vault(new MemoryKV(), kA, server.remote());
  const him = new Vault(new MemoryKV(), kB, server.remote());
  return { server, her, him };
}
