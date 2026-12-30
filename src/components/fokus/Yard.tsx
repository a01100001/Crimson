'use client';
// His back garden. He goes out, and she goes after him.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '@/fokus/yard/yard.css';
import { NAV_ICONS } from '@/lib/content';
import { haptic, reducedMotion } from '@/lib/fx';
import { CURTAIN, nextAfter, POSTER } from '@/fokus/yard/curtain';
import { outdoors, sceneAt } from '@/fokus/yard/plan';
import { parseYard, type Activity } from '@/fokus/yard/script';
import type { Yard as Garden, Scene } from '@/fokus/yard/yard';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';

let acts: Promise<Activity[]> | undefined;
export const loadYard = () => (acts ??= import('@/fokus/data/yard.json').then((m) => parseYard((m.default as { src: string }).src)));

interface Props {
  /** he left a moment ago: we see him walk */
  fresh: boolean;
  rain: boolean;
  say: (keys: [string, number][]) => { text: string } | null;
  onClose: () => void;
  onCall?: () => void;
  /** she wants to walk there herself */
  onWalk?: () => void;
  /** the evening that it called her: he has something to say about that first */
  hello?: string;
  /** for the preview: this one, in this light */
  only?: string;
  scene?: Partial<Scene>;
  /** for the preview: a new number skips to the end of the trip */
  skip?: number;
  /** today is a tournament, or the day before one */
  cup?: { look: 'eve' | 'day'; id: string };
  /** one he said yes to on his phone, waiting for her */
  trip?: { id: string; kind: string; what?: string };
  /** she has been there for it */
  onSeen?: (x: { fest?: string; trip?: string }) => void;
}

/** how a trip ends: '' playing, 'close' the picture shuts on him, 'card' the black and the words, 'open' back to the garden */
type Curtain = '' | 'close' | 'card' | 'open';

/** how much garden she sees: the picture's own pixels, about as many each way */
const SEEN = 360;
const KEY = 'fk-yard-near';
const readNear = () => { try { const n = Number(localStorage.getItem(KEY)); return n >= 0.4 && n <= 4 ? n : 1; } catch { return 1; } };

export function Yard({ say, onClose, onCall, onWalk, only, scene, hello, skip, cup, trip, onSeen, ...at }: Props) {
  const { s } = useApp();
  // as it was when she came out: the page behind may change its mind, the scene must not start again
  const [{ fresh, rain }] = useState(at);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const yard = useRef<Garden | null>(null);
  const [text, setText] = useState<{ t: string; who?: string } | null>(null);
  const turns = useRef<Record<string, number>>({});
  const hush = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const caught = useRef(0);
  // 1 is where it starts, more is closer; this phone remembers it
  const near = useRef(1);
  const scale = useRef<{ now: number; low: number; high: number; base: number }>({ now: 1, low: 1, high: 1, base: 1 });
  const [edge, setEdge] = useState<'' | 'in' | 'out'>('');
  const fit = useRef<() => void>(() => undefined);
  const zoom = useCallback((by: number) => {
    const c = scale.current, k = Math.max(c.low, Math.min(c.high, c.now + by));
    if (k === c.now) return;
    near.current = k / c.base;
    try { localStorage.setItem(KEY, String(near.current)); } catch { /* private mode */ }
    fit.current();
  }, []);
  const posterOpen = useRef(false);
  const endRef = useRef<() => void>(() => undefined);
  const close = useRef(onClose);
  close.current = onClose;
  const tell = useCallback((t: string, who?: string) => {
    setText({ t, who });
    clearTimeout(hush.current);
    hush.current = setTimeout(() => setText(null), 2600 + t.length * 62);
  }, []);
  const look = JSON.stringify(scene ?? {});
  const fest = scene?.fest ?? cup?.look;
  // what this visit is for, decided once: the page behind may change its mind
  const [why] = useState(() => ({ trip: !only && cup?.look !== 'day' ? trip : undefined, cup: !only ? cup : undefined }));
  const seenOnce = useRef(onSeen);
  seenOnce.current = onSeen;
  // once a visit: when he has done what he came out to do, the film ends
  const [curtain, setCurtain] = useState<Curtain>('');
  const [after, setAfter] = useState('');
  const [poster, setPoster] = useState(false);
  const ended = useRef(false);
  const spot = useRef<[number, number]>([0.5, 0.5]);
  const reducedNow = useRef(false);
  const end = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    spot.current = yard.current?.foxAt ?? [0.5, 0.5];
    setText(null);
    setAfter(nextAfter(fest));
    setCurtain(reducedNow.current ? 'card' : 'close');
  }, [fest]);
  useEffect(() => {
    if (curtain !== 'close') return;
    const id = setTimeout(() => setCurtain('card'), 1500);
    return () => clearTimeout(id);
  }, [curtain]);
  endRef.current = end;
  posterOpen.current = poster;
  // the preview may skip to the end
  useEffect(() => { if (!skip) return; ended.current = false; end(); }, [skip, end]);
  const again = () => { haptic('soft'); setCurtain(reducedNow.current ? '' : 'open'); };
  useEffect(() => {
    if (curtain !== 'open') return;
    const id = setTimeout(() => setCurtain(''), 1000);
    return () => clearTimeout(id);
  }, [curtain]);
  const hold = useRef(0); // nobody talks over that
  useEffect(() => {
    if (!hello) return;
    const id = setTimeout(() => { hold.current = Date.now() + 2600 + hello.length * 62; tell(hello); }, 1500);
    return () => clearTimeout(id);
  }, [hello, tell]);

  useEffect(() => {
    const el = canvas.current, root = box.current;
    if (!el || !root) return;
    const reduced = reducedMotion();
    reducedNow.current = reduced;
    let gone = false, raf = 0, last = 0, owed = 0, img: ImageData | undefined, timer: ReturnType<typeof setInterval> | undefined;
    let list: Activity[] = [];
    let make: ((w: number, h: number) => Garden) | undefined, span: [number, number] = [368, 420];
    near.current = readNear();
    let tripOut = false;
    const pick = () => {
      const at = sceneAt(new Date());
      const t = !tripOut && why.trip ? list.find((a) => a.id === `trip-${why.trip!.kind}`) : undefined;
      if (t) { tripOut = true; seenOnce.current?.({ trip: why.trip!.id }); return t; }
      const a = (only && list.find((x) => x.id === only)) || outdoors(list, at.date, at.minutes, fest);
      if (a.kind === 'fest' && why.cup?.look === 'day') seenOnce.current?.({ fest: why.cup.id });
      return a;
    };
    const g = el.getContext?.('2d') ?? null;
    const paint = () => {
      const y = yard.current;
      if (!y || !g || !img) return;
      img.data.set(new Uint8ClampedArray(y.draw().d.buffer));
      g.putImageData(img, 0, 0);
    };
    const size = () => {
      if (!make) return;
      const dpr = Math.min(4, window.devicePixelRatio || 1), W = root.clientWidth * dpr, H = root.clientHeight * dpr;
      // whole pixels only: they stay square and sharp. Never more picture than there is world
      const base = Math.max(1, Math.round(Math.sqrt(W * H) / SEEN)), low = Math.max(1, Math.ceil(W / span[0]), Math.ceil(H / span[1])), high = Math.max(low, base * 3);
      const k = Math.max(low, Math.min(high, Math.round(base * near.current)));
      scale.current = { now: k, low, high, base };
      setEdge(k <= low ? 'out' : k >= high ? 'in' : '');
      const w = Math.max(60, Math.ceil(W / k)), h = Math.max(60, Math.ceil(H / k));
      const old = yard.current;
      if (old?.w === w && old.h === h) return;
      el.width = w; el.height = h;
      el.style.width = `${(w * k) / dpr}px`; el.style.height = `${(h * k) / dpr}px`;
      if (g && typeof ImageData !== 'undefined') img = new ImageData(w, h);
      if (old) { old.resize(w, h); paint(); return; }
      const y = make(w, h);
      yard.current = y;
      y.onSay = (l, who) => { if (Date.now() > hold.current) tell(l.replace('{news}', why.trip?.what ?? trip?.what ?? '…'), who); };
      // the last line has been said: give her time to read it, then the curtain
      y.onLoop = () => { if (!ended.current) setTimeout(() => { if (!gone) endRef.current(); }, 3600); };
      y.start(pick(), fresh);
      if (!fresh && !reduced) y.cam = [86, 150];
      paint();
    };
    const frame = (now: number) => {
      raf = 0;
      if (gone || document.hidden) return;
      owed += last ? Math.min(100, now - last) : 16;
      last = now;
      // thirty pictures a second are plenty for a pixel fox
      if (owed >= 31) { yard.current?.update(Math.min(0.08, owed / 1000)); owed = 0; paint(); }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && !gone && !document.hidden && !reduced) { last = 0; raf = requestAnimationFrame(frame); } };
    void Promise.all([import('@/fokus/yard/yard'), loadYard()]).then(([m, a]) => {
      if (gone) return;
      list = a;
      const at = sceneAt(new Date());
      span = m.SPAN;
      make = (w, h) => new m.Yard(w, h, { season: at.season, hour: at.hour, rain, reduced, ...(fest ? { fest } : {}), ...(JSON.parse(look) as Partial<Scene>) });
      size();
      if (reduced) timer = setInterval(() => { if (!document.hidden) { yard.current?.update(0.5); paint(); } }, 500);
      else wake();
    });
    const watch = setInterval(() => { const y = yard.current; if (y && list.length && y.looping) { const n = pick(); if (n.id !== y.activity?.id) y.change(n); } }, 5000);
    fit.current = size;
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', wake);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (posterOpen.current) setPoster(false); else close.current(); } else if (e.key === '+' || e.key === '=') zoom(1); else if (e.key === '-') zoom(-1); };
    let turned = 0;
    const wheel = (e: WheelEvent) => { e.preventDefault(); turned += e.deltaY; if (Math.abs(turned) >= 60) { zoom(turned > 0 ? -1 : 1); turned = 0; } };
    root.addEventListener('wheel', wheel, { passive: false });
    document.addEventListener('keydown', key);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    root.focus();
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      clearInterval(timer);
      clearInterval(watch);
      clearTimeout(hush.current);
      window.removeEventListener('resize', size);
      document.removeEventListener('visibilitychange', wake);
      document.removeEventListener('keydown', key);
      root.removeEventListener('wheel', wheel);
      document.body.style.overflow = o;
      yard.current = null;
    };
  }, [fresh, rain, only, look, tell, zoom, fest, why]);

  // one finger drags the view, two fingers change how near it is, a tap touches something
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef({ far: 0, apart: 0 });
  const apart = () => { const [a, b] = [...fingers.current.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!fingers.current.size) drag.current = { far: 0, apart: 0 };
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size === 2) drag.current = { far: 99, apart: apart() };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = fingers.current.get(e.pointerId), d = drag.current;
    if (!p) return;
    const n = fingers.current.size, dx = (e.clientX - p.x) / n, dy = (e.clientY - p.y) / n;
    p.x = e.clientX; p.y = e.clientY;
    d.far += Math.hypot(dx, dy);
    if (d.far > 8) yard.current?.pan(-dx / per(), -dy / per());
    if (n !== 2 || !d.apart) return;
    // far enough for the next whole step?
    const a = apart(), { now: k, low, high } = scale.current, q = a / d.apart;
    if (q > (k + 0.6) / k && k < high) { zoom(1); d.apart = a; }
    else if (q < (k - 0.6) / k && k > low) { zoom(-1); d.apart = a; }
  };
  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const had = fingers.current.delete(e.pointerId);
    if (had && !fingers.current.size && drag.current.far <= 8 && e.type === 'pointerup') tap(e.clientX, e.clientY);
  };
  const per = () => { const y = yard.current, el = canvas.current; return y && el ? el.getBoundingClientRect().width / y.w : 1; };
  const tap = (cx: number, cy: number) => {
    const y = yard.current, r = canvas.current?.getBoundingClientRect();
    if (!y || !r || curtain) return;
    const what = y.tap((cx - r.left) / per(), (cy - r.top) / per());
    if (what) haptic('soft');
    if (what === 'fox') {
      if (!y.catch() || !y.activity) return;
      const c = y.activity.caught;
      tell(c[caught.current++ % c.length]);
    } else if (what?.startsWith('who:')) {
      const id = what.slice(4), l = y.activity?.replies[id] ?? [], n = turns.current[id] ?? 0;
      turns.current[id] = n + 1;
      if (l.length) tell(l[n % l.length], y.activity?.names[id] ?? id);
    } else if (what === 'poster') {
      setPoster(true);
    } else if (what) {
      const l = say([[`yard.${what}`, 1]]);
      if (l) tell(l.text);
    }
  };

  return createPortal(
    <div ref={box} className={`yd${curtain ? ` yd-c-${curtain}` : ''}`} style={{ '--cx': `${spot.current[0] * 100}%`, '--cy': `${spot.current[1] * 100}%` } as React.CSSProperties} role="dialog" aria-modal="true" aria-label={s.fokus.yard} tabIndex={-1}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={s.fokus.yard}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <div className="yd-top">
        <div className="yd-say" lang="en" dir="ltr" aria-live="polite">{text && <p key={text.t} className={text.who ? 'yd-other' : undefined}>{text.who && <b>{text.who}</b>}{text.t}</p>}</div>
        <button type="button" className="yd-x" onClick={onClose} aria-label={s.fokus.yardIn}><Icon d={NAV_ICONS.close} /></button>
      </div>
      <div className="yd-zoom">
        <button type="button" onClick={() => zoom(1)} disabled={edge === 'in'} aria-label={s.fokus.yardNear}><Icon d="M12 5v14M5 12h14" /></button>
        <button type="button" onClick={() => zoom(-1)} disabled={edge === 'out'} aria-label={s.fokus.yardFar}><Icon d="M5 12h14" /></button>
      </div>
      {poster && (
        <div className="yd-poster" role="dialog" aria-label={POSTER.head} lang="en" dir="ltr" onClick={() => setPoster(false)}>
          <div className="yd-bill">
            <b>{POSTER.head}</b>
            <i>{fest === 'day' ? POSTER.day : POSTER.eve}</i>
            <ul>{POSTER.rows.map((x) => <li key={x}>{x}</li>)}</ul>
            <span>{POSTER.judge}</span>
            <small>{POSTER.small}</small>
          </div>
        </div>
      )}
      {curtain && (
        <div className="yd-end" aria-live="polite">
          <i className="yd-bar" /><i className="yd-bar yd-bar2" />
          {(curtain === 'card') && (
            <div className="yd-card" lang="en" dir="ltr">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 13c-3 0-5 2.6-5 4.6 0 1.6 1.4 2.4 2.8 2.4 1 0 1.5-.5 2.2-.5s1.2.5 2.2.5c1.4 0 2.8-.8 2.8-2.4 0-2-2-4.6-5-4.6zM6.2 11.6a1.9 2.4 0 1 0 0-.1zM9.6 8a1.9 2.5 0 1 0 0-.1zM14.4 8a1.9 2.5 0 1 0 0-.1zM17.8 11.6a1.9 2.4 0 1 0 0-.1z" /></svg>
              <h2>{CURTAIN.title}</h2>
              <p>{CURTAIN.sub}</p>
              <em>{after}</em>
              <div className="yd-card-go">
                <button type="button" onClick={again}>{s.fokus.yardMore}</button>
                <button type="button" onClick={onClose}>{s.fokus.yardIn}</button>
              </div>
            </div>
          )}
        </div>
      )}
      {(onCall || onWalk) && !curtain && (
        <div className="yd-foot">
          {onWalk && <button type="button" onClick={onWalk}>{s.fokus.yardWalk}</button>}
          {onCall && <button type="button" onClick={onCall}>{s.fokus.yardCall}</button>}
        </div>
      )}
    </div>,
    document.body,
  );
}
