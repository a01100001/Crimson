import { hash, minutesOf } from '../life';
import { fits, type Activity } from './script';
import { seasonOf, type Season } from './farm';

// What he is up to out there. The clock decides, so both phones see him at the
// same thing, and he works through the whole list before anything repeats.
export const SLOT = 12; // minutes
const PER_DAY = (24 * 60) / SLOT;

export const isNight = (minutes: number) => minutes >= 21 * 60 || minutes < 5 * 60 + 30;
export function sceneAt(d: Date): { season: Season; hour: number; minutes: number; date: string } {
  const minutes = minutesOf(d);
  return { season: seasonOf(d.getMonth() + 1), hour: minutes / 60, minutes, date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
}

const orders = new Map<string, Activity[]>();
function round(list: Activity[], n: number): Activity[] {
  const k = `${list.length}|${n}`;
  let o = orders.get(k);
  if (!o) orders.set(k, (o = [...list].sort((a, b) => hash(`${n}${a.id}`) - hash(`${n}${b.id}`))));
  return o;
}
/** `fest`: today is a tournament day, so he is at the tournament; on any other day he never is */
export function outdoors(all: Activity[], date: string, minutes: number, fest?: 'eve' | 'day'): Activity {
  // a tournament only on its day, and the trips he added only when they are asked for
  const pick = all.filter((a) => a.kind !== 'trip' && (a.kind === 'fest') === (fest === 'day'));
  const list = pick.length ? pick : all.filter((a) => a.kind !== 'fest' && a.kind !== 'trip');
  const day = Math.round(Date.parse(`${date}T00:00:00Z`) / 864e5);
  const g = day * PER_DAY + Math.floor(minutes / SLOT);
  const w = { season: seasonOf(Number(date.slice(5, 7))), night: isNight(minutes) };
  const n = list.length, o = round(list, Math.floor(g / n));
  for (let i = 0; i < n; i++) { const a = o[((g % n) + i) % n]; if (fits(a, w)) return a; }
  return o[g % n];
}
