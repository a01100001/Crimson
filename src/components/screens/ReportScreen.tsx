'use client';
import { useState } from 'react';
import { dateLong, dateShort, fmt } from '@/i18n';
import { addDays, todayLocal } from '@/lib/dates';
import { handOver } from '@/lib/keep';
import { allStarts, bleedingOnActiveDays, dayRecords, pillRows, toCsv } from '@/lib/pill';
import { enteredLater } from '@/lib/pillPlus';
import { useApp } from '../AppContext';
import { TopBar } from '../Chrome';
import { useDoseEvents } from '../Pill';

function hhmm(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Printable report for a doctor visit: pill log for 1/3/6 months or everything, plus bleeding and cycle summary. Print = save as PDF. */
export function ReportScreen() {
  const { s, prefs, today, logs, pred, toast } = useApp();
  const cfg = prefs.pill?.enabled ? prefs.pill : undefined;
  const events = useDoseEvents();
  const [months, setMonths] = useState(3);
  // 0 = everything, from the first pack or the first logged day, however many years back
  const first = [cfg ? allStarts(cfg)[0].start : undefined, ...logs.map((l) => l.date)].filter((d): d is string => !!d).reduce((a, b) => (b < a ? b : a), today);
  const from = months ? addDays(today, -Math.round(months * 30.44)) : first;
  const to = today;
  const L = s.pillLog;
  const rows = cfg ? pillRows(cfg, events, from, to) : [];
  const due = rows.filter((r) => r.kind !== 'break' && r.date !== today);
  const count = (st: string) => due.filter((r) => r.status === st).length;
  const problems = due.filter((r) => r.status === 'missed' || r.status === 'late' || r.status === 'not logged');
  const bleeds = cfg ? bleedingOnActiveDays(cfg, logs, today).filter((d) => d >= from) : [];
  const flowByDate = new Map(logs.map((l) => [l.date, l.flow]));
  const statusWord = (st: string) => (st === 'taken' ? L.taken : st === 'late' ? L.late : st === 'missed' ? L.missed : st === 'pill-free' ? L.pillFree : L.notLogged);
  const csv = toCsv(rows);
  const recs = dayRecords(events);
  const later = (d: string) => enteredLater(recs.get(d));
  const laterN = due.filter((r) => (r.status === 'taken' || r.status === 'late') && later(r.date)).length;

  return (
    <main className="screen report">
      <div className="no-print">
        <TopBar title={L.report} />
      </div>
      <div className="wrap no-print" role="group" aria-label={L.report}>
        {[1, 3, 6, 0].map((n) => (
          <button key={n} type="button" className="chip" aria-pressed={months === n} onClick={() => setMonths(n)}>
            {n === 0 ? L.allTime : n === 1 ? L.month1 : fmt(L.months, { n })}
          </button>
        ))}
      </div>
      <div className="row no-print" style={{ flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-small" onClick={() => window.print()}>
          {L.print}
        </button>
        <button
          type="button"
          className="btn btn-small btn-ghost"
          onClick={() => void handOver(`pill-log-${from}-${to}.csv`, csv, 'text/csv')}
        >
          {L.csv}
        </button>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => navigator.clipboard?.writeText(csv).then(() => toast(s.common.copied))}>
          {L.csvCopy}
        </button>
      </div>

      <h1>{L.reportTitle}</h1>
      <p className="sub">{fmt(L.reportFor, { name: prefs.herName || '', from: dateLong(s, from), to: dateLong(s, to) }).replace(/^[,،]\s*/, '')}</p>

      {cfg && (
        <>
          <section className="stack">
            <h2>{L.summary}</h2>
            <p style={{ margin: 0 }} data-testid="report-summary">
              {fmt(L.summaryLine, { due: due.length, taken: count('taken'), late: count('late'), missed: count('missed'), notLogged: count('not logged') })}
            </p>
            <p className="sub" style={{ margin: 0 }}>
              {L.packs}: {allStarts(cfg).map((p) => `${dateShort(s, p.start)} (${p.brand ? `${p.brand}, ` : ''}${s.pill.types[p.type]})`).join(' · ')}
            </p>
            {laterN > 0 && (
              <p className="sub" style={{ margin: 0 }}>
                * {s.pillPlus.later}: {laterN}. {s.pillPlus.laterLong}
              </p>
            )}
          </section>

          <section className="stack">
            <h2>{L.problemDays}</h2>
            {problems.length === 0 ? (
              <p className="sub">{L.noProblems}</p>
            ) : (
              <table className="rtable">
                <thead>
                  <tr>
                    <th>{L.colDate}</th>
                    <th>{L.colPack}</th>
                    <th>{L.colStatus}</th>
                    <th>{L.colTime}</th>
                  </tr>
                </thead>
                <tbody>
                  {problems.map((r) => (
                    <tr key={r.date}>
                      <td>{dateShort(s, r.date)}</td>
                      <td>{r.packDay}</td>
                      <td>{statusWord(r.status)}{(r.status === 'taken' || r.status === 'late') && later(r.date) ? ' *' : ''}</td>
                      <td>{hhmm(r.takenAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="stack">
            <h2>{L.bleedActive}</h2>
            <p className="sub">{bleeds.length ? bleeds.map((d) => dateShort(s, d)).join(', ') : L.none}</p>
          </section>

          <section className="stack">
            <h2>{L.allDays}</h2>
            <table className="rtable">
              <thead>
                <tr>
                  <th>{L.colDate}</th>
                  <th>{L.colPack}</th>
                  <th>{L.colStatus}</th>
                  <th>{L.colTime}</th>
                  <th>{L.colBleed}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.date} style={r.packDay === 1 ? { borderTop: '2px solid var(--text)' } : undefined}>
                    <td>{dateShort(s, r.date)}</td>
                    <td>{r.packDay}</td>
                    <td>{statusWord(r.status)}{(r.status === 'taken' || r.status === 'late') && later(r.date) ? ' *' : ''}</td>
                    <td>{hhmm(r.takenAt)}</td>
                    <td>{flowByDate.get(r.date) ? s.log.flows[flowByDate.get(r.date)!] : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}

      {!cfg && pred.hasData && (
        <p>
          {s.legend.period}: {pred.avgCycle} ± {pred.spread}
        </p>
      )}
      <p className="small">{fmt(L.generated, { date: dateLong(s, todayLocal()) })}</p>
    </main>
  );
}
