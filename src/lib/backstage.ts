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
import { openClue, stories as stories_ } from '@/fokus/season';
import { FROM, type Scenes } from '@/fokus/evening';
import type { Land } from '@/fokus/walk/place';
import { caseSave, dueOn, type Case } from '@/fokus/walk/saga';
import { SEALED, type Mail } from '@/fokus/walk/post';
import { dark, ready, total } from '@/fokus/walk/save';
import { alarmFor, WEEK } from '@/fokus/week';
import { addDays, todayLocal, type ISODate } from './dates';
import { nextEvening, type EveningEntry } from './evenings';
import { FILMS } from './films';
import type { Trip } from './trips';
import { busyDays, firstSaturdays, placed } from '@/fokus/yard/fest';
import type { Watched } from './filmWeek';
import type { Sees } from './sharing';

/** seen; open = begun and not finished; next = the one that's coming; later; hidden = she has to stumble on it; quiet = kept for a hard day, and he doesn't say whether there has been one */
export type Mark = 'seen' | 'open' | 'next' | 'later' | 'hidden' | 'quiet';
export interface Scene {
  id: string;
  /** what plays, and which one of its kind */
  play: 'door' | 'intro' | 'tale' | 'film' | 'excuses' | 'alarm' | 'evening' | 'paper' | 'window' | 'walk' | 'garden';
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
  /** the way she goes if she solves this clue, or if she doesn't */
  /** `seen`: it hangs on another story, not on a clue */
  path?: { clue: string; yes: boolean; seen?: boolean };
  /** a clue: how many hints she has had, out of how many */
  hints?: [number, number];
  /** he hasn't written it yet */
  none?: boolean;
}
export interface Act { id: 'start' | 'season' | 'tales' | 'films' | 'alarm' | 'evenings' | 'walk' | 'errands' | 'outside'; scenes: Scene[] }

export interface Now {
  state: FokusState;
  /** in the order he tells them */
  tales: Tale[];
  films: Watched;
  days?: Days;
  today: ISODate;
  hour?: number;
  /** he has stopped the story in chapters */
  off?: boolean;
  sees: Sees;
  /** the evenings on which he comes and sits with her: the scenes, and the days that were picked */
  evenings?: { scenes: Scenes; days: EveningEntry };
  /** the places that she can walk to */
  lands?: Land[];
  /** the long stories that go through them */
  cases?: Case[];
  /** what may come into the letterbox out there, and his own letter with the seal */
  post?: Mail[]; letter?: string;
  /** the trips he said yes to */
  trips?: Trip[];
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
export function nextTale({ state, tales, days, today, hour, off }: Now): { id: string; day: ISODate } | undefined {
  for (let i = 0; i < 60; i++) {
    const day = addDays(today, i), t = newTale(tales, state, { today: day, days, off, hour: i ? undefined : hour });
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
  const { state, sees } = n, tales = n.tales.filter((t) => !t.part), home = state.arrived ?? state.met;
  const scene = (t: Tale, x: Pick<Scene, 'mark'> & Partial<Scene>): Scene => ({ id: `tale.${t.id}`, play: 'tale', of: t.id, title: t.title, ...x });
  const known = tales.filter((t) => state.told[t.id]).sort((a, b) => state.told[a.id].at.localeCompare(state.told[b.id].at));
  const next = home ? nextTale(n) : undefined, plain = supply(tales, state, n.days);
  const left = tales.filter((t) => !state.told[t.id]);
  const waits = (t: Tale) => !!t.from && t.from > n.today;
  // the next one, then the rest in his order, the ones that can't come yet, and those with a day of their own
  const rest = plain.filter((t) => t.id !== next?.id);
  const order = [...left.filter((t) => t.id === next?.id), ...rest.filter((t) => !waits(t)), ...rest.filter(waits), ...left.filter((t) => t.id !== next?.id && !plain.includes(t))];
  return {
    id: 'tales',
    scenes: [
      ...known.map((t) => scene(t, { mark: 'seen', chose: t.question ? t.choices[state.told[t.id].c]?.label : undefined, ...when(dayOf(state.told[t.id].at), sees) })),
      ...order.map((t) => scene(t, {
        mark: state.begun?.id === t.id ? 'open' : t.id === next?.id || (!home && t.id === FIRST_TALE) ? 'next' : 'later',
        ...(t.id === next?.id ? { day: next.day } : waits(t) && plain.includes(t) ? { day: t.from } : {}),
        ...(plain.includes(t) ? {} : { on: t.on }),
      })),
    ],
  };
}

/** The story in chapters: what she has seen of it, which way she went, the clues, and what passed the window. */
function chapters(n: Now): Act {
  const { state, tales, sees, today } = n, next = state.arrived ?? state.met ? nextTale(n) : undefined;
  const clues = tales.flatMap((t) => (t.part?.clue ? [t.part.clue] : []));
  const open = openClue(tales, state)?.clue.id;
  return {
    id: 'season',
    scenes: stories_(tales).flatMap((s) => {
      const from = s.findLastIndex((turn) => turn.some((t) => state.told[t.id]));
      return s.flatMap((turn, i) => {
        // a way that she didn't go isn't coming any more
        const seen = turn.filter((t) => state.told[t.id]), list = seen.length || i < from ? seen : turn;
        // two ways to go can share a clue; it's in the list once
        const listed = new Set<string>();
        return list.flatMap((t): Scene[] => {
          const x = state.told[t.id], c = t.part.clue, st = c && state.season?.clues?.[c.id], w = t.part.if.map((q) => ({ id: q.replace('!', ''), yes: !q.startsWith('!') })).map((q) => { const y = clues.find((c) => c.id === q.id), z = !y && tales.find((o) => o.id === q.id && !state.told[o.id]); return y ? { clue: y.title, yes: q.yes } : z ? { clue: z.title, yes: q.yes, seen: true } : undefined; }).find((q) => !!q);
          const main: Scene = {
            id: `tale.${t.id}`, play: 'tale', of: t.id, title: t.title,
            ...(x ? { mark: 'seen', chose: t.question ? t.choices[x.c]?.label : undefined, ...when(dayOf(x.at), sees) }
              : { mark: state.begun?.id === t.id ? 'open' : next?.id === t.id ? 'next' : 'later', day: next?.id === t.id ? next.day : t.from && t.from > today ? t.from : undefined, ...(w ? { path: w } : {}) }),
          };
          return [
            main,
            ...(t.part.tonight ? [{ id: `window.${t.id}`, play: 'window', of: t.id, title: t.part.tonight.title, ...(state.season?.nights?.[t.id] ? { mark: 'seen', ...when(state.season.nights[t.id], sees) } : { mark: 'later' }) } as Scene] : []),
            ...(c?.sheet && !listed.has(c.id) && listed.add(c.id) ? [{ id: `clue.${c.id}`, play: 'paper', of: c.sheet, title: c.title, hints: [st?.n ?? 0, c.nudges.length], ...(st?.at ? { mark: 'seen', ...when(dayOf(st.at), sees) } : { mark: open === c.id ? 'open' : 'later' }) } as Scene] : []),
          ];
        });
      });
    }),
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

/** what he says first is what an evening is called */
const opening = (say: string) => say.match(/^.*?[.?!”](?=\s|$)/)?.[0] ?? say;
function evenings({ state, today, hour = 0, evenings: e }: Now): Act {
  if (!e) return { id: 'evenings', scenes: [] };
  // A hard evening leaves the count alone but moves `sat.on`. A date that he has been, or a next one
  // that depends on it, would tell; the next one goes by the clock instead.
  const n = state.sat?.n ?? 0, home = state.arrived ?? state.met;
  const day = home ? nextEvening(e.days, hour < FROM ? today : addDays(today, 1)) : undefined;
  return {
    id: 'evenings',
    scenes: [
      ...e.scenes.all.map((x, i): Scene => ({ id: `evening.${x.id}`, play: 'evening', of: x.id, title: opening(x.say), ...(i < n ? { mark: 'seen' } : i === n && day ? { mark: 'next', day } : { mark: 'later' }) })),
      ...e.scenes.low.map((x): Scene => ({ id: `evening.${x.id}`, play: 'evening', of: x.id, title: opening(x.say), mark: 'quiet' })),
    ],
  };
}

/** Where she can walk, each place with a story of its own. She isn't followed about: only how many favours, and whether it's over. */
function walk({ state, today, lands = [], cases = [], post = [], letter }: Now): Act {
  const w = state.walk, home = state.arrived ?? state.met;
  return {
    id: 'walk',
    scenes: [...(lands.length ? [{ id: 'walk.letter', play: 'walk', of: 'letter', mark: w?.notes.includes(SEALED) ? 'seen' : letter && home ? 'next' : 'later', ...(letter ? {} : { none: true }) } as Scene, ...(post.length ? [{ id: 'walk.post', play: 'walk', of: 'post', mark: (w?.post?.read.length ?? 0) >= post.length ? 'seen' : w?.post?.read.length ? 'open' : 'later', count: [w?.post?.read.length ?? 0, post.length] } as Scene] : [])] : []), ...lands.map((l, i): Scene => {
      // the road there is lit in one of the chapters
      const c = l.lamp ? cases.find((q) => q.lamps.some((x) => x.id === l.lamp)) : undefined, n = c?.chapters.findIndex((x) => x.steps.some((q) => q.lamps.includes(l.lamp!))) ?? -1;
      const there = w?.open.includes(l.id), day = w && i > 0 && w.open.includes(lands[i - 1].id) ? [ready(w, lands, l), dark(w, l) && c && n >= 0 ? dueOn(w, c, n) : undefined].filter(Boolean).sort().at(-1) : undefined;
      return {
        id: `walk.${l.id}`, play: 'walk', of: l.id, title: l.plot ? `${l.plot} (${l.name})` : l.name,
        ...(w?.been.includes(`end:${l.id}`) ? { mark: 'seen' } : there ? { mark: 'open', count: [w!.stamps[l.id] ?? 0, total(l)] } : day ? { mark: 'next', day: day > today ? day : today } : { mark: home && !i && !w ? 'next' : 'later' }),
      };
    })],
  };
}

/** The long story out there, chapter by chapter: when it can come, and when she has been through it. */
function errands({ state, today, cases = [] }: Now): Act {
  const w = state.walk, home = state.arrived ?? state.met;
  return {
    id: 'errands',
    scenes: cases.flatMap((c) => c.chapters.map((ch, i): Scene => {
      const v = w ? caseSave(w, c) : undefined, n = v?.ch ?? 0, day = dueOn(w, c, i);
      return { id: `errand.${c.id}.${ch.id}`, play: 'walk', of: `${c.id}:${i}`, title: ch.title, ...(i < n ? { mark: 'seen' } : i === n && v?.at !== undefined ? { mark: 'open' } : { mark: i === n && home ? 'next' : 'later', day: day && day > today ? day : i === n && home ? today : undefined }) };
    })),
  };
}

/** Out in his garden: the tournaments, one a month, and the trips that he added. */
const TRIP_TITLE: Record<string, string> = { cards: 'Training, after a card match', note: 'Post, after her note', news: 'Big news' };
function outside({ state, today, tales, days, trips = [], sees }: Now): Act {
  const home = state.arrived ?? state.met, seen = state.outside?.fests ?? {}, been = state.outside?.trips ?? {};
  const cups = placed(firstSaturdays(today, 2), busyDays(tales, days));
  const next = cups.find((c) => c.day >= today && !seen[c.id]);
  return {
    id: 'outside',
    scenes: [
      ...cups.filter((c) => seen[c.id] || c === next).map((c): Scene => ({ id: `fest.${c.id}`, play: 'garden', of: 'the-tournament', title: 'The Grand Tournament', ...(seen[c.id] ? { mark: 'seen', day: seen[c.id] } : { mark: home ? 'next' : 'later', day: c.day }) })),
      ...trips.map((t): Scene => ({ id: `trip.${t.id}`, play: 'garden', of: `trip-${t.kind}`, title: t.what ? `${TRIP_TITLE.news}: “${t.what}”` : TRIP_TITLE[t.kind], ...(been[t.id] ? { mark: 'seen', ...when(been[t.id], sees) } : { mark: 'next' }) })),
    ],
  };
}

const PROGRAMME: ((n: Now) => Act)[] = [start, chapters, stories, evenings, errands, walk, outside, films, alarm];
export const programme = (n: Now): Act[] => PROGRAMME.map((f) => f(n)).filter((a) => a.scenes.length);

/** The line at the top: what she had last, and what he has for her next. */
export function place(acts: Act[], state: FokusState): { last?: Scene; next?: Scene } {
  const all = acts.flatMap((a) => a.scenes), tale = Object.entries(state.told).sort((a, b) => b[1].at.localeCompare(a[1].at))[0];
  return {
    last: tale ? all.find((x) => x.id === `tale.${tale[0]}`) : all.find((x) => x.id === 'door' && x.mark === 'seen'),
    next: all.find((x) => x.mark === 'open' && x.play === 'tale') ?? (all[0].mark === 'next' ? all[0] : acts.filter((a) => a.id === 'tales' || a.id === 'season').flatMap((a) => a.scenes).find((x) => x.mark === 'next')),
  };
}
