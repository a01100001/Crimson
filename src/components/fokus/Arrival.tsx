'use client';
import { useEffect, useRef, useState } from 'react';
import '@/fokus/teller.css';
import type { Arrival } from '@/fokus/arrival';
import { KNOCK } from '@/fokus/arrival';
import { FIRST_TALE } from '@/fokus/pace';
import type { FlashEngine } from '@/fokus/stage/flash';
import { haptic, reducedMotion } from '@/lib/fx';
import { NAV_ICONS } from '@/lib/content';
import { play } from '@/lib/sound';
import { todayLocal } from '@/lib/dates';
import { Icon } from '../Icon';
import { FokusScreen } from './FokusScreen';
import { loadModel, webgl } from './room';
import { useFokus } from './useFokus';

/** She has never seen him: he is still outside. */
export const outside = (f: Pick<ReturnType<typeof useFokus>, 'her' | 'state'>) => f.her && !f.state.arrived && !f.state.met;

export function Doorstep({ onIn, onLater }: { onIn: (tell: boolean) => void; onLater: () => void }) {
  const f = useFokus();
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onIn);
  done.current = onIn;
  const later = useRef(onLater);
  later.current = onLater;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && later.current();
    document.addEventListener('keydown', key);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = o;
      before?.focus?.();
    };
  }, []);

  useEffect(() => {
    let gone = false;
    let eng: FlashEngine | undefined;
    let scene: Arrival | undefined;
    const start = async (three: boolean) => {
      const { Arrival } = await import('@/fokus/arrival');
      let engine: (() => FlashEngine) | undefined;
      if (three) {
        const [F, buf] = await Promise.all([import('@/fokus/stage/flash'), loadModel()]);
        if (gone) return;
        eng = new F.FlashEngine(buf, (navigator.hardwareConcurrency || 8) <= 4 ? 8 : 11);
        engine = () => eng!;
      }
      if (gone || !root.current) return;
      scene = new Arrival(root.current, {
        engine,
        still: (i) => ['/fokus/door/shut.webp', '/fokus/door/late.webp', '/fokus/door/sock.webp', '/fokus/door/eyes.webp'][i],
        reduced: reducedMotion(),
        knock: () => { play('knock'); haptic('soft'); },
        open: () => { play('whoosh'); haptic('success'); },
        onIn: (tell) => done.current(tell),
      });
    };
    void start(webgl()).catch(() => (gone ? undefined : start(false)));
    return () => {
      gone = true;
      scene?.dispose();
      eng?.dispose();
    };
  }, []);

  return (
    <div ref={box} tabIndex={-1} className="fk-doorstep" role="dialog" aria-modal="true" aria-label={f.s.fokus.door}>
      <div ref={root} className="fk-door-root" lang="en" dir="ltr" />
      <button type="button" className="icon-btn fk-door-x" onClick={onLater} aria-label={f.s.fokus.later}><Icon d={NAV_ICONS.close} /></button>
    </div>
  );
}

/** His tab. The first time, he has to be let in. */
export function FokusTab() {
  const f = useFokus();
  const [first, setFirst] = useState(false);
  if (!outside(f)) return <FokusScreen first={first ? FIRST_TALE : undefined} />;
  return (
    <main className="screen">
      <Doorstep
        onLater={() => f.go('today')}
        onIn={(tell) => {
          setFirst(tell);
          void f.update((x) => ({ ...x, arrived: new Date().toISOString(), offer: { date: todayLocal(), id: FIRST_TALE }, ...(tell ? { begun: { id: FIRST_TALE, at: new Date().toISOString() } } : {}) }));
        }}
      />
    </main>
  );
}

/** ... until then he knocks, quietly, whenever she is on Today. */
export function Knock() {
  const f = useFokus();
  const [on, setOn] = useState(false);
  const wait = outside(f) && f.tab === 'today';
  useEffect(() => {
    if (!wait) return setOn(false);
    const id = setInterval(() => {
      if (document.querySelector('.backdrop')) return; // she has something open; he can wait
      clearInterval(id);
      setOn(true);
      play('knock');
      haptic('soft');
    }, 5000);
    return () => clearInterval(id);
  }, [wait]);
  if (!on) return null;
  return (
    <aside className="fk-peek fk-peek-l fk-knock" aria-label={f.s.fokus.door}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <button type="button" className="fk-knock-door" aria-label={f.s.fokus.openDoor} onClick={() => f.go('fokus')}><img src="/fokus/door/shut.webp" alt="" width={84} height={112} /></button>
      <div className="fk-peek-say">
        <button type="button" className="fk-peek-x" aria-label={f.s.fokus.later} onClick={() => setOn(false)}><Icon d={NAV_ICONS.close} size={16} /></button>
        <p lang="en" dir="ltr" role="status">{KNOCK}</p>
        <div className="wrap"><button type="button" className="fk-peek-b" onClick={() => f.go('fokus')}>{f.s.fokus.openDoor}</button></div>
      </div>
    </aside>
  );
}
