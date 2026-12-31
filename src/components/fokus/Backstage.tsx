'use client';
// His side only: the programme (lib/backstage.ts), and a way to watch each
// scene. Everything here plays the same thing as her phone, on his own.
import { added } from '@/lib/trips';
import { dateShort, fmt, monthTitle, type Strings } from '@/i18n';
import { EXCUSES } from '@/data/excuses';
import { fill } from '@/fokus/brain';
import { place, programme, type Act, type Scene } from '@/lib/backstage';
import { findFilm, type FilmName } from '@/lib/films';
import { watched } from '@/lib/filmWeek';
import { startFilm } from '../film/play';
import { useEffect, useState } from 'react';
import type { Scenes } from '@/fokus/evening';
import { eveningsOf } from '@/lib/evenings';
import { stopStory } from '@/lib/stopped';
import { loadScenes } from './useEvening';
import { grow, week } from '@/fokus/growth';
import { GROW } from './grow-words';
import { Sheet } from './Sheet';
import { useLands } from './useErrand';
import type { useFokus } from './useFokus';

type F = ReturnType<typeof useFokus>;
/** this many of what's still to come are there without asking */
const AHEAD = 2;

function titleOf(s: Strings, x: Scene, him: string): string {
  const b = s.backstage;
  switch (x.play) {
    case 'door': return b.door;
    case 'intro': return (b.week as Record<string, string>)[x.of!];
    case 'film': return fmt((s.film.titles as Record<string, string>)[x.of!], { him });
    case 'excuses': return b.excuses;
    case 'alarm': return b.alarm;
    case 'walk': return x.of === 'letter' ? b.letterRow : x.of === 'post' ? b.postRow : x.title ?? '';
    default: return x.title ?? '';
  }
}
const month = (s: Strings, m: string) => { const [y, n] = m.split('-').map(Number); return monthTitle(s, y, n - 1); };

function lineOf(s: Strings, x: Scene): string {
  const b = s.backstage, sofar = x.hints?.[0] ? fmt(b.hints, { n: x.hints[0], all: x.hints[1] }) : '';
  if (x.play === 'paper') return [x.mark === 'seen' ? fmt(b.solved, { date: x.day ? dateShort(s, x.day) : month(s, x.about!.month) }) : x.mark === 'open' ? b.unsolved : b.later, sofar].filter(Boolean).join('. ');
  if (x.path && x.mark !== 'seen') return [fmt(x.path.seen ? (x.path.yes ? b.ifSeen : b.ifUnseen) : x.path.yes ? b.ifSolved : b.ifNot, { clue: x.path.clue }), x.day && fmt(b.from, { date: dateShort(s, x.day) })].filter(Boolean).join('. ');
  if (x.none) return b.letterNone;
  if (x.of === 'post') return x.count![0] ? fmt(b.postRead, { n: x.count![0], all: x.count![1] }) : b.later;
  if (x.play === 'walk' && x.mark === 'open' && x.count) return fmt(b.favours, { n: x.count![0], all: x.count![1] });
  if (x.play === 'walk' && x.mark === 'next' && !x.day) return b.walkFirst;
  if (x.count && x.count[0]) return fmt(b.heard, { n: x.count[0], all: x.count[1] });
  if (x.mark === 'seen') {
    const at = x.day ? dateShort(s, x.day) : x.about ? (x.about.part === undefined ? month(s, x.about.month) : fmt(b.parts[x.about.part], { month: month(s, x.about.month) })) : '';
    return [at ? fmt(b.seen, { date: at }) : b.seenOnly, x.chose && fmt(b.chose, { what: x.chose })].filter(Boolean).join('. ');
  }
  if (x.mark === 'open') return b.open;
  if (x.mark === 'quiet') return b.quiet;
  if (x.mark === 'hidden') return fmt(b.hidden, { how: (b.how as Record<string, string>)[x.of ?? x.id] });
  if (x.mark === 'next') return x.play === 'door' ? b.first : x.day ? fmt(b.from, { date: dateShort(s, x.day) }) : b.soon;
  return x.on ? b.on[x.on] : x.day ? fmt(b.from, { date: dateShort(s, x.day) }) : b.later;
}

export function Backstage({ f, onScene, onClose }: { f: F; onScene: (x: Scene) => void; onClose: () => void }) {
  const { s, vault, tales, state, names, today, sees } = f, b = s.backstage;
  const [excuses, setExcuses] = useState(false);
  const [scenes, setScenes] = useState<Scenes | null>(null);
  useEffect(() => { let on = true; void loadScenes().then((x) => on && setScenes(x)).catch(() => undefined); return () => { on = false; }; }, []);
  const { lands, cases, post } = useLands({ state, vault, today });
  const acts = programme({ lands, cases, post, letter: vault.list('fokusPack')[0]?.data.letter, state, tales, films: watched(vault, today), days: vault.list('fokusPack')[0]?.data.days, trips: added(vault), today, hour: new Date().getHours(), off: f.season.off, sees, ...(scenes ? { evenings: { scenes, days: eveningsOf(vault) } } : {}) });
  const { last, next } = place(acts, state);
  // how she has been looking after him: his shape, and her week with him
  const g = GROW[f.lang], body = grow(state.care ?? [], today), w = week(state.care, today);
  const shape = [fmt(g.shape, { stage: g.stages[body.stage] }), fmt(g.muscle, { n: Math.round(body.muscle * 100) }), fmt(g.fur, { n: Math.round(body.fur * 100) }), ...(body.mess > 0.5 ? [g.messy] : [])].join(' · ');

  const pick = (x: Scene) => {
    if (x.play === 'film') return void startFilm(vault, x.of as FilmName, 'stage', { whole: true });
    if (x.play === 'excuses') return setExcuses(true);
    onScene(x);
  };
  const row = (x: Scene) => {
    const title = titleOf(s, x, names.him), gone = x.play === 'film' && !findFilm(vault, x.of as FilmName);
    return (
      <button key={x.id} type="button" className={`bs-row bs-${x.mark}`} disabled={gone} aria-label={`${fmt(b.watch, { title })}. ${lineOf(s, x)}`} onClick={() => pick(x)}>
        <i aria-hidden="true" />
        <span><b dir="auto">{title}</b><span className="small" dir="auto">{gone ? b.missing : lineOf(s, x)}</span></span>
      </button>
    );
  };
  const act = (a: Act) => {
    const seen = a.scenes.filter((x) => x.mark === 'seen').length, of = a.scenes.filter((x) => x.mark !== 'quiet').length, long = a.id === 'tales' || a.id === 'evenings' || a.id === 'season' || a.id === 'errands';
    // where she is now stays in sight: the last thing that she has seen, and of his stories only the next few
    const old = long || a.id === 'start' ? a.scenes.filter((x) => x.mark === 'seen').slice(0, -1) : [];
    const rest = a.scenes.filter((x) => !old.includes(x)), shown = long ? rest.slice(0, (seen ? 1 : 0) + AHEAD) : rest, more = rest.slice(shown.length);
    return (
      <section key={a.id} className="bs-act" aria-label={b.acts[a.id]}>
        <div className="row between"><h3>{b.acts[a.id]}</h3>{a.id !== 'alarm' && <span className="small">{fmt(b.count, { n: seen, all: of })}</span>}</div>
        {a.id !== 'alarm' && <span className="bs-bar" aria-hidden="true"><i style={{ inlineSize: `${(100 * seen) / of}%` }} /></span>}
        {old.length > 0 && <details><summary>{fmt(b.before, { n: old.length })}</summary>{old.map(row)}</details>}
        {shown.map(row)}
        {a.id === 'season' && <button type="button" className="btn btn-small btn-ghost" onClick={() => void stopStory(vault, !f.season.off)}>{f.season.off ? b.goOn : b.stop}</button>}
        {a.id === 'season' && f.season.off && <span className="small">{b.stopped}</span>}
        {more.length > 0 && <details><summary>{fmt(b.more, { n: more.length })}</summary>{more.map(row)}</details>}
      </section>
    );
  };

  const said = new Set(watched(vault, today).said);
  if (excuses) return (
    <Sheet key="excuses" title={b.excuses} onClose={() => setExcuses(false)}>
      <div className="bs-act" lang="en" dir="ltr">
        {EXCUSES.map((x, i) => <p key={i} className={`bs-row bs-${said.has(i) ? 'seen' : 'later'}`}><i aria-hidden="true" /><span>{fill(x, names.her, names.him)}{said.has(i) && <span className="small">{b.seenOnly}</span>}</span></p>)}
      </div>
    </Sheet>
  );
  return (
    <Sheet title={b.title} onClose={onClose}>
      <p className="sub">{b.sub}</p>
      <div className="card bs-place">
        <span className="card-title" dir="auto">{shape}</span>
        <span className="small" dir="auto">{fmt(g.week, w)}</span>
      </div>
      {(last || next) && (
        <div className="card bs-place">
          {last && <span className="card-body" dir="auto">{fmt(b.last, { title: titleOf(s, last, names.him) })} <span className="small">{lineOf(s, last)}</span></span>}
          {next && <span className="card-title" dir="auto">{fmt(b.next, { title: titleOf(s, next, names.him) })} <span className="small">{lineOf(s, next)}</span></span>}
        </div>
      )}
      {acts.map(act)}
      <span className="small">{b.knows}</span>
    </Sheet>
  );
}
