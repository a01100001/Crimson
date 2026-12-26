// Evenings on which Foküs comes and sits with her. Which ones is up to Ata; it
// travels as one encrypted `fokusGift` record, so the server needs nothing new
// and can't tell it from any other. Nothing about it is ever sent as a
// notification, and her phone has no page that shows it.
import { addDays, weekdayMon0, type ISODate } from './dates';
import type { Vault } from './vault';

export interface EveningEntry { /** every week, 0 Monday .. 6 Sunday */ day?: number; /** single dates: one more, or one less */ dates?: Record<ISODate, boolean> }

export const eveningsOf = (vault: Vault): EveningEntry => vault.list('fokusGift').find((x) => x.data.evening)?.data.evening ?? {};
const weekly = (e: EveningEntry, d: ISODate) => e.day === weekdayMon0(d);
export const isEvening = (e: EveningEntry, d: ISODate): boolean => e.dates?.[d] ?? weekly(e, d);
/** the next one, today included */
export const nextEvening = (e: EveningEntry, today: ISODate): ISODate | undefined => Array.from({ length: 60 }, (_, i) => addDays(today, i)).find((d) => isEvening(e, d));

/** One date on or off. What the week says anyway needn't be written down. */
export function flip(e: EveningEntry, d: ISODate): EveningEntry {
  const on = !isEvening(e, d), { [d]: _, ...rest } = e.dates ?? {};
  return { ...e, dates: on === weekly(e, d) ? rest : { ...rest, [d]: on } };
}
/** dates that have passed are nobody's business any more */
export async function saveEvenings(vault: Vault, e: EveningEntry, today: ISODate): Promise<void> {
  const dates = Object.fromEntries(Object.entries(e.dates ?? {}).filter(([d]) => d >= addDays(today, -1)));
  await vault.put('fokusGift', { text: '', at: new Date().toISOString(), evening: { ...(e.day === undefined ? {} : { day: e.day }), dates } }, { naturalKey: 'evenings' });
}
