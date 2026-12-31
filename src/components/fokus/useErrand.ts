// He needs her in the garden, and he'd never say so. The next part of the long
// story waits until she has said that she's free.
import { useEffect, useMemo, useState } from 'react';
import { landsOf } from '@/fokus/walk/place';
import { asking, casesOf, mayAsk, ready, refuse, type Case } from '@/fokus/walk/saga';
import { postOf, type Mail } from '@/fokus/walk/post';
import { freshWalk, turn } from '@/fokus/walk/save';
import { diffDays, todayLocal } from '@/lib/dates';
import type { useFokus } from './useFokus';

export const dayNo = (d: string) => diffDays('2026-01-01', d);
/** Everywhere she can go today, and the long stories. */
export function useLands(f: Pick<ReturnType<typeof useFokus>, 'state' | 'vault' | 'today'>) {
  const [src, setSrc] = useState(''), maps = f.vault.list('fokusPack')[0]?.data.maps, told = Object.keys(f.state.told).sort().join();
  useEffect(() => { let on = true; void import('@/fokus/data/walk.json').then((m) => on && setSrc((m.default as { src: string }).src)).catch(() => undefined); return () => { on = false; }; }, []);
  return useMemo(() => {
    const seen = new Set(told.split(',')), has = (t: string) => seen.has(t), n = dayNo(f.today);
    return { lands: src ? landsOf(src, maps, has, n) : [], cases: src ? casesOf(maps, has, n) : NONE, post: src ? postOf(maps, has, n) : NO_POST };
  }, [src, maps, told, f.today]);
}
const NONE: Case[] = [], NO_POST: Mail[] = [];

export interface Errand { say: string; yes: string; no: string; /** what he says to a no */ fine: string; refuse: () => void }
/** What he'd ask today, if this is a moment for asking. Never on a day that has had a story in it already. */
export function useErrand(f: ReturnType<typeof useFokus>, on: boolean): Errand | undefined {
  const { lands, cases } = useLands(f), { state, today, update } = f, s = state.walk;
  // she has been out there, or he has shown her the way
  if (!on || !cases.length || !lands.length || !(s || state.week?.garden)) return;
  if (Object.values(state.told).some((t) => todayLocal(new Date(t.at)) === today)) return;
  const at = turn(s ?? freshWalk(today), today), r = ready(at, cases, lands, today), q = r && mayAsk(at, r.c, today) ? asking(at, r.c, r.ch) : undefined;
  if (!r || !q?.pick) return;
  const [yes, no] = q.pick;
  return { say: q.text, yes: yes.label, no: no.label, fine: no.reply, refuse: () => void update((x) => ({ ...x, walk: refuse(turn(x.walk ?? freshWalk(today), today), r.c, today) })) };
}
