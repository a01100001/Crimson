// Pill mode. Pack schedules are data, not medical rules: the app only tracks
// which day of the pack it is and whether she checked in. What to do after a
// missed or late pill is left to her pill's leaflet or a pharmacist.

import { addDays, diffDays, toUTC, type ISODate } from './dates';
import type { DailyLog, Dose } from './types';

export type PillType = '21-7' | '21-7p' | '24-4' | '28' | 'pop';

export interface PillConfig {
  enabled: boolean;
  type: PillType;
  packStart: ISODate; // day 1 of a pack (any pack; later packs follow on)
  time: string; // HH:MM, her usual time
  leaflet?: string; // her own pill's missed-pill instructions, pasted from the leaflet
  remind?: boolean; // push at pill time (default on)
  nudgeAfter?: number; // minutes; 0 = no follow-up
  partnerAlert?: boolean; // her switch, off by default
  partnerAfter?: number; // minutes after pill time
}

export interface PillSchedule {
  length: number;
  active: number;
  inactive: 'break' | 'placebo' | 'none';
}

export const SCHEDULES: Record<PillType, PillSchedule> = {
  '21-7': { length: 28, active: 21, inactive: 'break' }, // 21 pills, 7 days without
  '21-7p': { length: 28, active: 21, inactive: 'placebo' }, // 21 active + 7 placebo pills
  '24-4': { length: 28, active: 24, inactive: 'placebo' }, // 24 active + 4 placebo pills
  '28': { length: 28, active: 28, inactive: 'none' }, // continuous, no break
  pop: { length: 28, active: 28, inactive: 'none' }, // progestin-only, every day
};

export interface PackDay {
  day: number; // 1-based in the pack
  pack: number; // 0 = the pack that starts on packStart; negative before it
  length: number;
  kind: 'active' | 'placebo' | 'break';
  pillDue: boolean; // a pill (active or placebo) is taken today
}

export function packDay(cfg: PillConfig, date: ISODate): PackDay {
  const sch = SCHEDULES[cfg.type];
  const d = diffDays(cfg.packStart, date);
  const pack = Math.floor(d / sch.length);
  const day = d - pack * sch.length + 1;
  const kind = day <= sch.active ? 'active' : sch.inactive === 'break' ? 'break' : 'placebo';
  return { day, pack, length: sch.length, kind, pillDue: kind !== 'break' };
}

/** Days of the pack that `date` is in, with their kind. */
export function packDays(cfg: PillConfig, date: ISODate): { date: ISODate; day: number; kind: PackDay['kind'] }[] {
  const pd = packDay(cfg, date);
  const first = addDays(date, -(pd.day - 1));
  return Array.from({ length: pd.length }, (_, i) => {
    const d = addDays(first, i);
    return { date: d, day: i + 1, kind: packDay(cfg, d).kind };
  });
}

/** Expected withdrawal bleed: the inactive days of the pack (none for continuous / progestin-only). */
export function withdrawalDays(cfg: PillConfig, from: ISODate, count: number): Set<ISODate> {
  const out = new Set<ISODate>();
  for (let i = 0; i < count; i++) {
    const d = addDays(from, i);
    if (packDay(cfg, d).kind !== 'active') out.add(d);
  }
  return out;
}

export interface PillStatus {
  today: PackDay;
  takenToday?: Dose;
  streak: number; // due days in a row with a "taken" check-in, up to today
  last30: { due: number; taken: number; late: number; missed: number; notLogged: number };
}

export function pillStatus(cfg: PillConfig, doses: Dose[], today: ISODate): PillStatus {
  const byDate = new Map(doses.map((d) => [d.date, d]));
  const t = packDay(cfg, today);
  const takenToday = byDate.get(today);

  // streak: walk back from today (today counts only if already taken)
  let streak = 0;
  for (let i = takenToday?.status === 'taken' || takenToday?.status === 'late' ? 0 : 1; i < 400; i++) {
    const d = addDays(today, -i);
    if (toUTC(d) < toUTC(cfg.packStart)) break;
    if (!packDay(cfg, d).pillDue) continue;
    const s = byDate.get(d)?.status;
    if (s === 'taken' || s === 'late') streak++;
    else break;
  }

  const last30 = { due: 0, taken: 0, late: 0, missed: 0, notLogged: 0 };
  for (let i = 1; i <= 30; i++) {
    const d = addDays(today, -i);
    if (toUTC(d) < toUTC(cfg.packStart) || !packDay(cfg, d).pillDue) continue;
    last30.due++;
    const s = byDate.get(d)?.status;
    if (s === 'taken') last30.taken++;
    else if (s === 'late') last30.late++;
    else if (s === 'missed') last30.missed++;
    else last30.notLogged++;
  }
  return { today: t, takenToday, streak, last30 };
}

/** Bleeding logged on active-pill days (worth mentioning to a doctor), last 90 days. */
export function bleedingOnActiveDays(cfg: PillConfig, logs: DailyLog[], today: ISODate): ISODate[] {
  return logs
    .filter((l) => l.flow && l.flow !== undefined && diffDays(l.date, today) <= 90 && diffDays(l.date, today) >= 0)
    .filter((l) => toUTC(l.date) >= toUTC(cfg.packStart) && packDay(cfg, l.date).kind === 'active')
    .map((l) => l.date)
    .sort();
}

export function isValidTime(t: unknown): t is string {
  return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

export function defaultPill(today: ISODate): PillConfig {
  return { enabled: true, type: '21-7', packStart: today, time: '09:00', remind: true, nudgeAfter: 60, partnerAlert: false, partnerAfter: 180 };
}

/** Pill-free days in the next `days` days, for the server to skip reminders. */
export function skipDates(cfg: PillConfig, from: ISODate, days = 120): ISODate[] {
  const out: ISODate[] = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i);
    if (!packDay(cfg, d).pillDue) out.push(d);
  }
  return out;
}
