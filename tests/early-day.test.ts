import { describe, expect, it } from 'vitest';
import { EARLY_DAYS, expectedStart, markDays, predict } from '@/lib/cycle';
import { addDays } from '@/lib/dates';
import { buildShareEvents } from '@/lib/calendarShare';

describe('predicted days come one day early', () => {
  // made-up data: one period of 7 days, a 28-day cycle
  const settings = { defaultCycle: 28, defaultPeriod: 7, luteal: 14 };
  const periods = [{ start: '2030-03-01', end: '2030-03-07' }];
  const p = predict(periods, [], '2030-03-10', settings);

  it('starts the next period a day before the plain count', () => {
    expect(EARLY_DAYS).toBe(1);
    expect(expectedStart('2030-03-01', 28)).toBe('2030-03-28');
    expect(p.nextStart).toBe('2030-03-28');
  });

  it('marks the predicted days on the calendar from that day', () => {
    const days = Array.from({ length: 40 }, (_, i) => addDays('2030-03-10', i));
    const marks = markDays(days, periods, [], p, '2030-03-10', settings);
    const red = days.filter((d) => marks.get(d)?.period === 'predicted');
    expect(red[0]).toBe('2030-03-28');
    expect(red[6]).toBe('2030-04-03');
  });

  it('moves ovulation and the window with it, and the shared events too', () => {
    expect(p.ovulation).toBe('2030-03-14');
    expect(p.nextWindow?.start).toBe(addDays('2030-03-28', -p.spread));
    const ev = buildShareEvents(p, { on: true, fertile: false, periodTitle: 'P', pmsTitle: 'S', fertileTitle: 'F' });
    expect(ev.find((e) => e.kind === 'period')?.starts_on).toBe('2030-03-28');
  });
});
