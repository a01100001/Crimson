import type { FokusState } from './brain';
import { season, type SeasonNow } from './season';
import type { Tale } from './stories';
import { addDays, diffDays, todayLocal, type ISODate } from '@/lib/dates';

// When he has something new to tell. Twice a week, so that there is always
// one to look forward to; the tales he has already told are there every day.
// A rough day may have one early, and some are kept for a day of their own.

/** the couple's own days, 'MM-DD'; they come with the family file and never with the app */
export type Days = Partial<Record<'her' | 'him' | 'us' | 'heart', string>>;
export const PER_WEEK = 2;
const GAP = 3;
/** a day of theirs may be a busy one, so its tale waits for two more */
const GRACE = 2;
const EVENING = 17;

export interface Now extends SeasonNow {
  today: ISODate;
  days?: Days;
  /** what the clock says; the one with the roses is for the evening */
  hour?: number;
  /** they eat at the restaurant tonight */
  dinner?: boolean;
  /** she has said that the book she made is finished */
  book?: boolean;
  /** it has been a hard day */
  low?: boolean;
}

/** Where he has been: always the first thing she hears. */
export const FIRST_TALE = 'on-a-mission';
/** The order he tells them in. Private tales come between the others, not after them. */
export function lineUp(app: Tale[], family: Tale[]): Tale[] {
  const own = family.filter((t) => t.on !== 'dinner' && !t.part); // chapters have an order of their own, and
  // the first evenings there belong to the man who can't get in
  const all = [...app.filter((t) => t.id === FIRST_TALE), ...app.filter((t) => t.id !== FIRST_TALE)];
  const out: Tale[] = [];
  const step = Math.max(1, Math.floor(all.length / (own.length + 1)));
  all.forEach((t, i) => {
    out.push(t);
    if ((i + 1) % step === 0 && own.length > (i + 1) / step - 1) out.push(own[(i + 1) / step - 1]);
  });
  return [...out, ...family.filter((t) => !out.includes(t))];
}

/** kept back for a day that is really going to come */
const kept = (t: Tale, days?: Days) => t.on === 'dinner' || t.on === 'book' || (!!t.on && !!days?.[t.on as keyof Days]);

function hasCome(t: Tale, n: Now): boolean {
  if (t.on === 'dinner') return !!n.dinner;
  if (t.on === 'book') return !!n.book;
  const d = t.on && n.days?.[t.on];
  if (!d) return false;
  return Array.from({ length: GRACE + 1 }, (_, i) => addDays(n.today, -i).slice(5)).includes(d);
}

/** what he asks when she touches the empty shelf, and what he says if it isn't finished yet */
export const SHELF = { ask: 'Is it finished? Your book?', yes: 'It’s finished', no: 'Not yet', later: 'No hurry. Kreed dusts the shelf every morning anyway. Nobody asked him to.' };
/** The one that waits for her word that the book she made is finished, once she has heard why she was making it. */
export const bookTale = (tales: Tale[], state: FokusState) => (state.book ? undefined : tales.find((t) => t.on === 'book' && !state.told[t.id] && (!t.needs || !!state.told[t.needs])));

/** Tales that are new to her and not waiting for a day. */
export const supply = (tales: Tale[], state: FokusState, days?: Days) => tales.filter((t) => !state.told[t.id] && !t.part && !kept(t, days));

/** The new tale he has for her today, if it is time for one. */
export function newTale(tales: Tale[], state: FokusState, n: Now): Tale | undefined {
  const told = Object.entries(state.told).map(([id, x]) => ({ t: tales.find((q) => q.id === id), ago: diffDays(todayLocal(new Date(x.at)), n.today) }));
  const today = told.filter((x) => x.ago <= 0);
  // one that opens its day goes before everything, so that nothing has to cut into a story later
  const opens = told.length && !n.low && !today.length ? tales.find((t) => t.first && !t.part && !!t.from && t.from <= n.today && !state.told[t.id]) : undefined;
  if (opens) return opens;
  // a story in chapters goes first, and while it is running nothing else that's new gets in between
  const story = season(tales, state, n);
  if (story.offer && told.length) return story.offer;
  const special = tales.filter((t) => !state.told[t.id] && kept(t, n.days) && hasCome(t, n));
  // one of a kind is enough for one day
  const day = special.find((t) => !today.some((x) => x.t?.on === t.on));
  if (day && told.length) return day.on === 'heart' && n.days?.heart === n.today.slice(5) && (n.hour ?? EVENING) < EVENING ? undefined : day;
  if (story.shut && told.length) return undefined;
  // a day of theirs has one tale, and nothing after it
  if (today.some((x) => x.t && kept(x.t, n.days))) return undefined;
  const pool = supply(tales, state, n.days).filter((t) => !t.from || t.from <= n.today);
  // when there is nothing else left, the ones about the restaurant are for any evening
  const list = pool.length ? pool : tales.filter((t) => !state.told[t.id] && t.on === 'dinner');
  if (!list.length) return undefined;
  const plain = pool.length ? told.filter((x) => !x.t || !kept(x.t, n.days)) : told;
  const week = plain.filter((x) => x.ago < 7).length;
  const last = Math.min(Infinity, ...plain.map((x) => x.ago));
  const due = n.low ? last >= 1 && week <= PER_WEEK : last >= GAP && week < PER_WEEK;
  if (!due) return undefined;
  // one that has waited for its day goes first, but never before he has said where he's been
  return list.find((t) => t.id === state.offer?.id) ?? (told.length ? story.first.map((id) => list.find((t) => t.id === id)).find(Boolean) ?? list.find((t) => t.from) : undefined) ?? list[0];
}

/** One she knows. He'd rather tell a favourite, and not the one from last time. */
export function oldTale(tales: Tale[], state: FokusState, last?: string, rnd: () => number = Math.random): Tale | undefined {
  const known = tales.filter((t) => state.told[t.id]);
  const list = known.length > 1 ? known.filter((t) => t.id !== last) : known;
  const bag = list.flatMap((t) => (state.told[t.id].fav ? [t, t, t] : [t]));
  return bag[Math.min(bag.length - 1, Math.floor(rnd() * bag.length))];
}
