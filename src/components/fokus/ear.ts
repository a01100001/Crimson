'use client';
import { Head, markOf, Model } from '@/fokus/model';
import type { TalkBook } from '@/fokus/talk';

// Fetches the small model once she starts to talk to him; the service worker
// keeps it, so it works offline from then on. If anything about it is wrong or
// slow, he goes back to the search, and she never notices.

/** a message may wait this long for the model; a phone that needs longer goes without */
const PATIENCE = 1500;
let ear: { model: Model; head: Head } | undefined;
let asked = false;
let slow = 0;

export interface Heard { near: ReadonlyMap<string, number>; fit: (raw: string) => number }

const get = async (f: string) => {
  const r = await fetch(`/fokus/${f}`);
  if (!r.ok) throw new Error(f);
  return r.arrayBuffer();
};

export function wakeEar(book: TalkBook) {
  const net = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (asked || net?.saveData || typeof fetch !== 'function') return;
  asked = true;
  const mark = markOf(book.topics.filter((t) => t.ex.length));
  // the service worker keeps a file for ever, so the one that changes with his words asks by its mark;
  // ear.bin itself needs a new name if the model ever changes
  void Promise.all([get('ear.bin'), get(`ear-head.bin?v=${encodeURIComponent(mark)}`)])
    .then(([m, h]) => {
      const head = new Head(h);
      if (head.mark === mark) ear = { model: new Model(m), head };
    })
    .catch(() => undefined);
}

/** What the model makes of her words, or nothing if it isn't there, isn't ready or takes too long. */
export async function listen(text: string): Promise<Heard | undefined> {
  if (!ear || slow > 1 || !text) return undefined;
  const late = new Promise<undefined>((r) => setTimeout(r, PATIENCE));
  const from = performance.now();
  const m = await Promise.race([ear.model.mean(text), late]);
  if (!m || performance.now() - from > PATIENCE) {
    slow++;
    return undefined;
  }
  slow = 0;
  const { head } = ear;
  return { near: head.near(m), fit: (raw) => head.fit(m, raw) };
}
