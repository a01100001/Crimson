// Decides what he says. No AI in here: it looks at the moment, picks a subject
// and then a line she has not heard yet. What she has heard is remembered in
// one encrypted record.
import { hash } from './life';
import type { SeasonState } from './season';
import type { Find, Found, Hint, Intro } from './week';

export type Lines = Record<string, string[]>;
export interface FokusState {
  /** ids of lines she has heard, 6 letters each */
  seen: string[];
  /** tales told: what she chose, when, and whether it is a favourite */
  told: Record<string, { c: number; at: string; fav?: boolean }>;
  /** the new one that she has opened and not finished */
  begun?: { id: string; at: string };
  /** the day he told her that Ata can see how far she has got */
  row?: string;
  /** the day she said that the book she made herself is finished */
  book?: string;
  /** follow-up remarks about her choices that he has already made */
  after: string[];
  /** the tale on offer today */
  offer?: { date: string; id: string };
  /** when she opened the door to him for the first time */
  arrived?: string;
  met?: string;
  /** when he told her what the chat is for */
  intro?: string;
  /** her first week: the day on which he showed her each thing */
  week?: Partial<Record<Intro, string>>;
  /** what she has found, and when */
  found?: Found;
  /** how often he has hinted at what she hasn't */
  hints?: Partial<Record<Find, Hint>>;
  /** what she has done in the story that comes in chapters */
  season?: SeasonState;
  /** the last month that had an important announcement */
  alarm?: string;
  visit?: string;
  /** her walks: what she has done in the garden and further away */
  walk?: import('./walk/save').WalkSave;
  /** out in his garden: the tournaments and the trips he added that she has seen, and on which day */
  outside?: { fests?: Record<string, string>; trips?: Record<string, string> };
  /** the last evening on which he came to sit with her, and how many scenes she has had */
  sat?: { on: string; n: number };
  fed?: { at: string; food: string };
  meals?: number;
  /** what she did for his body, day by day (growth.ts) */
  care?: import('./growth').Day[];
  /** when he last came in out of the rain */
  rainAt?: string;
  /** the shape he last said something about */
  shapeSaid?: number;
  /** last day he shared a show reference */
  fact?: string;
  factsSeen?: string[];
  gifts?: string[];
  /** rounds: how many times the lines have started over */
  round?: number;
  /** heads-ups already sent to him */
  warned?: { lines?: number; tales?: number };
}
export const freshFokus = (): FokusState => ({ seen: [], told: {}, after: [] });

export const lineId = (t: string) => hash(t).toString(36).padStart(7, '0').slice(-6);

export interface Moment {
  minutes: number;
  /** 0 Monday .. 6 Sunday */
  weekday: number;
  moods: string[];
  symptoms: string[];
  phase?: string;
  weather?: 'rain' | 'cold' | 'hot' | 'wind' | 'snow' | 'mild';
  /** days since she was last here */
  away?: number;
  partner?: boolean;
}

/** Subjects that fit the moment, with how much they pull. */
export function subjects(m: Moment): [string, number][] {
  const out: [string, number][] = [];
  if (m.partner) return [['partner.any', 1]];
  for (const k of m.moods) out.push([`mood.${k}`, 5]);
  for (const k of m.symptoms) out.push([`sym.${k}`, 3]);
  if (m.phase) out.push([`phase.${m.phase}`, 1.5]);
  if (m.weather) out.push([`wx.${m.weather}`, 0.8]);
  const h = m.minutes / 60;
  out.push([h < 5 ? 'time.night' : h < 12 ? 'time.morning' : h < 18 ? 'time.afternoon' : h < 22.5 ? 'time.evening' : 'time.night', 1.6]);
  if (m.weekday >= 5) out.push(['time.weekend', 0.8]);
  if (m.weekday === 0) out.push(['time.monday', 0.8]);
  if (m.weekday === 4) out.push(['time.friday', 0.8]);
  out.push(['any', 2.2], ['ata', 0.7], ['interest.asia', 0.5], ['interest.knit', 0.5], ['interest.knight', 0.5], ['interest.mage', 0.4], ['interest.court', 0.3]);
  return out;
}

export interface Said {
  key: string;
  raw: string;
  id: string;
  /** she has heard this one before */
  repeat: boolean;
}

/** One line from the first subject that has something new; weighted by the moment. */
export function choose(lines: Lines, keys: [string, number][], seen: ReadonlySet<string>, rnd: () => number = Math.random): Said | null {
  const pools = keys.map(([key, w]) => ({ key, w, fresh: (lines[key] ?? []).filter((t) => !seen.has(lineId(t))), all: lines[key] ?? [] })).filter((p) => p.all.length);
  if (!pools.length) return null;
  const fresh = pools.filter((p) => p.fresh.length);
  const from = fresh.length ? fresh : pools;
  let r = rnd() * from.reduce((a, p) => a + p.w, 0);
  let p = from[from.length - 1];
  for (const q of from) if ((r -= q.w) <= 0) { p = q; break; }
  const list = p.fresh.length ? p.fresh : p.all;
  const raw = list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
  return { key: p.key, raw, id: lineId(raw), repeat: !p.fresh.length };
}

/** The two lines that suit her message best, out of the ones that she hasn't heard; he picks one of them. */
export function fitting(list: string[], seen: ReadonlySet<string>, fit: (raw: string) => number): string[] {
  const fresh = list.filter((t) => !seen.has(lineId(t)));
  return [...(fresh.length ? fresh : list)].map((t) => [t, fit(t)] as const).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([t]) => t);
}

export const fill = (t: string, her: string, him: string) => t.replaceAll('{her}', her).replaceAll('{him}', him);

/** Lines he can say at any moment; when these run low, Ata hears about it. */
export const EVERYDAY = ['any', 'ata', 'time.morning', 'time.afternoon', 'time.evening', 'time.night'];
export const LINES_LOW = 40;
/** about a month's worth: time enough to write new ones */
export const TALES_LOW = 8;
/** moods that make it a hard day */
export const LOW = ['aglamakli', 'hassas', 'kaygi', 'lonely', 'overwhelmed'];
export function unheard(lines: Lines, seen: ReadonlySet<string>, keys = EVERYDAY): number {
  return keys.reduce((n, k) => n + (lines[k] ?? []).filter((t) => !seen.has(lineId(t))).length, 0);
}

/** Her new lines from him join the ones that came with the app. */
export function withExtra(lines: Lines, extra: { key: string; text: string }[]): Lines {
  if (!extra.length) return lines;
  const out = { ...lines };
  for (const e of extra) out[e.key] = [...(out[e.key] ?? []), e.text];
  return out;
}

export interface Fact { topic: string; text: string; spoiler?: boolean }
/** The two shows they love come up often, her own interests now and then, the other shows about once a week. */
export const LOVED = ['adventure time', 'over the garden wall'];
export const HERS = ['medieval life', 'knitting', 'asian food'];
export function factFor(facts: Fact[], st: FokusState, date: string, rnd: () => number = Math.random): Fact | null {
  const seen = new Set(st.factsSeen ?? []);
  const days = st.fact ? Math.round((Date.parse(date) - Date.parse(st.fact)) / 864e5) : 99;
  const wait = (t: string) => (LOVED.includes(t) ? 2 : HERS.includes(t) ? 3 : 7);
  const pool = facts.filter((f) => !seen.has(lineId(f.text)) && days >= wait(f.topic.toLowerCase()));
  return pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
}
