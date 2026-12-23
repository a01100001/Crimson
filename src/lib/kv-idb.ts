'use client';
import { clear, createStore, del, get, keys, set, type UseStore } from 'idb-keyval';
import type { KV } from './vault';

let store: UseStore | undefined;
function s(): UseStore {
  store ??= createStore('dongu', 'kv');
  return store;
}

export const idbKV: KV = {
  get: (k) => get(k, s()),
  set: (k, v) => set(k, v, s()),
  del: (k) => del(k, s()),
  keys: async () => (await keys(s())).map(String),
};

export async function wipeLocal(): Promise<void> {
  await clear(s());
}
