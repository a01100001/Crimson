// How Foküs changes with the way he is looked after. Nothing here is stored:
// the days she fed, walked, trained and combed him decide, so both phones
// work it out the same way from the same list.
//
// The rules, in one place:
// - his shape follows the last 7 days of food against movement, slowly
// - past the daily limit he says no (with a joke about himself, never about her)
// - muscle needs food and training together; it builds over weeks and fades over weeks
// - fur grows while she combs him now and then; uncombed it only gets comically messy
// - rain makes him wet; he shakes and stays fluffy for a few hours
// - he never gets ill and nothing blames her: on days nobody looks after him
//   everything drifts back to normal at half the speed it came

export interface Day {
  /** YYYY-MM-DD, her local day */
  date: string;
  /** treats she gave him (his own meals happen anyway) */
  meals?: number;
  /** walks in the garden */
  yard?: number;
  /** turns in the square wheel */
  wheel?: number;
  /** sets of deadlifts */
  lift?: number;
  /** combed at least once */
  comb?: boolean;
}

export interface Body {
  /** -1 slim .. 0 as he came .. 1 very round */
  fat: number;
  /** 0 .. 1 */
  muscle: number;
  /** 0 as he came .. 1 the full mane */
  fur: number;
  /** 0 neat .. 1 he has clearly slept in a hedge */
  mess: number;
  /** 1 .. 5, 3 is how he came */
  stage: Stage;
  /** muscle and a full belly together: the bodybuilder in the off season */
  bulk: number;
  /** days somebody looked after him; he grows a little with them, and never shrinks */
  age: number;
  /** 1 .. 1.06 */
  size: number;
}
export type Stage = 1 | 2 | 3 | 4 | 5;

/** treats a day; the next one is refused */
export const MEAL_LIMIT = 4;
/** sessions a day that still count (wheel and lifting together); after that he is done */
export const SPORT_LIMIT = 2;
/** walks a day that still count */
export const YARD_LIMIT = 2;

const WINDOW = 7;
/** how fast his shape moves toward what the week asks for, per day */
const SHAPE_RATE = 0.16;
/** food and movement, per treat and per walk/session, before averaging */
const FOOD = [0, 0, 0.22, 0.45, 0.7];
const MOVE = { yard: 0.28, sport: 0.36 };
const MUSCLE_UP = 0.036; // about four weeks of daily training with food
const MUSCLE_LEAN = 0.01; // training without the food
const FUR_UP = 1 / 21; // three weeks to the full mane
const MESS_DAYS = 5; // uncombed this long and he is as messy as he gets
const AGE_FULL = 180;

const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** what the day asks of his shape: above 0 he rounds out, below he trims down */
function drive(d: Day | undefined): number {
  if (!d) return 0;
  const meals = clamp(Math.floor(d.meals ?? 0), 0, MEAL_LIMIT);
  const sport = Math.min(SPORT_LIMIT, (d.wheel ?? 0) + (d.lift ?? 0));
  const yard = Math.min(YARD_LIMIT, d.yard ?? 0);
  return FOOD[meals] - MOVE.yard * yard - MOVE.sport * sport;
}
const cared = (d: Day | undefined) => !!d && ((d.meals ?? 0) > 0 || (d.yard ?? 0) > 0 || (d.wheel ?? 0) > 0 || (d.lift ?? 0) > 0 || !!d.comb);
const trained = (d: Day | undefined) => !!d && (d.wheel ?? 0) + (d.lift ?? 0) > 0;

export const NEUTRAL: Body = { fat: 0, muscle: 0, fur: 0, mess: 0, stage: 3, bulk: 0, age: 0, size: 1 };

/** Thresholds have a little slack, so he doesn't flick between two stages on a quiet day. */
export function stageOf(fat: number, was: Stage = 3): Stage {
  const edges = [-0.62, -0.22, 0.22, 0.62]; // between 1|2, 2|3, 3|4, 4|5
  let s = 1;
  for (const e of edges) if (fat > e) s++;
  if (s !== was) {
    const gap = 0.05;
    const e = s > was ? edges[was - 1] : edges[was - 2];
    if (e !== undefined && Math.abs(fat - e) < gap) return was;
  }
  return s as Stage;
}

/**
 * Walk the days from the first one in the list to `today` (inclusive) and
 * say what he looks like at the end of it.
 */
export function grow(days: Day[], today: string): Body {
  const by = new Map<string, Day>();
  for (const d of days) {
    if (!ISO.test(d.date)) continue;
    const o = by.get(d.date);
    // two phones may each have written part of the same day
    by.set(d.date, o ? { date: d.date, meals: (o.meals ?? 0) + (d.meals ?? 0), yard: (o.yard ?? 0) + (d.yard ?? 0), wheel: (o.wheel ?? 0) + (d.wheel ?? 0), lift: (o.lift ?? 0) + (d.lift ?? 0), comb: o.comb || d.comb } : d);
  }
  const first = [...by.keys()].sort()[0];
  const b = { ...NEUTRAL };
  if (!first || first > today) return b;
  let lastComb: string | null = null;
  let sinceTrain = 99;
  for (let day = first; day <= today; day = addDays(day, 1)) {
    const d = by.get(day);
    const care = cared(d);
    // shape: toward the week's average, half as fast on a day nobody came
    let sum = 0;
    for (let i = 0; i < WINDOW; i++) sum += drive(by.get(addDays(day, -i)));
    const target = care ? clamp((sum / WINDOW) * 2.4, -1, 1) : 0;
    b.fat += (target - b.fat) * (care ? SHAPE_RATE : SHAPE_RATE / 2);
    // muscle: food and training on the same day; it fades after a few days off
    if (trained(d)) {
      b.muscle += (d!.meals ?? 0) >= 2 ? MUSCLE_UP : MUSCLE_LEAN;
      sinceTrain = 0;
    } else if (++sinceTrain > 3) b.muscle -= MUSCLE_UP / 2;
    b.muscle = clamp(b.muscle);
    // fur: grows while he is combed now and then, sheds back slowly if not
    if (d?.comb) lastComb = day;
    const sinceComb = daysBetween(lastComb ?? first, day) + (lastComb ? 0 : 1);
    b.fur = clamp(b.fur + (lastComb && sinceComb < 7 ? FUR_UP : -FUR_UP / 2));
    if (care) b.age++;
    b.stage = stageOf(b.fat, b.stage);
    // a day without the comb is nothing; after that it shows
    b.mess = clamp((d?.comb ? 0 : Math.max(0, sinceComb - 1) / MESS_DAYS) * (0.45 + 0.55 * b.fur));
  }
  b.bulk = clamp(b.muscle * Math.max(0, b.fat) * 1.6);
  b.size = 1 + 0.06 * clamp(b.age / AGE_FULL);
  return b;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
}

/** Wet from the rain, minutes after he came back in: wet first, then dry and twice the size for a while. */
export const DRY_MIN = 45;
export const FLUFF_MIN = 180;
export function coat(rainAt: number | null, now: number): { wet: number; frizz: number } {
  if (rainAt == null || now < rainAt) return { wet: 0, frizz: 0 };
  const m = (now - rainAt) / 60e3;
  const wet = clamp(1 - m / DRY_MIN);
  // the shake takes most of it, the rest dries; the fluff comes up as it does
  const frizz = m < DRY_MIN ? clamp(m / DRY_MIN) : clamp(1 - (m - DRY_MIN) / (FLUFF_MIN - DRY_MIN));
  return { wet, frizz };
}

/** today's page of the list, one more of `k`; only the last 60 days are kept */
export function addCare(list: Day[] | undefined, today: string, k: 'meals' | 'yard' | 'wheel' | 'lift' | 'comb'): Day[] {
  const keep = (list ?? []).filter((d) => ISO.test(d.date) && d.date > addDays(today, -60) && d.date !== today);
  const d: Day = { ...((list ?? []).find((x) => x.date === today) ?? {}), date: today };
  if (k === 'comb') d.comb = true;
  else d[k] = (d[k] ?? 0) + 1;
  return [...keep, d].sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** the last seven days added up, for his list */
export function week(list: Day[] | undefined, today: string) {
  const from = addDays(today, -6);
  const w = (list ?? []).filter((d) => d.date >= from && d.date <= today);
  return { meals: w.reduce((n, d) => n + (d.meals ?? 0), 0), yard: w.reduce((n, d) => n + (d.yard ?? 0), 0), sport: w.reduce((n, d) => n + (d.wheel ?? 0) + (d.lift ?? 0), 0), comb: w.filter((d) => d.comb).length };
}

// ---------------------------------------------------------------- what he says

export type GrowLine = 'full' | 'eat' | 'done' | 'wheel' | 'lift' | 'comb' | 'messy' | 'wet' | 'stage';

/** May she give him one more today? */
export const canEat = (today: Day | undefined) => (today?.meals ?? 0) < MEAL_LIMIT;
export const canTrain = (today: Day | undefined) => (today?.wheel ?? 0) + (today?.lift ?? 0) < SPORT_LIMIT;
