import { POINTS } from './content';
import type { Signal } from './types';

export interface MeterState {
  points: number; // all-time
  round: number; // completed silhouettes
  progress: number; // points into the current one
  target: number;
  pct: number; // 0..100 of the current one
}

export function pointsOf(s: Signal): number {
  if (s.from !== 'tracker') return 0;
  if (s.code === 'kiss') return POINTS.kiss;
  if (s.code === 'note') return POINTS.note;
  return 0;
}

export function meter(signals: Signal[], target: number): MeterState {
  const t = Math.max(1, Math.round(target));
  const points = signals.reduce((a, s) => a + pointsOf(s), 0);
  const round = Math.floor(points / t);
  const progress = points - round * t;
  return { points, round, progress, target: t, pct: Math.round((progress / t) * 100) };
}

/** Rounds completed by adding `added` to the current meter (usually 0 or 1). */
export function roundsCrossed(before: MeterState, added: number): number[] {
  const out: number[] = [];
  const after = Math.floor((before.points + added) / before.target);
  for (let r = before.round + 1; r <= after; r++) out.push(r);
  return out;
}
