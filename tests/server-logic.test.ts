import { describe, expect, it } from 'vitest';
import { buildIcs } from '@shared/ics';
import { isDue, localParts, withinRate, type ReminderRow } from '@shared/logic';

describe('ics', () => {
  it('builds a valid all-day feed with exclusive DTEND and escaping', () => {
    const ics = buildIcs(
      [{ id: 'p1', title: 'Sakin hafta, film gecesi; battaniye', starts_on: '2026-12-28', ends_on: '2027-01-01' }],
      'Takvim',
      new Date('2026-12-23T10:00:00Z'),
    );
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261228');
    expect(ics).toContain('DTEND;VALUE=DATE:20270102');
    expect(ics).toContain('SUMMARY:Sakin hafta\\, film gecesi\\; battaniye');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
  it('folds long lines', () => {
    const ics = buildIcs([{ id: 'x', title: 'ş'.repeat(80), starts_on: '2026-01-01', ends_on: '2026-01-01' }], 'T');
    expect(ics).toMatch(/\r\n /);
  });
});

describe('reminders', () => {
  const base: ReminderRow = {
    id: '1', user_id: 'u', kind: 'daily', label: 'Küçük bir hatırlatma', local_time: '09:00:00',
    tz: 'Europe/Istanbul', offset_days: 2, enabled: true, last_sent_on: null,
  };
  const nineIstanbul = new Date('2026-12-23T06:30:00Z'); // 09:30 in Istanbul (UTC+3)
  it('uses the local time zone', () => {
    expect(localParts(nineIstanbul, 'Europe/Istanbul')).toEqual({ date: '2026-12-23', hour: 9, minute: 30 });
    expect(localParts(nineIstanbul, 'Nope/Invalid').hour).toBe(9);
  });
  it('fires daily once, inside the window after its time', () => {
    expect(isDue(base, nineIstanbul, []).due).toBe(true);
    expect(isDue({ ...base, last_sent_on: '2026-12-23' }, nineIstanbul, []).due).toBe(false);
    expect(isDue({ ...base, local_time: '10:00' }, nineIstanbul, []).due).toBe(false);
    expect(isDue({ ...base, local_time: '08:30' }, nineIstanbul, []).due).toBe(false); // window passed
    expect(isDue({ ...base, enabled: false }, nineIstanbul, []).due).toBe(false);
  });
  it('pill reminders stop after check-in, respect skip days and offsets', () => {
    const pill = { ...base, kind: 'pill' as const, local_time: '09:15' };
    expect(isDue(pill, nineIstanbul, [], false).due).toBe(true);
    expect(isDue(pill, nineIstanbul, [], true).due).toBe(false);
    expect(isDue({ ...pill, skip_dates: ['2026-12-23'] }, nineIstanbul, []).due).toBe(false);
    const nudge = { ...base, kind: 'pill_nudge' as const, local_time: '08:00', offset_minutes: 90 };
    expect(isDue(nudge, nineIstanbul, [], false).due).toBe(true); // 08:00 + 90 = 09:30
    expect(isDue({ ...nudge, offset_minutes: 120 }, nineIstanbul, [], false).due).toBe(false);
  });
  it('fires period_soon only when a period starts in offset days', () => {
    const r = { ...base, kind: 'period_soon' as const };
    expect(isDue(r, nineIstanbul, [{ kind: 'period', starts_on: '2026-12-25' }]).due).toBe(true);
    expect(isDue(r, nineIstanbul, [{ kind: 'period', starts_on: '2026-12-26' }]).due).toBe(false);
    expect(isDue(r, nineIstanbul, [{ kind: 'pms', starts_on: '2026-12-25' }]).due).toBe(false);
  });
  it('rate-limits signals', () => {
    const now = new Date('2026-12-23T10:00:00Z');
    const many = Array.from({ length: 30 }, () => '2026-12-23T09:30:00Z');
    expect(withinRate(many, now, 30)).toBe(false);
    expect(withinRate(many.slice(0, 5), now, 30)).toBe(true);
    expect(withinRate(Array(40).fill('2026-12-23T08:00:00Z'), now, 30)).toBe(true);
  });
});
