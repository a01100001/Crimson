'use client';
import { useState } from 'react';
import { dateShort, fmt } from '@/i18n';
import { NAV_ICONS } from '@/lib/content';
import { addDays, todayLocal, type ISODate } from '@/lib/dates';
import { bleedingOnActiveDays, dosesFrom, packDay, packDays, pillStatus, SCHEDULES, type PillConfig } from '@/lib/pill';
import { markChecked } from '@/lib/pillSync';
import type { Dose, DoseEvent } from '@/lib/types';
import { useApp } from './AppContext';
import { Icon } from './Icon';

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
  if (vault.online && event.date === todayLocal()) await markChecked(event.date, event.status === 'taken' || event.status === 'late').catch(() => undefined);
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
  const { s, vault, today, toast } = useApp();
  const [date, setDate] = useState<ISODate>(today);
  const pd = packDay(cfg, date);
  const save = async (status: Dose['status']) => {
    await logDose(vault, { date, status, takenAt: status === 'missed' ? undefined : new Date().toISOString(), source: date === today ? 'tap' : 'edit' });
    toast(s.pill.logged);
    onClose();
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={s.pill.missedTitle} onClick={(e) => e.stopPropagation()}>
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
export function PillCard({ cfg }: { cfg: PillConfig }) {
  const { s, vault, today, logs, toast, go } = useApp();
  const doses = useDoses();
  const st = pillStatus(cfg, doses, today);
  const [missed, setMissed] = useState(false);
  const [confirmAgain, setConfirmAgain] = useState(false);
  const taken = st.takenToday && st.takenToday.status !== 'missed';
  const bleeds = bleedingOnActiveDays(cfg, logs, today);

  const tap = async () => {
    // Guard against a double dose: if today is already marked, ask first.
    if (taken && !confirmAgain) return setConfirmAgain(true);
    setConfirmAgain(false);
    navigator.vibrate?.(30);
    const at = new Date().toISOString();
    await logDose(vault, { date: today, status: 'taken', takenAt: at, source: 'tap', note: taken ? 'marked again' : undefined });
    toast(fmt(s.pill.takenAt, { time: hhmm(at) }));
  };

  return (
    <section className="card" aria-label={s.pill.title} aria-live="polite">
      <span className="small" style={{ color: 'inherit', fontWeight: 700, letterSpacing: 0.2 }}>{s.pill.todayQ}</span>
      {st.today.pillDue ? (
        taken ? (
          <>
            <span className="head" style={{ fontSize: 26, lineHeight: 1.15 }} data-testid="pill-today">
              {fmt(s.pill.yesTaken, { time: hhmm(st.takenToday!.at) })}
            </span>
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
              {st.takenToday?.status === 'missed' ? s.pill.noMissed : s.pill.notYet}
            </span>
            <button type="button" className="btn" style={{ minHeight: 64, fontSize: 18 }} onClick={tap}>
              {s.pill.took}
            </button>
          </>
        )
      ) : (
        <span className="head" style={{ fontSize: 22 }} data-testid="pill-today">{s.pill.breakToday}</span>
      )}
      {st.streak > 1 && <span className="card-body">{fmt(s.pill.streak, { n: st.streak })}</span>}
      {st.today.kind !== 'active' && <span className="card-body">{s.pill.withdrawal}</span>}
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button type="button" className="link-btn" style={{ color: 'inherit' }} onClick={() => go('pill')}>
          {s.pill.historyLink}
        </button>
        <button type="button" className="link-btn" style={{ color: 'inherit' }} onClick={() => setMissed(true)}>
          {s.pill.missedLink}
        </button>
      </div>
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
