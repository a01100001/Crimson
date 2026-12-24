'use client';
// Plans when Foküs says hello on her lock screen. The server only learns the
// times; why he comes and what he says stay on the phone.
import { hash } from '@/fokus/life';
import { addDays, todayLocal, type ISODate } from './dates';
import { sb } from './supabase';

const STORY = 'dongu.fokusStory';
const STORY_DUE = 'dongu.fokusStoryDue';
const DONE = 'dongu.fokusPlan';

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

/** Rewrites the plan for the next ten days. Once a day is enough. */
export async function planHellos(on: boolean, pillTime?: string, force = false): Promise<void> {
  const key = `${todayLocal()}|${on}|${pillTime ?? ''}`;
  try {
    if (!force && localStorage.getItem(DONE) === key) return;
  } catch {
    return;
  }
  const now = new Date();
  const { error } = await sb().from('fokus_nudges').delete().gt('due_at', now.toISOString());
  if (error) return; // the server hasn't been updated yet
  if (on) {
    const rows = helloTimes(todayLocal(), 10, pillTime).map((x) => at(x.date, x.minutes)).filter((d) => d > now).map((d) => ({ due_at: d.toISOString() }));
    const story = Number(localStorage.getItem(STORY_DUE) ?? 0); // the visit after a rough day stays in the plan
    if (story > now.getTime()) rows.push({ due_at: new Date(story).toISOString() });
    if (rows.length) await sb().from('fokus_nudges').insert(rows);
  }
  localStorage.setItem(DONE, key);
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
export async function planComfort(now = new Date()): Promise<void> {
  try {
    const last = Number(localStorage.getItem(STORY) ?? 0);
    if (last > now.getTime()) return; // one is already on its way
    const due = comfortTime(now);
    localStorage.setItem(STORY, String(due.getTime() + 3 * 3_600_000));
    localStorage.setItem(STORY_DUE, String(due.getTime()));
    window.dispatchEvent(new Event('fokus:sw'));
    await sb().from('fokus_nudges').insert({ due_at: due.toISOString() });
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
