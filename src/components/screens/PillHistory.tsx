'use client';
import { useMemo, useState } from 'react';
import { dateLong, dateShort, fmt, monthTitle, weekdaysShort } from '@/i18n';
import { NAV_ICONS } from '@/lib/content';
import { addDays, isValidDate, monthGrid, toUTC, type ISODate } from '@/lib/dates';
import { allStarts, atLocal, dayRecords, packDay, packStartOf, pillRows, SCHEDULES, trailFor, unloggedDueDays, type PillConfig, type PillType } from '@/lib/pill';
import type { DoseEvent } from '@/lib/types';
import { MonthJump } from '../MonthJump';
import { useApp } from '../AppContext';
import { TopBar } from '../Chrome';
import { Icon } from '../Icon';
import { dayLabel, logDose, useDoseEvents } from '../Pill';
import { MonthLine } from '../PillPlus';
import { enteredLater } from '@/lib/pillPlus';

function hhmm(iso?: string) {
  if (!iso) return '–';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function statusWord(s: ReturnType<typeof useApp>['s'], st: string) {
  const L = s.pillLog;
  return st === 'taken' ? L.taken : st === 'late' ? L.late : st === 'missed' ? L.missed : st === 'cleared' ? L.cleared : st === 'pill-free' ? L.pillFree : L.notLogged;
}

export function DaySheet({ cfg, date, events, onClose }: { cfg: PillConfig; date: ISODate; events: (DoseEvent & { id: string })[]; onClose: () => void }) {
  const { s, vault, today, toast } = useApp();
  const [time, setTime] = useState(cfg.time);
  const rec = dayRecords(events).get(date);
  const trail = trailFor(events, date);
  const pd = packDay(cfg, date);
  const future = toUTC(date) > toUTC(today);
  const mark = async (status: DoseEvent['status']) => {
    const takenAt = status === 'taken' || status === 'late' ? (date === today && status === 'taken' && time === cfg.time ? new Date().toISOString() : atLocal(date, time)) : undefined;
    await logDose(vault, { date, status, takenAt, source: 'edit' });
    toast(s.pill.logged);
    onClose();
  };
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={dateLong(s, date)} onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2>{dateLong(s, date)}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={s.common.close}>
            <Icon d={NAV_ICONS.close} />
          </button>
        </div>
        <span className="sub">{dayLabel(s, cfg, pd)}</span>
        <span style={{ fontWeight: 700 }}>
          {fmt(s.pillLog.current, { status: rec ? `${statusWord(s, rec.status)}${rec.status !== 'missed' ? ` ${hhmm(rec.at)}` : ''}` : statusWord(s, pd.pillDue ? 'not logged' : 'pill-free') })}
        </span>
        {rec && rec.status !== 'missed' && enteredLater(rec) && <span className="pill-later">{s.pillPlus.laterLong}</span>}
        {future ? (
          <p className="sub">{s.pillLog.future}</p>
        ) : (
          <>
            <label className="field">
              <span className="small">{s.pillLog.time}</span>
              <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value || cfg.time)} />
            </label>
            <div className="wrap">
              <button type="button" className="btn btn-small" onClick={() => mark('taken')}>
                {s.pillLog.markTaken}
              </button>
              <button type="button" className="btn btn-small btn-ghost" onClick={() => mark('late')}>
                {s.pillLog.markLate}
              </button>
              <button type="button" className="btn btn-small btn-ghost" onClick={() => mark('missed')}>
                {s.pillLog.markMissed}
              </button>
              {rec && (
                <button type="button" className="btn btn-small btn-ghost" onClick={() => mark('cleared')}>
                  {s.pillLog.clear}
                </button>
              )}
            </div>
          </>
        )}
        {trail.length > 0 && (
          <section className="stack" aria-label={s.pillLog.trail}>
            <span className="label">{s.pillLog.trail}</span>
            {trail.map((e, i) => (
              <span key={i} className="small" style={{ color: 'var(--text)' }}>
                {fmt(s.pillLog.trailLine, {
                  status: statusWord(s, e.status),
                  taken: hhmm(e.takenAt),
                  logged: `${dateShort(s, e.loggedAt.slice(0, 10))} ${hhmm(e.loggedAt)}`,
                  source: s.pillLog.sources[e.source],
                })}
              </span>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}

function Backfill({ cfg }: { cfg: PillConfig }) {
  const { s, savePrefs, prefs, vault, today, toast } = useApp();
  const events = useDoseEvents();
  const [start, setStart] = useState(addDays(allStarts(cfg)[0].start, -28));
  const [type, setType] = useState<PillType>(cfg.type);
  const [fillDate, setFillDate] = useState(addDays(packStartOf(cfg, today), -1));
  const [time, setTime] = useState(cfg.time);
  const [ask, setAsk] = useState<ISODate[] | null>(null);
  return (
    <section className="card" aria-label={s.pillLog.backfillTitle}>
      <span className="card-title">{s.pillLog.backfillTitle}</span>
      <span className="card-body">{s.pillLog.backfillSub}</span>
      <form
        className="stack"
        style={{ marginTop: 8 }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!isValidDate(start) || toUTC(start) >= toUTC(today)) return;
          const packs = [...(cfg.packs ?? []).filter((p) => p.start !== start), { start, type }];
          await savePrefs({ pill: { ...(prefs.pill ?? cfg), packs } });
          toast(s.common.saved);
        }}
      >
        <div className="row">
          <label className="field" style={{ flex: 1 }}>
            <span className="small">{s.pillLog.packFirst}</span>
            <input className="input" type="date" max={addDays(today, -1)} value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className="field" style={{ flex: 1 }}>
            <span className="small">{s.pillLog.packType}</span>
            <select className="input" value={type} onChange={(e) => setType(e.target.value as PillType)}>
              {(Object.keys(SCHEDULES) as PillType[]).map((t) => (
                <option key={t} value={t}>
                  {s.pill.types[t]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className="btn btn-small btn-ghost">
          {s.pillLog.addPack}
        </button>
      </form>
      <hr className="sep" />
      <span className="card-title">{s.pillLog.fillPack}</span>
      <span className="small" style={{ color: 'inherit' }}>{s.pillLog.fillPackSub}</span>
      <div className="row">
        <label className="field" style={{ flex: 1 }}>
          <span className="small">{s.pillLog.fillDate}</span>
          <input className="input" type="date" max={addDays(today, -1)} value={fillDate} onChange={(e) => (setFillDate(e.target.value), setAsk(null))} />
        </label>
        <label className="field" style={{ flex: 1 }}>
          <span className="small">{s.pillLog.time}</span>
          <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value || cfg.time)} />
        </label>
      </div>
      {ask ? (
        <div className="stack" role="alertdialog" aria-label={s.pillLog.fillPack}>
          <span className="card-body" style={{ fontWeight: 700 }}>{fmt(s.pillLog.fillConfirm, { n: ask.length, time })}</span>
          <div className="row">
            <button
              type="button"
              className="btn btn-small"
              onClick={async () => {
                for (const d of ask) await logDose(vault, { date: d, status: 'taken', takenAt: atLocal(d, time), source: 'backfill' });
                toast(fmt(s.pillLog.fillDone, { n: ask.length }));
                setAsk(null);
              }}
            >
              {s.common.done}
            </button>
            <button type="button" className="btn btn-small btn-ghost" onClick={() => setAsk(null)}>
              {s.common.cancel}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-small btn-ghost"
          onClick={() => isValidDate(fillDate) && setAsk(unloggedDueDays(cfg, events, packStartOf(cfg, fillDate), today))}
        >
          {s.pillLog.fillPack}
        </button>
      )}
    </section>
  );
}

export function PillHistory() {
  const { s, theme, prefs, today, go } = useApp();
  const cfg = prefs.pill?.enabled ? prefs.pill : undefined;
  const events = useDoseEvents();
  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [mode, setMode] = useState<'all' | 'problems'>('all');
  const [sel, setSel] = useState<ISODate | null>(null);
  const recs = useMemo(() => dayRecords(events), [events]);
  const wd = weekdaysShort(s);
  if (!cfg) {
    return (
      <main className="screen">
        <TopBar title={s.pillLog.title} />
        <button type="button" className="btn" onClick={() => go('settings')}>
          {s.pill.setup}
        </button>
      </main>
    );
  }
  const cells = monthGrid(ym.y, ym.m);
  const shift = (n: number) =>
    setYm(({ y, m }) => {
      const d = new Date(Date.UTC(y, m + n, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });
  const first = allStarts(cfg)[0].start;
  const problems = pillRows(cfg, events, addDays(today, -183), addDays(today, -1)).filter((r) => r.status === 'missed' || r.status === 'late' || r.status === 'not logged').reverse();

  return (
    <main className="screen">
      <TopBar title={s.pillLog.title} />
      <div className="wrap" role="group" aria-label={s.pillLog.title}>
        <button type="button" className="chip" aria-pressed={mode === 'all'} onClick={() => setMode('all')}>
          {s.pillLog.all}
        </button>
        <button type="button" className="chip" aria-pressed={mode === 'problems'} onClick={() => setMode('problems')}>
          {s.pillLog.problems}
        </button>
        <button type="button" className="chip" onClick={() => go('report')}>
          {s.pillLog.report}
        </button>
      </div>

      {mode === 'all' ? (
        <>
          <div className="row between">
            <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label={s.calendar.prev}>
              <Icon d={s.meta.dir === 'rtl' ? NAV_ICONS.next : NAV_ICONS.back} width={theme.iconW} />
            </button>
            <MonthJump y={ym.y} m={ym.m} onPick={(y, m) => setYm({ y, m })} min={first.slice(0, 7)} />
            <button type="button" className="icon-btn" onClick={() => shift(1)} aria-label={s.calendar.next}>
              <Icon d={s.meta.dir === 'rtl' ? NAV_ICONS.back : NAV_ICONS.next} width={theme.iconW} />
            </button>
          </div>
          <div className="month" role="grid" aria-label={monthTitle(s, ym.y, ym.m)}>
            {wd.map((w) => (
              <span key={w} className="wd" role="columnheader">
                {w}
              </span>
            ))}
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} className="cell empty" aria-hidden="true" />;
              const before = toUTC(d) < toUTC(first);
              const pd = packDay(cfg, d);
              const r = recs.get(d);
              const future = toUTC(d) > toUTC(today);
              const status = before ? '' : r ? r.status : pd.pillDue ? (future ? '' : 'not logged') : 'pill-free';
              const later = !!r && r.status !== 'missed' && enteredLater(r);
              const line = r && r.status !== 'missed' ? `${hhmm(r.at)}${later ? '*' : ''}` : status ? statusWord(s, status) : '';
              const bg =
                status === 'taken' ? theme.pms : status === 'late' ? theme.ovul : status === 'missed' ? theme.period : 'transparent';
              const fg = status === 'taken' || status === 'late' || status === 'missed' ? theme.onAccent : theme.text;
              return (
                <button
                  key={d}
                  type="button"
                  className={`cell${d === today ? ' today' : ''}`}
                  style={{
                    background: bg,
                    color: fg,
                    borderStyle: pd.kind === 'break' && !before ? 'dashed' : 'solid',
                    borderColor: pd.kind === 'break' && !before ? theme.line : 'transparent',
                    boxShadow: pd.day === 1 && !before ? `inset 3px 0 0 ${theme.text}` : undefined,
                    opacity: before ? 0.35 : 1,
                    gap: 1,
                  }}
                  aria-label={`${dateLong(s, d)}${before ? '' : `, ${dayLabel(s, cfg, pd)}${status ? `, ${statusWord(s, status)}` : ''}${r && r.status !== 'missed' ? ` ${hhmm(r.at)}` : ''}${later ? `, ${s.pillPlus.later}` : ''}${pd.day === 1 ? `, ${s.pillLog.packStart}` : ''}`}`}
                  onClick={() => !before && setSel(d)}
                >
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{Number(d.slice(8))}</span>
                  <span style={{ fontSize: 9, lineHeight: 1.1 }}>{line}</span>
                </button>
              );
            })}
          </div>
          <p className="small">
            <span className="dot" style={{ background: theme.pms }} /> {s.pillLog.taken} · <span className="dot" style={{ background: theme.ovul }} /> {s.pillLog.late} ·{' '}
            <span className="dot" style={{ background: theme.period }} /> {s.pillLog.missed} · ▏{s.pillLog.packStart} · * {s.pillPlus.later}
          </p>
          <MonthLine cfg={cfg} month={`${ym.y}-${String(ym.m + 1).padStart(2, '0')}`} />
        </>
      ) : (
        <section className="stack" aria-label={s.pillLog.problems}>
          {problems.length === 0 && <p className="sub">{s.pillLog.noProblems}</p>}
          {problems.map((r) => (
            <button key={r.date} type="button" className="list-item" style={{ textAlign: 'start', color: 'var(--text)' }} onClick={() => setSel(r.date)}>
              <span className="grow">
                <span className="card-body" style={{ display: 'block', fontWeight: 700 }}>
                  {dateLong(s, r.date)}
                </span>
                <span className="small">
                  {statusWord(s, r.status)}
                  {r.takenAt ? ` ${hhmm(r.takenAt)}` : ''} · {dayLabel(s, cfg, packDay(cfg, r.date))}
                </span>
              </span>
            </button>
          ))}
        </section>
      )}

      <Backfill cfg={cfg} />
      {sel && <DaySheet cfg={cfg} date={sel} events={events} onClose={() => setSel(null)} />}
    </main>
  );
}
