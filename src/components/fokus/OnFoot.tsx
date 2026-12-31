'use client';
// Her walk, joined to the rest of the app: the garden from the app, the other
// places from the family file, and what she has done from his memory of her.
import { useCallback, useEffect, useRef, useState } from 'react';
import { PLAIN } from '@/fokus/walk/people';
import { freshWalk, merge, type WalkSave } from '@/fokus/walk/save';
import { SEALED } from '@/fokus/walk/post';
import { useFokus } from './useFokus';
import { useLands } from './useErrand';
import { Walk } from './Walk';

/** On his phone nothing counts: he can look round without using up a thing of hers. */
const MINE = 'fk-walk';
const mine = (): WalkSave | undefined => { try { return JSON.parse(localStorage.getItem(MINE) ?? 'null') ?? undefined; } catch { return undefined; } };
/** `at`: he picked a place from his list, so he goes straight there, and nothing of it is kept.
 * "window:3" is a part of a long story, "letter" the one with the seal, "post" everything that comes into the box. `begin`: she has just said that she's free. */
export function OnFoot({ rain, at, begin = false, onClose }: { rain: boolean; at?: string; begin?: boolean; onClose: () => void }) {
  const { her, state, update, vault, today } = useFokus();
  const pack = vault.list('fokusPack')[0]?.data;
  // who is out there depends on which tales he has told her; his phone sees what hers does
  const { lands, cases, post } = useLands({ state, vault, today });
  const [from] = useState((): WalkSave | undefined => (her ? state.walk : mine()));
  const shown = (): WalkSave | undefined => {
    if (her || !at) return from;
    const s = from ?? freshWalk(today), [id, n] = at.split(':'), c = n ? cases.find((x) => x.id === id) : undefined, open = lands.map((l) => l.id);
    if (id === 'letter') return { ...s, place: 'garden', notes: s.notes.filter((x) => x !== SEALED) };
    if (id === 'post') return { ...s, place: 'garden', post: { read: post.map((m) => m.id), day: today } };
    if (!c) return { ...s, place: id, open: [...new Set([...s.open, id])], since: { [id]: today, ...s.since } };
    const done = c.chapters.slice(0, Number(n)).flatMap((x) => x.steps);
    return { ...s, place: c.chapters[Number(n)]?.steps[0].land ?? 'garden', open, since: Object.fromEntries(open.map((l) => [l, today])), cases: { [id]: { ch: Number(n), at: 0, sub: [], flags: [], lamps: done.flatMap((x) => x.lamps), pages: done.flatMap((x) => x.pages) } } };
  };
  // she picks things up faster than it is worth writing down: once every two seconds is enough
  const last = useRef<WalkSave | null>(null), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const write = useCallback(() => {
    clearTimeout(timer.current); timer.current = undefined;
    const n = last.current;
    last.current = null;
    if (!n) return;
    if (her) void update((x) => ({ ...x, walk: x.walk ? merge(n, x.walk) : n }));
    else try { localStorage.setItem(MINE, JSON.stringify(n)); } catch { /* private mode */ }
  }, [her, update]);
  const keep = useCallback((n: WalkSave) => { if (at && !her) return; last.current = n; timer.current ??= setTimeout(write, 2000); }, [write, at, her]);
  const now = useRef(write);
  now.current = write;
  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && now.current();
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); now.current(); };
  }, []);
  if (!lands.length) return null;
  return <Walk lands={lands} her={pack?.walker ?? PLAIN} save={shown()} cases={cases} post={post} letter={pack?.letter} book={at === 'post' && !her} begin={begin && her} onSave={keep} day={today} rain={rain} onClose={onClose} />;
}
