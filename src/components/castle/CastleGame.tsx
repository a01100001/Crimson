'use client';
// The castle game inside the app. It covers the screen while it is open and
// asks for nothing but a way out: <CastleGame onExit={...} />.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '@/game/castle.css';
import { mountCastle, type Castle } from '@/game/castle';
import { WORDS } from '@/game/words';
import { chestOpened, openChest, packChest, readPrize, readProgress, saveProgress } from '@/lib/castle';
import { reducedMotion } from '@/lib/fx';
import { packDay } from '@/lib/pill';
import { useApp } from '../AppContext';
import { Sheet } from '../fokus/Sheet';
import { useDoses } from '../Pill';

export function CastleGame({ onExit, onReady }: { onExit: () => void; onReady?: (c: Castle) => void }) {
  const { vault, meta, theme, lang, prefs, today, go, version } = useApp();
  const w = WORDS[lang];
  const his = meta.role === 'partner';
  const root = useRef<HTMLDivElement>(null);
  const castle = useRef<Castle | null>(null);
  const [packing, setPacking] = useState(false);

  // The pill comes first: from pill time on, one line stays on top until it is logged.
  const doses = useDoses();
  const pill = !his && prefs.pill?.enabled ? prefs.pill : undefined;
  const logged = doses.some((d) => d.date === today);
  const [minute, setMinute] = useState(() => new Date().toTimeString().slice(0, 5));
  useEffect(() => {
    const id = setInterval(() => setMinute(new Date().toTimeString().slice(0, 5)), 20_000);
    return () => clearInterval(id);
  }, []);
  const due = !!pill && !logged && packDay(pill, today).pillDue && minute >= pill.time;

  const prize = (his ? undefined : chestOpened(vault)) ?? readPrize(vault);
  const leave = useRef(onExit);
  leave.current = onExit;
  useEffect(() => {
    if (!root.current) return;
    const c = mountCastle(root.current, {
      theme: theme.id,
      words: w,
      rtl: lang === 'ar',
      reduced: reducedMotion(),
      progress: readProgress(vault, meta.role),
      prize,
      his,
      notice: due ? { text: w.pillText, button: w.pillGo } : null,
      face: (f) => `/fokus/faces/${f}.webp`,
      onProgress: (p) => void saveProgress(vault, meta.role, p),
      onChest: () => { if (!his) void openChest(vault); },
      onPack: () => setPacking(true),
      onNotice: () => { leave.current(); go('today'); },
      onExit: () => leave.current(),
    });
    castle.current = c;
    onReady?.(c);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = o;
      castle.current = null;
      c.dispose();
    };
    // built once; everything that changes later is passed on below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => castle.current?.update({ theme: theme.id, words: w, rtl: lang === 'ar' }), [theme.id, w, lang]);
  useEffect(() => castle.current?.update({ prize }), [prize]);
  useEffect(() => castle.current?.update({ notice: due ? { text: w.pillText, button: w.pillGo } : null }), [due, w]);
  useEffect(() => castle.current?.update({ progress: readProgress(vault, meta.role) }), [vault, version, meta.role]);

  // straight under <body>: a screen that is still sliding in would trap it
  return createPortal(
    <>
      <section className="cg-full" aria-label={w.title}><div ref={root} /></section>
      {packing && <Pack onClose={() => setPacking(false)} />}
    </>,
    document.body,
  );
}

function Pack({ onClose }: { onClose: () => void }) {
  const { vault, lang, s, toast } = useApp();
  const w = WORDS[lang];
  const opened = chestOpened(vault);
  const [text, setText] = useState(() => readPrize(vault));
  return (
    <Sheet title={w.packTitle} onClose={onClose}>
      <p className="sub">{opened ? w.packLate : w.packSub}</p>
      {opened ? <p className="note-text" dir="auto">{opened}</p> : (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void packChest(vault, text).then(() => { toast(s.common.saved); onClose(); }); }}>
          <label className="sr-only" htmlFor="chest-text">{w.packTitle}</label>
          <textarea id="chest-text" className="input" dir="auto" maxLength={300} placeholder={w.packPh} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="btn" disabled={!text.trim()}>{w.packSave}</button>
        </form>
      )}
    </Sheet>
  );
}
