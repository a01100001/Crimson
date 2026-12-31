// What the pill screens can say at one glance, and what the pack photos add.
// Everything here only reads the dose log: nothing writes to it, nothing
// "corrects" it. The log is the record; a photo can only raise a question.
// No advice of our own about missed pills either: that stays with her
// pill's leaflet and a pharmacist.

import { addDays, diffDays, toUTC, todayLocal, weekdayMon0, type ISODate } from './dates';
import { allStarts, dayRecords, packDay, packStartOf, SCHEDULES, startFor, type DayRecord, type PillConfig, type PillType } from './pill';
import type { DoseEvent } from './types';

type Ev = DoseEvent & { id?: string };

/** A pocket that the app sees in a photo (1-based, in pack order). */
export interface PhotoRead {
  brand?: string;
  /** pills that do something, and the ones that don't, as printed or as counted */
  active?: number;
  placebo?: number;
  /** empty spaces at the end of a 21-pill strip, if the strip shows them */
  breakDays?: number;
  /** weekday printed on the first pocket, Monday = 0 */
  firstWeekday?: number;
  /** pockets that are pushed through and empty */
  empty?: number[];
  /** the leaflet's own words about a missed or late pill, word for word */
  missedText?: string;
  /** how sure the reader says it is */
  sure?: 'high' | 'low';
}

export type PhotoKind = 'pack' | 'check' | 'leaflet';

export interface PillPhoto {
  /** encrypted file on this phone and the server (Vault.saveFile) */
  file: string;
  kind: PhotoKind;
  at: string;
  /** the pack it belongs to */
  packStart: ISODate;
  read?: PhotoRead;
  readAt?: string;
  /** what she did with what was read: took it, or left it */
  used?: 'yes' | 'no';
}

/** Kept on the pill settings; the oldest go once there are this many. */
export const PHOTOS_KEPT = 60;

// ------------------------------------------------------------ entered later

const HOUR = 3_600_000;

/** Local calendar day of an ISO time, on this phone. */
function localDay(iso: string): ISODate {
  return todayLocal(new Date(iso));
}

/**
 * True when the entry that says what this day is was not made at the time:
 * filled in on a later day, from the back-fill form, or with a time more
 * than two hours before the tap.
 */
export function enteredLater(rec: Pick<DayRecord, 'date' | 'trail'> | undefined): boolean {
  if (!rec) return false;
  const last = rec.trail[rec.trail.length - 1];
  if (!last) return false;
  if (last.source === 'backfill') return true;
  if (toUTC(localDay(last.loggedAt)) > toUTC(rec.date)) return true;
  if (last.takenAt && new Date(last.loggedAt).getTime() - new Date(last.takenAt).getTime() > 2 * HOUR) return true;
  return false;
}

// ------------------------------------------------------------ one glance

export type Glance =
  | { kind: 'taken'; at?: string; late: boolean; later: boolean }
  | { kind: 'missed' }
  | { kind: 'notYet'; time: string; past: number /* minutes past pill time, 0 before it */ }
  | { kind: 'break'; n: number; total: number };

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function glance(cfg: PillConfig, events: Ev[], today: ISODate, now: Date = new Date()): Glance {
  const pd = packDay(cfg, today);
  const active = SCHEDULES[startFor(cfg, today).type].active;
  if (!pd.pillDue) return { kind: 'break', n: pd.day - active, total: pd.length - active };
  const rec = dayRecords(events).get(today);
  if (rec?.status === 'missed') return { kind: 'missed' };
  if (rec) return { kind: 'taken', at: rec.at, late: rec.status === 'late', later: enteredLater(rec) };
  const cur = now.getHours() * 60 + now.getMinutes();
  return { kind: 'notYet', time: cfg.time, past: Math.max(0, cur - minutesOf(cfg.time)) };
}

// ------------------------------------------------------------ big warnings

export type Alert =
  | { kind: 'noPill'; n: number; total: number }
  | { kind: 'placebo'; n: number; total: number }
  | { kind: 'bleedSoon'; inDays: number }
  | { kind: 'bleedNow' }
  | { kind: 'newPackTomorrow' }
  | { kind: 'newPackToday' }
  | { kind: 'yesterdayEmpty'; date: ISODate }
  | { kind: 'packGaps'; dates: ISODate[] };

/** The few things she must not miss today, most pressing first. */
export function alerts(cfg: PillConfig, events: Ev[], today: ISODate): Alert[] {
  const out: Alert[] = [];
  const recs = dayRecords(events);
  const first = allStarts(cfg)[0].start;
  const pd = packDay(cfg, today);
  const sch = SCHEDULES[startFor(cfg, today).type];
  const yest = addDays(today, -1);
  const yestKnown = toUTC(yest) >= toUTC(first);
  if (yestKnown && packDay(cfg, yest).pillDue && !recs.has(yest)) out.push({ kind: 'yesterdayEmpty', date: yest });
  // Earlier days of this pack with nothing in the log (yesterday is above).
  const packFirst = packStartOf(cfg, today);
  const gaps: ISODate[] = [];
  for (let d = toUTC(packFirst) < toUTC(first) ? first : packFirst; toUTC(d) < toUTC(yest); d = addDays(d, 1)) {
    if (packDay(cfg, d).pillDue && !recs.has(d)) gaps.push(d);
  }
  if (gaps.length) out.push({ kind: 'packGaps', dates: gaps });
  if (pd.kind === 'break') out.push({ kind: 'noPill', n: pd.day - sch.active, total: pd.length - sch.active });
  if (pd.kind === 'placebo') out.push({ kind: 'placebo', n: pd.day - sch.active, total: pd.length - sch.active });
  if (pd.day === 1 && toUTC(today) > toUTC(first)) out.push({ kind: 'newPackToday' });
  if (pd.day === pd.length) out.push({ kind: 'newPackTomorrow' });
  if (sch.inactive !== 'none') {
    if (pd.kind !== 'active') out.push({ kind: 'bleedNow' });
    else if (sch.active - pd.day < 3) out.push({ kind: 'bleedSoon', inDays: sch.active - pd.day + 1 });
  }
  return out;
}

// ------------------------------------------------------------ a month in one line

export interface MonthSum {
  month: string; // YYYY-MM
  due: number;
  taken: number;
  late: number;
  missed: number;
  notLogged: number;
  later: number;
}

export function monthSum(cfg: PillConfig, events: Ev[], month: string, today: ISODate): MonthSum {
  const recs = dayRecords(events);
  const first = allStarts(cfg)[0].start;
  const sum: MonthSum = { month, due: 0, taken: 0, late: 0, missed: 0, notLogged: 0, later: 0 };
  for (let d = `${month}-01` as ISODate; d.startsWith(month) && toUTC(d) <= toUTC(today); d = addDays(d, 1)) {
    if (toUTC(d) < toUTC(first) || !packDay(cfg, d).pillDue) continue;
    sum.due++;
    const r = recs.get(d);
    if (!r) {
      if (d !== today) sum.notLogged++;
      else sum.due--; // today isn't over yet
      continue;
    }
    if (r.status === 'taken') sum.taken++;
    else if (r.status === 'late') sum.late++;
    else sum.missed++;
    if (r.status !== 'missed' && enteredLater(r)) sum.later++;
  }
  return sum;
}

/** The month just past, shown in the first days of a new one. */
export function lastMonthToShow(today: ISODate): string | null {
  const day = Number(today.slice(8, 10));
  if (day > 5) return null;
  return addDays(`${today.slice(0, 7)}-01` as ISODate, -1).slice(0, 7);
}

// ------------------------------------------------------------ "what now?"

export interface NowFacts {
  today: ISODate;
  kind: 'active' | 'placebo' | 'break';
  pillNo: number;
  todayState: 'taken' | 'late' | 'missed' | 'none' | 'noPill';
  todayAt?: string;
  /** the newest pill in the log that was taken, and how long ago */
  lastAt?: string;
  lastDate?: ISODate;
  hoursSince?: number;
  /** due days of the last 7 with nothing in the log, and the ones marked missed */
  empty: ISODate[];
  missed: ISODate[];
  /** her own leaflet's words, from the pack's photo or from Settings */
  leaflet?: string;
}

export function nowFacts(cfg: PillConfig, events: Ev[], today: ISODate, now: Date = new Date()): NowFacts {
  const recs = dayRecords(events);
  const first = allStarts(cfg)[0].start;
  const pd = packDay(cfg, today);
  const t = recs.get(today);
  let lastAt: string | undefined;
  let lastDate: ISODate | undefined;
  for (const r of recs.values()) {
    if (r.status === 'missed' || !r.at) continue;
    if (!lastAt || r.at > lastAt) {
      lastAt = r.at;
      lastDate = r.date;
    }
  }
  const empty: ISODate[] = [];
  const missed: ISODate[] = [];
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, -i);
    if (toUTC(d) < toUTC(first) || !packDay(cfg, d).pillDue) continue;
    const r = recs.get(d);
    if (!r) empty.push(d);
    else if (r.status === 'missed') missed.push(d);
  }
  const pack = startFor(cfg, today);
  return {
    today,
    kind: pd.kind,
    pillNo: pd.day,
    todayState: !pd.pillDue ? 'noPill' : t ? t.status : 'none',
    todayAt: t?.status !== 'missed' ? t?.at : undefined,
    lastAt,
    lastDate,
    hoursSince: lastAt ? Math.floor((now.getTime() - new Date(lastAt).getTime()) / HOUR) : undefined,
    empty: empty.reverse(),
    missed: missed.reverse(),
    leaflet: (pack.leaflet || cfg.leaflet)?.trim() || undefined,
  };
}

// ------------------------------------------------------------ the new pack's photo

/** Pack type that fits what a photo shows, if it fits one of the kinds the app knows. */
export function typeFromRead(r: PhotoRead): PillType | undefined {
  const a = r.active ?? 0;
  const p = r.placebo ?? 0;
  if (a === 24 && p === 4) return '24-4';
  if (a === 21 && p === 7) return '21-7p';
  if (a === 21 && !p) return '21-7';
  if (a === 28 && !p) return '28';
  return undefined;
}

/**
 * When the pack began, from what the photo shows: the weekday printed on its
 * first pocket and how many pockets are already empty. Without a weekday the
 * empty count alone says it (her last empty pocket being today's). Answers
 * are a proposal for her to check, never written by themselves.
 */
export function startFromRead(r: PhotoRead, today: ISODate, todayTaken: boolean): ISODate {
  const empty = r.empty?.length ?? 0;
  // the empty pockets are the days from the first one to today (or yesterday)
  const byCount = addDays(today, -(empty - (todayTaken || empty === 0 ? 1 : 0)));
  const guess = empty === 0 ? today : byCount;
  if (r.firstWeekday === undefined) return guess;
  // the nearest day with the printed weekday, not after today
  let best: ISODate | undefined;
  for (let i = 0; i < 35; i++) {
    const d = addDays(today, -i);
    if (weekdayMon0(d) !== r.firstWeekday) continue;
    if (!best || Math.abs(diffDays(d, guess)) < Math.abs(diffDays(best, guess))) best = d;
  }
  return best ?? guess;
}

// ------------------------------------------------------------ the check photo

export type Pocket =
  | { n: number; date: ISODate; is: 'ok' }
  /** empty in the pack, nothing in the log: did she take it? */
  | { n: number; date: ISODate; is: 'emptyNoEntry' }
  /** empty in the pack, but the log says missed */
  | { n: number; date: ISODate; is: 'emptyMissed' }
  /** still in the pack, but the log says taken */
  | { n: number; date: ISODate; is: 'fullButTaken' }
  /** a pocket for a day still to come is empty: maybe a pill from the wrong place */
  | { n: number; date: ISODate; is: 'aheadEmpty' };

/** Compares what the photo shows with the log, pocket by pocket. Only asks. */
export function comparePack(cfg: PillConfig, events: Ev[], read: PhotoRead, today: ISODate): Pocket[] {
  const recs = dayRecords(events);
  const first = packStartOf(cfg, today);
  const pd = packDay(cfg, today);
  const empty = new Set(read.empty ?? []);
  const out: Pocket[] = [];
  for (let n = 1; n <= pd.length; n++) {
    const date = addDays(first, n - 1);
    const kind = packDay(cfg, date).kind;
    if (kind === 'break') continue;
    const isEmpty = empty.has(n);
    if (toUTC(date) > toUTC(today)) {
      if (isEmpty) out.push({ n, date, is: 'aheadEmpty' });
      continue;
    }
    const r = recs.get(date);
    const taken = r && r.status !== 'missed';
    if (isEmpty && !r) out.push({ n, date, is: 'emptyNoEntry' });
    else if (isEmpty && r?.status === 'missed') out.push({ n, date, is: 'emptyMissed' });
    else if (!isEmpty && taken) out.push({ n, date, is: 'fullButTaken' });
    else out.push({ n, date, is: 'ok' });
  }
  return out;
}

export const mismatches = (p: Pocket[]) => p.filter((x) => x.is !== 'ok');

// ------------------------------------------------------------ what a reader sends back

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n) : undefined);
const int = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);

/** Takes only what fits; anything else a reader says is dropped. */
export function cleanRead(raw: unknown, kind: PhotoKind): PhotoRead | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const r: PhotoRead = {};
  if (kind === 'leaflet') {
    const t = typeof o.missedText === 'string' ? o.missedText.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, 4000) : undefined;
    if (t) r.missedText = t;
  } else {
    const b = clip(o.brand, 60);
    if (b) r.brand = b;
    r.active = int(o.active, 0, 28);
    r.placebo = int(o.placebo, 0, 7);
    r.breakDays = int(o.breakDays, 0, 7);
    r.firstWeekday = int(o.firstWeekday, 0, 6);
    if (Array.isArray(o.empty)) r.empty = [...new Set(o.empty.filter((x): x is number => int(x, 1, 28) !== undefined))].sort((a, b) => a - b);
  }
  r.sure = o.sure === 'high' ? 'high' : 'low';
  for (const k of Object.keys(r) as (keyof PhotoRead)[]) if (r[k] === undefined) delete r[k];
  return Object.keys(r).length > 1 ? r : null;
}

// ------------------------------------------------------------ saving what she said yes to

/**
 * Makes `start` the current pack (or adds to the pack that starts there),
 * keeping the old current pack among the earlier ones so past months stay right.
 */
export function withPack(cfg: PillConfig, start: ISODate, type: PillType, extra: { brand?: string; leaflet?: string } = {}): PillConfig {
  let packs = [...(cfg.packs ?? [])];
  const old = packs.find((p) => p.start === cfg.packStart);
  if (cfg.packStart !== start && !old) packs.push({ start: cfg.packStart, type: cfg.type });
  const mine = packs.find((p) => p.start === start);
  const entry = { ...mine, start, type, ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v)) };
  packs = [...packs.filter((p) => p.start !== start), entry].sort((a, b) => toUTC(a.start) - toUTC(b.start));
  const isNewer = toUTC(start) >= toUTC(cfg.packStart);
  return isNewer ? { ...cfg, packStart: start, type, packs } : { ...cfg, packs };
}

/** Adds or replaces one photo's entry, keeping the newest PHOTOS_KEPT. */
export function withPhoto(cfg: PillConfig, ph: PillPhoto): PillConfig {
  const list = [...(cfg.photos ?? []).filter((p) => p.file !== ph.file), ph].slice(-PHOTOS_KEPT);
  return { ...cfg, photos: list };
}
