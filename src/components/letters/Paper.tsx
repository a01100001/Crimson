'use client';
import { memo } from 'react';

/** Words come up out of the paper one by one; a long letter doesn't make anybody wait for its end. */
export const Ink = memo(function Ink({ text, live, wait = 0 }: { text: string; live: boolean; wait?: number }) {
  let n = 0;
  return (
    <>
      {text.trim().split(/\n/).map((line, i) => {
        if (!line.trim()) return <br key={i} />;
        if (!live) return <p key={i} dir="auto">{line}</p>;
        if (n > 90) return <p key={i} dir="auto" className="lt-ink" style={{ '--d': `${wait + 3300 + Math.min(6, n++ - 90) * 120}ms` } as React.CSSProperties}>{line}</p>;
        return <p key={i} dir="auto">{line.split(/(\s+)/).map((x, j) => (x.trim() ? <span key={j} className="lt-ink" style={{ '--d': `${wait + Math.min(95, n++) * 34}ms` } as React.CSSProperties}>{x}</span> : x))}</p>;
      })}
    </>
  );
});

export function Paper({ head, text, sign, live, wait, tone = 0 }: { head?: string; text: string; sign?: string; live: boolean; wait?: number; tone?: 0 | 1 }) {
  return (
    <article className={`lt-paper lt-tone${tone}${live ? ' lt-live' : ''}`}>
      {head && <h2 dir="auto">{head}</h2>}
      <div className="lt-body"><Ink text={text} live={live} wait={wait} /></div>
      {sign && <p className="lt-sign" dir="auto">{sign}</p>}
    </article>
  );
}
