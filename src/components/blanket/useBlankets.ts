'use client';
import { useMemo } from 'react';
import { blankets, startOf, type Blanket } from '@/lib/blanket';
import { FOKUS_PREFS } from '@/lib/types';
import { useApp } from '../AppContext';

/** Every blanket so far, the one he's working on last. */
export function useBlankets(): Blanket[] {
  const { vault, logs, today, meta, prefs, version } = useApp();
  const shareHot = { ...FOKUS_PREFS, ...prefs.fokus }.shareHot;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => blankets(startOf(vault), logs, today, { role: meta.role, shareHot }), [vault, version, logs, today, meta.role, shareHot]);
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
