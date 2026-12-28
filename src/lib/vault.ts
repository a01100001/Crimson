// The vault keeps every record encrypted at rest (on the phone and on the
// server) and decrypted only in memory while the app is unlocked.
// It works fully offline; when a Remote is configured it syncs with
// last-write-wins on the server's updated_at.

import { open, openBytes, randomId, seal, sealBytes, stableId, type Keys } from './crypto';
import { todayLocal } from './dates';
import { veil } from './letters';
import { codeFor, hintOf } from './notices';
import { asChoice, choiceOf, PRIVATE_KINDS, type Choice } from './sharing';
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
  /** many at once, in one go: ten years of a daily log is thousands of records */
  getMany?<T>(keys: string[]): Promise<(T | undefined)[]>;
  setMany?(entries: [string, unknown][]): Promise<void>;
}

export interface Remote {
  /** `without`: kinds that this phone isn't meant to have */
  pull(since: string | null, without?: ReadonlySet<RecordKind>): Promise<Row[]>;
  push(rows: Row[]): Promise<Row[]>; // returns rows as stored (server timestamps)
  /** Photos of the guest book, a few at a time, oldest first. When this exists, `pull` leaves them out. */
  pullPhotos?(after: { at: string; id: string } | null): Promise<Row[]>;
  /** `onGap` when something changed but was too big to be sent along */
  subscribe?(onRow: (row: Row) => void, onGap?: () => void): () => void;
  /** `h`: what happened, as a code that means nothing to the server */
  notifyPartner?(signalId: string, kind?: string, h?: string): Promise<void>;
  /** Is this phone still signed in ('out' if not), and does the server still have
   * what this phone last got from it? 'back' = it was put back from a backup, or
   * it is another server altogether. */
  check?(last: Mark | null): Promise<'ok' | 'out' | 'back'>;
  /** Every record the server has, without its contents. */
  index?(): Promise<Mark[]>;
  /** Songs are too big for the table, so they have a box of their own. What goes in is already encrypted. */
  putFile?(id: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>;
  getFile?(id: string): Promise<Uint8Array<ArrayBuffer>>;
  dropFile?(id: string): Promise<void>;
}

export interface Mark {
  id: string;
  at: string;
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
const LAST_PHOTO = 'lastPhoto';
/** the newest record this phone has fetched: a server that lacks it has gone back in time */
const NEWEST = 'newest';
const FILE = 'file:';
/** files to send; with a minus in front: files to take away */
const FILES_OUT = 'filesOut';
/** his phone: the answer of hers for which it has fetched everything */
const GOT = 'gotFor';

/** Photos in the guest book pile up for years, so they aren't decrypted when
 * the app opens. Their ids start with this, and `read` opens one at a time. */
export const PHOTO_ID = 'f0c05b00c';
export const photoId = () => PHOTO_ID + randomId().slice(PHOTO_ID.length);
const isPhoto = (id: string) => id.startsWith(PHOTO_ID);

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
  private again = false;
  lastSyncError?: string;
  /** The server doesn't know this phone any more. Everything here is safe, but nothing goes out or comes in. */
  signedOut = false;
  private checked = false;

  constructor(
    private kv: KV,
    private keys: Keys,
    private remote?: Remote,
    /** `his`: her cycle comes to this phone only while she lets it */
    private opts: { his?: boolean } = {},
  ) {}

  private choice?: Choice;
  private turned = false;
  private get shut(): boolean {
    return !!this.opts.his && this.choice?.sees !== 'all';
  }

  /** Throws away what isn't his to have, down to the last encrypted row. */
  private async clearOut(): Promise<void> {
    await this.kv.del(GOT);
    for (const k of await this.kv.keys()) {
      if (!k.startsWith(REC) || isPhoto(k.slice(REC.length))) continue;
      const row = await this.kv.get<Row>(k);
      if (row && PRIVATE_KINDS.has(row.kind)) await this.kv.del(k);
    }
    for (const [id, v] of this.cache) if (PRIVATE_KINDS.has(v.kind)) this.cache.delete(id);
  }

  get online(): boolean {
    return !!this.remote;
  }

  async load(): Promise<void> {
    const keys = (await this.kv.keys()).filter((k) => k.startsWith(REC) && !isPhoto(k.slice(REC.length)));
    for (let i = 0; i < keys.length; i += 500) {
      const part = keys.slice(i, i + 500);
      const rows = this.kv.getMany ? await this.kv.getMany<Row>(part) : await Promise.all(part.map((k) => this.kv.get<Row>(k)));
      for (const row of rows) if (row) await this.absorb(row, false);
    }
    if (this.opts.his) {
      this.choice = choiceOf(this);
      this.turned = false;
      if (this.shut) await this.clearOut();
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
    if (isPhoto(row.id)) {
      const had = await this.kv.get<Row>(REC + row.id);
      if (had && had.updated_at >= row.updated_at) return false;
      await this.kv.set(REC + row.id, row);
      return true;
    }
    if (persist && this.shut && PRIVATE_KINDS.has(row.kind)) return false;
    const current = this.cache.get(row.id);
    if (current && current.updatedAt > row.updated_at) return false;
    // What was written here and is still waiting to go out is newer, whatever the
    // two clocks say: it is about to be stored on top of this one anyway.
    if (persist && current && (await this.unsent()).has(row.id)) return false;
    if (persist) await this.kv.set(REC + row.id, row);
    if (row.deleted) {
      this.cache.delete(row.id);
      return true;
    }
    try {
      const data = await open(this.keys, { iv: row.iv, ct: row.ct }, this.aad(row));
      if (persist && this.shut && PRIVATE_KINDS.has(row.kind)) return false; // she closed it while this one was being read
      this.cache.set(row.id, { kind: row.kind, data, updatedAt: row.updated_at });
      const c = this.opts.his ? asChoice(row.kind, data) : undefined;
      if (c) {
        this.choice = c;
        this.turned = true;
      }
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

  /** One record straight from this phone's storage. The way to open a photo. */
  async read<K extends RecordKind>(kind: K, id: string): Promise<RecordMap[K] | undefined> {
    const row = await this.kv.get<Row>(REC + id);
    if (!row || row.deleted || row.kind !== kind) return undefined;
    try {
      return await open<RecordMap[K]>(this.keys, { iv: row.iv, ct: row.ct }, this.aad(row));
    } catch {
      return undefined;
    }
  }

  async idFor(kind: RecordKind, naturalKey: string): Promise<string> {
    return stableId(this.keys, kind, naturalKey);
  }

  async put<K extends RecordKind>(kind: K, data: RecordMap[K], opts: { id?: string; naturalKey?: string } = {}): Promise<string> {
    const id = opts.id ?? (opts.naturalKey ? await this.idFor(kind, opts.naturalKey) : randomId());
    const sealed = await seal(this.keys, data, this.aad({ id, kind }));
    const row: Row = { id, kind, ...sealed, deleted: false, updated_at: new Date().toISOString() };
    await this.kv.set(REC + id, row);
    if (!isPhoto(id)) this.cache.set(id, { kind, data: structuredClone(data), updatedAt: row.updated_at });
    await this.queue(id);
    this.emit();
    void this.sync();
    return id;
  }

  /** Many records at once (a copy put back): one write, one list to send, one redraw. */
  async putMany(items: { kind: RecordKind; data: unknown; id?: string; naturalKey?: string }[]): Promise<string[]> {
    const ids: string[] = [];
    for (let i = 0; i < items.length; i += 500) {
      const rows: Row[] = [];
      for (const it of items.slice(i, i + 500)) {
        const id = it.id ?? (it.naturalKey ? await this.idFor(it.kind, it.naturalKey) : randomId());
        const sealed = await seal(this.keys, it.data, this.aad({ id, kind: it.kind }));
        rows.push({ id, kind: it.kind, ...sealed, deleted: false, updated_at: new Date().toISOString() });
        ids.push(id);
      }
      const entries = rows.map((r) => [REC + r.id, r] as [string, unknown]);
      if (this.kv.setMany) await this.kv.setMany(entries);
      else for (const [k, v] of entries) await this.kv.set(k, v);
      for (let j = 0; j < rows.length; j++) {
        const r = rows[j];
        if (!isPhoto(r.id)) this.cache.set(r.id, { kind: r.kind, data: structuredClone(items[i + j].data), updatedAt: r.updated_at });
        this.fresh.set(r.id, ++this.freshest);
      }
      await this.enlist();
    }
    this.emit();
    void this.sync();
    return ids;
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
    this.fresh.set(id, ++this.freshest);
    await this.enlist();
  }

  /** Puts everything in `fresh` on the list of things to send. It leaves `fresh`
   * only once the list has really been written, so a failed write loses nothing. */
  private enlist(): Promise<void> {
    if (this.joining) return this.joining; // a flurry of entries shares one write
    let taken = new Map<string, number>();
    const run: Promise<void> = this.outbox((box) => {
      if (this.joining === run) this.joining = undefined;
      taken = new Map(this.fresh);
      return [...new Set([...box, ...taken.keys()])];
    }).then(
      () => { for (const [id, n] of taken) if (this.fresh.get(id) === n) this.fresh.delete(id); },
      (e) => {
        if (this.joining === run) this.joining = undefined; // the next entry, or the next round, takes these along
        throw e;
      },
    );
    this.joining = run;
    return run;
  }

  private fresh = new Map<string, number>();
  private freshest = 0;
  private joining?: Promise<void>;

  private boxTurn: Promise<unknown> = Promise.resolve();
  /** One change to the list at a time: an entry saved while a round of sending
   * was ticking off its own would otherwise fall off the list and never go out. */
  private outbox(change: (box: string[]) => string[]): Promise<void> {
    const run = this.boxTurn.then(async () => this.kv.set(OUTBOX, change((await this.kv.get<string[]>(OUTBOX)) ?? [])));
    this.boxTurn = run.catch(() => undefined);
    return run;
  }

  private async unsent(): Promise<Set<string>> {
    return new Set([...((await this.kv.get<string[]>(OUTBOX)) ?? []), ...this.fresh.keys()]);
  }

  /** Is this one still only on this phone? */
  async waiting(id: string): Promise<boolean> {
    return !!this.remote && (await this.unsent()).has(id);
  }

  async pending(): Promise<number> {
    return (await this.unsent()).size;
  }

  /** After signing in again. */
  welcomeBack(): Promise<void> {
    this.signedOut = false;
    this.checked = false;
    this.emit();
    return this.sync();
  }

  /** The server has lost records that this phone still holds. They go on the list
   * of things to send, and the next fetch starts from the very beginning. */
  private async refill(remote: Remote) {
    const there = new Map((await remote.index!()).map((m) => [m.id, m.at]));
    const mine: string[] = [];
    for (const k of await this.kv.keys()) {
      if (!k.startsWith(REC)) continue;
      const row = await this.kv.get<Row>(k);
      if (!row || (this.opts.his && PRIVATE_KINDS.has(row.kind))) continue; // hers to send, not his
      const at = there.get(row.id);
      if (!at || at < row.updated_at) mine.push(row.id);
    }
    if (mine.length) await this.outbox((box) => [...new Set([...box, ...mine])]);
    // no backup holds the songs; one that is there already stays as it is
    const songs = (await this.kv.keys()).filter((k) => k.startsWith(FILE)).map((k) => k.slice(FILE.length));
    if (songs.length) await this.filesOut((l) => [...new Set([...l, ...songs])]);
    await this.kv.del(LAST_PULL);
    await this.kv.del(LAST_PHOTO);
    await this.kv.del(NEWEST);
  }

  sync(): Promise<void> {
    if (!this.remote) return Promise.resolve();
    this.again = true;
    if (!this.syncing) {
      this.syncing = (async () => {
        // Something written while a round is under way gets a round of its own,
        // instead of waiting on this phone until the app is opened again.
        while (this.again) {
          this.again = false;
          await this.doSync();
          if (this.lastSyncError) break;
        }
      })().finally(() => {
        this.syncing = undefined;
      });
    }
    return this.syncing;
  }

  /** Ticks off what the server has stored. */
  private async sent(stored: Row[]) {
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
    await this.outbox((now) => now.filter((id) => !done.has(id)));
  }

  private async doSync() {
    const remote = this.remote!;
    try {
      if (!this.checked && remote.check) {
        const found = await remote.check((await this.kv.get<Mark>(NEWEST)) ?? null);
        const out = found === 'out';
        if (out !== this.signedOut) {
          this.signedOut = out;
          this.emit();
        }
        if (out) throw new Error('err.signIn');
        if (found === 'back' && remote.index) await this.refill(remote);
        this.checked = true;
      }
      if (this.fresh.size) await this.enlist().catch(() => undefined); // it can still fetch
      const box = (await this.kv.get<string[]>(OUTBOX)) ?? [];
      if (box.length) {
        const rows: Row[] = [];
        for (const id of box) {
          const r = await this.kv.get<Row>(REC + id);
          if (r) rows.push(r);
        }
        const later = rows.filter((r) => LATER_KINDS.has(r.kind));
        // Usually a handful, but a whole year at once when the server has to be filled again.
        let load: Row[] = [];
        let size = 0;
        for (const r of rows.filter((r) => !LATER_KINDS.has(r.kind))) {
          if (load.length && (load.length >= 100 || size + r.ct.length > 500_000)) {
            await this.sent(await remote.push(load));
            load = [];
            size = 0;
          }
          load.push(r);
          size += r.ct.length;
        }
        if (load.length) await this.sent(await remote.push(load));
        // One at a time at most a few hundred KB each; if the server doesn't know
        // them yet they simply wait on this phone.
        const small = later.filter((r) => !isPhoto(r.id));
        const parts: Row[][] = [];
        for (let i = 0; i < small.length; i += 4) parts.push(small.slice(i, i + 4));
        for (const r of later) if (isPhoto(r.id)) parts.push([r]);
        for (const part of parts) {
          let stored: Row[];
          try {
            stored = await remote.push(part);
          } catch {
            break;
          }
          await this.sent(stored);
        }
      }
      // What she has just opened is older than the last visit, so that needs one from the very start.
      const asked = this.shut ? undefined : this.choice?.at;
      const all = !!this.opts.his && !!asked && (await this.kv.get<string>(GOT)) !== asked;
      const since = all ? null : ((await this.kv.get<string>(LAST_PULL)) ?? null);
      const rows = await remote.pull(since, this.shut ? PRIVATE_KINDS : undefined);
      let changed = false;
      let newest = since;
      let mark: Mark | undefined;
      for (const r of rows) {
        if (await this.absorb(r, true)) changed = true;
        if (!newest || r.updated_at > newest) newest = r.updated_at;
        // On his phone one of her private records may simply be closed to him again.
        if (!(this.opts.his && PRIVATE_KINDS.has(r.kind)) && (!mark || r.updated_at > mark.at)) mark = { id: r.id, at: r.updated_at };
      }
      if (newest) await this.kv.set(LAST_PULL, newest);
      if (mark) await this.kv.set(NEWEST, mark);
      if (all) await this.kv.set(GOT, asked);
      if (this.turned) {
        this.turned = false;
        if (this.shut) await this.clearOut();
        else if (this.choice?.at !== asked) this.again = true;
      }
      this.lastSyncError = undefined;
      if (changed) this.emit();
      if (remote.pullPhotos) await this.fetchPhotos(remote);
      void this.sendFiles();
    } catch (e) {
      this.lastSyncError = e instanceof Error ? e.message : String(e);
    }
  }

  /** A new phone may have years of these to fetch, so it remembers how far it got. */
  private async fetchPhotos(remote: Remote) {
    let at = (await this.kv.get<{ at: string; id: string }>(LAST_PHOTO)) ?? null;
    for (;;) {
      const rows = await remote.pullPhotos!(at);
      if (!rows.length) return;
      let changed = false;
      for (const r of rows) if (await this.absorb(r, true)) changed = true;
      const last = rows[rows.length - 1];
      at = { at: last.updated_at, id: last.id };
      await this.kv.set(LAST_PHOTO, at);
      if (changed) this.emit();
    }
  }

  // ---- files: a song goes out by itself, so that it never holds up an entry
  private filesTurn: Promise<unknown> = Promise.resolve();
  private filesOut(change: (list: string[]) => string[]): Promise<void> {
    const run = this.filesTurn.then(async () => this.kv.set(FILES_OUT, change((await this.kv.get<string[]>(FILES_OUT)) ?? [])));
    this.filesTurn = run.catch(() => undefined);
    return run;
  }

  /** Keeps it on this phone, encrypted, and sends it when it can. */
  async saveFile(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
    const id = randomId();
    await this.kv.set(FILE + id, await sealBytes(this.keys, bytes, FILE + id));
    if (this.remote) await this.filesOut((l) => [...l, id]);
    void this.sendFiles();
    return id;
  }

  /** From this phone, or fetched once and then kept here. Nothing if it can't be had right now. */
  async openFile(id: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
    try {
      let box = await this.kv.get<Uint8Array<ArrayBuffer>>(FILE + id);
      const fetched = !box;
      box ??= await this.remote?.getFile?.(id);
      if (!box) return undefined;
      const bytes = await openBytes(this.keys, box, FILE + id);
      if (fetched) await this.kv.set(FILE + id, box).catch(() => undefined); // a full phone can still play it
      return bytes;
    } catch {
      return undefined;
    }
  }

  async dropFile(id: string): Promise<void> {
    await this.kv.del(FILE + id);
    if (this.remote) await this.filesOut((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, `-${id}`]));
    void this.sendFiles();
  }

  async filesWaiting(): Promise<number> {
    return ((await this.kv.get<string[]>(FILES_OUT)) ?? []).filter((x) => !x.startsWith('-')).length;
  }

  private sending?: Promise<void>;
  sendFiles(): Promise<void> {
    const r = this.remote;
    if (!r?.putFile || !r.dropFile) return Promise.resolve();
    return (this.sending ??= (async () => {
      for (;;) {
        await this.filesTurn;
        const next = ((await this.kv.get<string[]>(FILES_OUT)) ?? [])[0];
        if (!next) return;
        if (next.startsWith('-')) await r.dropFile!(next.slice(1));
        else {
          const box = await this.kv.get<Uint8Array<ArrayBuffer>>(FILE + next);
          if (box) await r.putFile!(next, box);
          // thrown away while it was on its way up: it has to come down again
          if (box && !(await this.kv.get(FILE + next))) await r.dropFile!(next);
        }
        await this.filesOut((l) => l.filter((x) => x !== next));
      }
    })().catch(() => undefined).finally(() => { this.sending = undefined; })); // the next round of syncing tries again
  }

  startLive() {
    if (!this.remote?.subscribe || this.unsub) return;
    this.unsub = this.remote.subscribe(async (row) => {
      if (!(await this.absorb(row, true))) return;
      if (this.turned) {
        this.turned = false;
        if (this.shut) await this.clearOut();
        else void this.sync();
      }
      this.emit();
    }, () => void this.sync());
  }

  stop() {
    this.unsub?.();
    this.unsub = undefined;
    this.listeners.clear();
  }

  async notifyPartner(signalId: string, kind = 'signal') {
    await this.sync();
    const hint = hintOf(this.get('signal', signalId), kind);
    await this.remote?.notifyPartner?.(signalId, kind, hint && (await codeFor(this, hint)));
  }

  /** Plain JSON export of the decrypted data, for her own backup. */
  async exportPlain() {
    const out: Record<string, unknown[]> = {};
    for (const [id, v] of this.cache) (out[v.kind] ??= []).push({ id, ...(v.kind === 'fokusGift' ? veil(v.data as RecordMap['fokusGift'], this, todayLocal()) : (v.data as object)) });
    for (const k of await this.kv.keys()) {
      const id = k.slice(REC.length);
      if (!k.startsWith(REC) || !isPhoto(id)) continue;
      const data = await this.read('fokusImage', id);
      if (data && !data.part) (out.guestBookPhotos ??= []).push({ id, ...data });
    }
    return out;
  }
}
