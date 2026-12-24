'use client';
import { useState } from 'react';
import { diffDays, toUTC } from '@/lib/dates';
import { knock } from '@/fokus/restaurant';
import type { Dinner } from '@/lib/types';
import { useFokus } from './useFokus';

/** Sir Dent has heard that there's a dinner. He'd like to come. He can't. */
export function DentAtTheDoor({ id, dinner, before }: { id: string; dinner: Dinner; before: number }) {
  const { s, today, meta } = useFokus();
  const key = `dongu.dent.${id}.${today}.${meta.role}`;
  const [said, setSaid] = useState<string | null>(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  });
  const tell = (v: 'yes' | 'no' | 'gone') => {
    setSaid(v);
    try {
      localStorage.setItem(key, v);
    } catch {
      /* he asks again */
    }
  };
  if (said === 'gone') return null;
  const days = diffDays(today, dinner.date);
  const k = knock(days, Math.floor(toUTC(today) / 864e5) + (meta.role === 'partner' ? 5 : 0), before);
  return (
    <section className="card fk-dent" aria-label={s.fokus.dentTitle}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/fokus/dent/${k.pic}.webp`} alt="" width={96} height={96} />
      <div className="grow stack" style={{ gap: 6 }}>
        <span className="card-title">{said ? s.fokus.dentAfter : s.fokus.dentTitle}</span>
        <p className="card-body" lang="en" dir="ltr" aria-live="polite">{said === 'yes' ? k.yes : said === 'no' ? k.no : k.says}</p>
        <div className="wrap">
          {said ? (
            <button type="button" className="btn btn-small btn-ghost" onClick={() => tell('gone')}>{s.common.close}</button>
          ) : (
            <>
              <button type="button" className="btn btn-small" onClick={() => tell('yes')}>{s.fokus.dentYes}</button>
              <button type="button" className="btn btn-small btn-ghost" onClick={() => tell('no')}>{s.fokus.dentNo}</button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
