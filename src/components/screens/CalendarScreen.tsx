'use client';
import { useMemo, useState } from 'react';
import { dateLong, monthTitle, weekdaysShort } from '@/i18n';
import { markDays, sortPeriods } from '@/lib/cycle';
import { NAV_ICONS } from '@/lib/content';
import { addDays, diffDays, monthGrid, toUTC, type ISODate } from '@/lib/dates';
import { MonthJump } from '../MonthJump';
import { useApp } from '../AppContext';
import { TopBar } from '../Chrome';
import { Icon } from '../Icon';
import { Legend } from '../Ring';
import { dayRecords, packDay, withdrawalDays } from '@/lib/pill';

export function CalendarScreen() {
  const { s, theme, pred, periods, periodItems, logs, today, settings, meta, vault, go, toast, prefs } = useApp();
  const pill = prefs.pill?.enabled ? prefs.pill : undefined;
  const doses = dayRecords(vault.list('doseEvent').map((d) => ({ ...d.data, id: d.id })));
  const isTracker = meta.role === 'tracker';
  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [sel, setSel] = useState<ISODate | null>(null);
  const cells = monthGrid(ym.y, ym.m);
  const days = cells.filter((c): c is ISODate => !!c);
  const marks = useMemo(() => {
    if (!pill) return markDays(days, periods, logs, pred, today, settings, 12);
    const m = markDays(days, periods, logs, { ...pred, nextStart: undefined, hasData: false }, today, settings);
    for (const d of withdrawalDays(pill, days[0], days.length)) if (!m.get(d)?.period) m.set(d, { ...(m.get(d) ?? {}), period: 'predicted' });
    return m;
  }, [days.join(), periods, logs, pred, today, settings, pill]); // eslint-disable-line react-hooks/exhaustive-deps
  const wd = weekdaysShort(s);

  const shift = (n: number) => {
    setSel(null);
    setYm(({ y, m }) => {
      const d = new Date(Date.UTC(y, m + n, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
    });
  };

  const selLog = sel ? logs.find((l) => l.date === sel) : undefined;
  const covering = sel
    ? periodItems.find((p) => {
        const end = p.data.end ?? addDays(p.data.start, pred.periodLength - 1);
        return toUTC(sel) >= toUTC(p.data.start) && toUTC(sel) <= toUTC(end);
      })
    : undefined;
  const isFuture = sel ? toUTC(sel) > toUTC(today) : false;

  const markStart = async () => {
    if (!sel) return;
    // If a period starts within 10 days after, move it; else create a new one.
    const near = sortPeriods(periods).find((p) => diffDays(sel, p.start) > 0 && diffDays(sel, p.start) <= 10);
    if (near) await vault.remove('period', await vault.idFor('period', near.start));
    await vault.put('period', { start: sel, end: near?.end }, { naturalKey: sel });
    toast(s.common.saved);
  };
  const markEnd = async () => {
    if (!sel) return;
    const before = sortPeriods(periods)
      .filter((p) => toUTC(p.start) <= toUTC(sel) && diffDays(p.start, sel) <= 14)
      .pop();
    if (!before) return;
    await vault.put('period', { start: before.start, end: sel }, { naturalKey: before.start });
    toast(s.common.saved);
  };
  const removePeriod = async () => {
    if (!covering) return;
    await vault.remove('period', covering.id);
    toast(s.common.saved);
  };

  return (
    <main className="screen">
      <TopBar title={s.calendar.title} />
      <div className="row between">
        <button type="button" className="icon-btn" onClick={() => shift(-1)} aria-label={s.calendar.prev}>
          <Icon d={s.meta.dir === 'rtl' ? NAV_ICONS.next : NAV_ICONS.back} width={theme.iconW} />
        </button>
        <MonthJump y={ym.y} m={ym.m} onPick={(y, m) => { setSel(null); setYm({ y, m }); }} />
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
          const m = marks.get(d);
          const cls = [
            'cell',
            m?.period === 'actual' ? 'period-actual' : m?.period === 'predicted' ? 'period-predicted' : m?.fertile ? 'fertile' : m?.pms ? 'pms' : '',
            d === today ? 'today' : '',
            d === sel ? 'selected' : '',
          ].join(' ');
          const desc = [
            dateLong(s, d),
            m?.period ? `${s.legend.period}${m.period === 'predicted' ? ` (${s.calendar.predicted})` : ''}` : '',
            m?.fertile ? s.legend.fertile : '',
            m?.ovulation ? s.legend.ovulation : '',
            m?.pms ? s.legend.pms : '',
            m?.logged ? s.calendar.logged : '',
            pill && doses.get(d) ? `${s.pill.title}: ${doses.get(d)!.status === 'missed' ? s.pill.logMissed : doses.get(d)!.status === 'late' ? s.pill.logLate : s.pill.logTaken}` : '',
          ]
            .filter(Boolean)
            .join(', ');
          return (
            <button key={d} type="button" className={cls} onClick={() => setSel(d === sel ? null : d)} aria-label={desc} aria-pressed={d === sel}>
              <span>{Number(d.slice(8))}</span>
              <span className="marks" aria-hidden="true">
                {m?.ovulation && <span className="mini-dot" style={{ background: theme.ovul }} />}
                {m?.logged && <span className="mini-dot" style={{ background: m.period === 'actual' ? theme.onAccent : theme.text }} />}
                {pill && doses.get(d) && <span className="mini-dot" style={{ background: doses.get(d)!.status === 'missed' ? 'transparent' : theme.pms, border: `1.5px solid ${theme.pms}` }} />}
              </span>
            </button>
          );
        })}
      </div>
      {pill ? (
        <p className="sub">
          {s.pill.withdrawal}: <span className="dot" style={{ border: `2px dashed ${theme.period}`, width: 12, height: 12 }} /> · {s.pill.title}: <span className="dot" style={{ background: theme.pms }} />
        </p>
      ) : (
        <Legend theme={theme} s={s.legend} />
      )}

      {sel && (
        <section className="card" aria-label={dateLong(s, sel)}>
          <span className="card-title">{dateLong(s, sel)}</span>
          {pill && <span className="small" style={{ color: 'inherit' }}>{packDay(pill, sel).kind === 'active' ? s.pill.title : s.pill.withdrawal}</span>}
          {selLog ? (
            <span className="card-body">
              {[
                selLog.flow ? s.log.flows[selLog.flow] : '',
                ...(selLog.symptoms ?? []).map((k) => (s.log.symptoms as Record<string, string>)[k] ?? k),
                ...(selLog.moods ?? []).filter((k) => k !== 'hot' || meta.role === 'tracker' || prefs.fokus?.shareHot).map((k) => (s.log.moods as Record<string, string>)[k] ?? k),
              ]
                .filter(Boolean)
                .join(' · ') || s.calendar.logged}
              {selLog.note ? ` — ${selLog.note}` : ''}
            </span>
          ) : (
            <span className="card-body">{s.calendar.nothing}</span>
          )}
          {isTracker && (
            <div className="stack" style={{ marginTop: 8 }}>
              {isFuture ? (
                <span className="small" style={{ color: 'inherit' }}>{s.calendar.futureNote}</span>
              ) : (
                <>
                  <button type="button" className="btn btn-small" onClick={() => go('log', { date: sel })}>
                    {s.calendar.logDay}
                  </button>
                  {!covering && (
                    <button type="button" className="btn btn-ghost btn-small" onClick={markStart}>
                      {s.calendar.markStart}
                    </button>
                  )}
                  {!covering && (
                    <button type="button" className="btn btn-ghost btn-small" onClick={markEnd}>
                      {s.calendar.markEnd}
                    </button>
                  )}
                  {covering && (
                    <button type="button" className="btn btn-ghost btn-small" onClick={removePeriod}>
                      {s.calendar.removePeriod}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
