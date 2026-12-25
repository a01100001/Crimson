'use client';
import { useEffect, useMemo, useRef } from 'react';
import type { Blanket } from '@/lib/blanket';
import { haptic, reducedMotion } from '@/lib/fx';
import { play } from '@/lib/sound';
import { share, type PictureFile } from '@/lib/stitch';
import { loom } from './loom';

/** How many stitches are in it: a finished day has all of its own. */
export const stitches = (p: PictureFile, b: Blanket) => share(p.w * p.h, b.days, b.rows.length)[0];

/**
 * The back of the blanket. It's knitted from the bottom while she looks: first
 * everything up to yesterday, quickly, and then today's patch, one by one.
 */
export function Back({ b, picture, width, label, picked, onPick }: { b: Blanket; picture: PictureFile; width: number; label: string; picked: number | null; onPick: (day: number) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const shown = useRef(0);
  const n = b.rows.length, end = stitches(picture, b);
  const tools = useMemo(() => loom(picture, b, width), [picture, b, width]);
  const { all, u, high } = tools;

  useEffect(() => {
    const g = cv.current && tools.start(cv.current);
    if (!g) return;
    const finish = () => {
      if (b.waiting && n < b.days) tools.mark(g, n, 'rgba(241,228,203,.8)', [u, u]);
      if (picked !== null) tools.mark(g, picked, '#fffaf0');
    };
    // it's only knitted once; after that a tap just moves the line
    if (shown.current === end || reducedMotion()) {
      tools.dots(g, 0, (shown.current = end));
      return finish();
    }
    const yesterday = share(all, b.days, Math.max(0, n - 1))[0], quick = b.done ? 5.5 : Math.min(2, 0.4 + n / 150), slow = b.done ? 0.01 : 1.6;
    let raf = 0, t0 = 0, done = 0, ticks = 0;
    const step = (now: number) => {
      t0 ||= now;
      const t = (now - t0) / 1000, a = Math.min(1, t / quick), z = Math.min(1, Math.max(0, (t - quick - 0.25) / slow));
      const to = Math.round(z > 0 ? yesterday + (end - yesterday) * z : yesterday * (b.done ? a : 1 - (1 - a) ** 2));
      if (to > done) { tools.dots(g, done, to); done = to; }
      if (z > 0 && Math.floor(z * 8) > ticks) { ticks = Math.floor(z * 8); play('tick'); }
      if (z < 1) raf = requestAnimationFrame(step);
      else { shown.current = end; finish(); haptic('soft'); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [all, b.days, b.done, b.waiting, end, n, picked, tools, u]);

  // the work is at the bottom for most of the year, so that's where she lands
  useEffect(() => {
    if (b.done) return;
    // after the sheet has opened and taken the focus
    const id = setTimeout(() => cv.current?.scrollIntoView?.({ block: 'end', behavior: reducedMotion() ? 'auto' : 'smooth' }), 350);
    return () => clearTimeout(id);
  }, [b.done]);

  const tap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), k = box.width / width;
    const day = tools.dayAt((e.clientX - box.left) / k, (e.clientY - box.top) / k);
    if (day !== undefined && day < n) onPick(day);
  };
  return <canvas ref={cv} className="bl-back" style={{ width, height: high }} role="img" aria-label={label} onClick={tap} />;
}
