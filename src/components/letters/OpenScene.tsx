'use client';
// Six taps and a seal is gone for good, for both of them. A letter with a day
// on it takes no taps at all: it waits, and then its seal breaks by itself.
import { useEffect, useRef, useState } from 'react';
import { dateShort, fmt } from '@/i18n';
import { todayLocal } from '@/lib/dates';
import { burst, haptic, reducedMotion } from '@/lib/fx';
import { brokeKey, isBroken, markSeen, openLetter, wasOpened, type Letter, type Opened } from '@/lib/letters';
import { useApp } from '../AppContext';
import { Envelope, Seal } from './art';
import { Paper } from './Paper';
import { tellHim } from './ring';
import { hear } from './sounds';
import { Stage } from './Stage';
import { dayOf, labelOf, wordsOf } from './words';

export const TAPS = 6;

export function ReadLetter({ o, live, onClose }: { o: Opened; live: boolean; onClose: () => void }) {
  const { s, prefs, lang } = useApp(), w = wordsOf(lang), him = prefs.hisName || 'Ata';
  return (
    <div className="lt-read">
      <Paper head={labelOf(w, o)} text={o.text} sign={him} live={live && !reducedMotion()} />
      <p className="small lt-foot">{fmt(w.written, { date: dateShort(s, todayLocal(new Date(o.sealed))) })}<br />{fmt(w.known, { name: him })}</p>
      <div className="lt-actions"><button type="button" className="btn" onClick={onClose}>{w.putAway}</button></div>
    </div>
  );
}

export function OpenScene({ letter, onClose }: { letter: Omit<Letter, 'text'>; onClose: () => void }) {
  const { vault, meta, prefs, lang, today, toast, s } = useApp(), w = wordsOf(lang), label = labelOf(w, letter), name = prefs.hisName || 'Ata';
  const its = isBroken(letter, today), waits = !!letter.on && !its; // its own doing, or not yet
  const [taps, setTaps] = useState(0), [got, setGot] = useState<Opened | null>(null), [read, setRead] = useState(false);
  const [gone, setGone] = useState(() => its && (reducedMotion() || wasOpened(brokeKey(letter)))); // the seal, not the letter
  const [fly, setFly] = useState(false);
  const seal = useRef<HTMLButtonElement>(null), busy = useRef(false), last = useRef(0), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Its day has come: nobody touches it, and it goes.
  useEffect(() => {
    if (!its) return;
    if (gone) return markSeen(vault, meta.role, today, brokeKey(letter));
    [1100, 1800, 2350, 2750, 3050].forEach((ms, i) => at(ms, () => { setTaps(i + 1); hear('crack', i / 4); haptic('pop'); }));
    at(3700, () => {
      markSeen(vault, meta.role, today, brokeKey(letter));
      hear('break'); haptic('success'); burst(null, 'sparkle', 20);
      setFly(true); setGone(true);
    });
    return () => { timers.current.forEach(clearTimeout); timers.current = []; };
    // plays once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = async () => {
    if (busy.current || got) return;
    busy.current = true;
    const o = await openLetter(vault, letter.id, today).catch(() => undefined);
    busy.current = false;
    if (!o) return toast(w.failed);
    void tellHim(vault, o.id).catch(() => undefined);
    if (!its) { haptic('success'); hear('break'); burst(seal.current, 'sparkle', 16); }
    setGot(o);
    if (reducedMotion()) return setRead(true);
    at(750, () => hear('slide'));
    at(1250, () => hear('paper'));
    at(2150, () => { hear('paper'); haptic('soft'); });
    at(3150, () => setRead(true));
  };
  const tap = () => {
    if (busy.current || got) return;
    // one blow at a time: a flurry of taps can't break it by accident
    if (!reducedMotion() && Date.now() - last.current < 300) return;
    last.current = Date.now();
    if (!waits && taps === TAPS - 1) return void open();
    setTaps(taps + 1);
    haptic(taps > 2 ? 'success' : 'pop');
    if (waits) hear('thud');
    else hear('crack', taps / (TAPS - 1));
  };

  const shown = waits ? 0 : taps;
  return (
    <Stage label={label} onClose={onClose} className={read ? 'lt-reading' : got ? 'lt-opening' : 'lt-asking'}>
      {read && got ? <ReadLetter o={got} live onClose={onClose} /> : (
        <>
          <div className="lt-hero">
            <div key={its ? 0 : taps} className={taps && !its && !got ? 'lt-jolt' : undefined} style={{ '--k': waits ? 1 : taps } as React.CSSProperties}>
              <Envelope id={letter.id} big date={letter.on && dayOf(s, letter.on, today)} state={got ? 'opening' : 'shut'} seal={got || gone ? (got && !its) || fly ? <Seal id={letter.id} broken /> : null : its ? (
                <span className={`lt-tap${taps ? ' lt-shaky' : ''}`} style={{ '--k': taps } as React.CSSProperties}><Seal id={letter.id} cracks={taps} /></span>
              ) : (
                <button ref={seal} type="button" className={`lt-tap${taps ? ' lt-hit' : ''}${shown > 2 ? ' lt-shaky' : ''}`} style={{ '--k': shown } as React.CSSProperties} onClick={tap} aria-label={waits ? w.waitTap : fmt(w.seal, { n: taps + 1 })} autoFocus={taps > 0}>
                  <Seal id={letter.id} cracks={shown} />
                  {shown > 0 && <span className="lt-crumbs" aria-hidden="true">{Array.from({ length: shown + 2 }, (_, i) => <i key={i} style={{ '--n': i } as React.CSSProperties} />)}</span>}
                </button>
              )}>{label}</Envelope>
            </div>
            {got && <div className="lt-fold" aria-hidden="true"><i /><i /><i /></div>}
          </div>
          {got ? <button type="button" className="lt-skip" onClick={() => { timers.current.forEach(clearTimeout); setRead(true); }}>{w.skip}</button> : its ? (
            <div className="lt-say">
              <p key={String(gone)} aria-live="polite">{gone ? w.itselfDone : w.itself}</p>
              <p className="small">{fmt(w.itselfNote, { name })}</p>
              {gone && <button type="button" className="btn" onClick={() => void open()}>{w.readBySelf}</button>}
              <button type="button" className="btn btn-ghost" onClick={onClose}>{w.notYet}</button>
            </div>
          ) : waits ? (
            <div className="lt-say">
              <p key={taps} aria-live="polite">{taps ? w.wait[(taps - 1) % w.wait.length] : fmt(w.waits, { date: dayOf(s, letter.on!, today) })}</p>
              <p className="small">{fmt(w.waitNote, { name })}</p>
              <button type="button" className="btn btn-ghost" onClick={onClose}>{w.waitBack}</button>
            </div>
          ) : (
            <div className="lt-say">
              <p key={taps} aria-live="polite">{w.ask[taps]}</p>
              <p className="lt-final">{fmt(w.final, { name })}</p>
              <button type="button" className="btn btn-ghost" onClick={onClose}>{w.notYet}</button>
            </div>
          )}
        </>
      )}
    </Stage>
  );
}
