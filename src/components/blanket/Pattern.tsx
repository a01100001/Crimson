'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BORDER, pattern, WOOLS, YARNS, yearsLater, type Blanket, type Pattern, type Weight, type Yarn } from '@/lib/blanket';
import { addDays, toUTC } from '@/lib/dates';
import { useFokus } from '../fokus/useFokus';
import { drawBall } from './draw';
import { WORDS } from './words';

const KEY = 'dongu.wool';
const NAMES: Record<Weight, string> = { fine: 'Fine (4-ply)', dk: 'Medium (DK)', aran: 'Thick (aran)' };
const COLORS = WORDS.en.yarns; // knitting is written in English here, like most patterns

function Ball({ yarn }: { yarn: Yarn }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current, g = c?.getContext('2d');
    if (!c || !g) return;
    c.width = c.height = 68;
    drawBall(g, 34, 34, 31, yarn, yarn.length);
  }, [yarn]);
  return <canvas ref={cv} className="bl-ball" aria-hidden="true" />;
}

const day = (d: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }).format(toUTC(d));

/** The words of it, for the screen and for paper. */
function Sheet({ b, p, weight, her }: { b: Blanket; p: Pattern; weight: Weight; her: string }) {
  const g = p.wool;
  const total = p.need.reduce((n, x) => n + x.grams, 0);
  const days = p.days === 1 ? '1 day' : `${p.days} days`;
  return (
    <article className="bl-pattern">
      <header>
        <h3>{her}’s year, in wool</h3>
        <p>{day(b.from)} to {day(p.days ? addDays(b.from, p.days - 1) : b.from)}. {days}, one ridge each.{b.done ? '' : ' It isn’t finished, and neither’s the year. This is the pattern so far.'}</p>
      </header>
      <dl className="bl-facts">
        <div><dt>Size</dt><dd>{p.width} × {p.length} cm</dd></div>
        <div><dt>Yarn</dt><dd>{NAMES[weight]}</dd></div>
        <div><dt>Needles</dt><dd>{g.needle} mm circular, 100 cm long. You knit back and forth on it.</dd></div>
        <div><dt>Tension</dt><dd>{g.gauge} stitches and {g.gauge} ridges ({2 * g.gauge} rows) to 10 cm, in garter stitch</dd></div>
      </dl>

      <h4>What you’ll need</h4>
      <ul className="bl-need">
        {p.need.map((x) => (
          <li key={x.yarn}>
            <Ball yarn={x.yarn} />
            <b>{COLORS[x.yarn]}</b>
            <span>{x.balls} × 50 g</span>
            <small>{x.metres} m{x.yarn === 'cream' ? `, with the border` : ''} · {x.ridges === 1 ? '1 ridge' : `${x.ridges} ridges`}</small>
          </li>
        ))}
      </ul>
      <p className="bl-note">About {total >= 1000 ? `${(total / 1000).toFixed(1)} kg` : `${total} g`} in all. It’s an estimate, with a tenth to spare, for yarn that has {g.metres} m in 100 g. Look at your label. To be sure, knit a 10 cm square in garter stitch, weigh it, and multiply that by {Math.round((p.width * p.length) / 100)}.</p>

      <h4>How it goes</h4>
      <ol>
        <li>With Cream, cast on {g.cast} stitches. Knit every row, all the way through. Two rows, there and back, make one ridge.</li>
        <li>Knit {BORDER} ridges in Cream.</li>
        <li>Now the days. Every day is one ridge in its own colour. Change colour at the beginning of a right-side row, so that the front stays clean. All the changes are at the same edge.</li>
        <li>Lay both ends along the first ten stitches and knit over them. There are about {p.ends} ends. You’ll thank me.</li>
        <li>After the last day, knit {BORDER} more ridges in Cream and cast off loosely.</li>
        <li>For the sides, pick up one stitch in the end of every ridge. That’s {p.pick} stitches. Knit {BORDER} ridges in Cream and cast off loosely. Then do the other side.</li>
      </ol>
      <p className="bl-note">Garter stitch is as wide as it’s high, so one stitch is one day. That’s why nothing pulls, and why it’s still flat at the end.</p>

      <h4>Day by day</h4>
      <p className="bl-note">The number is how many ridges you knit before you change.</p>
      {p.months.map((m) => (
        <section key={m.key} className="bl-month">
          <h5>{day(`${m.key}-01`, { month: 'long', year: 'numeric' })}</h5>
          <ul>
            {m.runs.map((r) => <li key={r.from}><i className="bl-dot" style={{ background: YARNS[r.yarn] }} />{COLORS[r.yarn]} <b>{r.n}</b></li>)}
          </ul>
        </section>
      ))}
      <footer>Designed by Foküs. The colours are {her}’s.</footer>
    </article>
  );
}

export function PatternView({ b, width }: { b: Blanket; width: number }) {
  void width;
  const { lang, names } = useFokus();
  const W = WORDS[lang];
  const [weight, setWeight] = useState<Weight>(() => {
    try {
      const w = localStorage.getItem(KEY);
      return w && w in WOOLS ? (w as Weight) : 'dk';
    } catch {
      return 'dk';
    }
  });
  const [paper, setPaper] = useState(false);
  const p = pattern(b.rows, weight);
  const whole = pattern(Array.from({ length: b.days }, (_, i) => b.rows[i] ?? { date: addDays(b.from, i), yarn: 'cream' as const, moods: [] }), weight);
  useEffect(() => {
    if (!paper) return;
    document.body.classList.add('bl-printing');
    const done = () => setPaper(false);
    window.addEventListener('afterprint', done);
    // let the balls of wool draw themselves first
    const id = setTimeout(() => window.print(), 120);
    return () => {
      clearTimeout(id);
      window.removeEventListener('afterprint', done);
      document.body.classList.remove('bl-printing');
    };
  }, [paper]);
  if (!b.rows.length) return <p className="sub">{W.waiting}</p>;
  const sheet = <Sheet b={b} p={p} weight={weight} her={names.her} />;
  return (
    <div className="stack">
      <div className="wrap" role="group" aria-label="Yarn" lang="en" dir="ltr">
        {(Object.keys(WOOLS) as Weight[]).map((w) => (
          <button key={w} type="button" className="chip" aria-pressed={weight === w} onClick={() => {
            setWeight(w);
            try {
              localStorage.setItem(KEY, w);
            } catch {
              /* he'll ask again */
            }
          }}>{NAMES[w]}</button>
        ))}
      </div>
      {!b.done && <p className="sub" lang="en" dir="ltr">On {day(yearsLater(b.from, 1))} it’ll be {whole.width} × {whole.length} cm.</p>}
      <div lang="en" dir="ltr">{sheet}</div>
      <button type="button" className="btn" onClick={() => setPaper(true)}>{W.print}</button>
      {paper && createPortal(<div className="bl-paper" lang="en" dir="ltr">{sheet}</div>, document.body)}
    </div>
  );
}
