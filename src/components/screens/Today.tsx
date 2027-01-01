'use client';
import { useMemo } from 'react';
import { dateShort, fmt, weekdaysShort } from '@/i18n';
import { applyFlow, expectedStart, findPatterns, markDays } from '@/lib/cycle';
import { addDays, diffDays, inRange, toUTC, weekdayMon0 } from '@/lib/dates';
import { useApp } from '../AppContext';
import { TopBar } from '../Chrome';
import { Legend, Ring } from '../Ring';
import { WeatherCard, type PhaseKey } from '../WeatherCard';
import { NewsCard } from '../NewsCard';
import { Blister, PartnerPillLine, PillCard, PillRing, PillSetupCard } from '../Pill';
import { DaySheet } from './PillHistory';
import { PhotoSheet, PillAlerts, PillPhotos, WhatNowSheet } from '../PillPlus';
import type { PhotoKind, PillPhoto } from '@/lib/pillPlus';
import { pickForDay } from '@/lib/content';
import { RingAsk } from '../fokus/Ring';
import { SeesAsk } from '../SeesPicker';
import { DailyJoke, JokesCard } from '../Jokes';
import { ComfortCard, ComfortRow } from '../care/Comfort';
import { CupboardCard, CupboardRow } from '../care/Cupboard';
import { useState } from 'react';
import { packDay, withdrawalDays } from '@/lib/pill';

export function greeting(hour: number) {
  return hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
}

/** What she has sent that he hasn't answered yet. */
export function FromHer() {
  const { s, signals, go } = useApp();
  const unseen = signals.filter((x) => x.data.from === 'tracker' && !x.data.seenAt && x.data.code !== 'stock').slice(0, 3);
  if (!unseen.length) return null;
  return (
    <div className="card">
      <span className="card-title">{s.today.partnerSignals}</span>
      {unseen.map((x) => (
        <span key={x.id} className="card-body">
          {x.data.code === 'note' || x.data.code === 'wish' ? `“${x.data.text}”` : x.data.label}
        </span>
      ))}
      <button type="button" className="btn btn-small" style={{ marginTop: 6 }} onClick={() => go('us')}>
        {s.today.partnerSeeAll}
      </button>
    </div>
  );
}

export function Today() {
  const app = useApp();
  const { s, theme, pred, today, prefs, meta, vault, periods, periodItems, logs, go } = app;
  const isTracker = meta.role === 'tracker';

  const pill = prefs.pill?.enabled ? prefs.pill : undefined;
  const [tapSignal, setTapSignal] = useState(0);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ k: 'what' } | { k: 'photo'; kind: PhotoKind; photo?: PillPhoto } | null>(null);
  const pd = pill ? packDay(pill, today) : undefined;
  // In pill mode the "phase" is the pack, and cycle predictions don't apply.
  const key: PhaseKey = pd ? (pd.kind === 'active' ? 'pillActive' : 'pillBreak') : pred.phase;
  const inPms = !pill && !!pred.pms && inRange(today, pred.pms.start, pred.pms.end);
  const name = isTracker ? prefs.hitap : prefs.hisName;
  const hello = fmt(s.today[greeting(new Date().getHours())], { hitap: name || '' }).replace(' ,', ',').replace(' .', '.');

  const big = pred.cycleDay ? fmt(s.ring.big, { n: pred.cycleDay }) : '–';
  const him = s.partnerWords;
  const subNone = isTracker ? s.ring.subNone : him.ringNone;
  const sub = !pred.hasData
    ? subNone
    : pred.phase === 'late'
      ? s.ring.subLate
      : pred.daysUntilNext === undefined
        ? subNone
        : pred.daysUntilNext <= 0
          ? s.ring.subToday
          : pred.daysUntilNext === 1
            ? s.ring.subOne
            : fmt(s.ring.subDays, { n: pred.daysUntilNext });
  const ringLabel = pred.cycleDay ? fmt(s.ring.label, { day: pred.cycleDay, len: Math.round(pred.avgCycle) }) : s.ring.labelNone;

  // Week strip: this Monday .. Sunday
  const monday = addDays(today, -weekdayMon0(today));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const marks = useMemo(() => {
    if (!pill) return markDays(week, periods, logs, pred, today, app.settings);
    // Pill mode: real periods + expected withdrawal bleeds, no fertile/ovulation/PMS.
    const m = markDays(week, periods, logs, { ...pred, nextStart: undefined, hasData: false }, today, app.settings);
    for (const d of withdrawalDays(pill, week[0], 7)) if (!m.get(d)?.period) m.set(d, { ...(m.get(d) ?? {}), period: 'predicted' });
    return m;
  }, [week.join(), periods, logs, pred, today, app.settings, pill]); // eslint-disable-line react-hooks/exhaustive-deps
  const wd = weekdaysShort(s);

  const todayLog = logs.find((l) => l.date === today);
  const toggleOutside = async () => {
    await vault.put('log', { ...(todayLog ?? { date: today }), outside: !todayLog?.outside }, { naturalKey: today });
  };

  // Love notes from him: PMS/period days pick from those, other days from "any".
  const notes = vault.list('note').map((n) => n.data);
  const special = pred.phase === 'menstrual' || pd?.kind === 'break' || pd?.kind === 'placebo' ? 'period' : inPms ? 'pms' : null;
  const pool = special ? notes.filter((n) => n.when === special || n.when === 'any') : notes.filter((n) => n.when === 'any');
  const loveNote = isTracker ? pickForDay(pool, today, 'note') : undefined;

  const insights = isTracker ? findPatterns(periods, logs) : [];

  const last = [...periodItems].sort((a, b) => toUTC(b.data.start) - toUTC(a.data.start))[0];
  const bleedingToday = pred.phase === 'menstrual';

  const startPeriod = async () => {
    const r = applyFlow(periods, today, 'orta');
    if (r.replaces) await vault.remove('period', await vault.idFor('period', r.replaces));
    await vault.put('period', r.upsert ? { start: r.upsert.start } : { start: today }, { naturalKey: r.upsert?.start ?? today });
    app.toast(s.common.saved);
  };
  const endPeriod = async () => {
    if (!last) return;
    await vault.put('period', { start: last.data.start, end: today }, { id: last.id });
    app.toast(s.common.saved);
  };

  // The tips talk to her, so his phone shows them as what she is being told.
  const tips = s.tips[key];
  const tipsTitle = isTracker ? s.today.tipsTitle : him.tipsTitle;

  return (
    <main className="screen">
      <TopBar />
      <div className="stack" style={{ gap: 4 }}>
        <h1>{hello}</h1>
        {isTracker && <DailyJoke phase={key} />}
        {!isTracker && <p className="sub">{s.today.partnerTitle}</p>}
      </div>
      {pill && isTracker && (
        <>
          {/* In pill mode the pill comes first: one look says where she stands. */}
          <PillAlerts cfg={pill} onOpenDay={setOpenDay} onPhoto={(kind) => setSheet({ k: 'photo', kind })} />
          <PillCard cfg={pill} tapSignal={tapSignal} onWhatNow={() => setSheet({ k: 'what' })} onOpenDay={setOpenDay} />
          {sheet?.k === 'what' && <WhatNowSheet cfg={pill} onClose={() => setSheet(null)} onPhoto={(kind) => setSheet({ k: 'photo', kind })} onOpenDay={(d) => { setSheet(null); setOpenDay(d); }} />}
          {sheet?.k === 'photo' && <PhotoSheet key={sheet.kind + (sheet.photo?.file ?? '')} cfg={pill} kind={sheet.kind} photo={sheet.photo} onClose={() => setSheet(null)} onOpenDay={(d) => { setSheet(null); setOpenDay(d); }} />}
          {openDay && <DaySheet cfg={pill} date={openDay} events={vault.list('doseEvent').map((d) => ({ ...d.data, id: d.id }))} onClose={() => setOpenDay(null)} />}
        </>
      )}
      {!isTracker && <JokesCard phase={key} />}
      <SeesAsk />
      <RingAsk />
      <CupboardCard />

      {pill ? (
        <>
          {isTracker ? (
            <>
              <Blister cfg={pill} onTakeToday={() => setTapSignal((n) => n + 1)} onOpenDay={setOpenDay} />
              <PillPhotos cfg={pill} onPhoto={(kind, photo) => setSheet({ k: 'photo', kind, photo })} />
            </>
          ) : (
            <>
              <PillRing cfg={pill} today={today} />
              <PartnerPillLine cfg={pill} />
            </>
          )}
          {!isTracker && <div className="card"><span className="card-body">{s.partnerHints[key]}</span></div>}
          <p className="sub">{s.pill.hideNote}</p>
        </>
      ) : (
        <>
          <Ring pred={pred} theme={theme} big={big} sub={sub} label={ringLabel} />
          <Legend theme={theme} s={s.legend} />
          {isTracker && <PillSetupCard />}
        </>
      )}

      {!pill && !pred.hasData && !isTracker && <div className="card"><span className="card-body">{s.today.partnerNoData}</span></div>}

      {!pill && pred.hasData && pred.phase === 'menstrual' && pred.cycleDay && (
        <div className="card">
          <span className="card-title">{fmt(s.today.periodCardTitle, { n: pred.cycleDay })}</span>
          <span className="card-body">{isTracker ? s.today.periodCardBody : s.partnerHints.menstrual}</span>
        </div>
      )}
      {!pill && pred.hasData && pred.phase === 'late' && pred.lastStart && (
        <div className="card">
          <span className="card-title">{fmt(s.today.lateCardTitle, { n: Math.max(1, diffDays(expectedStart(pred.lastStart, pred.avgCycle), today)) })}</span>
          <span className="card-body">{isTracker ? s.today.lateCardBody : s.partnerHints.late}</span>
        </div>
      )}
      {!pill && pred.hasData && pred.pms && pred.phase !== 'menstrual' && pred.phase !== 'late' && (inPms || diffDays(today, pred.pms.start) <= 4) && diffDays(today, pred.pms.start) >= -10 && (
        <div className="card">
          <span className="card-title">
            {inPms ? s.today.pmsCardTitleNow : fmt(s.today.pmsCardTitle, { n: Math.max(1, diffDays(today, pred.pms.start)) })}
          </span>
          <span className="card-body">{isTracker ? s.today.pmsCardBody : s.partnerHints.luteal}</span>
          {pred.pmsLearnt && <span className="small" style={{ color: 'inherit', opacity: 0.8 }}>{isTracker ? s.today.pmsLearnt : him.pmsLearnt}</span>}
        </div>
      )}
      {!pill && pred.hasData && !isTracker && !['menstrual', 'late'].includes(pred.phase) && !inPms && (
        <div className="card"><span className="card-body">{s.partnerHints[pred.phase]}</span></div>
      )}
      {!pill && pred.irregular && pred.nextWindow && pred.nextStart && (
        <p className="sub">
          {isTracker ? s.today.irregular : him.irregular} {fmt(s.today.window, { start: dateShort(s, pred.nextStart), from: dateShort(s, pred.nextWindow.start), to: dateShort(s, pred.nextWindow.end) })}
        </p>
      )}

      <ComfortCard when={special ?? undefined} />

      {loveNote && (
        <div className="note-card">
          <span className="note-from">{s.today.noteFrom}</span>
          <span className="note-text">{loveNote.text}</span>
        </div>
      )}

      {!isTracker && <FromHer />}

      <div className="week" role="list">
        {week.map((d, i) => {
          const m = marks.get(d);
          const dot = m?.period ? theme.period : m?.ovulation ? theme.ovul : m?.fertile ? theme.fertile : m?.pms ? theme.pms : 'transparent';
          return (
            <button
              type="button"
              role="listitem"
              key={d}
              className={`week-day${d === today ? ' today' : ''}`}
              onClick={() => (isTracker && toUTC(d) <= toUTC(today) ? go('log', { date: d }) : go('calendar'))}
              aria-label={dateShort(s, d)}
            >
              <span className="wd">{wd[i]}</span>
              <span className="num">{Number(d.slice(8))}</span>
              <span className="mini-dot" style={{ background: dot }} />
            </button>
          );
        })}
      </div>

      <WeatherCard phase={key} outside={todayLog?.outside} onToggleOutside={isTracker ? toggleOutside : undefined} />
      <NewsCard day={today} />

      {isTracker && (
        <div className="stack">
          <button type="button" className="btn" onClick={() => go('log')}>
            {s.today.logCta}
          </button>
          {bleedingToday && last && !last.data.end ? (
            <button type="button" className="btn btn-ghost" onClick={endPeriod}>
              {s.today.periodEnded}
            </button>
          ) : !bleedingToday ? (
            <button type="button" className="btn btn-ghost" onClick={startPeriod}>
              {s.today.periodStarted}
            </button>
          ) : null}
        </div>
      )}

      {(isTracker || pill || pred.hasData) && <section className="stack" aria-label={tipsTitle}>
        <span className="label">{tipsTitle}</span>
        <div className="list-item"><span className="grow card-body"><b>{s.today.tipFood}.</b> {tips.food}</span></div>
        <div className="list-item"><span className="grow card-body"><b>{s.today.tipMove}.</b> {tips.move}</span></div>
        <div className="list-item"><span className="grow card-body"><b>{s.today.tipRest}.</b> {tips.rest}</span></div>
      </section>}

      <ComfortRow when={special ?? undefined} />
      <CupboardRow />

      {insights.length > 0 && (
        <section className="stack" aria-label={s.today.insightsTitle}>
          <span className="label">{s.today.insightsTitle}</span>
          {insights.map((i) => (
            <div key={i.key} className="list-item">
              <span className="grow card-body">
                {fmt(s.today.insight, {
                  hits: i.hits,
                  cycles: i.cycles,
                  lead: i.lead,
                  symptom: ((s.log.symptoms as Record<string, string>)[i.key] ?? (s.log.moods as Record<string, string>)[i.key] ?? i.key).toLowerCase(),
                })}
              </span>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
