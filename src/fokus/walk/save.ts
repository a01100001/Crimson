import type { Folk, Land, Say, Want } from './place';
import { rnd } from '../yard/px';
import { addDays, diffDays } from '@/lib/dates';

// What she has done out there, and the rules. No pictures and no clock in here.
// One favour a day for everybody, so a place opens in a few days and not in one
// evening; a plant takes three days, and only the ones that she has watered grow.

export const SPOTS = 6, RIPE = 3;
export interface Plot { k: string; s: number; wet: boolean }
export interface WalkSave {
  day: string; place: string; bag: Record<string, number>;
  /** by place.person: met, how many favours, the day of the last one */
  folk: Record<string, { met: boolean; done: number; day?: string; /** the tales he has talked about, and those he has had a favour for */ said?: string[]; had?: string[] }>;
  stamps: Record<string, number>; open: string[]; been: string[];
  /** the day on which each place opened */
  since: Record<string, string>;
  /** the long stories, by name (saga.ts), and the small things that she does for people */
  cases?: Record<string, import('./saga').CaseSave>; jobs?: { n: number; day?: string; done?: string[] };
  /** the letters she has opened, and the day of the last one (post.ts) */
  post?: { read: string[]; day?: string };
  /** picked up today, as place|x,y */
  got: string[]; plots: (Plot | null)[]; notes: string[];
}
export const freshWalk = (day: string): WalkSave => ({ day, place: 'garden', bag: {}, folk: {}, stamps: {}, open: ['garden'], been: ['garden'], since: { garden: day }, got: [], plots: Array(SPOTS).fill(null), notes: [] });

/** a new day: things have fallen from the trees again, and what was watered has grown */
export function turn(s: WalkSave, day: string): WalkSave {
  if (s.day === day) return s;
  return { ...s, day, got: [], plots: s.plots.map((p) => (p && p.wet ? { ...p, s: Math.min(RIPE, p.s + 1), wet: false } : p)) };
}
export const have = (s: WalkSave, item: string) => s.bag[item] ?? 0;
export function give(s: WalkSave, item: string, n: number): WalkSave {
  const left = Math.max(0, have(s, item) + n), bag = { ...s.bag, [item]: left };
  if (!left) delete bag[item];
  return { ...s, bag };
}
/** The spots where something lies today. The same all day, and others tomorrow. */
export function lying(l: Land, s: WalkSave): { item: string; at: [number, number] }[] {
  let d = 7;
  for (const c of `${s.day}${l.id}`) d = (d * 31 + c.charCodeAt(0)) | 0;
  return l.picks.flatMap((p, k) =>
    p.spots.map((at, i) => ({ at, r: rnd(d + i, k + 3) })).sort((a, b) => a.r - b.r).slice(0, p.n).map((x) => ({ item: p.item, at: x.at })),
  ).filter((x) => !s.got.includes(`${l.id}|${x.at}`));
}
export const pickUp = (s: WalkSave, l: Land, x: { item: string; at: [number, number] }): WalkSave => ({ ...give(s, x.item, 1), got: [...s.got, `${l.id}|${x.at}`] });

export const known = (s: WalkSave, l: Land, f: Folk): WalkSave['folk'][string] => s.folk[`${l.id}.${f.id}`] ?? { met: false, done: 0 };
/** "@miller:2 !@end": has he had two favours, and is the story of this place still going on? What isn't about her walk was settled when the place was read. */
export const yet = (s: WalkSave, l: Land, when?: string) => !when || when.split(/\s+/).every((x) => {
  const no = x[0] === '!', m = /^!?@(\w+)(?::(\d+))?$/.exec(x);
  if (!m) return true;
  const k = s.folk[`${l.id}.${m[1]}`];
  // nobody here is called that, so it's one of the long stories, and how many chapters of it are over
  if (m[1] !== 'end' && !l.folk.some((f) => f.id === m[1])) return no !== ((s.cases?.[m[1]]?.ch ?? 0) >= Number(m[2] ?? 1));
  return no !== (m[1] === 'end' ? s.been.includes(`end:${l.id}`) : (k?.done ?? 0) + (k?.had?.length ?? 0) >= Number(m[2] ?? 1));
});
export const idles = (s: WalkSave, l: Land, f: Folk) => f.idle.filter((t) => yet(s, l, f.idleAt[t]));
/** what he would like now; nothing if he has had his favour today, or has everything */
export function wantOf(s: WalkSave, l: Land, f: Folk): Want | undefined {
  const k = known(s, l, f);
  return k.day === s.day || l.hush ? undefined : f.later.find((w) => !k.had?.includes(w.since!) && yet(s, l, w.since)) ?? f.wants[k.done];
}
/** what he has to say about something that she has seen since they last spoke */
export const newsOf = (s: WalkSave, l: Land, f: Folk): Folk['news'][number] | undefined => (l.hush ? undefined : f.news.find((n) => !known(s, l, f).said?.includes(n.since) && yet(s, l, n.since)));
export const heard = (s: WalkSave, l: Land, f: Folk, since: string): WalkSave => { const k = known(s, l, f); return { ...s, folk: { ...s.folk, [`${l.id}.${f.id}`]: { ...k, said: [...(k.said ?? []), since] } } }; };
export const meet = (s: WalkSave, l: Land, f: Folk): WalkSave => (known(s, l, f).met ? s : { ...f.hands.reduce((x, [i, n]) => give(x, i, n), s), folk: { ...s.folk, [`${l.id}.${f.id}`]: { ...known(s, l, f), met: true } } });
export function favour(s: WalkSave, l: Land, f: Folk): WalkSave | null {
  const w = wantOf(s, l, f);
  if (!w || have(s, w.item) < w.n) return null;
  let n = give(s, w.item, -w.n);
  for (const [i, k] of w.gets) n = give(n, i, k);
  const k = known(s, l, f);
  return { ...n, stamps: { ...n.stamps, [l.id]: (n.stamps[l.id] ?? 0) + 1 }, folk: { ...n.folk, [`${l.id}.${f.id}`]: { ...k, met: true, day: s.day, ...(w.since ? { had: [...(k.had ?? []), w.since] } : { done: k.done + 1 }) } } };
}
/** where he stands: some move over once they've had what they wanted */
export const standing = (s: WalkSave, l: Land, f: Folk): [number, number] => f.wants.slice(0, known(s, l, f).done).reduce((p, w) => w.goes ?? p, f.at);
export const total = (l: Land) => l.folk.reduce((n, f) => n + f.wants.length + f.later.length, 0);
/** everybody has had what he wanted. What they think of later, after a tale, doesn't count */
export const finished = (s: WalkSave, l: Land) => l.folk.some((f) => f.wants.length) && l.folk.every((f) => known(s, l, f).done >= f.wants.length);

export const over = (s: WalkSave, l: Land): WalkSave => (s.been.includes(`end:${l.id}`) ? s : { ...s, been: [...s.been, `end:${l.id}`] });

/** The place after this one, if there is one, and what is missing. */
export const after = (all: Land[], id: string): Land | undefined => all[all.findIndex((l) => l.id === id) + 1];
export const missing = (s: WalkSave, all: Land[], l: Land): number => { const i = all.indexOf(l); return i <= 0 || s.open.includes(l.id) ? 0 : Math.max(0, l.needs - (s.stamps[all[i - 1].id] ?? 0)); };
/** The first day on which the bus could go there: a new place is something to look forward to. */
export const ready = (s: WalkSave, all: Land[], l: Land): string => { const p = all[all.indexOf(l) - 1]; return p ? addDays(s.since[p.id] ?? s.day, l.rest) : s.day; };
export const nights = (s: WalkSave, all: Land[], l: Land) => Math.max(0, diffDays(s.day, ready(s, all, l)));
/** the road there has to be lit first, and mended */
export const dark = (s: WalkSave, l: Land) => !!l.lamp && !s.notes.includes(`crew:${l.lamp}`);
/** Opens whatever has been earned, and says which place that was. */
export function unlock(s: WalkSave, all: Land[]): [WalkSave, Land | undefined] {
  const l = all.find((x, i) => i > 0 && !s.open.includes(x.id) && s.open.includes(all[i - 1].id) && missing(s, all, x) === 0 && nights(s, all, x) === 0 && !dark(s, x));
  return l ? [{ ...s, open: [...s.open, l.id], since: { ...s.since, [l.id]: s.day } }, l] : [s, undefined];
}

// ---- her own bed
export const seeds = (s: WalkSave) => Object.keys(s.bag).filter((k) => k.startsWith('seed:') && s.bag[k] > 0).map((k) => k.slice(5));
export type Job = 'plant' | 'water' | 'reap' | 'wait';
export const job = (s: WalkSave, i: number): Job | null => { const p = s.plots[i]; return !p ? (seeds(s).length ? 'plant' : null) : p.s >= RIPE ? 'reap' : p.wet ? 'wait' : 'water'; };
export function work(s: WalkSave, i: number, seed?: string): WalkSave {
  const p = s.plots[i], j = job(s, i), put = (v: Plot | null) => s.plots.map((x, k) => (k === i ? v : x));
  if (j === 'plant') { const k = seed ?? seeds(s)[0]; return { ...give(s, `seed:${k}`, -1), plots: put({ k, s: 0, wet: false }) }; }
  if (j === 'water') return { ...s, plots: put({ ...p!, wet: true }) };
  if (j === 'reap') return { ...give(give(s, p!.k, 2), `seed:${p!.k}`, 1), plots: put(null) }; // and a seed, so that the bed is never empty for good
  return s;
}
/** Two saves of the same walk, from two phones or two days: nothing that she has done is lost. */
export function merge(a: WalkSave, b: WalkSave): WalkSave {
  const [n, o] = a.day >= b.day ? [a, b] : [b, a], most = (x: Record<string, number>, y: Record<string, number>) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((k) => [k, Math.max(x[k] ?? 0, y[k] ?? 0)]));
  const folk = { ...o.folk };
  for (const [k, v] of Object.entries(n.folk)) { const w = folk[k], both = (p?: string[], q?: string[]) => (p || q ? [...new Set([...(p ?? []), ...(q ?? [])])] : undefined); folk[k] = !w ? v : { ...(v.done >= w.done ? v : w), met: v.met || w.met, said: both(w.said, v.said), had: both(w.had, v.had) }; }
  const since = { ...n.since }; for (const [k, v] of Object.entries(o.since)) if (!since[k] || v < since[k]) since[k] = v;
  // whoever is further on in a story is right about where it is
  const cases = { ...o.cases }; for (const [k, v] of Object.entries(n.cases ?? {})) { const w = cases[k], ahead = !w || v.ch > w.ch || (v.ch === w.ch && (v.at ?? -1) >= (w.at ?? -1)) ? v : w, both = (p: string[], q: string[] = []) => [...new Set([...p, ...q])]; cases[k] = { ...ahead, flags: both(v.flags, w?.flags), lamps: both(v.lamps, w?.lamps), pages: both(v.pages, w?.pages), ...(v.fed || w?.fed ? { fed: Object.fromEntries([...new Set([...Object.keys(v.fed ?? {}), ...Object.keys(w?.fed ?? {})])].map((l) => [l, most(v.fed?.[l] ?? {}, w?.fed?.[l] ?? {})])) } : {}) }; }
  const jobs = (n.jobs?.n ?? 0) >= (o.jobs?.n ?? 0) ? n.jobs : o.jobs;
  const post = n.post || o.post ? { read: [...new Set([...(o.post?.read ?? []), ...(n.post?.read ?? [])])], day: [n.post?.day, o.post?.day].filter(Boolean).sort().at(-1) } : undefined;
  return { ...n, ...(post ? { post } : {}), ...(n.cases || o.cases ? { cases } : {}), ...(jobs ? { jobs } : {}), since, folk, stamps: most(n.stamps, o.stamps), open: [...new Set([...n.open, ...o.open])], been: [...new Set([...n.been, ...o.been])], notes: [...new Set([...n.notes, ...o.notes])] };
}
