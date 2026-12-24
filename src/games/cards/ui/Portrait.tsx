'use client';
import { useEffect, useRef } from 'react';
import { CAST } from '../stage/cast';
import { mix, Pen } from '../stage/pen';
import type { Act } from '../stage/rig';
import type { Row } from '../cards';

export const TINT: Record<Row | 'any' | 'favour', [string, string]> = { mud: ['#f3c79b', '#d99a6c'], tower: ['#c9c3f5', '#8f86dd'], court: ['#f9c2cf', '#e58aa0'], any: ['#cfe9c0', '#93c787'], favour: ['#ffe39a', '#ff9fb8'] };

/** one of the cast, in a frame. Still ones are drawn once; `live` ones breathe. */
export function Portrait({ id, tint, live, act = 'idle', every, className, zoom = 1 }: { id: string; tint: Row | 'any' | 'favour'; live?: boolean; act?: Act; /** seconds between turns of its skill */ every?: number; className?: string; zoom?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext?.('2d'); if (!cv || !c || typeof Path2D === 'undefined') return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, p = new Pen(c), f = CAST[id], [a, b] = TINT[tint]; let raf = 0; const t0 = performance.now();
    const frame = (ms: number) => {
      const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), W = r.width || 60, H = r.height || 60; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      c.setTransform(d, 0, 0, d, 0, 0); c.lineCap = 'round'; c.lineJoin = 'round'; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, mix(a, b, 0.75)); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const t = live && !calm ? (ms - t0) / 1000 : 1.1, s = Math.min((H * 0.86) / (f.h + 6), (W * 0.94) / f.wide) * zoom;
      if (tint === 'favour') { c.save(); c.translate(W / 2, H * 0.55); c.rotate(live && !calm ? t * 0.15 : 0); c.globalAlpha = 0.35; for (let i = 0; i < 10; i++) { c.rotate(Math.PI / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(-W * 0.14, -H); c.lineTo(W * 0.14, -H); c.fillStyle = '#fff'; c.fill(); } c.restore(); }
      c.fillStyle = mix(b, '#4a2b52', 0.12); c.beginPath(); c.ellipse(W / 2, H * 1.04, W * 0.75, H * 0.2, 0, 0, 7); c.fill();
      const q = every ? t % every : 0, sk = !!every && live && !calm && q > every - 2.6;
      p.at(W / 2, H * 0.93, 0, s, s, () => { p.w = 2.8; p.e(0, 1, f.wide * 0.4, 5, 'rgba(47,33,64,.22)'); f.draw(p, { t, act: sk ? 'skill' : act, k: sk ? (q - every! + 2.6) / 2.6 : act === 'idle' ? 0 : 0.5, seed: 1, calm: !live || calm }); });
      if (live && !calm) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, [id, tint, live, act, every, zoom]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
