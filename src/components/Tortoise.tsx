'use client';
// She presses a button, and somebody very old tells her cramps to leave.
// He only comes when he's called.
import { useCallback, useEffect, useRef, useState } from 'react';
import { fmt } from '@/i18n';
import { OLD, tortoise } from '@/games/cards/stage/cast-old';
import { Pen } from '@/games/cards/stage/pen';
import { haptic, reducedMotion } from '@/lib/fx';
import { play, wakeSound } from '@/lib/sound';
import { nextFor, readHeard, saveHeard, softFor, type Said } from '@/lib/tortoise';
import { warmVoice } from '@/lib/voice';
import { useApp } from './AppContext';
import { Sheet } from './fokus/Sheet';

type Step = 'wait' | 'breath' | 'body' | 'end' | 'shut' | 'soft';
/** how long each part takes, in seconds. He won't be rushed, but nobody waits twice for the same breath. */
const plan = (said: Said, first: boolean) => {
  const breath = first ? 2.9 : 2.3, body = Math.max(1.1, 0.7 + said.body.length * 0.048);
  return { breath, body: breath + body, end: breath + body + 1.45 };
};

export function TortoiseSheet({ level, onClose }: { level: number; onClose: () => void }) {
  const { s, prefs, today, vault } = useApp(), him = prefs.hisName || 'Ata';
  const title = vault.list('fokusPack')[0]?.data.cards?.tortoise?.name ?? s.log.tortoise;
  const [step, setStep] = useState<Step>('wait'), [said, setSaid] = useState<Said | null>(null), [soft, setSoft] = useState('');
  const cv = useRef<HTMLCanvasElement>(null), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** what he's doing, for the canvas: since when, and how it's divided */
  const show = useRef<{ at: number; p: ReturnType<typeof plan> } | null>(null), woke = useRef(0), count = useRef(0);

  const speak = useCallback((who: 'cramps' | 'him') => {
    timers.current.forEach(clearTimeout); timers.current = [];
    const h = readHeard(), next = nextFor(who, h), after = { ...h, [who]: h[who] + 1 }, sweet = who === 'cramps' ? softFor(after, level, today) : undefined;
    if (sweet?.doctor) after.doctor = today; else if (sweet) after.soft++;
    saveHeard(after);
    const line = { ...next, body: fmt(next.body, { him }) }, calm = reducedMotion(), p = plan(line, count.current++ === 0), on = (sec: number, fn: () => void) => void timers.current.push(setTimeout(fn, sec * 1000));
    setSaid(line); setSoft(''); woke.current = 0; show.current = { at: performance.now(), p };
    if (calm) { setStep('end'); if (sweet) setSoft(sweet.text); play('oh'); on(2.3, () => play('off')); return; }
    setStep('breath'); on(p.breath - 2.3, () => play('oh'));
    on(p.breath, () => setStep('body'));
    on(p.body, () => { setStep('end'); play('off'); haptic('pop'); });
    on(p.end, () => { setStep('shut'); play('slam'); });
    if (sweet) on(p.end + 2, () => { setSoft(sweet.text); setStep('soft'); woke.current = performance.now(); show.current = null; });
  }, [him, level, today]);

  useEffect(() => warmVoice(), []);
  useEffect(() => { speak('cramps'); const t = timers; return () => t.current.forEach(clearTimeout); }, [speak]);

  useEffect(() => {
    const el = cv.current, c = typeof Path2D === 'undefined' ? null : el?.getContext?.('2d'); if (!el || !c) return;
    const calm = reducedMotion(), pen = new Pen(c); let raf = 0;
    const frame = (now: number) => {
      const r = el.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), W = r.width || 320, H = r.height || 260;
      if (el.width !== Math.round(W * d) || el.height !== Math.round(H * d)) { el.width = Math.round(W * d); el.height = Math.round(H * d); }
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.lineJoin = 'round';
      let k = 0.5, act: 'idle' | 'skill' = 'skill';
      const w = show.current;
      if (calm) k = 0.52;
      else if (!w) { const q = (now - woke.current) / 900; if (woke.current && q < 1) k = OLD.shut + 0.08 + q * (0.92 - OLD.shut); else act = 'idle'; }
      else {
        // his own time, stretched so that it fits what he's got to say
        const q = (now - w.at) / 1000, { breath, body, end } = w.p, part = (x: number, a: number, b: number) => a + (b - a) * Math.min(1, Math.max(0, x));
        k = q < breath ? part(q / breath, 0.02, OLD.says) : q < end ? part((q - breath) / (end - breath), OLD.says + 0.001, OLD.done) : part((q - end) / 0.5, OLD.done, OLD.shut);
        if (q > body - 0.35 && q < body) k = OLD.says; // the pause before it
      }
      const sc = Math.min(H / 178, W / 150);
      pen.at(W / 2, H * 0.965, 0, sc, sc, () => { pen.w = 2.8; pen.e(0, 1, 52, 5, 'rgba(47,33,64,.22)'); tortoise.draw(pen, { t: now / 1000, act, k, seed: 1, calm }); });
      if (!calm) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const talking = step === 'breath' || step === 'body';
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="old-stage"><canvas ref={cv} aria-hidden="true" /></div>
      <div className="old-says" lang="en" dir="ltr" aria-live="polite">
        {step === 'breath' && <p className="old-breath">Ooooooh…</p>}
        {said && !talking && step !== 'soft' && step !== 'wait' && <><p>{said.body}</p><p className="old-end">{said.end}</p></>}
        {said && step === 'body' && <p>{said.body}</p>}
        {soft && <p className="old-soft">{soft}</p>}
      </div>
      <div className="row">
        <button type="button" className="btn grow" disabled={talking} onClick={() => speak('cramps')}>{s.log.tortoiseAgain}</button>
        <button type="button" className="btn btn-ghost grow" disabled={talking} onClick={() => speak('him')}>{fmt(s.log.tortoiseHim, { him })}</button>
      </div>
    </Sheet>
  );
}

/** the button under the cramps. He's asleep on it. */
export function TortoiseButton({ onClick }: { onClick: () => void }) {
  const { s } = useApp(), cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => warmVoice(), []);
  useEffect(() => {
    const c = typeof Path2D === 'undefined' ? null : cv.current?.getContext?.('2d'); if (!c) return;
    const pen = new Pen(c); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 60, 60); c.lineCap = 'round'; c.lineJoin = 'round';
    pen.at(30, 88, 0, 0.62, 0.62, () => { pen.w = 3; tortoise.draw(pen, { t: 1.1, act: 'idle', k: 0, seed: 1, calm: true }); });
  }, []);
  return (
    <button type="button" className="old-cta" onClick={() => { wakeSound(); onClick(); }}>
      <canvas ref={cv} width={120} height={120} aria-hidden="true" />
      <span>{s.log.tortoiseCta}</span>
    </button>
  );
}
