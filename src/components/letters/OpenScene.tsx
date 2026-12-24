'use client';
// Three taps and a seal is gone for good.
import { useEffect, useRef, useState } from 'react';
import { dateShort, fmt } from '@/i18n';
import { todayLocal } from '@/lib/dates';
import { burst, haptic, reducedMotion } from '@/lib/fx';
import { openLetter, tellHim, type Opened } from '@/lib/letters';
import { useApp } from '../AppContext';
import { Envelope, Seal } from './art';
import { Paper } from './Paper';
import { hear } from './sounds';
import { Stage } from './Stage';
import { labelOf, wordsOf } from './words';

const day = (s: ReturnType<typeof useApp>['s'], iso: string) => dateShort(s, todayLocal(new Date(iso)));

export function ReadLetter({ o, live, onClose }: { o: Opened; live: boolean; onClose: () => void }) {
  const { s, vault, meta, prefs, lang, toast } = useApp(), w = wordsOf(lang), him = prefs.hisName || 'Ata';
  const [told, setTold] = useState(!!o.told);
  return (
    <div className="lt-read">
      <Paper head={labelOf(w, o)} text={o.text} sign={him} live={live && !reducedMotion()} />
      <p className="small lt-foot">{fmt(w.written, { date: day(s, o.sealed) })}</p>
      <div className="lt-actions">
        {meta.role === 'tracker' && (told ? <span className="small">{fmt(w.told, { name: him })}</span> : (
          <button type="button" className="btn btn-ghost" onClick={async (e) => {
            const el = e.currentTarget;
            if (!(await tellHim(vault, o.id))) return;
            setTold(true);
            burst(el, 'hearts', 12);
            haptic('tap');
            const id = await vault.put('signal', { code: 'letter', at: new Date().toISOString(), from: 'tracker' });
            if (vault.online) { toast(w.toldToast); await vault.notifyPartner(id, 'signal').catch(() => undefined); }
          }}>{fmt(w.tell, { name: him })}</button>
        ))}
        <button type="button" className="btn" onClick={onClose}>{w.putAway}</button>
      </div>
    </div>
  );
}

export function OpenScene({ letter, onClose }: { letter: { id: string; label: string; idea?: string }; onClose: () => void }) {
  const { vault, lang, toast } = useApp(), w = wordsOf(lang), label = labelOf(w, letter);
  const [taps, setTaps] = useState(0), [got, setGot] = useState<Opened | null>(null), [read, setRead] = useState(false);
  const seal = useRef<HTMLButtonElement>(null), busy = useRef(false), timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const tap = async () => {
    if (busy.current || got) return;
    if (taps < 2) {
      setTaps(taps + 1);
      haptic('pop');
      hear('crack');
      return;
    }
    busy.current = true;
    const o = await openLetter(vault, letter.id).catch(() => undefined);
    busy.current = false;
    if (!o) return toast(w.failed);
    haptic('success');
    hear('break');
    burst(seal.current, 'sparkle', 16);
    setGot(o);
    if (reducedMotion()) return setRead(true);
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    at(750, () => hear('slide'));
    at(1250, () => hear('paper'));
    at(2150, () => { hear('paper'); haptic('soft'); });
    at(3150, () => setRead(true));
  };
  return (
    <Stage label={label} onClose={onClose} className={read ? 'lt-reading' : got ? 'lt-opening' : 'lt-asking'}>
      {read && got ? <ReadLetter o={got} live onClose={onClose} /> : (
        <>
          <div className="lt-hero">
            <Envelope id={letter.id} big state={got ? 'opening' : 'shut'} seal={got ? <Seal id={letter.id} broken /> : (
              <button ref={seal} key={taps} type="button" className={`lt-tap${taps ? ' lt-hit' : ''}`} onClick={() => void tap()} aria-label={fmt(w.seal, { n: taps + 1 })} autoFocus={taps > 0}>
                <Seal id={letter.id} cracks={taps} />
              </button>
            )}>{label}</Envelope>
            {got && <div className="lt-fold" aria-hidden="true"><i /><i /><i /></div>}
          </div>
          {!got ? (
            <div className="lt-say">
              <p key={taps} aria-live="polite">{w.ask[taps]}</p>
              <p className="small">{w.only}</p>
              <button type="button" className="btn btn-ghost" onClick={onClose}>{w.notYet}</button>
            </div>
          ) : <button type="button" className="lt-skip" onClick={() => { timers.current.forEach(clearTimeout); setRead(true); }}>{w.skip}</button>}
        </>
      )}
    </Stage>
  );
}
