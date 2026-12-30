'use client';
// Her walk, joined to the rest of the app: the garden from the app, the other
// places from the family file, and what she has done from his memory of her.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { landsOf } from '@/fokus/walk/place';
import { PLAIN } from '@/fokus/walk/people';
import { freshWalk, merge, type WalkSave } from '@/fokus/walk/save';
import { useFokus } from './useFokus';
import { Walk } from './Walk';

/** On his phone nothing counts: he can look round without using up a thing of hers. */
const MINE = 'fk-walk';
const mine = (): WalkSave | undefined => { try { return JSON.parse(localStorage.getItem(MINE) ?? 'null') ?? undefined; } catch { return undefined; } };
/** `at`: he picked a place from his list, so he goes straight there, and nothing of it is kept */
export function OnFoot({ rain, at, onClose }: { rain: boolean; at?: string; onClose: () => void }) {
  const { her, state, update, vault, today } = useFokus();
  const pack = vault.list('fokusPack')[0]?.data;
  const [src, setSrc] = useState('');
  useEffect(() => { void import('@/fokus/data/walk.json').then((m) => setSrc((m.default as { src: string }).src)); }, []);
  // who is out there depends on which tales he has told her; his phone sees what hers does
  const told = Object.keys(state.told).sort().join();
  const lands = useMemo(() => { const seen = new Set(told.split(',')); return src ? landsOf(src, pack?.maps, (t) => seen.has(t)) : []; }, [src, pack?.maps, told]);
  const [from] = useState((): WalkSave | undefined => { if (her || !at) return her ? state.walk : mine(); const s = mine() ?? freshWalk(today); return { ...s, place: at, open: [...new Set([...s.open, at])], since: { [at]: today, ...s.since } }; });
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
  return <Walk lands={lands} her={pack?.walker ?? PLAIN} save={from} onSave={keep} day={today} rain={rain} onClose={onClose} />;
}
