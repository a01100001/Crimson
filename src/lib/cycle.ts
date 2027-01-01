// Cycle prediction. Runs entirely on the device: the server only ever sees
// ciphertext, so it cannot (and does not) compute anything about the cycle.
//
// Approach
// - Cycle length = days between consecutive period starts.
// - Gaps outside 15..90 days are treated as a missed entry, not a cycle.
// - The last (up to) 6 cycles are averaged with recent-heavy weights.
// - The spread (weighted SD) widens every predicted window, so irregular
//   cycles (PCOS etc.) get honest ranges instead of a fake exact date.
// - Ovulation is counted back from the next period (luteal phase ~14 days),
//   which is more stable than counting forward from the last one.
// - PMS lead time is learnt from her own logs when there is enough data.

import { addDays, diffDays, toUTC, type ISODate } from './dates';
import type { DailyLog, PeriodRecord } from './types';

export const MIN_CYCLE = 15;
export const MAX_CYCLE = 90;
const MAX_HISTORY = 6;
/** Every predicted day comes one day earlier than the plain count. */
export const EARLY_DAYS = 1;

/** The day her next one is expected, counted from her last start: lastStart + cycle - EARLY_DAYS. */
export function expectedStart(lastStart: ISODate, avgCycle: number): ISODate {
  return addDays(lastStart, Math.round(avgCycle) - EARLY_DAYS);
}
const WEIGHT_DECAY = 0.8;

export const PMS_SYMPTOMS = new Set(['bas', 'sis', 'gogus', 'akne', 'hassas', 'sinirli', 'kaygi', 'aglamakli', 'istah']);

export interface CycleSettings {
  defaultCycle: number;
  defaultPeriod: number;
  luteal: number;
}

export const DEFAULT_SETTINGS: CycleSettings = { defaultCycle: 28, defaultPeriod: 5, luteal: 14 };

export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'late' | 'unknown';

export interface Range {
  start: ISODate;
  end: ISODate;
}

export interface Prediction {
  hasData: boolean;
  lastStart?: ISODate;
  cycleDay?: number; // 1-based
  avgCycle: number;
  spread: number; // ± days
  irregular: boolean;
  periodLength: number;
  cyclesUsed: number;
  nextStart?: ISODate; // most likely
  nextWindow?: Range; // earliest .. latest
  ovulation?: ISODate;
  fertile?: Range;
  pms?: Range;
  pmsLead: number;
  pmsLearnt: boolean;
  phase: Phase;
  daysUntilNext?: number;
  ongoing: boolean; // bleeding today per records
}

export function sortPeriods(periods: PeriodRecord[]): PeriodRecord[] {
  const seen = new Map<string, PeriodRecord>();
  for (const p of periods) seen.set(p.start, p);
  return [...seen.values()].sort((a, b) => toUTC(a.start) - toUTC(b.start));
}

export function cycleLengths(periods: PeriodRecord[]): number[] {
  const s = sortPeriods(periods);
  const out: number[] = [];
  for (let i = 1; i < s.length; i++) {
    const len = diffDays(s[i - 1].start, s[i].start);
    if (len >= MIN_CYCLE && len <= MAX_CYCLE) out.push(len);
  }
  return out;
}

function weightedStats(values: number[]): { mean: number; sd: number } {
  // values: oldest .. newest; newest gets weight 1
  const recent = values.slice(-MAX_HISTORY);
  let wSum = 0;
  let mSum = 0;
  recent.forEach((v, i) => {
    const w = Math.pow(WEIGHT_DECAY, recent.length - 1 - i);
    wSum += w;
    mSum += w * v;
  });
  const mean = mSum / wSum;
  let vSum = 0;
  recent.forEach((v, i) => {
    const w = Math.pow(WEIGHT_DECAY, recent.length - 1 - i);
    vSum += w * (v - mean) ** 2;
  });
  return { mean, sd: Math.sqrt(vSum / wSum) };
}

export function periodLengthOf(p: PeriodRecord): number | undefined {
  if (!p.end) return undefined;
  const n = diffDays(p.start, p.end) + 1;
  return n >= 1 && n <= 15 ? n : undefined;
}

/**
 * Learn how many days before a period PMS symptoms usually start.
 * For each past cycle we take the earliest day in the 10 days before the
 * start that has at least one PMS-type symptom or mood logged.
 */
export function learnPmsLead(periods: PeriodRecord[], logs: DailyLog[]): number | undefined {
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const leads: number[] = [];
  for (const p of sortPeriods(periods).slice(-MAX_HISTORY)) {
    let lead: number | undefined;
    for (let k = 10; k >= 1; k--) {
      const l = byDate.get(addDays(p.start, -k));
      const tags = [...(l?.symptoms ?? []), ...(l?.moods ?? [])];
      if (tags.some((t) => PMS_SYMPTOMS.has(t))) {
        lead = k;
        break;
      }
    }
    if (lead !== undefined) leads.push(lead);
  }
  if (leads.length < 2) return undefined;
  const sorted = [...leads].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]; // median, robust to one odd month
}

export function predict(
  periodsIn: PeriodRecord[],
  logs: DailyLog[],
  today: ISODate,
  settings: CycleSettings = DEFAULT_SETTINGS,
): Prediction {
  const periods = sortPeriods(periodsIn).filter((p) => toUTC(p.start) <= toUTC(today));
  const lengths = cycleLengths(periods);
  const learntLead = learnPmsLead(periods, logs);
  const pmsLead = Math.min(10, Math.max(2, learntLead ?? 5));

  const pLens = periods.map(periodLengthOf).filter((n): n is number => n !== undefined);
  const periodLength = pLens.length
    ? Math.round(pLens.slice(-MAX_HISTORY).reduce((a, b) => a + b, 0) / Math.min(pLens.length, MAX_HISTORY))
    : settings.defaultPeriod;

  let avgCycle = settings.defaultCycle;
  let spread = 2; // honest uncertainty with no history
  if (lengths.length >= 1) {
    const { mean, sd } = weightedStats(lengths);
    avgCycle = mean;
    // With 1-2 cycles we cannot know the spread well; keep at least 2 days.
    spread = Math.max(lengths.length < 3 ? 2 : 1, Math.round(sd));
  }
  const range = lengths.length ? Math.max(...lengths.slice(-MAX_HISTORY)) - Math.min(...lengths.slice(-MAX_HISTORY)) : 0;
  const irregular = lengths.length >= 3 && (spread >= 4 || range >= 8);

  const base: Prediction = {
    hasData: periods.length > 0,
    avgCycle: Math.round(avgCycle * 10) / 10,
    spread,
    irregular,
    periodLength,
    cyclesUsed: Math.min(lengths.length, MAX_HISTORY),
    pmsLead,
    pmsLearnt: learntLead !== undefined,
    phase: 'unknown',
    ongoing: false,
  };
  if (!periods.length) return base;

  const last = periods[periods.length - 1];
  const cycleDay = diffDays(last.start, today) + 1;
  const ongoing = last.end ? toUTC(today) <= toUTC(last.end) : cycleDay <= periodLength;

  const expected = expectedStart(last.start, avgCycle);
  let nextStart = expected;
  // If the most likely day has passed, the period is late: move the
  // estimate to tomorrow and keep the window open from today.
  const late = toUTC(today) > toUTC(addDays(nextStart, spread));
  if (toUTC(nextStart) <= toUTC(today) && !ongoing) nextStart = addDays(today, late ? 1 : 0);

  const nextWindow: Range = {
    start: late ? today : addDays(expected, -spread),
    end: late ? addDays(today, spread) : addDays(expected, spread),
  };

  const ovulation = addDays(expected, -settings.luteal);
  const fertile: Range = {
    // sperm survive ~5 days; egg ~1 day. Widen by the spread for irregular cycles.
    start: addDays(ovulation, -5 - (irregular ? spread : 0)),
    end: addDays(ovulation, 1 + (irregular ? spread : 0)),
  };
  const pms: Range = { start: addDays(nextWindow.start, -pmsLead), end: addDays(nextWindow.start, -1) };

  let phase: Phase;
  if (ongoing) phase = 'menstrual';
  else if (late) phase = 'late';
  else if (Math.abs(diffDays(ovulation, today)) <= 1) phase = 'ovulation';
  else if (toUTC(today) < toUTC(ovulation)) phase = 'follicular';
  else phase = 'luteal';

  return {
    ...base,
    lastStart: last.start,
    cycleDay,
    nextStart,
    nextWindow,
    ovulation,
    fertile,
    pms,
    phase,
    daysUntilNext: diffDays(today, nextStart),
    ongoing,
  };
}

export type DayMark = {
  period?: 'actual' | 'predicted';
  fertile?: boolean;
  ovulation?: boolean;
  pms?: boolean;
  logged?: boolean;
};

/**
 * Marks for any day: real periods from records, then predicted cycles
 * projected forward `cyclesAhead` times from the prediction.
 */
export function markDays(
  days: ISODate[],
  periodsIn: PeriodRecord[],
  logs: DailyLog[],
  pred: Prediction,
  today: ISODate,
  settings: CycleSettings = DEFAULT_SETTINGS,
  cyclesAhead = 6,
): Map<ISODate, DayMark> {
  const periods = sortPeriods(periodsIn);
  const logged = new Set(logs.map((l) => l.date));
  const marks = new Map<ISODate, DayMark>();
  const get = (d: ISODate) => {
    let m = marks.get(d);
    if (!m) {
      m = {};
      marks.set(d, m);
    }
    return m;
  };
  const wanted = new Set(days);

  for (const p of periods) {
    const len = periodLengthOf(p) ?? (p.start === pred.lastStart && !p.end ? Math.max(pred.periodLength, diffDays(p.start, today) + 1) : pred.periodLength);
    for (let i = 0; i < len; i++) {
      const d = addDays(p.start, i);
      if (!wanted.has(d)) continue;
      // future days of an ongoing period are predictions
      get(d).period = toUTC(d) > toUTC(today) ? 'predicted' : 'actual';
    }
  }

  if (pred.nextStart && pred.hasData) {
    const step = Math.round(pred.avgCycle);
    for (let c = 0; c < cyclesAhead; c++) {
      const start = addDays(pred.nextStart, c * step);
      for (let i = 0; i < pred.periodLength; i++) {
        const d = addDays(start, i);
        if (wanted.has(d) && !marks.get(d)?.period) get(d).period = 'predicted';
      }
      const ovu = addDays(start, -settings.luteal);
      const fStart = addDays(ovu, -5 - (pred.irregular ? pred.spread : 0));
      const fEnd = addDays(ovu, 1 + (pred.irregular ? pred.spread : 0));
      for (let d = fStart; toUTC(d) <= toUTC(fEnd); d = addDays(d, 1)) if (wanted.has(d)) get(d).fertile = true;
      if (wanted.has(ovu)) get(ovu).ovulation = true;
      const winStart = c === 0 && pred.nextWindow ? pred.nextWindow.start : addDays(start, -pred.spread);
      for (let k = 1; k <= pred.pmsLead; k++) {
        const d = addDays(winStart, -k);
        if (wanted.has(d) && !marks.get(d)?.period) get(d).pms = true;
      }
    }
  }
  for (const d of days) if (logged.has(d)) get(d).logged = true;
  return marks;
}

export interface Insight {
  key: string; // symptom or mood key
  hits: number; // cycles where it appeared before the period
  cycles: number; // cycles looked at
  lead: number; // median days before the period
}

const PATTERN_TAGS = new Set(['bas', 'sis', 'gogus', 'akne', 'kramp', 'hassas', 'sinirli', 'kaygi', 'aglamakli', 'istah', 'uyku', 'yorgun', 'bel']);

/** Simple data-backed patterns: "in N of your last cycles X started ~K days before". */
export function findPatterns(periodsIn: PeriodRecord[], logs: DailyLog[]): Insight[] {
  const periods = sortPeriods(periodsIn).slice(-4);
  if (periods.length < 2) return [];
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const found = new Map<string, number[]>();
  for (const p of periods) {
    const firstLead = new Map<string, number>();
    for (let k = 7; k >= 1; k--) {
      const l = byDate.get(addDays(p.start, -k));
      for (const t of [...(l?.symptoms ?? []), ...(l?.moods ?? [])]) if (!firstLead.has(t)) firstLead.set(t, k);
    }
    for (const [t, k] of firstLead) found.set(t, [...(found.get(t) ?? []), k]);
  }
  const out: Insight[] = [];
  for (const [tag, leads] of found) {
    if (leads.length < 2 || !PATTERN_TAGS.has(tag)) continue;
    const share = leads.length / periods.length;
    if (share < 0.6) continue;
    const sorted = [...leads].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    out.push({ key: tag, hits: leads.length, cycles: periods.length, lead: median });
  }
  return out.sort((a, b) => a.key.localeCompare(b.key)).slice(0, 3);
}

/**
 * Keeps period records in step with the daily log. Logging a flow on a day
 * extends the period it belongs to, or starts a new one. Spotting alone
 * never starts a period.
 * Returns the records to write (changed or new) and the start of a record to
 * delete when two periods merge.
 */
export function applyFlow(
  periodsIn: PeriodRecord[],
  date: ISODate,
  flow: string | undefined,
): { upsert?: PeriodRecord; replaces?: ISODate } {
  if (!flow || flow === 'lek') return {};
  const periods = sortPeriods(periodsIn);
  for (const p of periods) {
    const end = p.end ?? p.start;
    if (toUTC(date) >= toUTC(p.start) && toUTC(date) <= toUTC(end)) return {}; // already inside
    if (date === addDays(end, 1) || (!p.end && toUTC(date) > toUTC(p.start) && diffDays(p.start, date) <= 10)) {
      return { upsert: { start: p.start, end: date } };
    }
    if (date === addDays(p.start, -1)) {
      return { upsert: { start: date, end: p.end ?? p.start }, replaces: p.start };
    }
  }
  return { upsert: { start: date, end: date } };
}
