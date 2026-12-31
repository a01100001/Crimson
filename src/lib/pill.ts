// Pill mode. Pack schedules are data, not medical rules: the app only tracks
// which day of the pack it is and whether she checked in. What to do after a
// missed or late pill is left to her pill's leaflet or a pharmacist.

import { addDays, diffDays, toUTC, type ISODate } from './dates';
import type { DailyLog, Dose, DoseEvent } from './types';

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
  weekdays?: boolean; // her pack has weekday labels printed (default true)
  /** Earlier packs, so past months stay right when the pack type or start changes. */
  packs?: PackStart[];
  /** Keep reminding until she checks in: every this many minutes (0 = once), at most repeatMax more times. */
  repeatEvery?: number;
  repeatMax?: number;
  /** Photos of her packs and leaflet (encrypted files), newest last. */
  photos?: import('./pillPlus').PillPhoto[];
  /** Her answer to "may Crimson send the photo out to be read?"; unset = not asked yet. */
  readPhotos?: boolean;
}

export interface PackStart {
  start: ISODate;
  type: PillType;
  /** what the pack is called, from its photo or typed by her */
  brand?: string;
  /** this pack's own leaflet words on a missed or late pill, when she read it from a photo */
  leaflet?: string;
}

/** All known pack starts, oldest first, the current one included. */
export function allStarts(cfg: PillConfig): PackStart[] {
  const map = new Map<ISODate, PackStart>();
  for (const p of cfg.packs ?? []) map.set(p.start, p);
  map.set(cfg.packStart, { ...map.get(cfg.packStart), start: cfg.packStart, type: cfg.type });
  return [...map.values()].sort((a, b) => toUTC(a.start) - toUTC(b.start));
}

/** The pack start that governs a date: the latest one on or before it (or the first, before any). */
export function startFor(cfg: PillConfig, date: ISODate): PackStart {
  const starts = allStarts(cfg);
  let pick = starts[0];
  for (const p of starts) if (toUTC(p.start) <= toUTC(date)) pick = p;
  return pick;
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
  const st = startFor(cfg, date);
  const sch = SCHEDULES[st.type];
  const d = diffDays(st.start, date);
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
/** Day 1 of the pack that contains `date`. */
export function packStartOf(cfg: PillConfig, date: ISODate): ISODate {
  return addDays(date, -(packDay(cfg, date).day - 1));
}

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
    if (toUTC(d) < toUTC(allStarts(cfg)[0].start)) break;
    if (!packDay(cfg, d).pillDue) continue;
    const s = byDate.get(d)?.status;
    if (s === 'taken' || s === 'late') streak++;
    else break;
  }

  const last30 = { due: 0, taken: 0, late: 0, missed: 0, notLogged: 0 };
  for (let i = 1; i <= 30; i++) {
    const d = addDays(today, -i);
    if (toUTC(d) < toUTC(allStarts(cfg)[0].start) || !packDay(cfg, d).pillDue) continue;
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
    .filter((l) => toUTC(l.date) >= toUTC(allStarts(cfg)[0].start) && packDay(cfg, l.date).kind === 'active')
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

// ---------------------------------------------------------------- dose log
// Every tap or edit is its own immutable event (never overwritten), so two
// phones offline can both add entries and nothing is lost when they sync.
// The current state of a day is its newest event; the rest is the audit trail.

export interface DayRecord extends Dose {
  trail: DoseEvent[]; // oldest first
}

function eventOrder(a: DoseEvent & { id?: string }, b: DoseEvent & { id?: string }) {
  return a.loggedAt.localeCompare(b.loggedAt) || (a.id ?? '').localeCompare(b.id ?? '');
}

export function dayRecords(events: (DoseEvent & { id?: string })[]): Map<ISODate, DayRecord> {
  const byDay = new Map<ISODate, (DoseEvent & { id?: string })[]>();
  for (const e of events) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  const out = new Map<ISODate, DayRecord>();
  for (const [date, list] of byDay) {
    const trail = [...list].sort(eventOrder);
    const last = trail[trail.length - 1];
    if (last.status === 'cleared') continue;
    out.set(date, { date, status: last.status, at: last.takenAt ?? last.loggedAt, trail });
  }
  return out;
}

/** Trail including days whose newest event cleared them (for the audit view). */
export function trailFor(events: (DoseEvent & { id?: string })[], date: ISODate): DoseEvent[] {
  return events.filter((e) => e.date === date).sort(eventOrder);
}

export function dosesFrom(events: (DoseEvent & { id?: string })[]): Dose[] {
  return [...dayRecords(events).values()].map(({ date, status, at }) => ({ date, status, at }));
}

/** Days in a past pack (up to yesterday) that are due and have no entry: used by "mark whole pack". */
export function unloggedDueDays(cfg: PillConfig, events: DoseEvent[], packFirstDay: ISODate, today: ISODate): ISODate[] {
  const have = dayRecords(events);
  const pd = packDay(cfg, packFirstDay);
  const out: ISODate[] = [];
  for (let i = 0; i < pd.length; i++) {
    const d = addDays(packFirstDay, i);
    if (toUTC(d) >= toUTC(today)) break;
    if (packStartOf(cfg, d) !== packFirstDay) break;
    if (packDay(cfg, d).pillDue && !have.has(d)) out.push(d);
  }
  return out;
}

/** Local ISO time for a date + HH:MM, for back-filled entries. */
export function atLocal(date: ISODate, hhmm: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, h || 0, mi || 0).toISOString();
}

export interface PillRow {
  date: ISODate;
  packStart: ISODate;
  packDay: number;
  kind: PackDay['kind'];
  status: 'taken' | 'late' | 'missed' | 'pill-free' | 'not logged';
  takenAt: string;
  loggedAt: string;
  source: string;
  edits: number;
}

/** One row per day for reports and CSV, oldest first. */
export function pillRows(cfg: PillConfig, events: DoseEvent[], from: ISODate, to: ISODate): PillRow[] {
  const recs = dayRecords(events);
  const first = allStarts(cfg)[0].start;
  const rows: PillRow[] = [];
  for (let d = toUTC(from) < toUTC(first) ? first : from; toUTC(d) <= toUTC(to); d = addDays(d, 1)) {
    const pd = packDay(cfg, d);
    const r = recs.get(d);
    const last = r?.trail[r.trail.length - 1];
    rows.push({
      date: d,
      packStart: packStartOf(cfg, d),
      packDay: pd.day,
      kind: pd.kind,
      status: r ? r.status : pd.pillDue ? 'not logged' : 'pill-free',
      takenAt: r && r.status !== 'missed' ? r.at ?? '' : '',
      loggedAt: last?.loggedAt ?? '',
      source: last?.source ?? '',
      edits: r ? r.trail.length - 1 : 0,
    });
  }
  return rows;
}

export function toCsv(rows: PillRow[]): string {
  const head = ['date', 'pack_start', 'pack_day', 'pill_kind', 'status', 'taken_at', 'logged_at', 'source', 'edits'];
  const esc = (v: string | number) => {
    const t = String(v);
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return [head.join(','), ...rows.map((r) => [r.date, r.packStart, r.packDay, r.kind, r.status, r.takenAt, r.loggedAt, r.source, r.edits].map(esc).join(','))].join('\n') + '\n';
}

export interface BlisterSlot {
  date: ISODate;
  day: number; // 1-based position in the pack
  row: number;
  col: number;
  kind: PackDay['kind'];
}

/** Slots laid out like a real blister: rows of 7, in pack order. */
export function blisterLayout(cfg: PillConfig, date: ISODate): BlisterSlot[] {
  return packDays(cfg, date).map((d, i) => ({ date: d.date, day: d.day, row: Math.floor(i / 7), col: i % 7, kind: d.kind }));
}
