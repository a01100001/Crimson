'use client';
import { useEffect, useRef, useState } from 'react';
import { decide, isBusy, newer, refresh, tries, watchChunks, type Moment } from '@/lib/fresh';
import { getLock } from '@/lib/lock';
import { useApp } from './AppContext';

const EVERY = 15 * 60_000;

/** An app that is never closed never asks for a new version by itself: a tab
 * stays open, and a phone only wakes the old page up. So this asks when the app
 * opens, when it comes back to the front, when the internet comes back and every
 * quarter of an hour, and takes the new version by itself at a quiet moment (see
 * decide in lib/fresh). When she is in the middle of something it waits, and the
 * one line says there is a newer one, for a tap if she wants it sooner. */
export function Fresh() {
  const { s, tab } = useApp();
  const [there, setThere] = useState('');
  const [going, setGoing] = useState(false);
  const where = useRef(tab);
  where.current = tab;

  useEffect(() => watchChunks(() => where.current), []);

  useEffect(() => {
    let live = true, last = 0, touchedAt = 0, hiddenAt: number | null = null, known = '';
    const loaded = Date.now() - performance.now();
    const touch = () => void (touchedAt = Date.now());
    const lockAfter = () => {
      const l = getLock();
      return l.kind === 'none' ? null : l.afterMs;
    };
    const go = (to: string) => {
      live = false;
      setGoing(true);
      void refresh(where.current, to);
    };
    const weigh = (to: string, when: Moment['when'], from: number, away: number) => {
      const d = decide({ when, newer: !!to, busy: isBusy(), touched: touchedAt >= from, since: Date.now() - loaded, away, lockAfter: lockAfter(), tries: tries(to) });
      if (d === 'now') go(to);
      else if (d === 'later') setThere(to);
    };
    const look = async (when: Moment['when'], from: number, away = 0) => {
      if (document.visibilityState !== 'visible') return;
      if (when === 'tick' && Date.now() - last < 60_000) return;
      last = Date.now();
      const to = await newer();
      if (!live) return;
      known = to;
      weigh(to, when, from, away);
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') return void (hiddenAt = Date.now());
      const back = Date.now(), away = hiddenAt === null ? 0 : back - hiddenAt;
      hiddenAt = null;
      // already known to be there: at once, before she has started on anything
      if (known) weigh(known, 'back', back, away);
      if (live) void look('back', back, away);
    };
    const tick = () => void look('tick', Date.now());
    void look('open', loaded);
    const id = setInterval(tick, EVERY);
    for (const e of ['pointerdown', 'keydown'] as const) window.addEventListener(e, touch, true);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', tick);
    window.addEventListener('focus', tick);
    return () => {
      live = false;
      clearInterval(id);
      for (const e of ['pointerdown', 'keydown'] as const) window.removeEventListener(e, touch, true);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', tick);
      window.removeEventListener('focus', tick);
    };
  }, []);

  if (going) return <div className="fresh-going" role="status">{s.fresh.going}</div>;
  if (!there) return null;
  return (
    <div className="fresh" role="status">
      <button type="button" onClick={() => { setGoing(true); void refresh(where.current, there); }}>
        <span>{s.fresh.line}</span>
        <b>{s.fresh.get}</b>
      </button>
    </div>
  );
}
