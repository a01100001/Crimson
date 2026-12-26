// What's on at Foküs's, for the man who helped to make it: every scene there
// is, which of them she has opened, and what comes next. It only reads; his
// phone never writes a word of it.
//
// It knows the show and nothing else: not her log, not her pill, not what she
// says to him in the chat, not even the short stories he tells her in there.
// Where a day would give away more than the show does, `when` keeps it vague.
//
// Something new joins the programme with one more function in PROGRAMME. If it
// is a new kind of scene, Stage in components/fokus/Backstage.tsx learns to
// play it as well. Everything else (the count, "up next") follows by itself.
import { EXCUSES } from '@/data/excuses';
import type { FokusState } from '@/fokus/brain';
import { FIRST_TALE, newTale, supply, type Days } from '@/fokus/pace';
import type { Occasion, Tale } from '@/fokus/stories';
import { alarmFor, WEEK } from '@/fokus/week';
import { addDays, todayLocal, type ISODate } from './dates';
import { FILMS } from './films';
import type { Watched } from './filmWeek';
import type { Sees } from './sharing';

/** seen; open = begun and not finished; next = the one that's coming; later; hidden = she has to stumble on it */
export type Mark = 'seen' | 'open' | 'next' | 'later' | 'hidden';
export interface Scene {
  id: string;
  /** what plays, and which one of its kind */
  play: 'door' | 'intro' | 'tale' | 'film' | 'excuses' | 'alarm';
  of?: string;
  /** a title of its own; without one the words come from the app */
  title?: string;
  mark: Mark;
  /** seen: the day it was. next: the first day it can be */
  day?: ISODate;
  /** only the part of the month: 0 early, 1 middle, 2 late */
  about?: { month: string; part?: 0 | 1 | 2 };
  /** which way she went, where there was a choice */
  chose?: string;
  /** kept for a day of theirs */
  on?: Occasion;
  count?: [number, number];
}
export interface Act { id: 'start' | 'tales' | 'films' | 'alarm'; scenes: Scene[] }

export interface Now {
  state: FokusState;
  /** in the order he tells them */
  tales: Tale[];
  films: Watched;
  days?: Days;
  today: ISODate;
  hour?: number;
  sees: Sees;
}

/**
 * On a rough day he may tell one early, so two tales close together would say
 * something about her that she may not have wanted to say. Unless she shows
 * him everything, he gets the part of the month and not the day.
 */
export function when(day: ISODate, sees: Sees): Pick<Scene, 'day' | 'about'> {
  const d = Number(day.slice(8));
  return sees === 'all' ? { day } : { about: { month: day.slice(0, 7), part: d <= 10 ? 0 : d <= 20 ? 1 : 2 } };
}
const dayOf = (iso: string) => todayLocal(new Date(iso));

/** The next new tale and the first day on which it can come, if nothing gets in the way. */
export function nextTale({ state, tales, days, today, hour }: Now): { id: string; day: ISODate } | undefined {
  for (let i = 0; i < 60; i++) {
    const day = addDays(today, i), t = newTale(tales, state, { today: day, days, hour: i ? undefined : hour });
    if (t) return { id: t.id, day };
  }
}

function start({ state }: Now): Act {
  const home = state.arrived ?? state.met;
  const seen = { ...(state.intro ? { chat: dayOf(state.intro) } : {}), ...state.week };
  const next = home ? WEEK.find((k) => !seen[k]) : undefined;
  return {
    id: 'start',
    scenes: [
      { id: 'door', play: 'door', ...(home ? { mark: 'seen', day: dayOf(home) } : { mark: 'next' }) },
      ...WEEK.map((k): Scene => ({ id: `week.${k}`, play: 'intro', of: k, ...(seen[k] ? { mark: 'seen', day: seen[k] } : { mark: k === next ? 'next' : 'later' }) })),
    ],
  };
}

function stories(n: Now): Act {
  const { state, tales, sees } = n, home = state.arrived ?? state.met;
  const scene = (t: Tale, x: Pick<Scene, 'mark'> & Partial<Scene>): Scene => ({ id: `tale.${t.id}`, play: 'tale', of: t.id, title: t.title, ...x });
  const known = tales.filter((t) => state.told[t.id]).sort((a, b) => state.told[a.id].at.localeCompare(state.told[b.id].at));
  const next = home ? nextTale(n) : undefined, plain = supply(tales, state, n.days);
  const left = tales.filter((t) => !state.told[t.id]);
  // the next one, then the rest in his order, then the ones that wait for a day of their own
  const order = [...left.filter((t) => t.id === next?.id), ...plain.filter((t) => t.id !== next?.id), ...left.filter((t) => t.id !== next?.id && !plain.includes(t))];
  return {
    id: 'tales',
    scenes: [
      ...known.map((t) => scene(t, { mark: 'seen', chose: t.question ? t.choices[state.told[t.id].c]?.label : undefined, ...when(dayOf(state.told[t.id].at), sees) })),
      ...order.map((t) => scene(t, {
        mark: state.begun?.id === t.id ? 'open' : t.id === next?.id || (!home && t.id === FIRST_TALE) ? 'next' : 'later',
        ...(t.id === next?.id ? { day: next.day } : {}),
        ...(plain.includes(t) ? {} : { on: t.on }),
      })),
    ],
  };
}

function films({ films: w }: Now): Act {
  return {
    id: 'films',
    scenes: [
      ...FILMS.map((f): Scene => ({ id: `film.${f}`, play: 'film', of: f, ...(w.first[f] ? { mark: 'seen', day: w.first[f] } : { mark: 'hidden' }) })),
      { id: 'excuses', play: 'excuses', mark: w.said.length ? 'seen' : 'hidden', count: [w.said.length, EXCUSES.length] },
    ],
  };
}

function alarm({ state, today, days }: Now): Act {
  // the hour depends on something that isn't his to know, so there's only a day
  const a = alarmFor(state, today, undefined, Object.values(days ?? {}));
  return {
    id: 'alarm',
    scenes: [
      ...(state.alarm ? [{ id: `alarm.${state.alarm}`, play: 'alarm', of: state.alarm, mark: 'seen', about: { month: state.alarm } } as Scene] : []),
      { id: 'alarm.next', play: 'alarm', of: (a?.date ?? addDays(today, 31)).slice(0, 7), mark: a ? 'next' : 'later', day: a?.date },
    ],
  };
}

const PROGRAMME: ((n: Now) => Act)[] = [start, stories, films, alarm];
export const programme = (n: Now): Act[] => PROGRAMME.map((f) => f(n));

/** The line at the top: what she had last, and what he has for her next. */
export function place(acts: Act[], state: FokusState): { last?: Scene; next?: Scene } {
  const all = acts.flatMap((a) => a.scenes), tale = Object.entries(state.told).sort((a, b) => b[1].at.localeCompare(a[1].at))[0];
  return {
    last: tale ? all.find((x) => x.id === `tale.${tale[0]}`) : all.find((x) => x.id === 'door' && x.mark === 'seen'),
    next: all.find((x) => x.mark === 'open') ?? (all[0].mark === 'next' ? all[0] : acts.find((a) => a.id === 'tales')?.scenes.find((x) => x.mark === 'next')),
  };
}
