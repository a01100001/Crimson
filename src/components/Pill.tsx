'use client';
import { useEffect, useRef, useState } from 'react';
import { dateShort, fmt, weekdaysShort } from '@/i18n';
import { NAV_ICONS } from '@/lib/content';
import { addDays, todayLocal, weekdayMon0, type ISODate } from '@/lib/dates';
import { blisterLayout, bleedingOnActiveDays, dayRecords, dosesFrom, packDay, packDays, pillStatus, SCHEDULES, type PillConfig } from '@/lib/pill';
import { enteredLater, glance } from '@/lib/pillPlus';
import { oweCheck, settleCheck } from '@/lib/pillSync';
import { burst, haptic } from '@/lib/fx';
import { play } from '@/lib/sound';
import type { Dose, DoseEvent } from '@/lib/types';
import { useApp } from './AppContext';
import { Icon } from './Icon';
import { cue } from './fokus/useFokus';
import { duration, MonthLine, TookAsk } from './PillPlus';

function hhmm(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function dayLabel(s: ReturnType<typeof useApp>['s'], cfg: PillConfig, pd: ReturnType<typeof packDay>): string {
  const active = SCHEDULES[cfg.type].active;
  if (pd.kind === 'active') return fmt(s.pill.dayActive, { n: pd.day, total: active });
  const n = pd.day - active;
  const total = pd.length - active;
  return fmt(pd.kind === 'placebo' ? s.pill.dayPlacebo : s.pill.dayBreak, { n, total });
}

export function useDoseEvents(): (DoseEvent & { id: string })[] {
  const { vault } = useApp();
  return vault.list('doseEvent').map((d) => ({ ...d.data, id: d.id }));
}

export function useDoses(): Dose[] {
  return dosesFrom(useDoseEvents());
}

/**
 * Appends one event to the pill log (never overwrites). Works offline: the
 * vault queues it and syncs later. Today's server "checked in" mark follows.
 */
export async function logDose(vault: ReturnType<typeof useApp>['vault'], ev: Omit<DoseEvent, 'loggedAt'> & { loggedAt?: string }) {
  const event: DoseEvent = { ...ev, loggedAt: ev.loggedAt ?? new Date().toISOString() };
  await vault.put('doseEvent', event);
  if (vault.online && event.date === todayLocal()) {
    const on = event.status === 'taken' || event.status === 'late';
    oweCheck(event.date, on); // kept until the server has it
    await settleCheck().catch(() => undefined);
  }
}

/** Pack ring: active days in one colour, placebo/pill-free days in the period colour, today marked. */
export function PillRing({ cfg, today }: { cfg: PillConfig; today: ISODate }) {
  const { theme, s } = useApp();
  const doses = new Map(useDoses().map((d) => [d.date, d]));
  const days = packDays(cfg, today);
  const pd = packDay(cfg, today);
  const R = 96;
  const C = 2 * Math.PI * R;
  const per = C / days.length;
  const pos = (i: number) => {
    const a = ((i + 0.5) / days.length) * 2 * Math.PI - Math.PI / 2;
    return { x: 120 + R * Math.cos(a), y: 120 + R * Math.sin(a) };
  };
  const big = dayLabel(s, cfg, pd);
  return (
    <div className="ring-wrap">
      <svg width="240" height="240" viewBox="0 0 240 240" role="img" aria-label={fmt(s.pill.ringLabel, { day: pd.day, len: pd.length })} style={{ position: 'absolute', inset: 0 }}>
        {days.map((d, i) => {
          const p = pos(i);
          const dose = doses.get(d.date);
          const isToday = d.date === today;
          const color = d.kind === 'active' ? theme.pms : theme.period;
          const taken = dose && dose.status !== 'missed';
          return (
            <g key={d.date}>
              <circle
                cx={p.x}
                cy={p.y}
                r={isToday ? 9 : 6.5}
                fill={taken ? color : d.kind === 'break' ? 'none' : theme.screen}
                stroke={dose?.status === 'missed' ? theme.text : color}
                strokeWidth={isToday ? 3 : 2}
                strokeDasharray={d.kind === 'break' ? '2 2' : undefined}
              />
            </g>
          );
        })}
        <circle cx="120" cy="120" r={R - 22} fill="none" stroke={theme.track} strokeWidth="1" strokeDasharray={`${per / 4} ${per}`} />
      </svg>
      <div className="ring-center">
        <span className="ring-big" style={{ fontSize: 28 }}>
          {big.split(' ').slice(0, -2).join(' ')}
        </span>
        <span className="ring-sub">{big.split(' ').slice(-2).join(' ')}</span>
      </div>
    </div>
  );
}

function MissedSheet({ cfg, onClose }: { cfg: PillConfig; onClose: () => void }) {
  // No jokes, no bursts, no bouncing. The mood (black and white, slow fade,
  // drifting fog, one low swell of sound) lives only in the background; the
  // sheet itself is still, plain and high-contrast (.calm stops all motion in it).
  const { s, vault, today, toast } = useApp();
  useEffect(() => play('noir'), []);
  const [date, setDate] = useState<ISODate>(today);
  const pd = packDay(cfg, date);
  const save = async (status: Dose['status']) => {
    await logDose(vault, { date, status, takenAt: status === 'missed' ? undefined : new Date().toISOString(), source: date === today ? 'tap' : 'edit' });
    toast(s.pill.logged);
    onClose();
  };
  return (
    <div className="backdrop noir" onClick={onClose}>
      <span className="noir-fog" aria-hidden="true" />
      <span className="noir-fog noir-fog2" aria-hidden="true" />
      <div className="sheet calm noir-sheet" role="dialog" aria-modal="true" aria-label={s.pill.missedTitle} onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2>{s.pill.missedTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={s.common.close}>
            <Icon d={NAV_ICONS.close} />
          </button>
        </div>
        {/* Deliberately plain: no jokes, no advice of our own. */}
        <p style={{ margin: 0, lineHeight: 1.5 }}>{s.pill.missedBody}</p>
        <section className="card" aria-label={s.pill.leafletTitle}>
          <span className="card-title">{s.pill.leafletTitle}</span>
          <span className="card-body" style={{ whiteSpace: 'pre-wrap' }}>{cfg.leaflet?.trim() || s.pill.leafletNone}</span>
        </section>
        <label className="field">
          <span className="small">{s.pill.forDate}</span>
          <input className="input" type="date" max={today} min={addDays(today, -30)} value={date} onChange={(e) => setDate(e.target.value || today)} />
        </label>
        <span className="small">{dayLabel(s, cfg, pd)}</span>
        <div className="stack">
          <button type="button" className="btn btn-ghost" onClick={() => save('missed')}>
            {s.pill.logMissed}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => save('late')}>
            {s.pill.logLate}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => save('taken')}>
            {s.pill.logTaken}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The heart of the home screen in pill mode. */
export function PillCard({ cfg, tapSignal, onWhatNow, onOpenDay }: { cfg: PillConfig; tapSignal?: number; onWhatNow?: () => void; onOpenDay?: (d: ISODate) => void }) {
  const { s, vault, today, logs, toast, go } = useApp();
  const events = useDoseEvents();
  const doses = dosesFrom(events);
  const st = pillStatus(cfg, doses, today);
  const g = glance(cfg, events, today);
  // From the notification's own button (phones that have one): one plain question, then the log.
  const [askTook, setAskTook] = useState(false);
  useEffect(() => {
    const on = () => {
      setAskTook(true);
      try {
        sessionStorage.removeItem('crimson.pillTook');
      } catch {
        /* private window */
      }
    };
    let flag = 0;
    try {
      flag = Number(sessionStorage.getItem('crimson.pillTook') ?? 0);
    } catch {
      /* private window */
    }
    if (Date.now() - flag < 10 * 60_000) on();
    if (/[?&]pill=took\b/.test(location.search)) {
      on();
      history.replaceState(history.state, '', '/');
    }
    window.addEventListener('crimson-pill-took', on);
    return () => window.removeEventListener('crimson-pill-took', on);
  }, []);
  const [missed, setMissed] = useState(false);
  const [confirmAgain, setConfirmAgain] = useState(false);
  const taken = st.takenToday && st.takenToday.status !== 'missed';
  const bleeds = bleedingOnActiveDays(cfg, logs, today);

  // The blister's today slot triggers the same check-in (and the same guard).
  const lastSignal = useRef(tapSignal ?? 0);
  useEffect(() => {
    if (tapSignal && tapSignal !== lastSignal.current) {
      lastSignal.current = tapSignal;
      void tap();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tapSignal]);

  const tap = async () => {
    // Guard against a double dose: if today is already marked, ask first.
    if (taken && !confirmAgain) return setConfirmAgain(true);
    setConfirmAgain(false);
    const first = !taken;
    haptic(first ? 'pop' : 'tap');
    const at = new Date().toISOString();
    await logDose(vault, { date: today, status: 'taken', takenAt: at, source: 'tap', note: taken ? 'marked again' : undefined });
    // Celebrate the first check-in only; a second one is a warning case.
    if (first) {
      burst(document.querySelector('.slot-today .slot-pill') ?? document.querySelector('[data-fx="pill-btn"]'), 'confetti');
      cue('pill');
    }
    toast(fmt(s.pill.takenAt, { time: hhmm(at) }));
  };

  return (
    <section className="card" aria-label={s.pill.title} aria-live="polite">
      {st.today.pillDue ? (
        taken ? (
          <>
            <span className="head" style={{ fontSize: 26, lineHeight: 1.15 }} data-testid="pill-today">
              {fmt(g.kind === 'taken' && g.late ? s.pillPlus.lateAt : s.pillPlus.takenAt, { time: hhmm(st.takenToday!.at) })}
            </span>
            {g.kind === 'taken' && g.later && <span className="pill-later" title={s.pillPlus.laterLong}>{s.pillPlus.later}</span>}
            {confirmAgain ? (
              <div className="stack" role="alertdialog" aria-label={s.pill.againTitle}>
                <span className="card-body" style={{ fontWeight: 700 }}>{fmt(s.pill.againBody, { time: hhmm(st.takenToday!.at) })}</span>
                <div className="row">
                  <button type="button" className="btn btn-small" onClick={() => setConfirmAgain(false)}>
                    {s.pill.againNo}
                  </button>
                  <button type="button" className="btn btn-small btn-ghost" onClick={tap}>
                    {s.pill.againYes}
                  </button>
                </div>
              </div>
            ) : (
              <div className="row">
                <button type="button" className="btn btn-small btn-ghost" onClick={tap}>
                  {s.pill.took}
                </button>
                <button type="button" className="btn btn-small btn-ghost" onClick={() => logDose(vault, { date: today, status: 'cleared', source: 'edit' })}>
                  {s.pill.undo}
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <span className="head" style={{ fontSize: 26, lineHeight: 1.15 }} data-testid="pill-today">
              {st.takenToday?.status === 'missed' ? s.pillPlus.missedToday : s.pillPlus.notYet}
            </span>
            {g.kind === 'notYet' && (
              <span className="card-body" style={{ fontWeight: g.past ? 700 : 400 }}>
                {g.past ? fmt(s.pillPlus.notYetPast, { h: duration(s, g.past), time: cfg.time }) : fmt(s.pillPlus.notYetBefore, { time: cfg.time })}
              </span>
            )}
            {askTook && (
              <TookAsk
                onYes={() => {
                  setAskTook(false);
                  void tap();
                }}
                onOther={() => {
                  setAskTook(false);
                  onOpenDay?.(today);
                }}
                onNo={() => setAskTook(false)}
              />
            )}
            {!askTook && (
              <button type="button" className="btn btn-pill" data-fx="pill-btn" style={{ minHeight: 64, fontSize: 18 }} onClick={tap}>
                {s.pill.took}
              </button>
            )}
          </>
        )
      ) : (
        <>
          <span className="head" style={{ fontSize: 26 }} data-testid="pill-today">{s.pillPlus.breakDay}</span>
          {g.kind === 'break' && <span className="card-body">{fmt(s.pillPlus.breakSub, g)}</span>}
        </>
      )}
      {st.streak > 1 && <span className="card-body">{fmt(s.pill.streak, { n: st.streak })}</span>}
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button type="button" className="link-btn" style={{ color: 'inherit' }} onClick={() => go('pill')}>
          {s.pill.historyLink}
        </button>
        <button type="button" className="link-btn" style={{ color: 'inherit' }} onClick={() => setMissed(true)}>
          {s.pill.missedLink}
        </button>
      </div>
      {onWhatNow && (
        <button type="button" className="btn btn-small btn-ghost pill-whatnow" onClick={onWhatNow}>
          {s.pillPlus.whatNow}
        </button>
      )}
      <MonthLine cfg={cfg} />
      {st.last30.due > 0 && (
        <span className="small" style={{ color: 'inherit', opacity: 0.85 }}>
          {s.pill.history}: {fmt(s.pill.historyLine, st.last30)}
        </span>
      )}
      {bleeds.length > 0 && (
        <span className="small" style={{ color: 'inherit', opacity: 0.85 }}>
          {fmt(s.pill.bleedActive, { dates: bleeds.slice(-5).map((d) => dateShort(s, d)).join(', ') })}
        </span>
      )}
      {missed && <MissedSheet cfg={cfg} onClose={() => setMissed(false)} />}
    </section>
  );
}

/** What he sees: her check-in for today, nothing more. */
export function PartnerPillLine({ cfg }: { cfg: PillConfig }) {
  const { s, today } = useApp();
  const st = pillStatus(cfg, useDoses(), today);
  const text = !st.today.pillDue
    ? s.pill.partnerBreak
    : st.takenToday && st.takenToday.status !== 'missed'
      ? fmt(s.pill.partnerTaken, { time: hhmm(st.takenToday.at) })
      : s.pill.partnerNotYet;
  return (
    <div className="card">
      <span className="card-title">{s.pill.partnerToday}</span>
      <span className="card-body">{text}</span>
    </div>
  );
}

export function PillSetupCard() {
  const { s, go } = useApp();
  return (
    <section className="card" aria-label={s.pill.setupTitle}>
      <span className="card-title">{s.pill.setupTitle}</span>
      <span className="card-body">{s.pill.setupBody}</span>
      <button type="button" className="btn btn-small" style={{ marginTop: 6 }} onClick={() => go('settings')}>
        {s.pill.setup}
      </button>
    </section>
  );
}

/**
 * The pack as it looks in her hand: rows of seven, weekday labels if her pack
 * has them, popped slots for pills taken (with the time). Tapping today's
 * pill checks in; tapping a past one opens that day to correct it. Every tap
 * goes into the same append-only dose log.
 */
export function Blister({ cfg, onTakeToday, onOpenDay }: { cfg: PillConfig; onTakeToday: () => void; onOpenDay: (d: ISODate) => void }) {
  const { s, theme, today } = useApp();
  const events = useDoseEvents();
  const recs = new Map(dosesFrom(events).map((d) => [d.date, d]));
  const full = dayRecords(events);
  const slots = blisterLayout(cfg, today);
  const rows = Math.ceil(slots.length / 7);
  const wd = weekdaysShort(s);
  // Printed weekday labels follow the weekday of the pack's first pill.
  const firstWd = weekdayMon0(slots[0].date);
  const showWd = cfg.weekdays !== false;
  // Slots that became "taken" since the last render get a one-off pop.
  const prevTaken = useRef<Set<string> | null>(null);
  const takenNow = new Set([...recs.values()].filter((d) => d.status !== 'missed').map((d) => d.date));
  const justPopped = prevTaken.current ? [...takenNow].filter((d) => !prevTaken.current!.has(d)) : [];
  useEffect(() => {
    prevTaken.current = takenNow;
  });
  return (
    <section className="card blister" aria-label={s.pill.blister} style={{ background: theme.surface, color: theme.text, border: `1px solid ${theme.line}` }}>
      <span className="card-title">{s.pill.blister}</span>
      <span className="small" style={{ color: 'inherit', opacity: 0.85 }}>{s.pill.blisterSub}</span>
      <div className="blister-grid" role="grid" aria-label={s.pill.blister}>
        {Array.from({ length: rows }, (_, r) => {
          const rowSlots = slots.filter((x) => x.row === r);
          const breakRow = rowSlots.every((x) => x.kind === 'break');
          return (
            <div key={r} role="row" className="blister-row">
              {breakRow && <span className="blister-break small">{s.pill.breakRow}</span>}
              {rowSlots.map((x) => {
                const rec = recs.get(x.date);
                const isToday = x.date === today;
                const future = x.date > today;
                const taken = rec && rec.status !== 'missed';
                const missed = rec?.status === 'missed';
                const status = rec ? (rec.status === 'missed' ? s.pillLog.missed : `${rec.status === 'late' ? s.pillLog.late : s.pillLog.taken} ${hhmm(rec.at)}`) : x.kind === 'break' ? s.pillLog.pillFree : future ? '' : s.pillLog.notLogged;
                const color = x.kind === 'active' ? theme.pms : theme.period;
                const later = taken && enteredLater(full.get(x.date));
                const label = fmt(s.pill.slotLabel, { date: dateShort(s, x.date), n: x.day, status: status || '–' }) + (later ? `, ${s.pillPlus.later}` : '') + (isToday ? ` (${s.pill.slotToday})` : '');
                return (
                  <button
                    key={x.date}
                    type="button"
                    role="gridcell"
                    className={`slot${isToday ? ' slot-today' : ''}${x.kind === 'break' ? ' slot-break' : ''}${taken ? ' slot-taken' : ''}${later ? ' slot-later' : ''}${!rec && !future && x.kind !== 'break' && !isToday ? ' slot-empty' : ''}${justPopped.includes(x.date) ? ' slot-justpopped' : ''}`}
                    style={{ ['--i' as string]: x.row * 7 + x.col }}
                    aria-label={label}
                    aria-current={isToday ? 'date' : undefined}
                    disabled={future || x.kind === 'break'}
                    onClick={() => (isToday ? onTakeToday() : onOpenDay(x.date))}
                  >
                    {showWd && <span className="slot-wd">{wd[(firstWd + x.col) % 7]}</span>}
                    <span
                      className="slot-pill"
                      aria-hidden="true"
                      style={{
                        background: x.kind === 'break' ? 'transparent' : taken ? 'transparent' : color,
                        border: `2px ${x.kind === 'break' ? 'dashed' : 'solid'} ${color}`,
                        boxShadow: taken ? `inset 0 0 0 4px ${theme.surface}, inset 0 0 0 6px ${color}` : 'none',
                        opacity: missed ? 0.45 : 1,
                      }}
                    >
                      {missed ? '×' : ''}
                    </span>
                    <span className="slot-time">{taken ? `${hhmm(rec!.at)}${later ? '*' : ''}` : isToday && x.kind !== 'break' ? s.pill.slotToday : !rec && !future && x.kind !== 'break' ? '?' : ''}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
