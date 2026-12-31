import { sayOf, sift, type Say } from './place';
import { give, type WalkSave } from './save';

// His letterbox in the garden. It never rings and never sends anything to her
// phone: there's a flag up when something is in it, and that is all. At most
// one letter a day, and only on days when she comes. They are in the family file:
//
//   == post
//   mail tea | Foküs | What it says // and the next paragraph
//   gets flower 1                      what was in the envelope
//   from 2031-02-01                    not before that day
//   [@window:1 !@window:2] mail …      between the first and the second chapter of that story (saga.ts)
//   [@farm] mail …                     once she has been to that place
//   [the-tale] mail …                  and as in a place, once she has seen that tale
//
// The first one that she can have is the one that comes, so what has to be in
// time stands at the top.

export interface Mail { id: string; from: string; text: Say[]; gets: [string, number][]; day?: string; when?: string }

export function parsePost(src: string): Mail[] {
  const out: Mail[] = [];
  for (const part of `\n${src}`.split(/\n== /).slice(1)) {
    if (!/^post\s*\n/.test(part)) continue;
    for (const line of part.split('\n').slice(1).map((x) => x.trim()).filter((x) => x && !x.startsWith('#'))) {
      const gate = /^\[([^\]]*)\]\s*/.exec(line), when = gate?.[1].split(/\s+/).filter((x) => /^!?@/.test(x)).join(' ') || undefined;
      const [, k, rest = ''] = /^(\S+)\s*(.*)$/.exec(line.slice(gate?.[0].length ?? 0))!, last = out[out.length - 1];
      if (k === 'mail') { const [id, from, ...t] = rest.split(' | '); out.push({ id, from, text: sayOf(t.join(' | ')), gets: [], when }); }
      else if (k === 'gets') last.gets.push(...rest.split(',').map((x): [string, number] => { const [i, n = '1'] = x.trim().split(' '); return [i, Number(n)]; }));
      else if (k === 'from') last.day = rest;
      else throw new Error(`what is this: ${line}`);
    }
  }
  return out;
}
export function postOf(family: string | undefined, seen: (tale: string) => boolean = () => true, day = 0): Mail[] {
  if (!family?.includes('== post')) return [];
  try { return parsePost(sift(family, seen, day)); } catch { return []; }
}
const met = (s: WalkSave, when?: string) => !when || when.split(/\s+/).every((x) => { const no = x[0] === '!', [i, n = '1'] = x.replace(/^!?@/, '').split(':'); return no !== (s.cases?.[i] ? s.cases[i].ch >= Number(n) : s.been.includes(i)); });
/** What is in the box now: at most one letter, and none if she has had today's. */
export const inBox = (s: WalkSave, all: Mail[]): Mail | undefined => (s.post?.day === s.day ? undefined : all.find((m) => !s.post?.read.includes(m.id) && (!m.day || m.day <= s.day) && met(s, m.when)));
export const openMail = (s: WalkSave, m: Mail): WalkSave => ({ ...m.gets.reduce((x, [i, n]) => give(x, i, n), s), post: { read: [...(s.post?.read ?? []), m.id], day: s.day } });

/** The letter with the seal, the first time she goes out there. It's his, word for word: nobody else writes it. */
export const SEALED = 'letter';
export const sealed = (s: WalkSave, letter?: string) => !!letter?.trim() && !s.notes.includes(SEALED);
