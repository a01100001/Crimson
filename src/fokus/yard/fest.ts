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

/** The first Saturday of this month and the ones after: a tournament each. The day
 * may move if something of theirs already has it; nothing here knows their dates. */
export function firstSaturdays(today: ISODate, months = 3): Fest[] {
  const out: Fest[] = [];
  const [y, m] = today.split('-').map(Number);
  for (let i = -1; i < months; i++) {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    const first = addDays(d.toISOString().slice(0, 10), (6 - d.getUTCDay() + 7) % 7);
    out.push({ id: `cup-${first.slice(0, 7)}`, day: first });
  }
  return out;
}

/** What else may have a day: a tale or chapter that waits for it, or a day of theirs. */
export function busyDays(tales: { from?: string; on?: string }[], days: Partial<Record<string, string>> = {}): (d: ISODate) => boolean {
  const from = new Set(tales.map((t) => t.from).filter(Boolean) as string[]);
  const theirs = new Set(Object.values(days).filter(Boolean) as string[]);
  return (d) => from.has(d) || theirs.has(d.slice(5));
}

/** today, as the garden sees it */
export const festToday = (today: ISODate, busy: (d: ISODate) => boolean) => festOn(today, firstSaturdays(today), busy);
