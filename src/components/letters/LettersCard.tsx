'use client';
// The way in: one card on the Us screen, and a pointer on the capsule's day.
import './card.css';
import { fmt } from '@/i18n';
import { diffDays } from '@/lib/dates';
import { brokeKey, capsulesFor, hasNews, isBroken, isReady, openedBy, sealedFor, wasOpened, written } from '@/lib/letters';
import { useApp } from '../AppContext';
import { wordsOf } from './words';

export function LettersCard() {
  const { vault, meta, prefs, lang, today, go } = useApp(), w = wordsOf(lang), her = meta.role === 'tracker';
  const caps = capsulesFor(vault, meta.role, today), cap = caps.find((c) => isReady(c, today) && !wasOpened(c.id)) ?? caps[0];
  const shut = her ? sealedFor(vault) : [], sealed = shut.filter((l) => !isBroken(l, today)).length, mine = her ? [] : written(vault);
  if (her && !shut.length && !openedBy(vault).length && !cap) return null; // nothing to find yet, so nothing to see
  const n = cap ? diffDays(today, cap.opens) : 0;
  const lines = [
    (her ? shut : mine.filter((l) => !l.opened)).some((l) => isBroken(l, today)) ? (her ? w.cardBroke : w.cardBrokeHim) : '',
    her ? (sealed ? fmt(sealed === 1 ? w.waiting.one : w.waiting.many, { n: sealed }) : openedBy(vault).length && !shut.length ? w.waiting.none : '') : mine.length ? fmt(w.cardHimSome, { n: mine.filter((l) => l.sealed && !l.opened && !isBroken(l, today)).length, d: mine.filter((l) => !l.sealed).length }) : w.cardHimNone,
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
  const cap = capsulesFor(vault, meta.role, today).some((c) => isReady(c, today) && !wasOpened(c.id) && (c.notes.tracker?.sealed || c.notes.partner?.sealed));
  const letter = meta.role === 'tracker' && sealedFor(vault).some((l) => isBroken(l, today) && !wasOpened(brokeKey(l)));
  if (!cap && !letter) return null;
  return (
    <section className="note-card" aria-label={cap ? w.dayTitle : w.letterDay}>
      <span className="note-from">{cap ? w.dayTitle : w.letterDay}</span>
      <span className="note-text">{cap ? w.dayText : w.letterDayText}</span>
      <button type="button" className="btn btn-small" style={{ alignSelf: 'end' }} onClick={() => go('letters')}>{w.dayGo}</button>
    </section>
  );
}
