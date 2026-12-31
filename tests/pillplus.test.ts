import { describe, expect, it } from 'vitest';
import { cleanRequest, promptFor, readJson } from '@shared/pillPhoto';
import { isDue, type ReminderRow } from '@shared/logic';
import { allStarts, type PillConfig } from '@/lib/pill';
import { alerts, cleanRead, comparePack, enteredLater, glance, lastMonthToShow, mismatches, monthSum, nowFacts, startFromRead, typeFromRead, withPack, withPhoto } from '@/lib/pillPlus';
import { dayRecords } from '@/lib/pill';
import type { DoseEvent } from '@/lib/types';

// 24+4, first pill on Tuesday 1 December 2026
const cfg: PillConfig = { enabled: true, type: '24-4', packStart: '2026-12-01', time: '09:00' };
const at = (d: string, hm = '09:05') => new Date(`${d}T${hm}:00`).toISOString();
const took = (d: string, extra: Partial<DoseEvent> = {}): DoseEvent => ({ date: d, status: 'taken', takenAt: at(d), loggedAt: at(d), source: 'tap', ...extra });
const days = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `2026-12-${String(from + i).padStart(2, '0')}`);

describe('entered later', () => {
  it('is false for a tap at the time, true for a back-fill, a later day or an old time', () => {
    const r = (e: DoseEvent) => dayRecords([e]).get(e.date)!;
    expect(enteredLater(r(took('2026-12-03')))).toBe(false);
    expect(enteredLater(r(took('2026-12-03', { source: 'backfill' })))).toBe(true);
    expect(enteredLater(r(took('2026-12-03', { source: 'edit', loggedAt: at('2026-12-04', '08:00') })))).toBe(true);
    expect(enteredLater(r(took('2026-12-03', { source: 'edit', takenAt: at('2026-12-03', '07:00'), loggedAt: at('2026-12-03', '12:00') })))).toBe(true);
    expect(enteredLater(r(took('2026-12-03', { source: 'edit', takenAt: at('2026-12-03', '08:00'), loggedAt: at('2026-12-03', '09:30') })))).toBe(false);
  });
});

describe('one glance', () => {
  it('says taken with its time, not yet with how far past, and no pill on pill-free days', () => {
    expect(glance(cfg, [took('2026-12-10')], '2026-12-10')).toMatchObject({ kind: 'taken', late: false, later: false });
    expect(glance(cfg, [], '2026-12-10', new Date('2026-12-10T11:20:00'))).toEqual({ kind: 'notYet', time: '09:00', past: 140 });
    expect(glance(cfg, [], '2026-12-10', new Date('2026-12-10T08:00:00'))).toMatchObject({ kind: 'notYet', past: 0 });
    const t21: PillConfig = { ...cfg, type: '21-7' };
    expect(glance(t21, [], '2026-12-23')).toEqual({ kind: 'break', n: 2, total: 7 });
  });
});

describe('big warnings', () => {
  const all = days(1, 24).map((d) => took(d));
  it('placebo day, period this week, new pack tomorrow', () => {
    const a = alerts(cfg, all, '2026-12-28').map((x) => x.kind); // pill 28
    expect(a).toEqual(expect.arrayContaining(['placebo', 'newPackTomorrow', 'bleedNow']));
    expect(alerts(cfg, days(1, 21).map((d) => took(d)), '2026-12-22').map((x) => x.kind)).toContain('bleedSoon'); // pill 22, placebo from 25
  });
  it('an empty yesterday and older gaps stay visible', () => {
    const some = all.filter((e) => e.date !== '2026-12-09' && e.date !== '2026-12-14');
    const a = alerts(cfg, some.filter((e) => e.date <= '2026-12-13'), '2026-12-15');
    expect(a.find((x) => x.kind === 'yesterdayEmpty')).toEqual({ kind: 'yesterdayEmpty', date: '2026-12-14' });
    expect(a.find((x) => x.kind === 'packGaps')).toEqual({ kind: 'packGaps', dates: ['2026-12-09'] });
  });
  it('new pack today after the first pack', () => {
    expect(alerts(cfg, [], '2026-12-29').map((x) => x.kind)).toContain('newPackToday');
  });
});

describe('month line and what now', () => {
  it('counts the month, today not yet over', () => {
    const ev = [...days(1, 20).map((d) => took(d)), took('2026-12-21', { source: 'backfill' }), { date: '2026-12-22', status: 'missed', loggedAt: at('2026-12-22'), source: 'tap' } as DoseEvent];
    expect(monthSum(cfg, ev, '2026-12', '2026-12-24')).toEqual({ month: '2026-12', due: 23, taken: 21, late: 0, missed: 1, notLogged: 1, later: 1 });
    expect(lastMonthToShow('2027-01-03')).toBe('2026-12');
    expect(lastMonthToShow('2027-01-09')).toBeNull();
  });
  it('gives facts only: last pill, empty and missed days, her own leaflet', () => {
    const c = { ...cfg, leaflet: 'From Settings', packs: [{ start: '2026-12-01', type: '24-4' as const, leaflet: 'From the photo' }] };
    const f = nowFacts(c, [took('2026-12-08'), took('2026-12-10')], '2026-12-11', new Date('2026-12-11T15:05:00'));
    expect(f).toMatchObject({ todayState: 'none', lastDate: '2026-12-10', hoursSince: 30, empty: ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-09'], leaflet: 'From the photo' });
  });
});

describe('photos', () => {
  it('maps a layout to a pack type and finds the start day from the printed weekday', () => {
    expect(typeFromRead({ active: 24, placebo: 4 })).toBe('24-4');
    expect(typeFromRead({ active: 21, placebo: 0 })).toBe('21-7');
    expect(typeFromRead({ active: 22, placebo: 6 })).toBeUndefined();
    // Thursday 10 Dec, 3 pockets empty, today's taken, first pocket printed Tuesday
    expect(startFromRead({ empty: [1, 2, 3], firstWeekday: 1 }, '2026-12-10', true)).toBe('2026-12-08');
    expect(startFromRead({ empty: [1, 2, 3] }, '2026-12-10', false)).toBe('2026-12-07');
    expect(startFromRead({ empty: [] }, '2026-12-10', false)).toBe('2026-12-10');
  });
  it('compares pockets with the log and only asks', () => {
    const ev = [took('2026-12-01'), took('2026-12-02'), took('2026-12-04'), { date: '2026-12-05', status: 'missed', loggedAt: at('2026-12-05'), source: 'tap' } as DoseEvent];
    const p = comparePack(cfg, ev, { empty: [1, 3, 4, 5, 9] }, '2026-12-06');
    expect(mismatches(p).map((x) => [x.n, x.is])).toEqual([
      [2, 'fullButTaken'],
      [3, 'emptyNoEntry'],
      [5, 'emptyMissed'],
      [9, 'aheadEmpty'],
    ]);
  });
  it('keeps only what fits from a reader', () => {
    expect(cleanRead({ brand: 'Yasmin<script>', active: 24, placebo: 4, firstWeekday: 9, empty: [3, 1, 1, 40, 'x'], sure: 'high', advice: 'take two' }, 'pack')).toEqual({ brand: 'Yasmin<script>', active: 24, placebo: 4, empty: [1, 3], sure: 'high' });
    expect(cleanRead({ missedText: 'If you forget a pill…', sure: 'low' }, 'leaflet')).toEqual({ missedText: 'If you forget a pill…', sure: 'low' });
    expect(cleanRead({ sure: 'high' }, 'pack')).toBeNull();
    expect(cleanRead('nope', 'pack')).toBeNull();
  });
  it('saves a new pack without losing the old one, and keeps photos tidy', () => {
    const next = withPack(cfg, '2026-12-29', '24-4', { brand: 'Brand' });
    expect(next.packStart).toBe('2026-12-29');
    expect(allStarts(next).map((p) => [p.start, p.brand])).toEqual([['2026-12-01', undefined], ['2026-12-29', 'Brand']]);
    const leaf = withPack(next, '2026-12-29', '24-4', { leaflet: 'words' });
    expect(allStarts(leaf).at(-1)).toMatchObject({ brand: 'Brand', leaflet: 'words' });
    let c = cfg;
    for (let i = 0; i < 70; i++) c = withPhoto(c, { file: `f${i}`, kind: 'check', at: '', packStart: '2026-12-01' });
    expect(c.photos).toHaveLength(60);
    expect(c.photos![0].file).toBe('f10');
  });
});

describe('photo reader on the server', () => {
  it('takes only a jpeg of sensible size and one of three kinds', () => {
    expect(cleanRequest({ kind: 'pack', image: 'data:image/jpeg;base64,AAAA' })).toEqual({ kind: 'pack', image: 'data:image/jpeg;base64,AAAA' });
    expect(cleanRequest({ kind: 'x', image: 'data:image/jpeg;base64,AAAA' })).toBeNull();
    expect(cleanRequest({ kind: 'pack', image: 'data:image/png;base64,AAAA' })).toBeNull();
    expect(cleanRequest({ kind: 'pack', image: 'data:image/jpeg;base64,' + 'A'.repeat(500_000) })).toBeNull();
    expect(promptFor('leaflet')).toMatch(/word for word/);
    expect(promptFor('pack')).toMatch(/Never give advice/);
  });
  it('finds the JSON in an answer', () => {
    expect(readJson({ choices: [{ message: { content: 'Sure! {"active":24,"placebo":4} done' } }] })).toEqual({ active: 24, placebo: 4 });
    expect(readJson({ choices: [{ message: { content: 'no json' } }] })).toBeNull();
  });
});

describe('follow-up that repeats until she checks in', () => {
  const r: ReminderRow = { id: '1', user_id: 'u', kind: 'pill_nudge', label: 'x', local_time: '09:00', tz: 'Europe/Istanbul', offset_days: 0, offset_minutes: 60, enabled: true, last_sent_on: null, repeat_minutes: 30, repeat_max: 2 };
  const t = (hm: string) => new Date(`2026-12-23T${hm}:00+03:00`);
  it('first at its time, then every 30 minutes, at most twice more, never once checked', () => {
    expect(isDue(r, t('10:00'), [])).toMatchObject({ due: true });
    const sent = { ...r, last_sent_on: '2026-12-23', last_sent_at: t('10:00').toISOString(), sent_count: 1 };
    expect(isDue(sent, t('10:15'), []).due).toBe(false);
    expect(isDue(sent, t('10:30'), [])).toMatchObject({ due: true, again: true });
    expect(isDue(sent, t('10:30'), [], true).due).toBe(false);
    expect(isDue({ ...sent, sent_count: 3 }, t('12:00'), []).due).toBe(false);
  });
  it('a server row without the new columns sends once, as before', () => {
    const old = { ...r, repeat_minutes: undefined, repeat_max: undefined, last_sent_on: '2026-12-23' };
    expect(isDue(old, t('10:30'), []).due).toBe(false);
    expect(isDue({ ...r, kind: 'pill', last_sent_on: '2026-12-23', last_sent_at: t('09:00').toISOString(), sent_count: 1 }, t('10:30'), []).due).toBe(false);
  });
});
