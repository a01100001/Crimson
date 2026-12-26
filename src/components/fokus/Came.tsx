'use client';
import { useEffect, useRef, useState } from 'react';
import { clearBadge, takeCame, type Came as Note } from '@/lib/came';
import { burst } from '@/lib/fx';

/** Whoever taps a notification finds him there with the thing in his paws, as big as the phone. */
export function Came() {
  const [note, setNote] = useState<Note | null>(null);
  const box = useRef<HTMLDivElement>(null), fox = useRef<HTMLImageElement>(null);
  useEffect(() => {
    let on = true;
    const look = async () => {
      if (document.hidden) return;
      void clearBadge();
      const x = await takeCame();
      if (!x || !on) return;
      // the address may have got lost on the way
      if (/[?&]tab=/.test(x.url) && !location.search.includes('tab=')) navigator.serviceWorker?.dispatchEvent(new MessageEvent('message', { data: { type: 'open', url: x.url } }));
      if (x.pic) setNote(x);
    };
    const go = () => void look();
    go();
    document.addEventListener('visibilitychange', go);
    window.addEventListener('focus', go);
    navigator.serviceWorker?.addEventListener('message', go);
    return () => {
      on = false;
      document.removeEventListener('visibilitychange', go);
      window.removeEventListener('focus', go);
      navigator.serviceWorker?.removeEventListener('message', go);
    };
  }, []);
  useEffect(() => { if (note) box.current?.focus(); }, [note]);
  if (!note) return null;
  const close = () => setNote(null);
  return (
    <div ref={box} className={`came came-${note.pic}`} role="dialog" aria-modal="true" aria-label="Foküs" tabIndex={-1} lang="en" dir="ltr" onClick={close} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <p className="came-says">{note.line}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={fox} src={`/fokus/notes/${note.pic}-1b.webp`} alt="" width={640} height={720} onLoad={() => { if (note.pic === 'kiss') burst(fox.current, 'kisses', 14); else if (note.pic === 'gift') burst(fox.current, 'confetti', 26); }} />
      <button type="button" className="came-go">Show me</button>
    </div>
  );
}
