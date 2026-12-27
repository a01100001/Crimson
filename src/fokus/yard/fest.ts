// Tournament days. Which days they are is theirs, so it comes from the private
// family file, never from here. This only decides what the garden looks like on
// a given day: the eve of a tournament puts a poster on the fence, the day itself
// puts the flags out and sends him to the lists.
//
// A tournament gives way to anything that already has that day: a story, an
// episode, an evening. `busy` says which days those are, and the tournament
// moves to the next free day, never more than a week on.
import { addDays, type ISODate } from '@/lib/dates';

export interface Fest { id: string; day: ISODate }
export type FestLook = 'eve' | 'day';

/** where each tournament ends up, once the busy days have had their say */
export function placed(fests: Fest[], busy: (d: ISODate) => boolean): Fest[] {
  const taken = new Set<string>();
  const out: Fest[] = [];
  for (const f of [...fests].sort((a, b) => a.day.localeCompare(b.day))) {
    for (let i = 0; i < 8; i++) {
      const d = addDays(f.day, i);
      if (busy(d) || taken.has(d)) continue;
      taken.add(d);
      out.push({ ...f, day: d });
      break;
    }
  }
  return out;
}

export function festOn(today: ISODate, fests: Fest[], busy: (d: ISODate) => boolean): { look: FestLook; fest: Fest } | null {
  for (const f of placed(fests, busy)) {
    if (f.day === today) return { look: 'day', fest: f };
    if (addDays(f.day, -1) === today) return { look: 'eve', fest: f };
  }
  return null;
}
