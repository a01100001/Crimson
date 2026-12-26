'use client';
import { useEffect, useRef, useState } from 'react';
import { fmt } from '@/i18n';
import { fill, LOW, subjects } from '@/fokus/brain';
import { haptic } from '@/lib/fx';
import { NAV_ICONS } from '@/lib/content';
import type { Tab } from '../AppContext';
import { Icon } from '../Icon';
import { hintsFor, introFor, wordsFor } from '@/fokus/week';
import { eveningNow } from './useEvening';
import { foundIn, mayFind } from './found';
import { useFokus, type Cue } from './useFokus';

// He sticks his head into the other screens: now and then on his own, and
// after something worth a remark. Never on the pill history or the report, and
// never while a sheet is open.
const WHERE: Tab[] = ['today', 'calendar', 'log', 'us'];
const KEY = 'dongu.peek';
const PACE = { calm: { gap: 150 * 60e3, day: 3 }, chatty: { gap: 40 * 60e3, day: 8 } };

interface Log { day: string; n: number; last: number; /** today he has already said that there's something to see */ w?: string }
function readLog(day: string): Log {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? '') as Log;
    return l.day === day ? l : { day, n: 0, last: l.last ?? 0 };
  } catch {
    return { day, n: 0, last: 0 };
  }
}

interface Visit { text: string; face: string; side: 'l' | 'r'; story?: boolean; sweet?: boolean; /** something waits in his room */ come?: boolean; /** and which, so that he says it once */ mark?: string; /** something she hasn't found */ find?: string }

export function FokusPeek() {
  const f = useFokus();
  const { tab, today, fokus, data, her, go, s, names, vault, toast, state } = f;
  // nobody leans into the room before he has been let into the house
  const away = her && !state.arrived && !state.met;
  const [visit, setVisit] = useState<Visit | null>(null);
  const latest = useRef(f);
  latest.current = f;
  const shown = useRef<Visit | null>(null);
  shown.current = visit;
  const hide = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** true if he could */
  const come = (v: Visit, stay = 11_000): boolean => {
    if (document.querySelector('.backdrop') || !WHERE.includes(latest.current.tab)) return false;
    setVisit(v);
    haptic('soft');
    clearTimeout(hide.current);
    hide.current = setTimeout(() => setVisit(null), stay);
    try {
      const l = readLog(latest.current.today);
      localStorage.setItem(KEY, JSON.stringify({ ...l, n: l.n + 1, last: Date.now(), ...(v.mark ? { w: v.mark } : {}) }));
    } catch {
      /* private mode */
    }
    return true;
  };
  useEffect(() => () => clearTimeout(hide.current), []);
  useEffect(() => setVisit(null), [tab]);

  // her first week, and the things that she still hasn't found: this comes before small talk
  useEffect(() => {
    if (!data || !her || away || fokus.peek === 'off' || !WHERE.includes(tab)) return;
    const id = setTimeout(() => {
      const c = latest.current;
      if (shown.current || document.hidden || !c.data) return;
      const m = c.moment(), low = m.moods.some((k) => LOW.includes(k)), found = foundIn(vault, c.state);
      const sits = eveningNow(vault, true, c.state);
      if (sits.evening && !sits.dozing) {
        const mark = `sat${sits.evening}`;
        if (c.state.sat?.on === sits.evening || readLog(c.today).w === mark) return;
        const x = c.say([['evening.peek', 1]]);
        if (x) come({ text: x.text, face: 'peek', side: 'r', come: true, mark }, 16_000);
        return;
      }
      const next = introFor(c.state, c.today, low, found, sits.stays);
      if (next) {
        if (next === 'home' || readLog(c.today).w === c.today) return;
        const x = c.say([[next === 'garden' ? 'week.peek.garden' : 'week.peek', 1]]);
        if (x) come({ text: x.text, face: 'peek', side: 'r', come: true, mark: c.today }, 16_000);
        return;
      }
      if (low) return;
      const h = hintsFor(c.state, found, c.today, Date.now(), (f_) => mayFind(vault, c.today, f_)).say;
      if (!h) return;
      if (!come({ text: fill(wordsFor(c.data.lines, `hint.${h}`), c.names.her, c.names.him), face: 'think', side: 'r', find: h }, 16_000)) return;
      void c.update((x) => ({ ...x, hints: { ...x.hints, [h]: { ...x.hints?.[h], n: (x.hints?.[h]?.n ?? 0) + 1, last: c.today } } }));
    }, 5000);
    return () => clearTimeout(id);
  }, [data, her, away, fokus.peek, tab, today, vault]);

  // on his own
  useEffect(() => {
    if (!data || away || fokus.peek === 'off' || !WHERE.includes(tab)) return;
    const p = PACE[fokus.peek];
    const l = readLog(today);
    if (l.n >= p.day || Date.now() - l.last < p.gap) return;
    const id = setTimeout(() => {
      if (shown.current || document.hidden) return;
      const m = latest.current.moment();
      const x = latest.current.say(subjects(m));
      if (!x) return;
      const low = m.moods.some((k) => LOW.includes(k));
      come({ text: x.text, face: x.key.startsWith('mood.') && low ? 'sad' : x.key === 'any' ? 'peek' : x.key.startsWith('interest') ? 'brag' : 'think', side: Math.random() < 0.5 ? 'l' : 'r', story: low && !!latest.current.offer });
    }, 7000 + Math.random() * 9000);
    return () => clearTimeout(id);
  }, [data, away, fokus.peek, tab, today]);

  // when something happened
  useEffect(() => {
    if (!data || !her || away) return;
    const on = (e: Event) => {
      const c = latest.current;
      if (c.fokus.peek === 'off') return;
      const what = (e as CustomEvent<Cue>).detail;
      const wait = what === 'pill' ? 2600 : 1500;
      setTimeout(() => {
        const cur = latest.current;
        if (what === 'log') {
          const now = cur.moment();
          const keys = subjects(now).filter(([k]) => k.startsWith('mood.') || k.startsWith('sym.'));
          const x = keys.length ? cur.say(keys) : null;
          if (!x) return;
          const low = now.moods.some((k) => LOW.includes(k));
          const sweet = now.symptoms.includes('istah') || now.moods.some((k) => ['sinirli', 'hangry', 'aglamakli', 'overit'].includes(k));
          come({ text: x.text, face: low ? 'hug' : now.moods.includes('hot') ? 'stare' : 'peek', side: 'r', story: low && !!cur.offer, sweet }, 16_000);
          return;
        }
        const key = what === 'pill' ? 'pill.taken' : what;
        const x = cur.say([[key, 1]]);
        if (x) come({ text: x.text, face: what === 'pill' ? 'wave' : 'laugh', side: 'r', story: what === 'pill' && !!cur.offer }, 13_000);
      }, wait);
    };
    window.addEventListener('fokus:cue', on);
    return () => window.removeEventListener('fokus:cue', on);
  }, [data, her, away]);

  if (!visit) return null;
  return (
    <aside className={`fk-peek fk-peek-${visit.side}`} aria-label={s.fokus.title}>
      <button type="button" className="fk-peek-fox" aria-label={s.fokus.visit} onClick={() => go('fokus')}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/fokus/faces/${visit.face}.webp`} alt="" width={132} height={132} />
      </button>
      <div className="fk-peek-say">
        <button type="button" className="fk-peek-x" aria-label={s.common.close} onClick={() => setVisit(null)}>
          <Icon d={NAV_ICONS.close} size={16} />
        </button>
        <p lang="en" dir="ltr" role="status">{visit.text}</p>
        {visit.come && <div className="wrap"><button type="button" className="fk-peek-b" lang="en" onClick={() => go('fokus')}>{visit.mark?.startsWith('sat') ? 'I’m coming' : 'What is it?'}</button></div>}
        {visit.find && <div className="wrap"><button type="button" className="fk-peek-b" lang="en" onClick={() => f.visit(visit.find!)}>Show me</button></div>}
        {(visit.story || visit.sweet) && (
          <div className="wrap">
            {visit.story && <button type="button" className="fk-peek-b" onClick={() => go('fokus')}>{s.fokus.offerPill}</button>}
            {visit.sweet && (
              <button
                type="button"
                className="fk-peek-b"
                onClick={async () => {
                  setVisit(null);
                  const id = await vault.put('signal', { code: 'cik', label: s.defaultButtons.cik, at: new Date().toISOString(), from: 'tracker' });
                  if (!vault.online) return toast(s.us.localOnly);
                  await vault.notifyPartner(id, 'signal').catch(() => undefined);
                  toast(s.fokus.askSent);
                }}
              >
                {fmt(s.fokus.askHim, names)}
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
