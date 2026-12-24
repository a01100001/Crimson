'use client';
import { useEffect, useRef, useState } from 'react';
import { fmt } from '@/i18n';
import { subjects } from '@/fokus/brain';
import { haptic } from '@/lib/fx';
import { NAV_ICONS } from '@/lib/content';
import type { Tab } from '../AppContext';
import { Icon } from '../Icon';
import { useFokus, type Cue } from './useFokus';

// He sticks his head into the other screens: now and then on his own, and
// after something worth a remark. Never on the pill history or the report, and
// never while a sheet is open.
const WHERE: Tab[] = ['today', 'calendar', 'log', 'us'];
const KEY = 'dongu.peek';
const PACE = { calm: { gap: 150 * 60e3, day: 3 }, chatty: { gap: 40 * 60e3, day: 8 } };
const LOW = ['aglamakli', 'hassas', 'kaygi', 'lonely', 'overwhelmed'];

interface Log { day: string; n: number; last: number }
function readLog(day: string): Log {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? '') as Log;
    return l.day === day ? l : { day, n: 0, last: l.last ?? 0 };
  } catch {
    return { day, n: 0, last: 0 };
  }
}

interface Visit { text: string; face: string; side: 'l' | 'r'; story?: boolean; sweet?: boolean }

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

  const come = (v: Visit, stay = 11_000) => {
    if (document.querySelector('.backdrop') || !WHERE.includes(latest.current.tab)) return;
    setVisit(v);
    haptic('soft');
    clearTimeout(hide.current);
    hide.current = setTimeout(() => setVisit(null), stay);
    try {
      const l = readLog(latest.current.today);
      localStorage.setItem(KEY, JSON.stringify({ day: l.day, n: l.n + 1, last: Date.now() }));
    } catch {
      /* private mode */
    }
  };
  useEffect(() => () => clearTimeout(hide.current), []);
  useEffect(() => setVisit(null), [tab]);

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
      come({ text: x.text, face: x.key.startsWith('mood.') && low ? 'sad' : x.key === 'any' ? 'peek' : x.key.startsWith('interest') ? 'brag' : 'think', side: Math.random() < 0.5 ? 'l' : 'r', story: low && latest.current.untold.length > 0 });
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
          come({ text: x.text, face: low ? 'hug' : now.moods.includes('hot') ? 'stare' : 'peek', side: 'r', story: low && cur.untold.length > 0, sweet }, 16_000);
          return;
        }
        const key = what === 'pill' ? 'pill.taken' : what;
        const x = cur.say([[key, 1]]);
        if (x) come({ text: x.text, face: what === 'pill' ? 'wave' : 'laugh', side: 'r', story: what === 'pill' && cur.untold.length > 0 }, 13_000);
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
