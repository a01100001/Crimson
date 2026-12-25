'use client';
import { useEffect, useState } from 'react';
import { newerBuild, refresh } from '@/lib/fresh';
import { useApp } from './AppContext';

const EVERY = 15 * 60_000;

/** An app that is never closed never asks for a new version by itself: a tab
 * stays open, and a phone only wakes the old page up. So this asks, when the app
 * comes back to the front and now and then, and says so in one line. It never
 * reloads by itself; she may be in the middle of something. */
export function Fresh() {
  const { s } = useApp();
  const [there, setThere] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (there) return;
    let live = true;
    let last = 0;
    const ask = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 60_000) return;
      last = Date.now();
      void newerBuild().then((yes) => live && yes && setThere(true));
    };
    ask();
    const id = setInterval(ask, EVERY);
    document.addEventListener('visibilitychange', ask);
    window.addEventListener('focus', ask);
    return () => {
      live = false;
      clearInterval(id);
      document.removeEventListener('visibilitychange', ask);
      window.removeEventListener('focus', ask);
    };
  }, [there]);
  if (!there) return null;
  return (
    <div className="fresh" role="status">
      <button type="button" disabled={busy} onClick={() => { setBusy(true); void refresh(); }}>
        <span>{s.fresh.line}</span>
        <b>{s.fresh.get}</b>
      </button>
    </div>
  );
}
