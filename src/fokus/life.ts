// What he is up to right now. Nothing is stored: the day and the hour decide,
// so both phones (and the note on his door) always tell the same story.
import type { Clip } from './stage/anim';
import type { Spot } from './stage/den';

export interface Doing {
  spot: Spot;
  clip: Clip;
  /** what he says about it */
  key: string;
  asleep?: boolean;
  /** when he will be back from hunting, minutes after midnight */
  back?: number;
}

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return h >>> 0;
}
const unit = (s: string) => hash(s) / 4294967296;

const HOBBIES: Doing[] = [
  { spot: 'rug', clip: 'sit', key: 'life.idle' },
  { spot: 'bench', clip: 'tinker', key: 'life.tinker' },
  { spot: 'rug', clip: 'knit', key: 'life.knit' },
  { spot: 'window', clip: 'idle', key: 'life.window' },
  { spot: 'rug', clip: 'read', key: 'life.idle' },
  { spot: 'rug', clip: 'idle', key: 'life.idle' },
];
const MEALS = [8 * 60, 13 * 60 + 15, 19 * 60 + 30];

/** Hunting trips of the day, in minutes after midnight. Some days he stays in. */
export function trips(date: string): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  if (unit(`${date}trip`) < 0.7) {
    const from = Math.round(600 + unit(`${date}a`) * 120);
    out.push({ from, to: from + 35 + Math.round(unit(`${date}b`) * 35) });
  }
  if (unit(`${date}trip2`) < 0.35) {
    const from = Math.round(960 + unit(`${date}c`) * 100);
    out.push({ from, to: from + 30 + Math.round(unit(`${date}d`) * 30) });
  }
  return out;
}

export function doing(date: string, minutes: number): Doing {
  const wake = 6 * 60 + 40 + Math.round(unit(`${date}w`) * 50);
  const bed = 23 * 60 + Math.round(unit(`${date}s`) * 50);
  if (minutes < wake || minutes >= bed) return { spot: 'bed', clip: 'sleep', key: 'life.sleep', asleep: true };
  const t = trips(date).find((x) => minutes >= x.from && minutes < x.to);
  if (t) return { spot: 'out', clip: 'idle', key: 'life.note', back: t.to };
  if (MEALS.some((m) => minutes >= m && minutes < m + 18)) return { spot: 'bowl', clip: 'eat', key: 'life.idle' };
  const nap = 15 * 60 + Math.round(unit(`${date}n`) * 40);
  if (minutes >= nap && minutes < nap + 25) return { spot: 'bed', clip: 'sleep', key: 'life.sleep', asleep: true };
  const block = Math.floor(minutes / 25);
  return HOBBIES[hash(`${date}h${block}`) % HOBBIES.length];
}

/** The evening he has moved in he doesn't go hunting and he doesn't go to bed: she has only just let him in. */
export const STAYS_UP = 6 * 3600e3;
export function staysUp(d: Doing, now: Date, arrived?: string): Doing {
  const since = arrived ? now.getTime() - Date.parse(arrived) : NaN;
  return (d.asleep || d.spot === 'out') && since >= 0 && since < STAYS_UP ? { spot: 'rug', clip: 'sit', key: 'life.idle' } : d;
}

export const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
export const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
