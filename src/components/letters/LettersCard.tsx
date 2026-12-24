'use client';
// The way in: one card on the Us screen, and a pointer on the capsule's day.
import './card.css';
import { fmt } from '@/i18n';
import { diffDays } from '@/lib/dates';
import { capsulesFor, hasNews, isReady, openedBy, sealedFor, wasOpened, written } from '@/lib/letters';
import { useApp } from '../AppContext';
import { wordsOf } from './words';

export function LettersCard() {
  const { vault, meta, prefs, lang, today, go } = useApp(), w = wordsOf(lang), her = meta.role === 'tracker';
  const caps = capsulesFor(vault, meta.role, today), cap = caps.find((c) => isReady(c, today) && !wasOpened(c.id)) ?? caps[0];
  const sealed = her ? sealedFor(vault).length : 0, mine = her ? [] : written(vault);
  if (her && !sealed && !openedBy(vault).length && !cap) return null; // nothing to find yet, so nothing to see
  const n = cap ? diffDays(today, cap.opens) : 0;
  const lines = [
    her ? (sealed ? fmt(sealed === 1 ? w.waiting.one : w.waiting.many, { n: sealed }) : openedBy(vault).length ? w.waiting.none : '') : mine.length ? fmt(w.cardHimSome, { n: mine.filter((l) => l.sealed).length, d: mine.filter((l) => !l.sealed).length }) : w.cardHimNone,
    !cap ? '' : isReady(cap, today) ? (wasOpened(cap.id) ? '' : w.cardToday) : cap.closed ? (n === 1 ? w.cardSleep : fmt(w.cardSleeps, { n })) : cap.notes[meta.role]?.sealed ? '' : w.cardRoom,
  ].filter(Boolean);
  const news = hasNews(vault, meta.role, today);
  return (
    <button type="button" className="card lt-card" onClick={() => go('letters')}>
      <span className="lt-card-pic" aria-hidden="true"><i /><i /><i><b /></i></span>
      <span className="grow">
        <span className="card-title">{fmt(her ? w.cardHer : w.cardHim, { name: her ? prefs.hisName || 'Ata' : prefs.herName || 'Rima' })}</span>
        {lines.map((l) => <span key={l} className="card-body" style={{ display: 'block' }}>{l}</span>)}
      </span>
      {news && <span className="lt-card-dot"><span className="sr-only">{w.news}</span></span>}
    </button>
  );
}

/** Foküs says "got a minute?" that morning, so his own screen has to know why. */
export function CapsuleDay() {
  const { vault, meta, lang, today, go } = useApp(), w = wordsOf(lang);
  if (!capsulesFor(vault, meta.role, today).some((c) => isReady(c, today) && !wasOpened(c.id) && (c.notes.tracker?.sealed || c.notes.partner?.sealed))) return null;
  return (
    <section className="note-card" aria-label={w.dayTitle}>
      <span className="note-from">{w.dayTitle}</span>
      <span className="note-text">{w.dayText}</span>
      <button type="button" className="btn btn-small" style={{ alignSelf: 'end' }} onClick={() => go('letters')}>{w.dayGo}</button>
    </section>
  );
}
