'use client';
// Plans when Foküs says hello on her lock screen. The server only learns the
// times; why he comes and what he says stay on the phone.
import { hash } from '@/fokus/life';
import { addDays, diffDays, todayLocal, type ISODate } from './dates';
import { sb } from './supabase';

const STORY = 'dongu.fokusStory';
const STORY_DUE = 'dongu.fokusStoryDue';
const DONE = 'dongu.fokusPlan';

/** Three notes a week from him, whatever they are about, and never two within most of a day; a hello that is only a hello keeps further away. */
export const PER_WEEK = 3;
const WEEK_MS = 7 * 864e5;
const APART = 18 * 3_600_000;
const HELLO_APART = 40 * 3_600_000;
export type Why = 'capsule' | 'comfort' | 'story' | 'alarm' | 'find' | 'hello';
export interface Want { at: number; why: Why; /** what a tap opens */ show?: string }
const FIRST: Why[] = ['capsule', 'comfort', 'story', 'alarm', 'find', 'hello'];

/**
 * Which of them may go out. The ones that matter choose first, and a hello
 * gives up its place for them: something new never comes on top. Whatever has
 * already gone out in the last seven days counts, wherever it was planned.
 */
export function ration(now: number, sent: number[], wants: Want[]): Want[] {
  const out: Want[] = [], taken = sent.filter((t) => t > now - WEEK_MS && t <= now);
  for (const w of wants.filter((x) => x.at > now).sort((a, b) => FIRST.indexOf(a.why) - FIRST.indexOf(b.why) || a.at - b.at)) {
    const all = [...taken, w.at].sort((a, b) => a - b);
    if (all.some((t, i) => i >= PER_WEEK && t - all[i - PER_WEEK] < WEEK_MS) || taken.some((t) => Math.abs(t - w.at) < (w.why === 'hello' ? HELLO_APART : APART))) continue;
    taken.push(w.at);
    out.push(w);
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Notes that have a sentence of their own; the service worker looks here first. */
export interface Special { from: number; to: number; line: string; show: string }
const SPECIAL = 'dongu.fokusSpecial';
/** the clock on the server looks every quarter of an hour, and is late by two hours at most */
const specialFor = (at: number, x: { line: string; show: string }): Special => ({ from: at - 60_000, to: at + 2.25 * 3_600_000, line: x.line, show: x.show });
export const readSpecials = (): Special[] => {
  try {
    return (JSON.parse(localStorage.getItem(SPECIAL) ?? '[]') as Special[]).filter((x) => x.to > Date.now());
  } catch {
    return [];
  }
};

/** About three hellos a week, between 11:00 and 21:00, away from pill time. */
export function helloTimes(from: ISODate, days: number, pillTime?: string): { date: ISODate; minutes: number }[] {
  const [h, m] = (pillTime ?? '').split(':').map(Number);
  const pill = Number.isFinite(h) ? h * 60 + (m || 0) : undefined;
  const out: { date: ISODate; minutes: number }[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    if (hash(`${date}hello`) % 100 >= 43) continue;
    let minutes = 660 + (hash(`${date}when`) % 600);
    if (pill !== undefined && Math.abs(minutes - pill) < 90) minutes = minutes + 150 <= 1260 ? minutes + 150 : minutes - 180;
    out.push({ date, minutes });
  }
  return out;
}
const at = (date: ISODate, minutes: number) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, Math.floor(minutes / 60), minutes % 60);
};

/** The morning a capsule opens, once it is near enough to plan. The hello is the usual one and doesn't say why. */
export function capsuleHello(day: ISODate | undefined, now: Date): Date | undefined {
  if (!day || diffDays(todayLocal(now), day) > 10) return undefined;
  const t = at(day, 600);
  return t > now ? t : undefined;
}
const HIS = 'dongu.hisPlan';
/** How far ahead his notes are left with the server. If she closes her calendar, nothing older than this is still on its way. */
const HIS_DAYS = 10;
/** His phone has no hellos. It gets the morning a capsule opens, and the shelf that has to be counted. */
export async function planHis(capsule: ISODate | undefined, own: { at: Date; line: string; show: string }[]): Promise<void> {
  const now = new Date(), day = capsuleHello(capsule, now);
  const soon = own.filter((x) => x.at > now && x.at.getTime() - now.getTime() < HIS_DAYS * 864e5);
  const due = [...new Set([...(day ? [day] : []), ...soon.map((x) => x.at)].map((x) => x.toISOString()))].sort(), key = due.join();
  if ((localStorage.getItem(HIS) ?? '') !== key) {
    const { error } = await sb().from('fokus_nudges').delete().gt('due_at', now.toISOString());
    if (error) return;
    if (due.length) {
      const { error: no } = await sb().from('fokus_nudges').insert(due.map((d) => ({ due_at: d })));
      if (no) return void localStorage.removeItem(HIS);
    }
    localStorage.setItem(HIS, key);
  }
  // one that has just gone out may still be on its way to this phone
  const words = [...readSpecials().filter((x) => x.from <= now.getTime()), ...soon.map((x): Special => specialFor(x.at.getTime(), x))];
  if (JSON.stringify(words) === localStorage.getItem(SPECIAL)) return;
  localStorage.setItem(SPECIAL, JSON.stringify(words));
  window.dispatchEvent(new Event('fokus:sw'));
}

export interface Plan {
  on: boolean;
  pillTime?: string;
  capsule?: ISODate;
  /** the monthly one, a chapter with an hour, and a surprise that she hasn't found, each with its own words */
  own?: { at: Date; why: 'alarm' | 'find' | 'story'; line: string; show: string }[];
}
export const moment = at;
let running: Promise<unknown> = Promise.resolve();
/** Rewrites the plan for the next ten days. Once a day is enough, unless something has changed. */
export function planHellos(p: Plan, force = false): Promise<Want[] | undefined> {
  const run = running.then(() => plan(p, force));
  running = run.catch(() => undefined);
  return run;
}
async function plan({ on, pillTime, capsule, own = [] }: Plan, force: boolean): Promise<Want[] | undefined> {
  const key = [todayLocal(), on, pillTime ?? '', capsule ?? '', ...own.map((x) => `${x.show}${x.at.getTime()}`)].join('|');
  try {
    if (!force && localStorage.getItem(DONE) === key) return undefined;
  } catch {
    return undefined;
  }
  const now = new Date(), ms = now.getTime();
  const { error } = await sb().from('fokus_nudges').delete().gt('due_at', now.toISOString());
  if (error) return undefined; // the server hasn't been updated yet
  let kept: Want[] = [];
  if (on) {
    const { data } = await sb().from('fokus_nudges').select('due_at').gt('due_at', new Date(ms - WEEK_MS).toISOString());
    const sent = ((data ?? []) as { due_at: string }[]).map((x) => Date.parse(x.due_at));
    const story = Number(localStorage.getItem(STORY_DUE) ?? 0), day = capsuleHello(capsule, now);
    kept = ration(ms, sent, [
      ...helloTimes(todayLocal(), 10, pillTime).map((x): Want => ({ at: at(x.date, x.minutes).getTime(), why: 'hello' })),
      ...own.map((x): Want => ({ at: x.at.getTime(), why: x.why, show: x.show })),
      ...(story > ms ? [{ at: story, why: 'comfort' } as Want] : []), // the visit after a rough day stays in the plan
      ...(day ? [{ at: day.getTime(), why: 'capsule' } as Want] : []),
    ]);
    if (kept.length) {
      const { error: no } = await sb().from('fokus_nudges').insert(kept.map((x) => ({ due_at: new Date(x.at).toISOString() })));
      if (no) return undefined;
    }
  }
  localStorage.setItem(SPECIAL, JSON.stringify(kept.flatMap((k) => { const o = own.find((x) => x.show === k.show && k.why === x.why); return o ? [specialFor(k.at, o)] : []; })));
  localStorage.setItem(DONE, key);
  window.dispatchEvent(new Event('fokus:sw'));
  return kept;
}

/** After a rough day he comes by a couple of hours later, or next morning if it's late. */
export function comfortTime(now: Date): Date {
  const d = new Date(now.getTime() + 2.25 * 3_600_000);
  if (d.getHours() >= 22 || d.getHours() < 9 || d.getDate() !== now.getDate()) {
    const t = new Date(now);
    if (now.getHours() >= 9) t.setDate(t.getDate() + 1);
    t.setHours(11, 10, 0, 0);
    return t;
  }
  return d;
}
export function planComfort(now = new Date()): void {
  try {
    const last = Number(localStorage.getItem(STORY) ?? 0);
    if (last > now.getTime()) return; // one is already on its way
    const due = comfortTime(now);
    localStorage.setItem(STORY, String(due.getTime() + 3 * 3_600_000));
    localStorage.setItem(STORY_DUE, String(due.getTime()));
    window.dispatchEvent(new Event('fokus:sw'));
    window.dispatchEvent(new Event('fokus:plan')); // it takes the place of a hello, it isn't one more
  } catch {
    /* the visit inside the app still happens */
  }
}
export const storyUntil = (): number => {
  try {
    return Number(localStorage.getItem(STORY) ?? 0);
  } catch {
    return 0;
  }
};
