// He comes and sits with her for an evening. Pure rules: when, which scene, and
// how he sits. The scenes are in content/fokus/evenings.txt.
import type { FokusState } from './brain';
import type { Clip } from './stage/anim';
import { addDays, todayLocal, type ISODate } from '@/lib/dates';

export interface Scene { id: string; clip: Clip; things: string[]; say: string; chips: { t: string; then: string }[]; later: string }
export interface Scenes { all: Scene[]; low: Scene[] }

/** what he does with himself once everything has been said */
export const quietClip = (c: Clip): Clip => (c === 'knit' || c === 'listen' ? c : 'sit');

export const FROM = 18, UNTIL = 3;
/** after this he falls asleep where he sits */
const NODS = 23.5;
/** The evening it is now, if it is one: the small hours belong to the day before. */
export function eveningOf(now: Date): ISODate | undefined {
  const h = now.getHours(), d = todayLocal(now);
  return h >= FROM ? d : h < UNTIL ? addDays(d, -1) : undefined;
}
export const nodsOff = (now: Date) => { const h = now.getHours() + now.getMinutes() / 60; return h < UNTIL || h >= NODS; };

/**
 * 'day' = he stays in, and comes in the evening; 'now' = he is there. Not on
 * the day she let him in, and not when a table is laid for two (`busy`).
 */
export function stays(st: FokusState, now: Date, on: (d: ISODate) => boolean, busy: (d: ISODate) => boolean = () => false): 'day' | 'now' | undefined {
  const from = st.arrived ?? st.met, evening = eveningOf(now), d = evening ?? todayLocal(now);
  if (!from || !on(d) || busy(d) || todayLocal(new Date(from)) >= d) return undefined;
  return evening ? 'now' : 'day';
}

/** The scene of this evening; the same one when she comes back to it. A hard day has a quiet one of its own. */
export function sceneFor(s: Scenes, st: FokusState, evening: ISODate, low: boolean): { scene: Scene; again: boolean } {
  const n = st.sat?.n ?? 0, again = st.sat?.on === evening;
  const list = low ? s.low : s.all, i = low ? Number(evening.slice(8)) : again ? Math.max(0, n - 1) : n;
  return { scene: list[i % list.length], again };
}
/** a hard evening doesn't use one up */
export const satWith = (st: FokusState, evening: ISODate, low: boolean): FokusState => ({ ...st, sat: { on: evening, n: (st.sat?.n ?? 0) + (low || st.sat?.on === evening ? 0 : 1) } });
