'use client';
import { useRef, useState } from 'react';
import { dateShort, fmt, weekdaysShort, type Lang } from '@/i18n';
import { addDays, weekdayMon0 } from '@/lib/dates';
import { FROM } from '@/fokus/evening';
import { eveningsOf, flip, isEvening, nextEvening, saveEvenings, type EveningEntry } from '@/lib/evenings';
import { useApp } from '../AppContext';

const en = {
  title: 'Evenings with Foküs',
  sub: 'From {time} he puts two cushions down and sits with {her}. She only sees him turn up.',
  weekly: 'Every week on',
  dates: 'Tap a date to add one or take one away',
  next: 'Next: {date}',
  none: 'No evening picked yet.',
};
const ar: typeof en = {
  title: 'سهرات',
  sub: 'من {time} يحط مخدتين ويقعد مع {her}. هي تشوفه جاي وبس.',
  weekly: 'كل أسبوع يوم',
  dates: 'اضغط على تاريخ باش تزيده ولا تنحيه',
  next: 'الجاية: {date}',
  none: 'مازال ما اخترت حتى سهرة.',
};
const WORDS: Record<Lang, typeof en> = { en, ar };

/** His side: which evenings are his to spend with her. */
export function EveningTools() {
  const { s, lang, vault, today, prefs } = useApp();
  const w = WORDS[lang], days = weekdaysShort(s), saved = eveningsOf(vault);
  // two quick taps must not overwrite each other
  const mine = useRef<EveningEntry>(undefined);
  const [, draw] = useState(0);
  /** one at a time, in the order of the taps: a slow save must not land on top of a later one */
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const now = () => mine.current ?? eveningsOf(vault);
  const e = mine.current ?? saved, next = nextEvening(e, today);
  const save = (x: EveningEntry) => {
    mine.current = x;
    draw((n) => n + 1);
    queue.current = queue.current.then(() => saveEvenings(vault, x, today)).catch(() => undefined).then(() => { if (mine.current === x) mine.current = undefined; });
  };
  return (
    <div className="card fk-evenings">
      <span className="card-title">{w.title}</span>
      <span className="small">{fmt(w.sub, { time: `${FROM}:00`, her: prefs.herName || '♥' })}</span>
      <span className="label" id="ev-w">{w.weekly}</span>
      <div className="fk-days" role="group" aria-labelledby="ev-w">
        {days.map((d, i) => <button key={d} type="button" className="chip" aria-pressed={e.day === i} onClick={() => save({ ...now(), day: now().day === i ? undefined : i })}>{d}</button>)}
      </div>
      <span className="label" id="ev-d">{w.dates}</span>
      <div className="fk-days" role="group" aria-labelledby="ev-d">
        {Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((d) => (
          <button key={d} type="button" className="chip" aria-pressed={isEvening(e, d)} aria-label={`${days[weekdayMon0(d)]} ${dateShort(s, d)}`} onClick={() => save(flip(now(), d))}>
            <small>{days[weekdayMon0(d)]}</small>{Number(d.slice(8))}
          </button>
        ))}
      </div>
      <span className="small" role="status">{next ? fmt(w.next, { date: `${days[weekdayMon0(next)]} ${dateShort(s, next)}` }) : w.none}</span>
    </div>
  );
}
