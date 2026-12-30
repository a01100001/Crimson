import { describe, expect, it } from 'vitest';
import { addCare, addDays, week, canEat, coat, grow, MEAL_LIMIT, NEUTRAL, stageOf, type Day } from '@/fokus/growth';
import { GROW_LINES, STAGE_LINES } from '@/fokus/growth-lines';

const START = '2030-03-01';
const days = (n: number, f: (i: number) => Omit<Day, 'date'>): Day[] => Array.from({ length: n }, (_, i) => ({ date: addDays(START, i), ...f(i) }));
const end = (n: number) => addDays(START, n - 1);

describe('growth', () => {
  it('starts as he came', () => {
    expect(grow([], START)).toEqual(NEUTRAL);
    expect(grow(days(1, () => ({ meals: 1 })), START).stage).toBe(3);
  });

  it('rounds out slowly with food and no movement', () => {
    const log = days(30, () => ({ meals: 4 }));
    expect(grow(log, end(2)).stage).toBe(3); // not overnight
    const week = grow(log, end(7)).stage;
    expect(week).toBeGreaterThanOrEqual(3);
    expect(grow(log, end(30)).stage).toBe(5);
  });

  it('trims down with walks and training', () => {
    expect(grow(days(30, () => ({ yard: 2, wheel: 1, lift: 1 })), end(30)).stage).toBe(1);
  });

  it('builds muscle only with food and training together', () => {
    const both = grow(days(28, () => ({ meals: 3, lift: 1, wheel: 1 })), end(28));
    const sportOnly = grow(days(28, () => ({ lift: 1, wheel: 1 })), end(28));
    const foodOnly = grow(days(28, () => ({ meals: 4 })), end(28));
    expect(both.muscle).toBeGreaterThan(0.8);
    expect(sportOnly.muscle).toBeLessThan(0.35);
    expect(foodOnly.muscle).toBe(0);
  });

  it('goes back to normal at half speed when nobody comes, and never past it', () => {
    const fed = days(30, () => ({ meals: 4, lift: 1 }));
    const after = grow(fed, end(30));
    const gone2 = grow(fed, addDays(end(30), 14));
    const gone8 = grow(fed, addDays(end(30), 60));
    expect(gone2.fat).toBeLessThan(after.fat);
    expect(gone2.fat).toBeGreaterThan(0);
    expect(gone2.muscle).toBeGreaterThan(0);
    expect(gone8.stage).toBe(3);
    expect(gone8.muscle).toBe(0);
    expect(gone8.fat).toBeGreaterThanOrEqual(0);
  });

  it('stops counting food past the daily limit', () => {
    const limit = grow(days(20, () => ({ meals: MEAL_LIMIT })), end(20));
    const more = grow(days(20, () => ({ meals: 12 })), end(20));
    expect(more.fat).toBeCloseTo(limit.fat, 6);
    expect(canEat({ date: START, meals: MEAL_LIMIT - 1 })).toBe(true);
    expect(canEat({ date: START, meals: MEAL_LIMIT })).toBe(false);
  });

  it('grows fur while combed now and then, and only gets messy without it', () => {
    const combed = grow(days(21, (i) => ({ comb: i % 3 === 0 })), end(21));
    expect(combed.fur).toBeGreaterThan(0.9);
    expect(combed.mess).toBeLessThan(0.3);
    const left = grow([...days(21, (i) => ({ comb: i % 3 === 0 })), { date: addDays(START, 30), meals: 1 }], addDays(START, 30));
    expect(left.mess).toBeGreaterThan(0.6);
    expect(left.fur).toBeLessThan(combed.fur);
    expect(grow(days(3, () => ({ meals: 1 })), end(3)).mess).toBeLessThan(0.25);
  });

  it('merges a day that both phones wrote', () => {
    const a = grow([{ date: START, meals: 2 }, { date: START, meals: 2 }], START);
    const b = grow([{ date: START, meals: 4 }], START);
    expect(a).toEqual(b);
  });

  it('does not flick between two stages on the edge', () => {
    expect(stageOf(0.23, 3)).toBe(3);
    expect(stageOf(0.3, 3)).toBe(4);
    expect(stageOf(0.2, 4)).toBe(4);
    expect(stageOf(0.1, 4)).toBe(3);
  });

  it('is wet, then fluffy, then himself again after the rain', () => {
    const t = Date.UTC(2030, 2, 1, 12);
    expect(coat(t, t).wet).toBe(1);
    expect(coat(t, t + 30 * 60e3).wet).toBeGreaterThan(0);
    const dry = coat(t, t + 60 * 60e3);
    expect(dry.wet).toBe(0);
    expect(dry.frizz).toBeGreaterThan(0.8);
    expect(coat(t, t + 4 * 3600e3)).toEqual({ wet: 0, frizz: 0 });
    expect(coat(null, t)).toEqual({ wet: 0, frizz: 0 });
  });

  it('never jokes about how much she eats', () => {
    const all = [...Object.values(GROW_LINES).flat(), ...Object.values(STAGE_LINES).flat()].join('\n');
    expect(all).not.toMatch(/\byou\b.*\b(eat|ate|weigh|fat|diet|hungry)/i);
    expect(all).not.toMatch(/\byour (weight|appetite|diet|figure|belly)/i);
  });

  it('keeps a short list of her days and adds them up for his list', () => {
    let l = addCare(undefined, START, 'meals');
    l = addCare(l, START, 'meals');
    l = addCare(l, START, 'comb');
    l = addCare(l, addDays(START, 1), 'lift');
    expect(l).toEqual([{ date: START, meals: 2, comb: true }, { date: addDays(START, 1), lift: 1 }]);
    expect(week(l, addDays(START, 1))).toEqual({ meals: 2, yard: 0, sport: 1, comb: 1 });
    const later = addCare(l, addDays(START, 90), 'yard');
    expect(later).toEqual([{ date: addDays(START, 90), yard: 1 }]);
  });
});
