'use client';
// What she has found. Kisses and card games leave their own traces; the rest
// is written down the first time she opens it.
import type { FokusState } from '@/fokus/brain';
import { hintsFor, type Find, type Found } from '@/fokus/week';
import { useMemo } from 'react';
import { useApp } from '../AppContext';
import { todayLocal, type ISODate } from '@/lib/dates';
import { capsulesFor, openedBy, sealedFor } from '@/lib/letters';
import type { Vault } from '@/lib/vault';
import { readState, writeState } from './useFokus';

export function foundIn(vault: Vault, st: FokusState): Found {
  const kiss = vault.list('signal').filter((x) => x.data.from === 'tracker' && x.data.code === 'kiss').map((x) => x.data.at).sort()[0];
  return { ...(kiss ? { kiss: todayLocal(new Date(kiss)) } : {}), ...st.found };
}
/** Nobody hints at something that isn't there. */
export const mayFind = (vault: Vault, today: ISODate, f: Find): boolean => f !== 'letters' || !!(sealedFor(vault).length || openedBy(vault).length || capsulesFor(vault, 'tracker', today).length);

/** What stirs or shines by itself, on any page. */
export function useStir(): Find[] {
  const { vault, meta, today, version } = useApp();
  return useMemo(() => {
    if (meta.role !== 'tracker') return [];
    const st = readState(vault);
    return hintsFor(st, foundIn(vault, st), today, Date.now(), (f) => mayFind(vault, today, f)).stir;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vault, meta.role, today, version]);
}

/** Her phone only. The garden counts by the day, because its evening waits for her. */
export function markFound(vault: Vault, role: string, f: Find): void {
  if (role !== 'tracker') return;
  const st = readState(vault), today = todayLocal();
  if (st.found?.[f] && !(f === 'garden' && st.week?.garden === today && st.found.garden !== today)) return;
  void writeState(vault, (x) => ({ ...x, found: { ...x.found, [f]: today } }));
}
