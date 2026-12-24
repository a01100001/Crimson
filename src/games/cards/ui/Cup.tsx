'use client';
import { say } from '../words';
import { uiWords } from './CardFace';

export interface CupProps { lang: 'en' | 'ar'; names: [string, string]; /** days until the final; 0 is today */ days?: number; played: boolean; score: [number, number]; /** newest first; null when it was a draw */ won: { year: number; name: string | null }[] }

/** One match a year has a cup on it, and the cup keeps the name. */
export function Cup({ lang, names, days, played, score, won }: CupProps) {
  const s = uiWords(lang), name = (n: string | null) => n ?? s.cupBoth;
  const next = days === undefined ? s.cupLater : days === 0 && !played ? s.cupToday : days === 0 ? s.cupLater : days === 1 ? s.cupOne : say(s.cupSoon, { n: days });
  return (
    <section className="kg-cup" aria-label={s.cup}>
      <svg viewBox="0 0 54 64" aria-hidden="true"><g stroke="#2f2140" strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round"><path d="M13 12Q2 11 4 21Q6 31 17 31M41 12Q52 11 50 21Q48 31 37 31" fill="none" /><path d="M12 6H42Q43 32 30 38V47H24V38Q11 32 12 6Z" fill="#ffd24a" /><path d="M17 11Q17 25 23 31" stroke="#fff6c8" fill="none" /><path d="M16 47H38L41 58H13Z" fill="#c98a3c" /></g>{won[0] && <text x="27" y="55" textAnchor="middle" fontSize="7" fontWeight="700" fill="#2f2140">{won[0].year}</text>}</svg>
      <div><h3>{s.cup}</h3><p>{next}</p>
        {(score[0] > 0 || score[1] > 0) && <p>{say(s.cupScore, { a: names[0], x: score[0], b: names[1], y: score[1] })}</p>}
        {won.length ? <ul>{won.map((w) => <li key={w.year}>{say(s.cupYear, { year: w.year, name: name(w.name) })}</li>)}</ul> : <p>{s.cupNone}</p>}
      </div>
    </section>
  );
}
