'use client';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { burst, haptic } from '@/lib/fx';
import { dateLong, fmt } from '@/i18n';
import { applyFlow } from '@/lib/cycle';
import { FLOWS, MOODS, MUCUS, SYMPTOMS } from '@/lib/content';
import { planComfort } from '@/lib/fokusSync';
import { FOKUS_PREFS, type DailyLog } from '@/lib/types';
import { useApp } from '../AppContext';
import { TopBar } from '../Chrome';
import '../blanket/blanket.css';
import { YarnHint } from '../blanket/YarnHint';
import { HotSheet } from '../fokus/HotSheet';
import { cue } from '../fokus/useFokus';

// He's fetched when she opens this screen. If the phone's offline and he's never been here, he just doesn't come.
const him = () => import('../Tortoise');
const TortoiseButton = lazy(() => him().then((m) => ({ default: m.TortoiseButton }), () => ({ default: (() => null) as unknown as typeof import('../Tortoise').TortoiseButton })));
const TortoiseSheet = lazy(() => him().then((m) => ({ default: m.TortoiseSheet }), () => ({ default: (() => null) as unknown as typeof import('../Tortoise').TortoiseSheet })));

function Slider({ id, label, value, words, onChange }: { id: string; label: string; value: number; words: string[]; onChange: (n: number) => void }) {
  return (
    <div className="field">
      <label htmlFor={id} className="label">
        <span>{label}</span>
        <span style={{ color: 'var(--text)' }}>{words[value]}</span>
      </label>
      <input id={id} type="range" min={0} max={4} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={words[value]} />
    </div>
  );
}

export function LogScreen() {
  const { s, logDate, today, logs, periods, vault, toast, go, prefs } = useApp();
  const existing = logs.find((l) => l.date === logDate);
  const [log, setLog] = useState<DailyLog>(() => existing ?? { date: logDate, cramp: 0, energy: 2, sleep: 2 });
  const [saved, setSaved] = useState(false);
  const [hot, setHot] = useState(false);
  const [old, setOld] = useState(false);

  useEffect(() => {
    setLog(logs.find((l) => l.date === logDate) ?? { date: logDate, cramp: 0, energy: 2, sleep: 2 });
    setSaved(false);
    // reload only when the date changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logDate]);

  useEffect(() => void him().catch(() => undefined), []);

  const set = (p: Partial<DailyLog>) => {
    setLog((l) => ({ ...l, ...p }));
    setSaved(false);
  };
  const toggle = (key: 'symptoms' | 'moods', k: string) => {
    const cur = new Set(log[key] ?? []);
    if (cur.has(k)) cur.delete(k);
    else cur.add(k);
    set({ [key]: [...cur] });
  };

  const saveBtn = useRef<HTMLButtonElement>(null);
  const save = async () => {
    const clean: DailyLog = { ...log, date: logDate, note: log.note?.trim() || undefined };
    await vault.put('log', clean, { naturalKey: logDate });
    const r = applyFlow(periods, logDate, clean.flow);
    if (r.replaces) await vault.remove('period', await vault.idFor('period', r.replaces));
    if (r.upsert) await vault.put('period', r.upsert, { naturalKey: r.upsert.start });
    setSaved(true);
    burst(saveBtn.current, 'confetti', 18);
    haptic('success');
    toast(s.log.saved);
    if (logDate === today) {
      cue('log');
      const rough = (clean.moods ?? []).some((k) => ['aglamakli', 'hassas', 'kaygi', 'lonely', 'overwhelmed'].includes(k));
      if (rough && vault.online && { ...FOKUS_PREFS, ...prefs.fokus }.hello) void planComfort();
    }
  };

  return (
    <main className="screen">
      <TopBar />
      <h2>{logDate === today ? s.log.title : fmt(s.log.titleDate, { date: dateLong(s, logDate) })}</h2>

      <span className="label">{s.log.flow}</span>
      <div className="flow-grid" role="group" aria-label={s.log.flow}>
        {FLOWS.map((f) => (
          <button key={f.key} type="button" className="flow-btn" aria-pressed={log.flow === f.key} onClick={(e) => {
              const on = log.flow !== f.key;
              set({ flow: on ? f.key : undefined });
              if (on) {
                burst(e.currentTarget, 'blood', { lek: 5, az: 8, orta: 12, yog: 18 }[f.key]);
                haptic('tap');
              }
            }}>
            <svg width={f.size} height={f.size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3c3 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6.5 6-11z" />
            </svg>
            {s.log.flows[f.key]}
          </button>
        ))}
      </div>

      <Slider id="cramp" label={s.log.cramp} value={log.cramp ?? 0} words={s.log.levels} onChange={(n) => set({ cramp: n })} />
      {logDate === today && !!log.cramp && <Suspense fallback={null}><TortoiseButton onClick={() => setOld(true)} /></Suspense>}
      {old && <Suspense fallback={null}><TortoiseSheet level={log.cramp ?? 0} onClose={() => setOld(false)} /></Suspense>}

      <span className="label">{s.log.physical}</span>
      <div className="wrap" role="group" aria-label={s.log.physical}>
        {SYMPTOMS.map((k) => (
          <button key={k} type="button" className="chip" aria-pressed={!!log.symptoms?.includes(k)} onClick={() => toggle('symptoms', k)}>
            {s.log.symptoms[k]}
          </button>
        ))}
      </div>

      <span className="label">{s.log.mood}</span>
      <div className="wrap" role="group" aria-label={s.log.mood}>
        {MOODS.map((k) => (
          <button key={k} type="button" className="chip" aria-pressed={!!log.moods?.includes(k)} onClick={() => { if (k === 'hot' && !log.moods?.includes(k)) setHot(true); toggle('moods', k); }}>
            {s.log.moods[k]}
          </button>
        ))}
      </div>

      <YarnHint date={logDate} moods={log.moods ?? []} />

      {hot && <HotSheet onClose={() => setHot(false)} />}

      <Slider id="energy" label={s.log.energy} value={log.energy ?? 2} words={s.log.energyLevels} onChange={(n) => set({ energy: n })} />
      <Slider id="sleep" label={s.log.sleep} value={log.sleep ?? 2} words={s.log.sleepLevels} onChange={(n) => set({ sleep: n })} />

      <span className="label">{s.log.mucus}</span>
      <div className="wrap" role="group" aria-label={s.log.mucus}>
        {MUCUS.map((k) => (
          <button key={k} type="button" className="chip" aria-pressed={log.mucus === k} onClick={() => set({ mucus: log.mucus === k ? undefined : k })}>
            {s.log.mucusTypes[k]}
          </button>
        ))}
      </div>

      {logDate === today && (
        <label className="toggle">
          <span className="stack" style={{ gap: 2 }}>
            <span style={{ fontWeight: 700 }}>{s.log.outside}</span>
            <span className="small">{s.log.outsideHint}</span>
          </span>
          <input type="checkbox" checked={!!log.outside} onChange={() => set({ outside: !log.outside })} />
        </label>
      )}

      <div className="field">
        <label htmlFor="note" className="label">
          {s.log.note}
        </label>
        <textarea id="note" className="input" placeholder={s.log.notePlaceholder} value={log.note ?? ''} maxLength={2000} onChange={(e) => set({ note: e.target.value })} />
      </div>

      <button ref={saveBtn} type="button" className="btn" onClick={save}>
        {saved ? s.common.saved : s.log.save}
      </button>
      {saved && (
        <button type="button" className="link-btn" onClick={() => go('today')}>
          {s.nav.today}
        </button>
      )}
    </main>
  );
}
