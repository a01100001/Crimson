// A story in chapters. It is written like any other tale, with a few lines
// more in its head (`Part` in stories.ts), and it comes with the family file:
// nothing in here knows what it's about, when it starts or who is in it.
//
//   part: sock 3     the third chapter of "sock". Two with the same number are
//                    two ways to go, and `if:` says which: clues, or the ids of
//                    chapters that she has seen; "!" in front for "hasn't"
//   from:            the first day on which it can come
//   when:            wet until D, apart until D: a rainy day, a day without him
//   hour: jump:      not before that hour; its day counts for more than its turn
//   bell:            what her lock screen says when that hour has come
//   wait: due: after: what stands in his room (den.ts, `furnish`); `away`: he isn't in it
//   recap:           pictures for somebody who comes to it without the one before
//   know: A | words   stands where a caption says {know}, if she has solved A
//   morning: say | a | b | words    he asks, once, on the day after
//   then: a, b       from here on the other tales may come again, these two first
//
// Chapters come in their order, one a day, between nine and ten at night, and
// never on a hard day. From the first one on until the one with `then:`, no
// other new tale gets in between; only the tales of their own days do.
//
// To add a story: write it under a name of its own (`part: name 1`) in the
// family file. Order, traces, clues and his list behind the scenes follow.
import type { FokusState } from './brain';
import type { Clue, Nudge, Part, Sheet, Tale } from './stories';
import { addDays, diffDays, todayLocal, type ISODate } from '@/lib/dates';

export interface SeasonState {
  clues?: Record<string, { /** when she solved it */ at?: string; /** hints so far, and the day of the last one */ n?: number; last?: ISODate }>;
  /** how often she has touched each paper */
  sheets?: Record<string, number>;
  /** what has passed the window */
  nights?: Record<string, ISODate>;
  /** the day on which he said that it can wait */
  low?: ISODate;
}
export interface SeasonNow { today: ISODate; hour?: number; low?: boolean; wet?: boolean; apart?: boolean; /** Ata has stopped it for now */ off?: boolean }
export type Chapter = Tale & { part: Part };

export const FROM = 9;
export const UNTIL = 22;
/** one that begins late needs its evening */
const LONG = 3;
const isChapter = (t: Tale): t is Chapter => !!t.part;
const day = (iso: string) => todayLocal(new Date(iso));

/** Every story, and its chapters by turn. */
export function stories(tales: Tale[]): Chapter[][][] {
  const all = new Map<string, Map<number, Chapter[]>>();
  for (const t of tales.filter(isChapter)) {
    const s = all.get(t.part.of) ?? new Map<number, Chapter[]>();
    s.set(t.part.n, [...(s.get(t.part.n) ?? []), t]);
    all.set(t.part.of, s);
  }
  return [...all.values()].map((s) => [...s].sort((a, b) => a[0] - b[0]).map(([, x]) => x));
}

const holds = (x: string, st: FokusState): boolean => (x.startsWith('!') ? !holds(x.slice(1), st) : !!st.season?.clues?.[x]?.at || !!st.told[x]);
const fits = (t: Chapter, st: FokusState) => t.part.if.every((x) => holds(x, st));
const told = (turn: Chapter[], st: FokusState) => turn.some((t) => st.told[t.id]);

/** The turn that is next, and the way it goes. */
function upNext(s: Chapter[][], st: FokusState, today: ISODate): { turn: Chapter[]; t?: Chapter } | undefined {
  const ahead = s.slice(s.reduce((n, turn, i) => (told(turn, st) ? i + 1 : n), 0));
  const leap = [...ahead].reverse().find((turn) => turn.some((t) => t.part.jump && t.from && t.from <= today && fits(t, st)));
  const turn = leap ?? ahead[0];
  return turn && { turn, t: turn.find((t) => fits(t, st)) };
}
function dayHasCome(t: Chapter, n: SeasonNow): boolean {
  if (t.from && t.from > n.today) return false;
  const w = t.part.when;
  return !w || (w.sky === 'wet' ? !!n.wet : !!n.apart) || n.today >= w.until;
}
const awake = (t: Chapter, n: SeasonNow) => n.hour === undefined || (n.hour >= Math.max(FROM, t.part.hour ?? 0) && n.hour < Math.max(UNTIL, (t.part.hour ?? 0) + LONG));

export interface Season {
  /** the chapter for today */
  offer?: Chapter;
  /** there would be one, but it has been a hard day */
  held?: Chapter;
  /** no other new tale for now */
  shut: boolean;
  /** when they may come again: these first */
  first: string[];
}
/** Did a day of its own overtake her? Then he tells her first what she has missed. */
function withRecap(s: Chapter[][], t: Chapter, st: FokusState): Chapter {
  const before = s[s.findIndex((turn) => turn.includes(t)) - 1];
  return t.part.recap && before && !told(before, st) ? { ...t, shots: [...t.part.recap, ...t.shots] } : t;
}
/** What somebody in it says about her. */
export function known(t: Tale, st: FokusState): Tale {
  const k = t.part?.know;
  if (!k) return t;
  const say = (k.findLast((x) => x.clue && st.season?.clues?.[x.clue]?.at) ?? k.find((x) => !x.clue))?.say ?? '';
  const put = (l: Tale['shots']) => l.map((s) => (s.cap.includes('{know}') ? { ...s, cap: s.cap.replace('{know}', say) } : s));
  return { ...t, shots: put(t.shots), end: put(t.end) };
}
export function season(tales: Tale[], st: FokusState, n: SeasonNow): Season {
  const out: Season = { shut: false, first: [] };
  if (n.off) return out;
  const today = Object.entries(st.told).some(([id, x]) => day(x.at) >= n.today && tales.some((t) => t.id === id && t.part));
  // a chapter that has waited for this very day has it to itself, whatever the hour
  const its = stories(tales).map((s) => upNext(s, st, n.today)?.t).find((t) => t?.part.jump && t.from === n.today && !st.told[t.id]);
  for (const s of stories(tales)) {
    const gate = s.flat().find((t) => t.part.then), begun = s[0].some((t) => !t.from || t.from <= n.today) || told(s[0], st);
    if (gate && begun && !st.told[gate.id] && !s.slice(s.findIndex((x) => x.includes(gate))).some((x) => told(x, st))) out.shut = true;
    if (gate && st.told[gate.id]) out.first.push(...gate.part.then!);
    const t = upNext(s, st, n.today)?.t;
    if (!t || today || out.offer || (its && its !== t) || !dayHasCome(t, n) || !awake(t, n)) continue;
    if (n.low) out.held ??= t;
    else out.offer = withRecap(s, t, st);
  }
  return out;
}

/**
 * The next chapter that announces itself, and when. It is known some days
 * ahead, so that nothing else takes its evening; every chapter before it needs
 * a day of its own. A hard day has no announcements.
 */
export function bell(tales: Tale[], st: FokusState, n: SeasonNow): { id: string; line: string; day: ISODate; hour: number } | undefined {
  if (n.off) return undefined;
  const had = Object.entries(st.told).some(([id, x]) => day(x.at) >= n.today && tales.some((t) => t.id === id && t.part));
  for (const s of stories(tales)) {
    const turn = upNext(s, st, n.today)?.turn, ahead = turn ? s.slice(s.indexOf(turn)) : [];
    const before = ahead.findIndex((x) => x.some((t) => t.part.bell && fits(t, st))), t = ahead[before]?.find((x) => x.part.bell && fits(x, st));
    if (!t || t.part.when) continue;
    const hour = t.part.hour ?? FROM, late = had || n.low || (!before && (n.hour ?? 0) >= hour);
    const soon = addDays(n.today, before + (late ? 1 : 0));
    return { id: t.id, line: t.part.bell!, day: t.from && t.from > soon ? t.from : soon, hour };
  }
}

/** What his room looks like because of it. */
export function traces(tales: Tale[], st: FokusState, n: SeasonNow): string[] {
  const out = new Set<string>();
  const add = (l: string[]) => l.forEach((x) => (x.startsWith('-') ? out.delete(x.slice(1)) : out.add(x)));
  for (const s of stories(tales)) {
    for (const turn of s) add(turn.find((t) => st.told[t.id])?.part.after ?? []);
    const next = upNext(s, st, n.today)?.t;
    if (next) add(dayHasCome(next, n) && !n.off ? next.part.due : next.part.wait);
    const t = trail(s.flat(), st);
    if (t) out.add(`trail${t.step}`);
  }
  return [...out].sort();
}
/** What she can follow through his room, and how far she has got. It's there until the next chapter. */
export function trail(tales: Tale[], st: FokusState): { clue: Clue; step: number; from: string } | undefined {
  const t = lately(tales, st)[0], c = t?.part.clue;
  return c?.trail && { clue: c, from: t.id, step: st.season?.clues?.[c.id]?.at ? c.trail.length : Math.min(c.trail.length - 1, st.season?.sheets?.[`trail.${c.id}`] ?? 0) };
}
/** She has pulled at it. At the last place she has it. */
export function pulled(st: FokusState, c: Clue, step: number): FokusState {
  const x = touchedSheet(st, `trail.${c.id}`, step + 1);
  return step + 1 >= c.trail!.length ? solved(x, c.id) : x;
}
/** The chapters that have a say, the latest first. */
const lately = (tales: Tale[], st: FokusState): Chapter[] => tales.filter(isChapter).filter((t) => st.told[t.id]).sort((a, b) => st.told[b.id].at.localeCompare(st.told[a.id].at));

/** What happens when she touches something that the story has put there. */
export function touched(tales: Tale[], st: FokusState, thing: string): string | undefined {
  const waiting = stories(tales).flatMap((s) => (told(s[0], st) ? [] : s[0]));
  return [...lately(tales, st), ...waiting].find((t) => t.part.touch[thing])?.part.touch[thing];
}
export const sheetOf = (tales: Tale[], id: string): Sheet | undefined => tales.flatMap((t) => t.part?.sheets ?? []).find((x) => x.id === id);
export const clueOf = (tales: Tale[], sheet: string): Clue | undefined => tales.find((t) => t.part?.clue?.sheet === sheet)?.part?.clue;

/** The clue that she's working on: until she has it, or the story has gone on without her. */
export function openClue(tales: Tale[], st: FokusState): { t: Chapter; clue: Clue } | undefined {
  for (const s of stories(tales)) for (let i = s.length - 1; i >= 0; i--) {
    const t = s[i].find((x) => st.told[x.id]), clue = t?.part.clue;
    if (!t || !clue || st.season?.clues?.[clue.id]?.at) continue;
    // the chapter that asks for it is where it's too late; if none does, the next one is
    const asks = s.findIndex((turn, k) => k > i && turn.some((x) => x.part.if.some((c) => c.replace('!', '') === clue.id)));
    if (!s.slice(asks < 0 ? i + 1 : asks).some((turn) => told(turn, st))) return { t, clue };
  }
}
/** One hint a visit, each on its day or later. A day on which she wasn't here costs her nothing. */
export function nudge(tales: Tale[], st: FokusState, today: ISODate): { clue: Clue; nudge: Nudge; days: number } | undefined {
  const o = openClue(tales, st);
  if (!o) return undefined;
  const c = st.season?.clues?.[o.clue.id], x = o.clue.nudges[c?.n ?? 0], days = diffDays(day(st.told[o.t.id].at), today);
  return x && days >= x.day && (c?.last ?? '') < today ? { clue: o.clue, nudge: x, days } : undefined;
}
const clues = (st: FokusState, id: string, x: object): FokusState => ({ ...st, season: { ...st.season, clues: { ...st.season?.clues, [id]: { ...st.season?.clues?.[id], ...x } } } });
export const nudged = (st: FokusState, id: string, today: ISODate): FokusState => clues(st, id, { n: (st.season?.clues?.[id]?.n ?? 0) + 1, last: today });
export const solved = (st: FokusState, id: string, at = new Date().toISOString()): FokusState => (st.season?.clues?.[id]?.at ? st : clues(st, id, { at }));
export const touchedSheet = (st: FokusState, id: string, n: number): FokusState => ({ ...st, season: { ...st.season, sheets: { ...st.season?.sheets, [id]: Math.max(n, st.season?.sheets?.[id] ?? 0) } } });

/** Dark enough to be seen against the sky, and before she's in bed. */
export const DUSK = 18, NIGHT = 23;
/** What passes the window tonight, once. It belongs to the last chapter, so it's gone when the next one is told. */
export function tonight(tales: Tale[], st: FokusState, hour: number): Chapter | undefined {
  const t = lately(tales, st)[0];
  return t?.part.tonight && !st.season?.nights?.[t.id] && hour >= DUSK && hour < NIGHT ? t : undefined;
}
export const passed = (st: FokusState, id: string, today: ISODate): FokusState => ({ ...st, season: { ...st.season, nights: { ...st.season?.nights, [id]: today } } });

/** From his last chapter to the tale of a day of theirs. */
export function bridge(tales: Tale[], st: FokusState, offer: Tale | undefined, today: ISODate): string | undefined {
  const t = lately(tales, st)[0];
  return offer?.on && t && day(st.told[t.id].at) === today ? t.part.bridge : undefined;
}

/** He asks for this long, and not in the evening. */
const ASKS = 3;
export function morning(tales: Tale[], st: FokusState, n: SeasonNow): { id: string; say: string; chips: string[]; then: string } | undefined {
  const t = lately(tales, st)[0], m = t?.part.morning;
  if (!t || !m || n.off || st.season?.nights?.[`morning.${t.id}`] || (n.hour ?? FROM) >= DUSK) return undefined;
  const days = diffDays(day(st.told[t.id].at), n.today);
  return days > 0 && days <= ASKS ? { id: `morning.${t.id}`, ...m } : undefined;
}
