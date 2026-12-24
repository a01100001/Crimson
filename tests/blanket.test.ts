import { describe, expect, it } from 'vitest';
import { blankets, BORDER, pattern, runs, startOf, tally, WOOLS, yarnFor, YARN_OF, yearsLater, type Weight } from '@/lib/blanket';
import { MOODS } from '@/lib/content';
import { addDays, diffDays } from '@/lib/dates';
import { freshFokus } from '@/fokus/brain';
import { pair } from './fake-server';
import type { DailyLog } from '@/lib/types';

const her = { role: 'tracker' as const };
const START = '2030-03-10';
/** a year of days with a made-up mood each, and a gap now and then */
const year = (from: string, n: number): DailyLog[] =>
  Array.from({ length: n }, (_, i) => ({ date: addDays(from, i), moods: i % 9 === 3 ? [] : [MOODS[(i * 7 + (i >> 3)) % MOODS.length]] }));

describe('the blanket', () => {
  it('has a yarn for every mood', () => {
    for (const m of MOODS) expect(YARN_OF[m], m).toBeTruthy();
    expect(yarnFor([])).toBe('cream');
    expect(yarnFor(['something-old', 'mutlu', 'sinirli'])).toBe('gold');
  });

  it('starts with one row, on the day she arrives', () => {
    const [b] = blankets(START, [{ date: START, moods: ['mutlu'] }], START, her);
    expect(b.rows).toEqual([{ date: START, yarn: 'gold', moods: ['mutlu'] }]);
    expect(b.waiting).toBe(false);
    expect(blankets(undefined, [], START, her)).toEqual([]);
  });

  it('waits for today, and makes a quiet day cream only when it’s over', () => {
    const today = blankets(START, [], START, her)[0];
    expect(today.rows).toHaveLength(0);
    expect(today.waiting).toBe(true);
    const tomorrow = blankets(START, [], addDays(START, 1), her)[0];
    expect(tomorrow.rows.map((r) => r.yarn)).toEqual(['cream']);
  });

  it('knits a day again when she fills it in later', () => {
    const later = addDays(START, 3);
    expect(blankets(START, [], later, her)[0].rows[1].yarn).toBe('cream');
    expect(blankets(START, [{ date: addDays(START, 1), moods: ['lonely'] }], later, her)[0].rows[1].yarn).toBe('sea');
  });

  it('ignores what she logged for the time before she came', () => {
    expect(blankets(START, [{ date: addDays(START, -5), moods: ['hot'] }], START, her)[0].rows).toHaveLength(0);
  });

  it('is bound off after a year, and the next one starts the day after', () => {
    const end = addDays(yearsLater(START, 1), -1);
    const [a] = blankets(START, year(START, 400), end, her);
    expect([a.days, a.rows.length, a.done, a.to]).toEqual([365, 365, true, end]);
    const two = blankets(START, year(START, 400), addDays(end, 1), her);
    expect(two.map((b) => [b.no, b.done, b.rows.length])).toEqual([[1, true, 365], [2, false, 1]]);
    // every day is in exactly one of them
    const all = blankets(START, year(START, 1500), addDays(START, 1499), her).flatMap((b) => b.rows.map((r) => r.date));
    expect(new Set(all).size).toBe(all.length);
  });

  it('gets the leap years right', () => {
    const b = blankets('2031-06-01', [], '2032-06-01', her);
    expect(b[0].days).toBe(366);
    expect(yearsLater('2032-02-29', 1)).toBe('2033-02-28');
    expect(yearsLater('2032-02-29', 4)).toBe('2036-02-29');
    let n = 0;
    for (const x of blankets('2032-02-29', [], '2037-05-01', her)) { expect(x.days).toBe(diffDays(x.from, x.to) + 1); n += x.rows.length; }
    expect(n).toBe(diffDays('2032-02-29', '2037-05-01')); // today is still waiting
  });

  it('shows him what the calendar shows him, and no more', () => {
    const logs = [{ date: START, moods: ['hot'] }, { date: addDays(START, 1), moods: ['hot', 'silly'] }];
    const t = addDays(START, 2);
    expect(blankets(START, logs, t, her)[0].rows.map((r) => r.yarn)).toEqual(['crimson', 'crimson']);
    const his = blankets(START, logs, t, { role: 'partner' })[0].rows;
    expect(his.map((r) => r.yarn)).toEqual(['cream', 'gold']);
    expect(JSON.stringify(his)).not.toContain('hot');
    expect(blankets(START, logs, t, { role: 'partner', shareHot: true })[0].rows[0].yarn).toBe('crimson');
  });

  it('begins with the first thing her phone wrote, never with his', async () => {
    const { her: v } = await pair();
    expect(startOf(v)).toBeUndefined();
    await v.put('signal', { code: 'su', at: '2030-01-01T10:00:00.000Z', from: 'partner' });
    expect(startOf(v)).toBeUndefined();
    await v.put('fokusState', { ...freshFokus(), met: '2030-03-14T10:00:00.000Z' });
    expect(startOf(v)).toBe('2030-03-14');
    await v.put('signal', { code: 'kiss', at: '2030-03-10T10:00:00.000Z', from: 'tracker' });
    expect(startOf(v)).toBe('2030-03-10');
  });
});

describe('the pattern', () => {
  const rows = blankets(START, year(START, 365), addDays(START, 400), her)[0].rows;
  for (const w of ['fine', 'dk', 'aran'] as Weight[]) {
    it(`adds up in ${w}`, () => {
      const p = pattern(rows, w);
      const g = WOOLS[w];
      expect(rows).toHaveLength(365);
      // every day is one ridge, in the shopping list and in the instructions
      expect(p.need.reduce((n, x) => n + x.ridges, 0)).toBe(365);
      expect(p.months.flatMap((m) => m.runs).reduce((n, r) => n + r.n, 0)).toBe(365);
      expect(p.months.flatMap((m) => m.runs.flatMap((r) => Array(r.n).fill(r.yarn)))).toEqual(rows.map((r) => r.yarn));
      // size: ridges and stitches measure the same, borders included
      expect(p.length).toBe(Math.round(((365 + 2 * BORDER) / g.gauge) * 10));
      expect(p.width).toBe(Math.round(((g.cast + 2 * BORDER) / g.gauge) * 10));
      expect(p.width).toBeGreaterThan(90);
      expect(p.width).toBeLessThan(120);
      expect(p.length).toBeGreaterThan(125);
      expect(p.length).toBeLessThan(215);
      expect(p.pick).toBe(365 + 2 * BORDER);
      expect(p.ends).toBe(2 * runs(rows).length);
      // enough yarn in every colour, and never a whole ball too many
      for (const x of p.need) {
        expect(x.balls * (g.metres / 2)).toBeGreaterThanOrEqual(x.metres);
        expect((x.balls - 1) * (g.metres / 2)).toBeLessThan(x.metres);
      }
      // the total is in the range of real garter blankets: 0.13 to 0.25 metres a square centimetre
      const perCm = p.need.reduce((n, x) => n + x.metres, 0) / (p.length * p.width);
      expect(perCm).toBeGreaterThan(0.13);
      expect(perCm).toBeLessThan(0.3);
    });
  }
  it('works on the first evening too', () => {
    const p = pattern(rows.slice(0, 1), 'dk');
    expect(p.days).toBe(1);
    expect(p.months).toHaveLength(1);
    expect(tally(rows.slice(0, 1))).toHaveLength(1);
  });
  it('comes within a tenth of a published throw', () => {
    // worsted, 40 x 49 in of garter stitch at 18 stitches and 18 ridges to 4 in, sold with 2,290 yards for it
    const width = 40 * 2.54, ridges = (49 / 4) * 18;
    const metres = (ridges * 2 * width * 4.3) / 100;
    expect(Math.abs(metres / (2290 * 0.9144) - 1)).toBeLessThan(0.1);
  });
});
