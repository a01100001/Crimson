// Her own copy of the regular log: periods, day logs and every pill entry, in
// one plain file that she keeps wherever she likes (Files, iCloud, a laptop).
// It needs no server, no internet and no app to be read, and the app can take
// it back in: restoring only adds what this phone is missing and never writes
// over anything it already has, so it is safe to do twice.

import { isValidDate as isISODate, type ISODate } from './dates';
import { ownOf, writeOwn, type OwnPrefs } from './sharing';
import type { DailyLog, DoseEvent, PeriodRecord } from './types';
import type { Vault } from './vault';

export const COPY_KIND = 'crimson-log-copy';

export interface LogCopy {
  crimson: typeof COPY_KIND;
  v: 1;
  made: string;
  about: string;
  settings: OwnPrefs;
  periods: PeriodRecord[];
  days: DailyLog[];
  /** every pill entry, corrections included, oldest first */
  pill: (DoseEvent & { id: string })[];
}

const ABOUT = 'Cycle and pill log from Crimson. Plain JSON, not encrypted: readable without the app. In the app: Settings, Your data, Put a copy back.';

export function makeCopy(vault: Vault, now = new Date()): LogCopy {
  const periods = vault.list('period').map((x) => x.data).filter((p) => !p.own && p.start).map(({ start, end }) => (end ? { start, end } : { start }));
  const days = vault.list('log').map((x) => x.data);
  const pill = vault.list('doseEvent').map((x) => ({ ...x.data, id: x.id }));
  periods.sort((a, b) => a.start.localeCompare(b.start));
  days.sort((a, b) => a.date.localeCompare(b.date));
  pill.sort((a, b) => a.date.localeCompare(b.date) || a.loggedAt.localeCompare(b.loggedAt) || a.id.localeCompare(b.id));
  return { crimson: COPY_KIND, v: 1, made: now.toISOString(), about: ABOUT, settings: ownOf(vault), periods, days, pill };
}

export const copyName = (today: ISODate) => `crimson-log-${today}.json`;

const STATUS = new Set(['taken', 'late', 'missed', 'cleared']);
const SOURCE = new Set(['tap', 'edit', 'backfill']);
const isIso = (s: unknown): s is string => typeof s === 'string' && !Number.isNaN(Date.parse(s));
const isId = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s);

export interface Restored {
  periods: number;
  days: number;
  pill: number;
  settings: boolean;
  /** entries in the file that were already on this phone */
  had: number;
  /** entries that couldn't be read and were left out */
  skipped: number;
}

/** Reads a copy. Throws 'err.notCopy' for any other file. */
export function readCopy(text: string): LogCopy {
  let j: unknown;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error('err.notCopy');
  }
  const c = j as Partial<LogCopy>;
  if (!c || c.crimson !== COPY_KIND || c.v !== 1 || !Array.isArray(c.periods) || !Array.isArray(c.days) || !Array.isArray(c.pill)) throw new Error('err.notCopy');
  return c as LogCopy;
}

/** Adds to this phone what it is missing. Nothing on the phone is changed or removed. */
export async function restoreCopy(vault: Vault, c: LogCopy): Promise<Restored> {
  const out: Restored = { periods: 0, days: 0, pill: 0, settings: false, had: 0, skipped: 0 };
  const add: { kind: 'period' | 'log' | 'doseEvent'; data: unknown; id?: string; naturalKey?: string }[] = [];
  const starts = new Set(vault.list('period').map((x) => x.data.start));
  for (const p of c.periods) {
    if (!p || !isISODate(p.start) || (p.end !== undefined && !isISODate(p.end))) { out.skipped++; continue; }
    if (starts.has(p.start)) { out.had++; continue; }
    add.push({ kind: 'period', data: p.end ? { start: p.start, end: p.end } : { start: p.start }, naturalKey: p.start });
    starts.add(p.start);
    out.periods++;
  }
  const dates = new Set(vault.list('log').map((x) => x.data.date));
  for (const d of c.days) {
    if (!d || !isISODate(d.date)) { out.skipped++; continue; }
    if (dates.has(d.date)) { out.had++; continue; }
    add.push({ kind: 'log', data: d, naturalKey: d.date });
    dates.add(d.date);
    out.days++;
  }
  const ids = new Set(vault.list('doseEvent').map((x) => x.id));
  for (const e of c.pill) {
    if (!e || !isId(e.id) || !isISODate(e.date) || !STATUS.has(e.status) || !SOURCE.has(e.source) || !isIso(e.loggedAt) || (e.takenAt !== undefined && !isIso(e.takenAt))) { out.skipped++; continue; }
    if (ids.has(e.id)) { out.had++; continue; }
    const { id, ...ev } = e;
    const keep: DoseEvent = { date: ev.date, status: ev.status, loggedAt: ev.loggedAt, source: ev.source, ...(ev.takenAt ? { takenAt: ev.takenAt } : {}), ...(typeof ev.note === 'string' ? { note: ev.note.slice(0, 500) } : {}) };
    add.push({ kind: 'doseEvent', data: keep, id });
    ids.add(id);
    out.pill++;
  }
  if (add.length) await vault.putMany(add);
  // Her settings only where this phone has none: the pill's pack history is what makes the old months read right.
  const mine = ownOf(vault), more: OwnPrefs = {};
  const s = c.settings && typeof c.settings === 'object' ? c.settings : {};
  if (!mine.pill && s.pill && typeof s.pill === 'object' && isISODate(s.pill.packStart)) more.pill = s.pill;
  for (const k of ['defaultCycle', 'defaultPeriod', 'luteal'] as const) if (mine[k] === undefined && typeof s[k] === 'number') more[k] = s[k];
  if (Object.keys(more).length) {
    await writeOwn(vault, more);
    out.settings = true;
  }
  return out;
}
