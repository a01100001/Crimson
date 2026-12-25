'use client';
// The shelf with the films she has found, and what she gets in place of a new
// one when this week's are used up.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { dateShort, fmt } from '@/i18n';
import { fill } from '@/fokus/brain';
import { nextExcuse, shelf, WEEK_MAX } from '@/lib/filmWeek';
import type { Vault } from '@/lib/vault';
import { useApp } from '../AppContext';
import { FilmShelf } from '../blanket/FilmCard';
import { Sheet } from '../fokus/Sheet';
import { closeRefusal, startFilm, useRefusal } from './play';

export function FilmsSheet({ onClose }: { onClose: () => void }) {
  const { s, vault, meta, prefs } = useApp();
  const him = prefs.hisName || 'Ata', { found, hidden } = shelf(vault, meta.role === 'tracker');
  return (
    <Sheet title={s.film.shelf} onClose={onClose}>
      <p className="sub">{fmt(meta.role === 'tracker' ? s.film.shelfSub : s.film.shelfHis, { him })}</p>
      <div className="film-shelf">
        {found.map(({ film, day }) => (
          <button key={film.name} type="button" className="film-can" onClick={() => void startFilm(vault, film.name, 'stage', { whole: true })}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={film.still} alt="" />
            <b>{fmt(s.film.titles[film.name], { him })}</b>
            {day && <span className="small">{fmt(s.film.found, { date: dateShort(s, day) })}</span>}
          </button>
        ))}
      </div>
      <FilmShelf />
      {hidden > 0 && <span className="small">{fmt(s.film.hidden, { n: hidden })}</span>}
    </Sheet>
  );
}

/** A new film was asked for and there is none left: Foküs explains, on his behalf. */
export function NoFilm() {
  const no = useRefusal();
  return no && typeof document !== 'undefined' ? createPortal(<Excuse key={no.at} vault={no.vault} answer={no.answer} />, document.body) : null;
}

function Excuse({ vault, answer }: { vault: Vault; answer: boolean }) {
  const { s, prefs } = useApp();
  const him = prefs.hisName || 'Ata';
  const [line, setLine] = useState(''), [old, setOld] = useState(false);
  useEffect(() => { void nextExcuse(vault).then(setLine); }, [vault]);
  // only this one closes, not the sheet that may be open underneath
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key !== 'Escape' || document.querySelector('.film-stage')) return; e.stopImmediatePropagation(); closeRefusal(); };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, []);
  if (old) return <FilmsSheet onClose={closeRefusal} />;
  return (
    <Sheet title={fmt(answer ? s.film.noAnswer : s.film.no, { him })} onClose={closeRefusal}>
      <div className="fk-hot">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/fokus/faces/stare.webp" alt="" width={150} height={150} />
        {answer && <p className="sub" style={{ textAlign: 'center' }}>{s.film.answerSub}</p>}
        <p className="fk-says" lang="en" dir="ltr" aria-live="polite">{line && fill(line, prefs.herName || 'old friend', him)}</p>
      </div>
      <span className="small" style={{ textAlign: 'center' }}>{fmt(s.film.noWhen, { n: WEEK_MAX })}</span>
      <button type="button" className="btn" onClick={closeRefusal}>{s.film.noOk}</button>
      {shelf(vault, true).found.length > 0 && <button type="button" className="btn btn-ghost" onClick={() => setOld(true)}>{s.film.noOld}</button>}
    </Sheet>
  );
}
