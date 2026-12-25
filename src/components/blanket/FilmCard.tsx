'use client';
import { lazy, Suspense, useMemo, useState } from 'react';
import { startOf } from '@/lib/blanket';
import { diffDays } from '@/lib/dates';
import { premieres, type Premiere } from '@/lib/yearfilm';
import { fmt } from '@/i18n';
import { useFokus } from '../fokus/useFokus';
import { WORDS } from './words';

const YearFilm = lazy(() => import('./YearFilm').then((m) => ({ default: m.YearFilm })));

export function usePremieres(): Premiere[] {
  const { vault, today, version } = useFokus();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => premieres(startOf(vault), today, vault.list('fokusPack')[0]?.data.days?.us), [vault, version, today]);
}

/** On the day itself, and for a month after it, he stands there with a projector. */
export function FilmCard() {
  const { lang, today } = useFokus();
  const W = WORDS[lang];
  const last = usePremieres().at(-1);
  const [on, setOn] = useState(false);
  if (!last || diffDays(last.day, today) > 30) return null;
  return (
    <section className="note-card" aria-label={W.film}>
      <span className="note-from">{W.film}</span>
      <span className="note-text">{W.filmSub}</span>
      <button type="button" className="btn btn-small" onClick={() => setOn(true)}>{W.filmPlay}</button>
      {on && <Suspense fallback={null}><YearFilm premiere={last} onClose={() => setOn(false)} /></Suspense>}
    </section>
  );
}

/** All of them, for the shelf with the short films. */
export function FilmShelf() {
  const { lang } = useFokus();
  const all = usePremieres();
  const [on, setOn] = useState<Premiere | null>(null);
  return (
    <>
      {all.map((p) => <button key={p.day} type="button" className="btn btn-ghost" onClick={() => setOn(p)}>{fmt(WORDS[lang].filmOf, { year: p.year })}</button>)}
      {on && <Suspense fallback={null}><YearFilm premiere={on} onClose={() => setOn(null)} /></Suspense>}
    </>
  );
}
