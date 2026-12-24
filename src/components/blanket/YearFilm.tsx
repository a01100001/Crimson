'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './blanket.css';
import { fmt } from '@/i18n';
import { FOKUS_PREFS } from '@/lib/types';
import { reducedMotion } from '@/lib/fx';
import { gather, type Premiere, type YearData } from '@/lib/yearfilm';
import { okImage } from '../fokus/HotSheet';
import { useFokus } from '../fokus/useFokus';
import { makeFilm, makeGrain, projector, type Cast, type Pic, type Scene } from './film';
import { startTune, type Tune } from './tune';
import { WORDS } from './words';

const image = (src: string) => new Promise<Pic | undefined>((ok) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => ok(undefined);
  i.src = src;
});

/** Plays the scenes one after another. The left side goes back, the right side goes on. */
export function FilmPlayer({ data, cast, onClose }: { data: YearData; cast: Cast; onClose: () => void }) {
  const { lang, s } = useFokus();
  const W = WORDS[lang];
  const scenes = useMemo<Scene[]>(() => makeFilm(data, cast), [data, cast]);
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const bars = useRef<HTMLDivElement>(null);
  const tune = useRef<Tune | null>(null);
  const at = useRef({ i: 0, t: 0 });
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const still = useMemo(() => reducedMotion(), []);
  const hold = useRef(false);
  hold.current = paused;
  const close = useRef(onClose);
  close.current = onClose;

  const music = () => {
    tune.current?.stop();
    tune.current = startTune(scenes.reduce((n, x) => n + x.secs, 0));
  };
  const jump = (n: number) => {
    if (n < 0) n = 0;
    if (n >= scenes.length) return;
    if (over) { setOver(false); music(); }
    at.current = { i: n, t: 0 };
    setI(n);
  };
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = o;
      tune.current?.stop();
      before?.focus?.();
    };
  }, []);
  useEffect(() => {
    music();
    // once: the box is wound up when the lights go down
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => tune.current?.pause(paused), [paused]);
  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && setPaused(true);
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, []);

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    const grain = makeGrain();
    let raf = 0, last = 0, total = 0;
    const paint = () => {
      const w = c.clientWidth || 360, h = c.clientHeight || 640, r = Math.min(2, window.devicePixelRatio || 1);
      if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
      const { i: n, t } = at.current, x = scenes[n];
      g.setTransform(r, 0, 0, r, 0, 0);
      g.globalAlpha = 1;
      x.draw(g, w, h, still ? x.secs : t);
      projector(g, w, h, still ? 0 : total, grain);
      // from one to the next through the dark
      const dark = still ? 0 : Math.max(n ? 1 - t / 0.35 : 0, n < scenes.length - 1 ? 1 - (x.secs - t) / 0.3 : 0);
      if (dark > 0) { g.fillStyle = `rgba(20,8,26,${Math.min(1, dark)})`; g.fillRect(0, 0, w, h); }
      bars.current?.childNodes.forEach((b, k) => (b as HTMLElement).style.setProperty('--k', String(k < n ? 1 : k > n ? 0 : Math.min(1, t / x.secs))));
    };
    const tick = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (!hold.current) {
        total += dt;
        const x = scenes[at.current.i];
        at.current.t += dt;
        if (at.current.t >= x.secs) {
          if (at.current.i < scenes.length - 1) { at.current = { i: at.current.i + 1, t: 0 }; setI(at.current.i); } else { at.current.t = Math.min(at.current.t, x.secs + 600); setOver(true); }
        }
        paint();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scenes, still]);

  const film = (
    <div ref={box} tabIndex={-1} className="yf" role="dialog" aria-modal="true" aria-label={fmt(W.filmOf, { year: data.premiere.year })} onKeyDown={(e) => {
      if (e.key === 'Escape') close.current();
      if (e.key === 'ArrowRight') jump(at.current.i + 1);
      if (e.key === 'ArrowLeft') jump(at.current.i - 1);
    }}>
      <div className="yf-frame">
        <canvas ref={cv} aria-hidden="true" />
        <p className="sr-only" aria-live="polite" lang="en" dir="ltr">{scenes[i].cap}</p>
        <button type="button" className="yf-side back" aria-label={W.back} onClick={() => jump(i - 1)} />
        <button type="button" className="yf-side next" aria-label={W.next} onClick={() => jump(i + 1)} />
        <div ref={bars} className="yf-bars" aria-hidden="true">{scenes.map((x) => <i key={x.id} />)}</div>
        <div className="yf-top">
          <button type="button" aria-label={paused ? W.go : W.pause} onClick={() => setPaused(!paused)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={paused ? 'M7 4.5v15l12-7.5z' : 'M7 5h3.500v14H7z M13.500 5H17v14h-3.500z'} /></svg>
          </button>
          <button type="button" aria-label={s.common.close} onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {over && (
          <div className="yf-end">
            <button type="button" onClick={() => jump(0)}>{W.again}</button>
            <button type="button" onClick={onClose}>{s.common.close}</button>
          </div>
        )}
      </div>
    </div>
  );
  return createPortal(film, document.body);
}

/** Fetches what the film needs from this phone's own records, and then plays it. */
export function YearFilm({ premiere, onClose }: { premiere: Premiere; onClose: () => void }) {
  const { vault, meta, prefs, names } = useFokus();
  const [ready, setReady] = useState<{ data: YearData; cast: Cast } | null>(null);
  useEffect(() => {
    let on = true;
    void (async () => {
      const data = gather(vault, premiere, { role: meta.role, shareHot: { ...FOKUS_PREFS, ...prefs.fokus }.shareHot });
      const photos: Record<string, Pic> = {};
      for (const id of data.evenings.flatMap((e) => (e.photo ? [e.photo] : []))) {
        const x = await vault.read('fokusImage', id);
        const pic = x && okImage(x.dataUrl) ? await image(x.dataUrl) : undefined;
        if (pic) photos[id] = pic;
      }
      const [brag, laugh] = await Promise.all([image('/fokus/faces/brag.webp'), image('/fokus/faces/laugh.webp')]);
      const font = getComputedStyle(document.documentElement).getPropertyValue('--head').trim() || 'Georgia, serif';
      if (on) setReady({ data, cast: { her: names.her, him: names.him, faces: { brag, laugh }, photos, font } });
    })();
    return () => {
      on = false;
    };
    // the film is of the moment that somebody pressed play
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [premiere.day]);
  return ready && <FilmPlayer data={ready.data} cast={ready.cast} onClose={onClose} />;
}
