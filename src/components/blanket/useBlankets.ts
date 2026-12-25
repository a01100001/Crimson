'use client';
import { useMemo } from 'react';
import { blankets, startOf, type Blanket } from '@/lib/blanket';
import { coloursOf } from '@/lib/sharing';
import { FOKUS_PREFS } from '@/lib/types';
import { useApp } from '../AppContext';

/**
 * Every blanket so far, the one he's working on last. None on his phone if she
 * keeps it to herself. `bare`: then he still gets the back of it, the picture
 * of the two of them. It counts days and knows nothing else, so it's all cream.
 */
export function useBlankets(bare = false): Blanket[] {
  const { vault, logs, today, meta, prefs, version, sees } = useApp();
  const shareHot = { ...FOKUS_PREFS, ...prefs.fokus }.shareHot;
  return useMemo(() => {
    const see = { role: meta.role, shareHot };
    const c = sees === 'colours' ? coloursOf(vault) : undefined;
    return sees === 'none' ? (bare ? blankets(startOf(vault), [], today, see) : []) : sees === 'colours' ? blankets(c?.start, [], today, see, c?.days ?? {}) : blankets(startOf(vault), logs, today, see);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vault, version, logs, today, meta.role, shareHot, sees, bare]);
}

const KEY = 'dongu.blanket';
const mark = (b: Blanket) => `${b.no}:${b.rows.length}`;
export const isNews = (b?: Blanket): boolean => {
  try {
    return !!b?.rows.length && localStorage.getItem(KEY) !== mark(b);
  } catch {
    return false;
  }
};
export const markSeen = (b: Blanket) => {
  try {
    localStorage.setItem(KEY, mark(b));
  } catch {
    /* the dot stays */
  }
};
