import { describe, expect, it } from 'vitest';
import { addDays } from '@/lib/dates';
import { cycleLengths, findPatterns, learnPmsLead, markDays, predict } from '@/lib/cycle';
import type { DailyLog, PeriodRecord } from '@/lib/types';

const regular: PeriodRecord[] = [
  { start: '2026-08-06', end: '2026-08-10' },
  { start: '2026-09-03', end: '2026-09-07' },
  { start: '2026-10-01', end: '2026-10-05' },
  { start: '2026-10-29', end: '2026-11-02' },
  { start: '2026-11-26', end: '2026-11-30' },
];

describe('predict', () => {
  it('returns defaults with no data', () => {
    const p = predict([], [], '2026-12-23');
    expect(p.hasData).toBe(false);
    expect(p.avgCycle).toBe(28);
    expect(p.phase).toBe('unknown');
  });

  it('matches the design example: 28-day cycle, day 24 on Dec 23', () => {
    const p = predict(regular, [], '2026-12-23');
    expect(p.cycleDay).toBe(28); // Nov 26 + 27 days
    const q = predict(regular, [], '2026-12-19');
    expect(q.cycleDay).toBe(24);
    expect(q.nextStart).toBe('2026-12-23'); // one day early
    expect(q.ovulation).toBe('2026-12-09');
    expect(q.fertile).toEqual({ start: '2026-12-04', end: '2026-12-10' });
    expect(q.phase).toBe('luteal');
    expect(q.daysUntilNext).toBe(4);
    expect(q.irregular).toBe(false);
    expect(q.periodLength).toBe(5);
  });

  it('is menstrual during an open period', () => {
    const p = predict([...regular, { start: '2026-12-24' }], [], '2026-12-25');
    expect(p.phase).toBe('menstrual');
    expect(p.ongoing).toBe(true);
    expect(p.cycleDay).toBe(2);
  });

  it('ignores gaps that look like a missed entry', () => {
    expect(cycleLengths([{ start: '2026-01-01' }, { start: '2026-05-01' }, { start: '2026-05-29' }])).toEqual([28]);
    expect(cycleLengths([{ start: '2026-01-01' }, { start: '2026-01-05' }])).toEqual([]);
  });

  it('handles irregular cycles with wider windows', () => {
    const starts = ['2026-01-01', '2026-02-05', '2026-03-04', '2026-04-12', '2026-05-09', '2026-06-20'];
    const periods = starts.map((s) => ({ start: s }));
    const p = predict(periods, [], '2026-06-25');
    expect(p.irregular).toBe(true);
    expect(p.spread).toBeGreaterThanOrEqual(4);
    const w = p.nextWindow!;
    expect(new Date(w.end).getTime() - new Date(w.start).getTime()).toBeGreaterThanOrEqual(8 * 86400000);
    const f = p.fertile!;
    expect(new Date(f.end).getTime() - new Date(f.start).getTime()).toBeGreaterThan(6 * 86400000);
  });

  it('weights recent cycles more', () => {
    const p = predict(
      [{ start: '2026-01-01' }, { start: '2026-01-26' }, { start: '2026-02-20' }, { start: '2026-03-23' }, { start: '2026-04-23' }],
      [],
      '2026-04-25',
    );
    // lengths 25,25,31,31 -> recent-weighted mean above 28
    expect(p.avgCycle).toBeGreaterThan(28);
  });

  it('marks a late period and keeps the window open', () => {
    const p = predict(regular, [], '2026-12-30'); // expected Dec 24 ± 1
    expect(p.phase).toBe('late');
    expect(p.nextStart).toBe('2026-12-31');
    expect(p.nextWindow!.start).toBe('2026-12-30');
  });

  it('never predicts in the past', () => {
    for (let i = 0; i < 60; i++) {
      const today = addDays('2026-11-26', i);
      const p = predict(regular, [], today);
      expect(new Date(p.nextStart!).getTime()).toBeGreaterThanOrEqual(new Date(today).getTime());
    }
  });
});

describe('PMS learning and patterns', () => {
  const logs: DailyLog[] = [];
  for (const p of regular) {
    logs.push({ date: addDays(p.start, -3), symptoms: ['bas'] });
    logs.push({ date: addDays(p.start, -2), symptoms: ['bas', 'sis'] });
  }
  it('learns lead time from her logs', () => {
    expect(learnPmsLead(regular, logs)).toBe(3);
    const p = predict(regular, logs, '2026-12-19');
    expect(p.pmsLearnt).toBe(true);
    expect(p.pmsLead).toBe(3);
    expect(p.pms).toEqual({ start: '2026-12-19', end: '2026-12-21' });
  });
  it('finds a headache pattern', () => {
    const ins = findPatterns(regular, logs);
    expect(ins.map((i) => i.key)).toContain('bas');
    expect(ins.find((i) => i.key === 'bas')!.lead).toBe(3);
  });
});

describe('markDays', () => {
  it('marks actual, predicted, fertile, ovulation and pms days', () => {
    const today = '2026-12-19';
    const p = predict(regular, [], today);
    const days = Array.from({ length: 40 }, (_, i) => addDays('2026-11-25', i));
    const m = markDays(days, regular, [{ date: '2026-12-01' }], p, today);
    expect(m.get('2026-11-26')?.period).toBe('actual');
    expect(m.get('2026-12-23')?.period).toBe('predicted');
    expect(m.get('2026-12-09')?.ovulation).toBe(true);
    expect(m.get('2026-12-07')?.fertile).toBe(true);
    expect(m.get('2026-12-19')?.pms).toBe(true);
    expect(m.get('2026-12-01')?.logged).toBe(true);
    expect(m.get('2026-12-15')?.period).toBeUndefined();
  });
});

import { applyFlow } from '@/lib/cycle';
describe('applyFlow', () => {
  const ps = [{ start: '2026-11-26', end: '2026-11-30' }];
  it('starts a new period', () => expect(applyFlow(ps, '2026-12-24', 'orta')).toEqual({ upsert: { start: '2026-12-24', end: '2026-12-24' } }));
  it('extends the next day', () => expect(applyFlow(ps, '2026-12-01', 'az')).toEqual({ upsert: { start: '2026-11-26', end: '2026-12-01' } }));
  it('does nothing inside', () => expect(applyFlow(ps, '2026-11-28', 'yog')).toEqual({}));
  it('ignores spotting', () => expect(applyFlow(ps, '2026-12-24', 'lek')).toEqual({}));
  it('moves the start one day earlier', () =>
    expect(applyFlow(ps, '2026-11-25', 'az')).toEqual({ upsert: { start: '2026-11-25', end: '2026-11-30' }, replaces: '2026-11-26' }));
  it('closes an open period', () => expect(applyFlow([{ start: '2026-12-24' }], '2026-12-27', 'az')).toEqual({ upsert: { start: '2026-12-24', end: '2026-12-27' } }));
});
