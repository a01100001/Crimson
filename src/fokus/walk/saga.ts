import { addDays, diffDays } from '@/lib/dates';
import { rnd } from '../yard/px';
import { sayOf, sift, type Folk, type Land, type Say } from './place';
import { give, have, type WalkSave } from './save';

// One long story that goes through all the places, a chapter at a time. It is
// text as well, in the family file, beside the places. How to write one:
//
//   == case window | Who Left the Window Open?
//   goal What she is trying to do, as he'd put it
//   lamp gate garden 200,240 | The lamp by the gate       one of the things she gets to light
//   burns gate first       it's on until that chapter begins, and out from then on
//   fuel gate stick 2, flower 1 | Why it wants that      what it burns; she can bring it whenever she likes
//   fuel gate later …      the same, but nobody mentions it before the chapter that needs it
//   feed gate stick | What he says when she puts that in
//   crew gate lantern 40,50 | What is said // and more   who comes once it's lit, and what they put up
//                          (without a thing they mend the road: a place with "lamp gate" opens then)
//   page 1 | What it says on it                          one of the things she finds
//   closed What it says in the book when all of it is over
//   chapter first | The First Lamp
//   from 2031-01-12         not before that day
//   rest 8                  days since the chapter before
//   asks Are you busy? | A bit of time // Good. | Not now // He doesn't mind.
//   recap What happened in it, for the book
//   cast goat garden 170,500 r act             somebody stands here from now on
//   cast wind garden 100,200 l blow | The wind | windy        somebody new
//   idle goat | what he says when it isn't his turn
//   sky rain                it rains from here on
//   hour 20                 the light in it; evening, unless it says something else
//   step garden talk goat | What the book says she has to do
//   < what he says at once, while she is still on her way
//   > what is said when she gets there
//   ~ what is said when it goes wrong
//   lamp gate / page 1 / gets carrot 2         what comes of it
//
// The steps: talk goat; look 40,50 | … | the lamp; find 40,50 60,70 | … | a track | print
// (a + line for each of them); carry 10,20 > 90,20 (a flame, and there are gusts);
// chase 10,20 40,60 90,80 | … | a page | page (it flies on until the last one);
// lead goat 200,300 (he comes along, slowly); sit 40,50 20 (his > lines, one after the
// other); fill gate (it wants its things now); bring goat fish 1; tune goat 3 1 2 (whistle it back); guess goat, order goat:
//
//   ? The question
//   a: An answer // what he says to that          b: * The right one // and to that
//
// An answer anywhere can leave a mark: "Yes {kind} // Oh." Then [#kind] and [!#kind]
// at the beginning of a line ask for it. [the-tale] works as it does in a place.
//
// A place can have, besides:
//
//   hear goat,snail : what one says // what the other says      once, as she walks past
//   job goat carrot 1 | What he asks for // more | What he says then      one of these a day
//   prize 5 thing 40,50 | what he says about it      stands in the garden after five of them
//
// [%4=1] at the beginning of a line: on every fourth day only.

export type Kind = 'fill' | 'talk' | 'look' | 'find' | 'carry' | 'chase' | 'lead' | 'sit' | 'bring' | 'tune' | 'guess' | 'order';
export interface Line extends Say { when?: string }
export interface Cast { id: string; land: string; at: [number, number]; face: 'l' | 'r'; act: string; name?: string; look?: string }
export interface Step {
  land: string; k: Kind; todo: string; who?: string; spots: [number, number][]; /** the lamp that wants its things */ lamp?: string; what?: string; icon?: string; n: number; item?: string; notes: number[];
  before: Line[]; say: Line[]; each: Line[][]; wrong: Line[][]; ask?: string; options: { label: string; reply: string; right: boolean }[];
  lamps: string[]; pages: string[]; gets: [string, number][]; cast: Cast[]; gone: string[]; rain: boolean;
}
export interface Chapter { id: string; title: string; from?: string; rest: number; hour: number; asks: Say[]; recap: Line[]; idle: Record<string, Line[][]>; steps: Step[] }
export interface Lamp { id: string; land: string; at: [number, number]; name: string; /** the chapter with which it goes out */ until?: string; fuel: [string, number][]; why?: string; later?: boolean; feed: Record<string, string>; crew?: { things: { n: string; at: [number, number] }[]; say: Say[] } }
export interface Case { id: string; title: string; goal: string; closed: string; lamps: Lamp[]; pages: { id: string; text: string }[]; chapters: Chapter[] }
export interface CaseSave { /** chapters behind her */ ch: number; /** the step she is at, while one is going on */ at?: number; /** what she has found of a step with several */ sub?: string[]; flags: string[]; lamps: string[]; pages: string[]; /** what she has put into which lamp */ fed?: Record<string, Record<string, number>>; /** the day on which she finished the last one */ last?: string; asked?: string; /** how often she has said not now */ no?: number }

const xy = (s: string): [number, number] => s.split(',').map(Number) as [number, number];
const GATE = /^\[([^\]]*)\]\s*/;
const KINDS = ['fill', 'talk', 'look', 'find', 'carry', 'chase', 'lead', 'sit', 'bring', 'tune', 'guess', 'order'];

export function parseCases(src: string): Case[] {
  const out: Case[] = [];
  for (const part of `\n${src}`.split(/\n== /).slice(1)) {
    if (!part.startsWith('case ')) continue;
    const [head, ...rows] = part.split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'));
    const [id, title] = head.slice(5).split(' | ');
    const c: Case = { id: id.trim(), title: title.trim(), goal: '', closed: '', lamps: [], pages: [], chapters: [] };
    let ch: Chapter | undefined, st: Step | undefined, cast: Cast[] = [], gone: string[] = [], rain = false;
    out.push(c);
    for (const row of rows) {
      // "> [#kind] Oh." is the same as "[#kind] > Oh."
      const line = row.replace(/^(\S+) (\[!?#[^\]]*\]) /, '$2 $1 ');
      const when = GATE.exec(line)?.[1].split(/\s+/).filter((x) => /^!?[@#]/.test(x)).join(' ') || undefined;
      const [, k, rest = ''] = /^(\S+)\s*(.*)$/.exec(line.replace(GATE, ''))!;
      const lines = (): Line[] => sayOf(rest).map((x) => ({ ...x, when }));
      if (k === 'goal') c.goal = rest;
      else if (k === 'closed') c.closed = rest;
      else if (k === 'page' && rest.includes(' | ')) { const [i, t] = rest.split(' | '); c.pages.push({ id: i, text: t }); }
      else if (k === 'lamp' && rest.includes(' | ')) { const [a, name] = rest.split(' | '), [i, land, at] = a.split(' '); c.lamps.push({ id: i, land, at: xy(at), name, fuel: [], feed: {} }); }
      else if (k === 'burns' || k === 'fuel' || k === 'feed' || k === 'crew') {
        const [a, ...t] = rest.split(' | '), [i, ...o] = a.trim().split(' '), l = c.lamps.find((x) => x.id === i);
        if (!l) throw new Error(`no such lamp: ${line}`);
        if (k === 'burns') l.until = o[0];
        else if (k === 'feed') l.feed[o[0]] = t[0];
        else if (k === 'fuel') { l.later = o[0] === 'later'; l.why = t[0]; l.fuel = o.slice(l.later ? 1 : 0).join(' ').split(',').map((x): [string, number] => { const [q, n = '1'] = x.trim().split(' '); return [q, Number(n)]; }); }
        else l.crew = { things: o.flatMap((x, n) => (n % 2 ? [] : [{ n: x, at: xy(o[n + 1]) }])), say: sayOf(t.join(' | ')) };
      }
      else if (k === 'chapter') { const [i, t] = rest.split(' | '); ch = { id: i, title: t, rest: 0, hour: 20, asks: [], recap: [], idle: {}, steps: [] }; st = undefined; cast = []; gone = []; rain = false; c.chapters.push(ch); }
      else if (!ch) throw new Error(`no chapter yet: ${line}`);
      else if (k === 'from') ch.from = rest;
      else if (k === 'rest') ch.rest = Number(rest);
      else if (k === 'asks') ch.asks.push(...sayOf(rest));
      else if (k === 'hour') ch.hour = Number(rest);
      else if (k === 'idle') { const [i, t] = rest.split(' | '); (ch.idle[i] ??= []).push(sayOf(t).map((x) => ({ ...x, when }))); }
      else if (k === 'recap') ch.recap.push(...lines());
      else if (k === 'cast') {
        const [a, name, look] = rest.split(' | '), [i, land, at, face, act = 'stand'] = a.split(' '), q: Cast = { id: i, land, at: xy(at), face: face === 'l' ? 'l' : 'r', act, name, look };
        const old = cast.find((x) => x.id === i && x.land === land);
        cast = [...cast.filter((x) => x !== old), { ...q, name: name ?? old?.name, look: look ?? old?.look }];
        gone = gone.filter((x) => x !== i);
      }
      else if (k === 'sky') rain = rest === 'rain';
      else if (k === 'uncast') { cast = cast.filter((x) => x.id !== rest); gone = [...gone, rest]; }
      else if (k === 'step') {
        const [a, todo, what, icon] = rest.split(' | '), [land, kind, ...o] = a.split(' ');
        if (!KINDS.includes(kind)) throw new Error(`no such step: ${line}`);
        const pts = o.filter((x) => /^-?\d+,-?\d+$/.test(x)).map(xy), nums = o.filter((x) => /^\d+$/.test(x)).map(Number), who = kind === 'fill' ? undefined : o.find((x) => /^[a-z]/.test(x)), lamp = kind === 'fill' ? c.lamps.find((x) => x.id === o[0]) : undefined;
        if (kind === 'fill' && !lamp) throw new Error(`no such lamp: ${line}`);
        st = { land, k: kind as Kind, todo, who: kind === 'sit' ? undefined : who, spots: lamp ? [lamp.at] : pts, lamp: lamp?.id, what, icon, n: nums[0] ?? 0, notes: kind === 'tune' ? nums : [], item: kind === 'bring' ? o[1] : undefined, before: [], say: [], each: [], wrong: [], options: [], lamps: [], pages: [], gets: [], cast, gone, rain };
        ch.steps.push(st);
      }
      else if (!st) throw new Error(`no step yet: ${line}`);
      else if (k === '<') st.before.push(...lines());
      else if (k === '>') st.say.push(...lines());
      else if (k === '~') st.wrong.push(lines());
      else if (k === '+') st.each.push(lines());
      else if (k === '?') st.ask = rest;
      else if (/^[a-z]:$/.test(k)) { const [l, ...reply] = rest.split(' // '); st.options.push({ label: l.replace(/^\*\s*/, ''), reply: reply.join(' // '), right: l.startsWith('*') }); }
      else if (k === 'lamp') st.lamps.push(rest);
      else if (k === 'page') st.pages.push(rest);
      else if (k === 'gets') st.gets.push(...rest.split(',').map((x): [string, number] => { const [i, n = '1'] = x.trim().split(' '); return [i, Number(n)]; }));
      else throw new Error(`what is this: ${line}`);
    }
  }
  return out;
}
/** Only the long stories of the family file, with what she can't know about yet left out. */
export function casesOf(family: string | undefined, seen: (tale: string) => boolean = () => true, day = 0): Case[] {
  if (!family?.includes('== case ')) return [];
  try { return parseCases(sift(family, seen, day)); } catch { return []; }
}

const NONE: CaseSave = { ch: 0, flags: [], lamps: [], pages: [] };
export const caseSave = (s: WalkSave, c: Case): CaseSave => s.cases?.[c.id] ?? NONE;
const put = (s: WalkSave, c: Case, v: Partial<CaseSave>): WalkSave => ({ ...s, cases: { ...s.cases, [c.id]: { ...caseSave(s, c), ...v } } });
/** "#kind !#cross": which way did she go? The rest was settled when it was read. */
export const marked = (v: CaseSave, when?: string) => !when || when.split(/\s+/).every((x) => !/^!?#/.test(x) || (x[0] === '!') !== v.flags.includes(x.replace(/^!?#/, '')));
export const told = (v: CaseSave, l: Line[]): Say[] => l.filter((x) => marked(v, x.when));

/** the one she is in, or that comes next */
export const caseNow = (s: WalkSave, all: Case[]): Case | undefined => all.find((c) => caseSave(s, c).ch < c.chapters.length);
export interface Going { c: Case; v: CaseSave; ch: Chapter; st: Step }
export function going(s: WalkSave, all: Case[]): Going | undefined {
  for (const c of all) { const v = caseSave(s, c), ch = c.chapters[v.ch], st = v.at === undefined ? undefined : ch?.steps[Math.min(v.at, ch.steps.length - 1)]; if (st) return { c, v, ch, st }; }
}
/** The next chapter, once its day has come, there has been a pause, and she can get to where it is. */
export function ready(s: WalkSave, all: Case[], lands: Land[], today: string): { c: Case; ch: Chapter } | undefined {
  if (going(s, all) || lands.some((l) => l.hush)) return;
  const c = caseNow(s, all), v = c && caseSave(s, c), ch = c?.chapters[v!.ch];
  if (!c || !v || !ch || (ch.from && ch.from > today) || (v.last && diffDays(v.last, today) < ch.rest)) return;
  return ch.steps.every((q) => s.open.includes(q.land) && lands.some((l) => l.id === q.land)) ? { c, ch } : undefined;
}
/** The first day on which it can come, as far as one can tell. */
export function dueOn(s: WalkSave | undefined, c: Case, i: number): string | undefined {
  const v = s ? caseSave(s, c) : NONE, ch = c.chapters[i], rested = i === v.ch && v.last ? addDays(v.last, ch.rest) : undefined;
  return [ch.from, rested].filter(Boolean).sort().at(-1);
}
/** He asks at most once a day. When she has said not now, he waits a little longer each time, but never for long. */
export const mayAsk = (s: WalkSave, c: Case, today: string) => { const v = caseSave(s, c); return !v.asked || diffDays(v.asked, today) >= Math.min(3, Math.max(1, v.no ?? 0)); };
export const asking = (s: WalkSave, c: Case, ch: Chapter): Say | undefined => ch.asks[Math.min(ch.asks.length - 1, caseSave(s, c).no ?? 0)];
export const refuse = (s: WalkSave, c: Case, today: string) => put(s, c, { asked: today, no: (caseSave(s, c).no ?? 0) + 1 });
export const begin = (s: WalkSave, c: Case) => put(s, c, { at: 0, sub: [], no: 0, asked: undefined });
export const mark = (s: WalkSave, c: Case, flag: string): WalkSave => { const v = caseSave(s, c); return v.flags.includes(flag) ? s : put(s, c, { flags: [...v.flags, flag] }); };
export const found = (s: WalkSave, g: Going, spot: [number, number]) => put(s, g.c, { sub: [...new Set([...(g.v.sub ?? []), String(spot)])] });
/** the spots of this step that she hasn't been to */
export const open = (g: Going) => (g.st.k === 'find' ? g.st.spots.filter((p) => !g.v.sub?.includes(String(p))) : g.st.spots);
/** One step further; after the last one the chapter is over. */
export function forward(s: WalkSave, g: Going, today: string): WalkSave {
  const { c, v, ch, st } = g, last = v.at! >= ch.steps.length - 1;
  let n = s;
  if (st.k === 'bring' && st.item) n = give(n, st.item, -st.n);
  for (const [i, k] of st.gets) n = give(n, i, k);
  return put(n, c, { lamps: [...new Set([...v.lamps, ...st.lamps])], pages: [...new Set([...v.pages, ...st.pages])], sub: [], ...(last ? { ch: v.ch + 1, at: undefined, last: today } : { at: v.at! + 1 }) });
}
export interface Shown extends Lamp { on: boolean; /** it's still burning, but it won't for long */ low: boolean; /** she can put something into it now */ open: boolean; /** and has something that it wants */ has: boolean }
export const lit = (s: WalkSave, all: Case[], land: string): Shown[] => all.flatMap((c) => {
  const v = caseSave(s, c), next = hungry(s, c), begun = v.ch > 0 || v.at !== undefined;
  return c.lamps.filter((l) => l.land === land && (begun || l.until)).map((l) => {
    const i = c.chapters.findIndex((x) => x.id === l.until), burning = i >= 0 && (v.ch < i || (v.ch === i && v.at === undefined)), open = next?.id === l.id, wants = open ? lacks(s, c, l) : [];
    return { ...l, on: v.lamps.includes(l.id) || burning, low: burning && open, open: wants.length > 0, has: wants.some(([q]) => have(s, q) > 0) };
  });
});
// ---- what the lamps burn
/** what it still wants */
export const lacks = (s: WalkSave, c: Case, l: Lamp): [string, number][] => l.fuel.map(([i, n]): [string, number] => [i, n - (caseSave(s, c).fed?.[l.id]?.[i] ?? 0)]).filter(([, n]) => n > 0);
/** The lamp that is waiting for something: the one in the step she is at, or else the next one that isn't lit. Nobody mentions one before the story has begun, or one he would rather keep quiet about. */
export function hungry(s: WalkSave, c: Case): Lamp | undefined {
  const v = caseSave(s, c), st = v.at === undefined ? undefined : c.chapters[v.ch]?.steps[v.at];
  if (st?.lamp) return c.lamps.find((l) => l.id === st.lamp);
  const l = v.ch > 0 || v.at !== undefined ? c.lamps.find((x) => !v.lamps.includes(x.id)) : undefined;
  return l && !l.later && l.fuel.length ? l : undefined;
}
/** As many of these as it wants, and as she has. */
export function feed(s: WalkSave, c: Case, l: Lamp, item: string): WalkSave {
  const n = Math.min(have(s, item), lacks(s, c, l).find(([i]) => i === item)?.[1] ?? 0), v = caseSave(s, c), was = v.fed?.[l.id] ?? {};
  return n ? put(give(s, item, -n), c, { fed: { ...v.fed, [l.id]: { ...was, [item]: (was[item] ?? 0) + n } } }) : s;
}
export const crewId = (lamp: string) => `crew:${lamp}`;
/** a lamp that she has lit here, and nobody has come about it yet */
export const crewDue = (s: WalkSave, all: Case[], land: string): Lamp | undefined => all.flatMap((c) => c.lamps.filter((l) => l.land === land && l.crew && caseSave(s, c).lamps.includes(l.id))).find((l) => !s.notes.includes(crewId(l.id)));

/** Everybody where the story wants him. Nobody else moves. */
export function staged(l: Land, g: Going | undefined): Folk[] {
  if (!g) return l.folk;
  const here = g.st.cast.filter((x) => x.land === l.id);
  const old = l.folk.filter((f) => !g.st.gone.includes(f.id)).map((f) => { const x = here.find((q) => q.id === f.id); return x ? { ...f, at: x.at, face: x.face, act: x.act, shy: [], ...(x.look ? { look: x.look } : {}) } : f; });
  const more = here.filter((x) => !l.folk.some((f) => f.id === x.id)).map((x): Folk => ({ id: x.id, name: x.name ?? x.id, look: x.look ?? x.id, at: x.at, face: x.face, act: x.act, hello: [], hands: [], wants: [], later: [], news: [], idle: [], idleAt: {}, shy: [], cameo: true }));
  return [...old, ...more];
}
/** what somebody is called in the story, wherever he lives */
export const nameOf = (g: Going, lands: Land[], id: string) => g.st.cast.find((x) => x.id === id && x.name)?.name ?? lands.flatMap((l) => l.folk).find((f) => f.id === id)?.name ?? id;

// ---- one small thing a day
export interface Job { id: string; land: string; who: string; item: string; n: number; ask: Say[]; thanks: Say[] }
const seedOf = (t: string) => { let d = 11; for (const c of t) d = (d * 31 + c.charCodeAt(0)) | 0; return d; };
/** Today's. Everybody who lives somewhere she can go has his turn, and nobody asks twice in a row. */
export function jobOf(s: WalkSave, lands: Land[]): Job | undefined {
  if (lands.some((l) => l.hush)) return;
  const all = lands.filter((l) => s.open.includes(l.id)).flatMap((l) => l.jobs).filter((j) => !s.jobs?.done?.includes(j.id));
  if (s.jobs?.day === s.day || !all.length) return;
  return [...all].sort((a, b) => rnd(seedOf(s.day), seedOf(a.id) % 9973) - rnd(seedOf(s.day), seedOf(b.id) % 9973))[0];
}
export function didJob(s: WalkSave, j: Job, all: number): WalkSave | null {
  if (have(s, j.item) < j.n) return null;
  const done = [...(s.jobs?.done ?? []), j.id];
  // when everybody has had his turn, they begin again, except for the last few
  return { ...give(s, j.item, -j.n), jobs: { n: (s.jobs?.n ?? 0) + 1, day: s.day, done: done.length >= all ? done.slice(done.length - Math.min(3, all - 1)) : done } };
}
