// The vault keeps every record encrypted at rest (on the phone and on the
// server) and decrypted only in memory while the app is unlocked.
// It works fully offline; when a Remote is configured it syncs with
// last-write-wins on the server's updated_at.

import { open, randomId, seal, stableId, type Keys } from './crypto';
import { LATER_KINDS, type RecordKind, type RecordMap } from './types';

export interface Row {
  id: string;
  kind: RecordKind;
  iv: string;
  ct: string;
  deleted: boolean;
  updated_at: string; // ISO, server time once synced
}

export interface KV {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  del(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

export interface Remote {
  pull(since: string | null): Promise<Row[]>;
  push(rows: Row[]): Promise<Row[]>; // returns rows as stored (server timestamps)
  subscribe?(onRow: (row: Row) => void): () => void;
  notifyPartner?(signalId: string, kind?: string): Promise<void>;
}

export interface Item<K extends RecordKind> {
  id: string;
  data: RecordMap[K];
  updatedAt: string;
}

type Listener = () => void;

const REC = 'rec:';
const OUTBOX = 'outbox';
const LAST_PULL = 'lastPull';

export class MemoryKV implements KV {
  map = new Map<string, unknown>();
  async get<T>(k: string) {
    return structuredClone(this.map.get(k)) as T | undefined;
  }
  async set(k: string, v: unknown) {
    this.map.set(k, structuredClone(v));
  }
  async del(k: string) {
    this.map.delete(k);
  }
  async keys() {
    return [...this.map.keys()];
  }
}

export class Vault {
  private cache = new Map<string, { kind: RecordKind; data: unknown; updatedAt: string }>();
  private listeners = new Set<Listener>();
  private unsub?: () => void;
  private syncing?: Promise<void>;
  lastSyncError?: string;

  constructor(
    private kv: KV,
    private keys: Keys,
    private remote?: Remote,
  ) {}

  get online(): boolean {
    return !!this.remote;
  }

  async load(): Promise<void> {
    const keys = (await this.kv.keys()).filter((k) => k.startsWith(REC));
    for (const k of keys) {
      const row = await this.kv.get<Row>(k);
      if (row) await this.absorb(row, false);
    }
    this.emit();
  }

  on(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  private aad(row: Pick<Row, 'id' | 'kind'>) {
    return `${row.kind}:${row.id}`;
  }

  /** Decrypts a row into the cache. Rows that fail to decrypt are ignored (wrong key / tampered). */
  private async absorb(row: Row, persist: boolean): Promise<boolean> {
    const current = this.cache.get(row.id);
    if (current && current.updatedAt > row.updated_at) return false;
    if (persist) await this.kv.set(REC + row.id, row);
    if (row.deleted) {
      this.cache.delete(row.id);
      return true;
    }
    try {
      const data = await open(this.keys, { iv: row.iv, ct: row.ct }, this.aad(row));
      this.cache.set(row.id, { kind: row.kind, data, updatedAt: row.updated_at });
      return true;
    } catch {
      return false;
    }
  }

  list<K extends RecordKind>(kind: K): Item<K>[] {
    const out: Item<K>[] = [];
    for (const [id, v] of this.cache) if (v.kind === kind) out.push({ id, data: v.data as RecordMap[K], updatedAt: v.updatedAt });
    return out;
  }

  get<K extends RecordKind>(kind: K, id: string): RecordMap[K] | undefined {
    const v = this.cache.get(id);
    return v && v.kind === kind ? (v.data as RecordMap[K]) : undefined;
  }

  async idFor(kind: RecordKind, naturalKey: string): Promise<string> {
    return stableId(this.keys, kind, naturalKey);
  }

  async put<K extends RecordKind>(kind: K, data: RecordMap[K], opts: { id?: string; naturalKey?: string } = {}): Promise<string> {
    const id = opts.id ?? (opts.naturalKey ? await this.idFor(kind, opts.naturalKey) : randomId());
    const sealed = await seal(this.keys, data, this.aad({ id, kind }));
    const row: Row = { id, kind, ...sealed, deleted: false, updated_at: new Date().toISOString() };
    await this.kv.set(REC + id, row);
    this.cache.set(id, { kind, data: structuredClone(data), updatedAt: row.updated_at });
    await this.queue(id);
    this.emit();
    void this.sync();
    return id;
  }

  async remove(kind: RecordKind, id: string): Promise<void> {
    // Tombstone: keeps deletions in sync. The payload is an empty sealed value.
    const sealed = await seal(this.keys, null, this.aad({ id, kind }));
    const row: Row = { id, kind, ...sealed, deleted: true, updated_at: new Date().toISOString() };
    await this.kv.set(REC + id, row);
    this.cache.delete(id);
    await this.queue(id);
    this.emit();
    void this.sync();
  }

  private async queue(id: string) {
    const box = (await this.kv.get<string[]>(OUTBOX)) ?? [];
    if (!box.includes(id)) box.push(id);
    await this.kv.set(OUTBOX, box);
  }

  async pending(): Promise<number> {
    return ((await this.kv.get<string[]>(OUTBOX)) ?? []).length;
  }

  sync(): Promise<void> {
    if (!this.remote) return Promise.resolve();
    if (!this.syncing) {
      this.syncing = this.doSync().finally(() => {
        this.syncing = undefined;
      });
    }
    return this.syncing;
  }

  private async doSync() {
    const remote = this.remote!;
    try {
      const box = (await this.kv.get<string[]>(OUTBOX)) ?? [];
      if (box.length) {
        const rows: Row[] = [];
        for (const id of box) {
          const r = await this.kv.get<Row>(REC + id);
          if (r) rows.push(r);
        }
        const stored = await remote.push(rows.filter((r) => !LATER_KINDS.has(r.kind)));
        const later = rows.filter((r) => LATER_KINDS.has(r.kind));
        // One at a time at most a few hundred KB each; if the server doesn't know
        // them yet they simply wait on this phone.
        for (let i = 0; i < later.length; i += 4) {
          try {
            stored.push(...(await remote.push(later.slice(i, i + 4))));
          } catch {
            break;
          }
        }
        const done = new Set<string>();
        for (const r of stored) {
          const cur = await this.kv.get<Row>(REC + r.id);
          // Edited again while the push was in flight: keep it queued.
          if (cur && cur.ct !== r.ct) continue;
          await this.kv.set(REC + r.id, r);
          const c = this.cache.get(r.id);
          if (c) c.updatedAt = r.updated_at;
          done.add(r.id);
        }
        const after = ((await this.kv.get<string[]>(OUTBOX)) ?? []).filter((id) => !done.has(id));
        await this.kv.set(OUTBOX, after);
      }
      const since = (await this.kv.get<string>(LAST_PULL)) ?? null;
      const rows = await remote.pull(since);
      let changed = false;
      let newest = since;
      for (const r of rows) {
        if (await this.absorb(r, true)) changed = true;
        if (!newest || r.updated_at > newest) newest = r.updated_at;
      }
      if (newest) await this.kv.set(LAST_PULL, newest);
      this.lastSyncError = undefined;
      if (changed) this.emit();
    } catch (e) {
      this.lastSyncError = e instanceof Error ? e.message : String(e);
    }
  }

  startLive() {
    if (!this.remote?.subscribe || this.unsub) return;
    this.unsub = this.remote.subscribe(async (row) => {
      if (await this.absorb(row, true)) this.emit();
    });
  }

  stop() {
    this.unsub?.();
    this.unsub = undefined;
    this.listeners.clear();
  }

  async notifyPartner(signalId: string, kind = 'signal') {
    await this.sync();
    await this.remote?.notifyPartner?.(signalId, kind);
  }

  /** Plain JSON export of the decrypted data, for her own backup. */
  exportPlain() {
    const out: Record<string, unknown[]> = {};
    for (const [id, v] of this.cache) (out[v.kind] ??= []).push({ id, ...(v.data as object) });
    return out;
  }
}
