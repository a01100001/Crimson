'use client';
// His back garden. He goes out, and she goes after him.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '@/fokus/yard/yard.css';
import { NAV_ICONS } from '@/lib/content';
import { haptic, reducedMotion } from '@/lib/fx';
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
  /** for the preview: this one, in this light */
  only?: string;
  scene?: Partial<Scene>;
}

/** how wide the picture is, in its own pixels */
const WIDE = 186;

export function Yard({ say, onClose, onCall, only, scene, ...at }: Props) {
  const { s } = useApp();
  // as it was when she came out: the page behind may change its mind, the scene must not start again
  const [{ fresh, rain }] = useState(at);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const yard = useRef<Garden | null>(null);
  const [text, setText] = useState('');
  const hush = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const caught = useRef(0);
  const close = useRef(onClose);
  close.current = onClose;
  const tell = useCallback((t: string) => {
    setText(t);
    clearTimeout(hush.current);
    hush.current = setTimeout(() => setText(''), 2600 + t.length * 62);
  }, []);
  const look = JSON.stringify(scene ?? {});

  useEffect(() => {
    const el = canvas.current, root = box.current;
    if (!el || !root) return;
    const reduced = reducedMotion();
    let gone = false, raf = 0, last = 0, owed = 0, img: ImageData | undefined, timer: ReturnType<typeof setInterval> | undefined;
    let list: Activity[] = [];
    let make: ((w: number, h: number) => Garden) | undefined;
    const pick = () => { const at = sceneAt(new Date()); return (only && list.find((a) => a.id === only)) || outdoors(list, at.date, at.minutes); };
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
      // whole pixels only, and never more picture than there is garden
      const k = Math.max(1, Math.round(W / WIDE), Math.ceil(H / 420), Math.ceil(W / 368));
      const w = Math.max(60, Math.ceil(W / k)), h = Math.max(60, Math.ceil(H / k));
      if (yard.current && yard.current.w === w && yard.current.h === h) return;
      const old = yard.current;
      const y = make(w, h);
      yard.current = y;
      y.onSay = (t) => tell(t);
      el.width = w; el.height = h;
      el.style.width = `${(w * k) / dpr}px`; el.style.height = `${(h * k) / dpr}px`;
      if (g && typeof ImageData !== 'undefined') img = new ImageData(w, h);
      y.start(old?.activity ?? pick(), old ? false : fresh);
      if (!fresh && !reduced && !old) y.cam = [86, 150];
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
      make = (w, h) => new m.Yard(w, h, { season: at.season, hour: at.hour, rain, reduced, ...(JSON.parse(look) as Partial<Scene>) });
      size();
      if (reduced) timer = setInterval(() => { if (!document.hidden) { yard.current?.update(0.5); paint(); } }, 500);
      else wake();
    });
    const watch = setInterval(() => { const y = yard.current; if (y && list.length && y.looping) { const n = pick(); if (n.id !== y.activity?.id) y.change(n); } }, 5000);
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', wake);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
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
      document.body.style.overflow = o;
      yard.current = null;
    };
  }, [fresh, rain, only, look, tell]);

  // a finger drags the view, a tap touches something
  const drag = useRef<{ x: number; y: number; far: number } | null>(null);
  const per = () => { const y = yard.current, el = canvas.current; return y && el ? el.getBoundingClientRect().width / y.w : 1; };
  const tap = (cx: number, cy: number) => {
    const y = yard.current, r = canvas.current?.getBoundingClientRect();
    if (!y || !r) return;
    const what = y.tap((cx - r.left) / per(), (cy - r.top) / per());
    if (what) haptic('soft');
    if (what === 'fox') {
      if (!y.catch() || !y.activity) return;
      const c = y.activity.caught;
      tell(c[caught.current++ % c.length]);
    } else if (what) {
      const l = say([[`yard.${what}`, 1]]);
      if (l) tell(l.text);
    }
  };

  return createPortal(
    <div ref={box} className="yd" role="dialog" aria-modal="true" aria-label={s.fokus.yard} tabIndex={-1}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={s.fokus.yard}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, far: 0 }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.far += Math.hypot(dx, dy); d.x = e.clientX; d.y = e.clientY; if (d.far > 8) yard.current?.pan(-dx / per(), -dy / per()); }}
        onPointerUp={(e) => { const d = drag.current; drag.current = null; if (d && d.far <= 8) tap(e.clientX, e.clientY); }}
        onPointerCancel={() => (drag.current = null)}
      />
      <div className="yd-top">
        <div className="yd-say" lang="en" dir="ltr" aria-live="polite">{text && <p key={text}>{text}</p>}</div>
        <button type="button" className="yd-x" onClick={onClose} aria-label={s.fokus.yardIn}><Icon d={NAV_ICONS.close} /></button>
      </div>
      {onCall && (
        <div className="yd-foot">
          <button type="button" onClick={onCall}>{s.fokus.yardCall}</button>
        </div>
      )}
    </div>,
    document.body,
  );
}
