'use client';
// The desk. Everything typed here is saved while it is being typed, and once
// more when the phone is put away.
import { useCallback, useEffect, useRef, useState } from 'react';
import { fmt } from '@/i18n';
import { randomId } from '@/lib/crypto';
import { haptic, reducedMotion } from '@/lib/fx';
import { addDays, isValidDate } from '@/lib/dates';
import { dropDraft, LABEL_MAX, LETTER_MAX, saveDraft, sealLetter, suggestStart, written, type Draft, type Letter } from '@/lib/letters';
import { NAV_ICONS } from '@/lib/content';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';
import { Envelope, Seal } from './art';
import { hear } from './sounds';
import { Stage } from './Stage';
import { dayOf, labelOf, wordsOf } from './words';

/** Saves `value` shortly after it last changed, when the app is left, and when the desk is closed. */
export function useAutosave<T>(value: T, save: (v: T) => Promise<void>) {
  const [state, setState] = useState<'idle' | 'busy' | 'kept'>('idle');
  const latest = useRef(value), fn = useRef(save), dirty = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  fn.current = save;
  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    try {
      await fn.current(latest.current);
      if (!dirty.current) setState('kept');
    } catch {
      dirty.current = true; // it is still in the box, and the next try is a second away
      timer.current = setTimeout(() => void flush(), 2000);
    }
  }, []);
  const touch = useCallback((v: T) => {
    latest.current = v;
    dirty.current = true;
    setState('busy');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }, [flush]);
  /** from here on nothing more is saved: the thing has been sealed, or thrown away */
  const done = useCallback(() => { clearTimeout(timer.current); dirty.current = false; }, []);
  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && void flush();
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', hide);
      void flush();
    };
  }, [flush]);
  return { state, touch, flush, done };
}

export function DeskTop({ onClose, state }: { onClose: () => void; state: 'idle' | 'busy' | 'kept' }) {
  const { s, lang } = useApp(), w = wordsOf(lang);
  return (
    <div className="lt-top">
      <button type="button" className="icon-btn" onClick={onClose} aria-label={s.common.close}><Icon d={NAV_ICONS.close} /></button>
      <span className="small" aria-live="polite">{state === 'busy' ? w.saving : state === 'kept' ? w.kept : ''}</span>
    </div>
  );
}

export function Sheetful({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  const { lang } = useApp(), w = wordsOf(lang), left = LETTER_MAX - value.length;
  return (
    <div className="lt-paper lt-tone0 lt-writing">
      <textarea dir="auto" aria-label={label} placeholder={placeholder} value={value} maxLength={LETTER_MAX} onChange={(e) => onChange(e.target.value)} />
      {left < 500 && <span className="small">{fmt(w.left, { n: left })}</span>}
    </div>
  );
}

export function Writer({ letter, onClose, onSealed }: { letter?: Letter; onClose: () => void; onSealed: (x: { id: string; label: string; date?: string }) => void }) {
  const { vault, lang, s, today } = useApp(), w = wordsOf(lang);
  const [id] = useState(() => letter?.id ?? randomId());
  const [d, setD] = useState<Draft>({ label: letter ? labelOf(w, letter) : '', idea: letter?.idea, text: letter?.text ?? '', on: letter?.on });
  const [more, setMore] = useState(false), [sure, setSure] = useState(false), [ph] = useState(() => w.letterPh[Math.floor(Math.random() * w.letterPh.length)]);
  const auto = useAutosave<Draft>(d, (v) => saveDraft(vault, id, v));
  const set = (p: Partial<Draft>) => { const v = { ...d, ...p }; setD(v); auto.touch(v); };
  const used = new Set(written(vault).filter((l) => l.id !== id).map((l) => l.idea));
  const ideas = Object.keys(w.ideas).filter((k) => !used.has(k));
  const soonest = addDays(today, 1), dayOk = !d.on || (isValidDate(d.on) && d.on >= soonest);
  const born = vault.list('fokusPack')[0]?.data.days?.her;
  const ready = !!d.text.trim() && !!d.label.trim() && dayOk;
  return (
    <Stage label={w.write} onClose={onClose} className="lt-desk">
      <DeskTop onClose={onClose} state={auto.state} />
      <div className="lt-scroll">
        <label className="field"><span className="label">{w.onEnvelope}</span><input className="input lt-hand" dir="auto" maxLength={LABEL_MAX} placeholder={w.onEnvelopePh} value={d.label} onChange={(e) => set({ label: e.target.value, idea: undefined })} /></label>
        <div className="wrap lt-ideas" role="group" aria-label={w.moreIdeas}>
          {(more ? ideas : ideas.slice(0, 4)).map((k) => <button key={k} type="button" className="chip" aria-pressed={d.idea === k} onClick={() => { haptic('soft'); set({ label: w.ideas[k], idea: k, ...(k === 'birthday' && born && !d.on ? { on: suggestStart(soonest, born) } : {}) }); }}>{w.ideas[k]}</button>)}
          <button type="button" className="chip lt-more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? w.fewerIdeas : w.moreIdeas}</button>
        </div>
        <Sheetful label={w.letter} placeholder={ph} value={d.text} onChange={(text) => set({ text })} />
        <label className="field"><span className="label">{w.onDay}</span><input className="input" type="date" min={soonest} value={d.on ?? ''} onChange={(e) => set({ on: e.target.value || undefined })} /></label>
        <span className="small" role={dayOk ? undefined : 'alert'}>{!dayOk ? w.onDayPast : d.on ? w.onDaySet : w.onDayNone}</span>
        {d.on && <button type="button" className="link-btn small lt-noday" onClick={() => set({ on: undefined })}>{w.onDayClear}</button>}
        <button type="button" className="btn" disabled={!ready} onClick={async () => { auto.done(); await sealLetter(vault, id, d); onSealed({ id, label: d.label, date: d.on && dayOf(s, d.on, today) }); }}>{w.sealIt}</button>
        {!ready && dayOk && <span className="small" style={{ textAlign: 'center' }}>{w.sealNeeds}</span>}
        <button type="button" className="btn btn-ghost" onClick={onClose}>{w.later}</button>
        {(d.text || d.label) && (sure
          ? <div className="row"><button type="button" className="btn btn-small grow" onClick={async () => { auto.done(); await dropDraft(vault, id); onClose(); }}>{w.yesThrow}</button><button type="button" className="btn btn-small btn-ghost grow" onClick={() => setSure(false)}>{s.common.cancel}</button></div>
          : <button type="button" className="link-btn small lt-throw" onClick={() => setSure(true)}>{w.throw}</button>)}
      </div>
    </Stage>
  );
}

/** The letter is already sealed when this plays; it only shows it. */
export function SealScene({ id, label, date, onDone }: { id: string; label: string; date?: string; onDone: () => void }) {
  const { lang } = useApp(), w = wordsOf(lang), end = useRef(onDone);
  end.current = onDone;
  useEffect(() => {
    if (reducedMotion()) { haptic('success'); hear('stamp'); const t = setTimeout(() => end.current(), 1400); return () => clearTimeout(t); }
    const t = ([[150, () => hear('slide')], [1150, () => hear('paper')], [1750, () => hear('pour')], [2900, () => { hear('stamp'); haptic('success'); }], [4000, () => hear('slide')], [4750, () => end.current()]] as [number, () => void][]).map(([ms, fn]) => setTimeout(fn, ms));
    return () => t.forEach(clearTimeout);
  }, []);
  return (
    <Stage label={w.sealIt} onClose={onDone} className="lt-sealing">
      <div className="lt-hero">
        <Envelope id={id} big date={date} state="closing" seal={<><span className="lt-pool"><Seal id={id} bare /></span><span className="lt-printed"><Seal id={id} /></span></>}>{label}</Envelope>
        <span className="lt-stamp" aria-hidden="true"><i /><b /></span>
      </div>
      <button type="button" className="lt-skip" onClick={onDone}>{w.skip}</button>
    </Stage>
  );
}
