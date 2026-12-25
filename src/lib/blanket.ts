// The blanket. Foküs knits one ridge a day in the colour of her mood, from the
// day she arrives until the day before that day comes round again; then he
// binds it off and casts on the next one.
//
// Nothing of it is stored. The rows are read from her own log each time, so a
// day that she fills in or changes later is simply knitted again, and there's
// nothing here that a phone could lose. A day without a mood is a cream row.
//
// It's a real pattern. In garter stitch one ridge (two rows, there and back)
// is as high as one stitch is wide, so a day is always a whole ridge, every
// change of colour is at the same edge, and it doesn't curl.
import { addDays, diffDays, todayLocal, type ISODate } from './dates';
import type { DailyLog, DoseEvent, Role } from './types';
import type { Vault } from './vault';

export type Yarn = 'moss' | 'gold' | 'rose' | 'crimson' | 'sea' | 'rust' | 'plum' | 'fog' | 'cream';
export const YARNS: Record<Yarn, string> = {
  moss: '#7f9c78', gold: '#e3ae45', rose: '#e79fa6', crimson: '#a5243d', sea: '#5f8bad', rust: '#c9623a', plum: '#7a5488', fog: '#a7a1b4', cream: '#f1e4cb',
};
export const YARN_ORDER: Yarn[] = ['moss', 'gold', 'rose', 'crimson', 'sea', 'rust', 'plum', 'fog', 'cream'];
/** Twenty moods would be twenty balls of yarn, so moods that are related share one. */
export const YARN_OF: Record<string, Yarn> = {
  sakin: 'moss',
  mutlu: 'gold', enerjik: 'gold', silly: 'gold', proud: 'gold',
  cuddly: 'rose', romantic: 'rose',
  hot: 'crimson',
  hassas: 'sea', aglamakli: 'sea', lonely: 'sea', nostalgic: 'sea',
  sinirli: 'rust', hangry: 'rust', jealous: 'rust', overit: 'rust',
  kaygi: 'plum', overwhelmed: 'plum',
  odak: 'fog', bored: 'fog',
};

export interface Row { date: ISODate; yarn: Yarn; moods: string[] }
export interface Blanket {
  /** 1 for the first one */
  no: number;
  from: ISODate;
  /** the last day that belongs to it */
  to: ISODate;
  /** how many rows it'll have in the end: 365, or 366 */
  days: number;
  /** every finished day, oldest first */
  rows: Row[];
  /** today, while he's still waiting to hear which colour it is */
  waiting: boolean;
  /** every row is in, and he has bound it off */
  done: boolean;
}

/** The same day `n` years later. 29 February becomes the 28th when there isn't one. */
export function yearsLater(d: ISODate, n: number): ISODate {
  const to = `${String(Number(d.slice(0, 4)) + n).padStart(4, '0')}${d.slice(4)}`;
  return to.endsWith('02-29') && addDays(`${to.slice(0, 4)}-02-28`, 1).endsWith('03-01') ? `${to.slice(0, 4)}-02-28` : to;
}

/**
 * The day she arrived: the first thing that her phone wrote down with a clock
 * on it. Several kinds are asked, so that no single record can move the start.
 */
export function startOf(vault: Vault): ISODate | undefined {
  const at: string[] = [];
  for (const { data: f } of vault.list('fokusState')) at.push(f.arrived ?? '', f.met ?? '', ...Object.values(f.told ?? {}).map((x) => x.at));
  for (const { data: x } of vault.list('signal')) if (x.from === 'tracker') at.push(x.at);
  for (const { data: d } of vault.list('doseEvent')) at.push((d as DoseEvent).loggedAt);
  const first = at.filter((x) => !Number.isNaN(Date.parse(x))).sort((a, b) => Date.parse(a) - Date.parse(b))[0];
  return first ? todayLocal(new Date(first)) : undefined;
}

/** What he may see is what the calendar shows him: everything but "hot", unless she shares that. */
export const visible = (moods: string[], see: { role: Role; shareHot?: boolean }) => (see.role === 'tracker' || see.shareHot ? moods : moods.filter((m) => m !== 'hot'));

/** The colour of a day is the first mood that she tapped. */
export const yarnFor = (moods: string[]): Yarn => moods.map((m) => YARN_OF[m]).find(Boolean) ?? 'cream';

export function blankets(start: ISODate | undefined, logs: DailyLog[], today: ISODate, see: { role: Role; shareHot?: boolean }, only?: Record<ISODate, Yarn>): Blanket[] {
  if (!start || start > today) return [];
  const moods = new Map(logs.map((l) => [l.date, visible(l.moods ?? [], see)]));
  // `only`: he has the colours and nothing else
  const yarn = (d: ISODate): Yarn => (only ? only[d] ?? 'cream' : yarnFor(moods.get(d) ?? []));
  const out: Blanket[] = [];
  for (let n = 0; ; n++) {
    const from = yearsLater(start, n);
    if (from > today) return out;
    const next = yearsLater(start, n + 1);
    const to = addDays(next, -1);
    const days = diffDays(from, next);
    const waiting = today <= to && yarn(today) === 'cream';
    const count = Math.min(days, diffDays(from, today) + (waiting ? 0 : 1));
    const rows = Array.from({ length: count }, (_, i): Row => {
      const date = addDays(from, i);
      return { date, yarn: yarn(date), moods: moods.get(date) ?? [] };
    });
    out.push({ no: n + 1, from, to, days, rows, waiting, done: count === days });
  }
}

export interface Run { yarn: Yarn; n: number; from: ISODate; to: ISODate }
/** Days in a row with the same yarn. */
export function runs(rows: Row[]): Run[] {
  const out: Run[] = [];
  for (const r of rows) {
    const last = out[out.length - 1];
    if (last?.yarn === r.yarn) { last.n++; last.to = r.date; } else out.push({ yarn: r.yarn, n: 1, from: r.date, to: r.date });
  }
  return out;
}
export const tally = (rows: Row[]): [Yarn, number][] =>
  YARN_ORDER.map((y): [Yarn, number] => [y, rows.filter((r) => r.yarn === y).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);

// ---------------------------------------------------------------- the pattern

export type Weight = 'fine' | 'dk' | 'aran';
export interface Wool {
  /** stitches in 10 cm of garter stitch, which is also the number of ridges */
  gauge: number;
  needle: string;
  cast: number;
  /** metres in 100 g; the label knows better */
  metres: number;
}
export const WOOLS: Record<Weight, Wool> = {
  fine: { gauge: 28, needle: '3.25', cast: 280, metres: 400 },
  dk: { gauge: 22, needle: '4', cast: 220, metres: 215 },
  aran: { gauge: 18, needle: '5', cast: 200, metres: 165 },
};
/** Ridges of cream before the first day and after the last one, and along both sides. */
export const BORDER = 4;
/** A row eats this many times its own width. Worked out from the yardage of published garter blankets. */
const PER_WIDTH = 4.3;
const SPARE = 1.1;
/** two ends to weave in at every change, in metres */
const ENDS = 0.3;

export interface Pattern {
  wool: Wool;
  days: number;
  width: number; // cm, with the borders
  length: number;
  need: { yarn: Yarn; ridges: number; metres: number; grams: number; balls: number }[];
  /** along each side, for the border: one stitch in the end of every ridge */
  pick: number;
  ends: number;
  months: { key: string; runs: Run[] }[];
}

/** `days` is the length to plan for: what's knitted so far, or the whole year. */
export function pattern(rows: Row[], weight: Weight): Pattern {
  const wool = WOOLS[weight];
  const cm = (n: number) => (n / wool.gauge) * 10;
  const ridge = (stitches: number) => ((2 * cm(stitches)) / 100) * PER_WIDTH;
  const all = runs(rows);
  const pick = rows.length + 2 * BORDER;
  const border = 2 * BORDER * ridge(wool.cast) + 2 * BORDER * ridge(pick);
  const need = YARN_ORDER.map((yarn) => {
    const ridges = rows.filter((r) => r.yarn === yarn).length;
    const m = (ridges * ridge(wool.cast) + all.filter((r) => r.yarn === yarn).length * ENDS + (yarn === 'cream' ? border : 0)) * SPARE;
    const metres = Math.ceil(m);
    return { yarn, ridges, metres, grams: Math.ceil((metres / wool.metres) * 100), balls: Math.ceil(metres / (wool.metres / 2)) };
  }).filter((x) => x.metres > 0);
  const months: Pattern['months'] = [];
  for (const r of rows) {
    const key = r.date.slice(0, 7);
    if (months[months.length - 1]?.key !== key) months.push({ key, runs: [] });
  }
  for (const m of months) m.runs = runs(rows.filter((r) => r.date.startsWith(m.key)));
  return { wool, days: rows.length, width: Math.round(cm(wool.cast + 2 * BORDER)), length: Math.round(cm(pick)), need, pick, ends: 2 * all.length, months };
}
