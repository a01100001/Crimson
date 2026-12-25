'use client';
import { fmt } from '@/i18n';
import { YARNS, yarnFor } from '@/lib/blanket';
import { useApp } from '../AppContext';
import { isOutside } from '../fokus/outside';
import { useBlankets } from './useBlankets';
import { WORDS } from './words';

/** Under the moods in the log: which wool this day gets. */
export function YarnHint({ date, moods }: { date: string; moods: string[] }) {
  const { lang, vault, meta } = useApp();
  const W = WORDS[lang];
  const mine = useBlankets().some((b) => date >= b.from && date <= b.to);
  if (!mine || isOutside(vault, meta.role)) return null; // his name comes in with him
  const y = yarnFor(moods);
  return <p className="small bl-hint"><i className="bl-dot" style={{ background: YARNS[y] }} aria-hidden="true" /><span>{y === 'cream' ? W.hintNone : fmt(W.hint, { yarn: W.yarns[y] })}</span></p>;
}
