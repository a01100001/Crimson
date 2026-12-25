'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { reducedMotion } from '@/lib/fx';
import { findFilm } from '@/lib/films';
import { playMusic } from '@/lib/sound';
import { useApp } from '../AppContext';
import { NoFilm } from './Films';
import { closeRefusal, filmOn, startFilm, useShowing, type Showing } from './play';

/** One showing. A tap ends it, and so does anything that goes wrong. */
function Player({ show, label }: { show: Showing; label: string }) {
  const video = useRef<HTMLVideoElement>(null), box = useRef<HTMLDivElement>(null), born = useRef(0), over = useRef(false), music = useRef<(() => void) | undefined>(undefined);
  const [on, setOn] = useState(false), [out, setOut] = useState(false);
  const calm = !show.reel, stage = show.place === 'stage';
  const finish = useRef<(seen: boolean) => void>(() => undefined);
  finish.current = (seen) => {
    if (over.current) return;
    over.current = true;
    video.current?.pause();
    music.current?.();
    setOut(true);
    setTimeout(() => show.end(seen), seen && !calm ? 240 : 0);
  };

  useEffect(() => {
    let gone = false;
    show.claimed = true;
    over.current = false;
    born.current = performance.now();
    const hide = () => document.visibilityState === 'hidden' && finish.current(true);
    document.addEventListener('visibilitychange', hide);
    const timers: ReturnType<typeof setTimeout>[] = [];
    const v = video.current;
    if (!v) {
      timers.push(setTimeout(() => setOn(true), 900), setTimeout(() => finish.current(true), 4200));
    } else {
      // Silent, so no browser refuses to start it and no phone puts a player in its notifications.
      v.muted = true;
      if (show.from) v.currentTime = show.from;
      void v.play().catch(() => { if (!gone) finish.current(false); });
      timers.push(setTimeout(() => { if (!v.currentTime || v.currentTime === show.from) finish.current(false); }, 4000), setTimeout(() => finish.current(true), 30_000));
      const r = box.current?.getBoundingClientRect(), o = show.origin;
      if (stage && r?.width && box.current?.animate) {
        const start = o ? `translate(${o.left + o.width / 2 - r.left - r.width / 2}px, ${o.top + o.height / 2 - r.top - r.height / 2}px) scale(${o.width / r.width})` : 'scale(0.86)';
        box.current.animate([{ transform: start }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(0.2, 1.35, 0.4, 1)' });
      }
    }
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', hide);
      timers.forEach(clearTimeout);
      v?.pause();
      music.current?.();
    };
  }, [show, stage]);

  // Whoever was tapping fast to get here must not close it with the next tap.
  const skip = () => { if (performance.now() - born.current > (stage ? 900 : 400)) finish.current(true); };
  return (
    <div ref={box} className={`film${on ? ' film-on' : ''}${out ? ' film-out' : ''}`} role="img" aria-label={label} onClick={(e) => { e.stopPropagation(); skip(); }}>
      {calm ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={show.film.first} alt="" className="film-first" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={show.film.still} alt="" className="film-still" />
        </>
      ) : (
        <video
          ref={video}
          src={show.reel!.url}
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload="auto"
          onPlaying={(e) => { setOn(true); if (!music.current && show.reel?.music) music.current = playMusic(show.reel.music, e.currentTarget.currentTime); }}
          onEnded={() => finish.current(true)}
          onError={() => finish.current(false)}
          onTimeUpdate={(e) => { if (show.to && e.currentTarget.currentTime >= show.to) finish.current(true); }}
        />
      )}
    </div>
  );
}

/** Lies over the silhouette, in the same frame. */
export function FilmFrame({ label }: { label: string }) {
  const show = useShowing('frame');
  // leaving the screen ends it
  const last = useRef(show);
  last.current = show;
  useEffect(() => () => last.current?.end(true), []);
  return show && <div className="film-frame"><Player key={show.film.id} show={show} label={label} /></div>;
}

const ANSWER = 'dongu.films.answer';
/** Hers: he has answered the button she pressed, so he turns up on her screen. */
function useAnswer() {
  const { vault, meta, signals, tab, version } = useApp();
  const at = meta.role !== 'tracker' ? '' : signals.reduce((m, x) => (x.data.code === 'hot' && x.data.from === 'tracker' && (x.data.seenAt ?? '') > m ? x.data.seenAt! : m), '');
  useEffect(() => {
    if (!at || !findFilm(vault, 'him')) return;
    const look = () => {
      let last = '';
      try { last = localStorage.getItem(ANSWER) ?? ''; } catch { return true; }
      if (at <= last || Date.now() - Date.parse(at) > 24 * 3_600_000) return true;
      // Never over the pill, the calendar, the log or a game, and never while she is reading or typing.
      const sheet = document.querySelector('.fk-hot');
      if (!sheet && tab !== 'us' && tab !== 'fokus') return true;
      const busy = filmOn() || document.visibilityState === 'hidden' || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '') || [...document.querySelectorAll('[aria-modal="true"]')].some((d) => !d.contains(sheet));
      if (busy) return false;
      try { localStorage.setItem(ANSWER, at); } catch { return true; }
      void startFilm(vault, 'him', 'stage', { rule: 'answer' });
      return true;
    };
    if (look()) return;
    const again = setInterval(() => { if (look()) clearInterval(again); }, 1500);
    return () => clearInterval(again);
  }, [at, vault, tab, version]);
}

/** Over the whole screen, in front of everything but the pill. */
export function FilmStage() {
  const { s } = useApp();
  const show = useShowing('stage'), box = useRef<HTMLDivElement>(null);
  useAnswer();
  const last = useRef(show);
  last.current = show;
  useEffect(() => () => { last.current?.end(true); closeRefusal(); }, []);
  useEffect(() => {
    if (!show) return;
    const before = document.activeElement as HTMLElement | null, born = performance.now();
    box.current?.focus({ preventScroll: true });
    // caught here first, so that Escape doesn't close the sheet underneath as well
    const key = (e: KeyboardEvent) => {
      if (!['Escape', 'Enter', ' '].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat && performance.now() - born > 900) show.end(true);
    };
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('keydown', key, true); before?.focus?.({ preventScroll: true }); };
  }, [show]);
  const tap = () => box.current?.querySelector<HTMLElement>('.film')?.click();
  return <><NoFilm />{show && createPortal(
    <div ref={box} tabIndex={-1} className={`film-stage${reducedMotion() ? ' film-calm' : ''}`} role="dialog" aria-modal="true" aria-label={s.film.label} onClick={tap}>
      <Player key={show.film.id} show={show} label={s.film.label} />
      <span className="film-skip" aria-hidden="true">{s.film.skip}</span>
    </div>,
    document.body,
  )}</>;
}
