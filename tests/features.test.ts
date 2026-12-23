import { describe, expect, it } from 'vitest';
import { meter, roundsCrossed } from '@/lib/meter';
import { advise, parseForecast, skyOf, type Weather } from '@/lib/weather';
import { CATEGORIES, REWARDS, rollReward } from '@/data/rewards';
import { en } from '@/i18n/en';
import { ar } from '@/i18n/ar';
import type { Signal } from '@/lib/types';

const sig = (code: string, from: 'tracker' | 'partner' = 'tracker'): Signal => ({ code, from, at: '2026-12-23T10:00:00Z' });

describe('silhouette meter', () => {
  it('counts kisses and notes from her only', () => {
    const m = meter([sig('kiss'), sig('kiss'), sig('note'), sig('kiss', 'partner'), sig('su')], 10);
    expect(m.points).toBe(5);
    expect(m.pct).toBe(50);
    expect(m.round).toBe(0);
  });
  it('detects a filled silhouette', () => {
    const m = meter(Array.from({ length: 9 }, () => sig('kiss')), 10);
    expect(roundsCrossed(m, 1)).toEqual([1]);
    expect(roundsCrossed(m, 0)).toEqual([]);
    const full = meter(Array.from({ length: 10 }, () => sig('kiss')), 10);
    expect(full.round).toBe(1);
    expect(full.progress).toBe(0);
  });
  it('rolls a random reward inside the chosen category, without repeats', () => {
    expect(REWARDS.length).toBeGreaterThan(150);
    expect(CATEGORIES.some((c) => c.id === "service")).toBe(false);
    for (const c of CATEGORIES) expect(REWARDS.some((r) => r.category === c.id)).toBe(true);
    const a = rollReward('snacks', [], () => 0)!;
    expect(a.category).toBe('snacks');
    const b = rollReward('snacks', [a.id], () => 0)!;
    expect(b.id).not.toBe(a.id);
    expect(rollReward('nope')).toBeUndefined();
  });
});

const w = (p: Partial<Weather>): Weather => ({ temp: 18, min: 12, max: 20, code: 1, wind: 10, rain: 0, uv: 3, fetchedAt: 0, ...p });

describe('weather advice', () => {
  it('rain, wind and cold', () => {
    expect(advise(w({ rain: 80, code: 61 })).map((a) => a.key)).toContain('rain');
    expect(advise(w({ wind: 42 })).map((a) => a.key)).toContain('wind');
    expect(advise(w({ max: 4 }))[0].key).toBe('cold');
    expect(advise(w({ max: 31, uv: 9 })).map((a) => a.key)).toEqual(['hot', 'uv']);
    expect(advise(w({}))[0].key).toBe('mild');
  });
  it('sky classes', () => {
    expect(skyOf(w({ code: 95 }))).toBe('storm');
    expect(skyOf(w({ code: 73 }))).toBe('snow');
    expect(skyOf(w({ code: 0 }))).toBe('sun');
    expect(skyOf(w({ code: 3 }))).toBe('cloud');
  });
  it('parses an Open-Meteo response', () => {
    const p = parseForecast({
      current: { temperature_2m: 11.2, weather_code: 3 },
      daily: { temperature_2m_max: [14], temperature_2m_min: [8], precipitation_probability_max: [70], wind_speed_10m_max: [35], uv_index_max: [2], weather_code: [61] },
    });
    expect(p).toMatchObject({ temp: 11.2, max: 14, min: 8, rain: 70, wind: 35, code: 61 });
  });
  it('every advice key has copy in both languages', () => {
    for (const k of ['rain', 'drizzle', 'wind', 'cold', 'chilly', 'hot', 'uv', 'mild', 'snow'] as const) {
      expect(en.weather.advice[k]).toBeTruthy();
      expect(ar.weather.advice[k]).toBeTruthy();
    }
  });
});

describe('i18n', () => {
  const shape = (o: unknown): unknown =>
    Array.isArray(o) ? 'array' : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o;
  it('Arabic has the same keys as English', () => {
    expect(shape(ar)).toEqual(shape(en));
  });
  it('placeholders match between languages', () => {
    const flat = (o: unknown, p = ''): [string, string][] =>
      o && typeof o === 'object'
        ? Object.entries(o).flatMap(([k, v]) => flat(v, `${p}.${k}`))
        : typeof o === 'string'
          ? [[p, o]]
          : [];
    const arMap = new Map(flat(ar));
    for (const [k, v] of flat(en)) {
      if (k.includes('.lines.')) continue;
      const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
      expect(vars(arMap.get(k) ?? ''), k).toBe(vars(v));
    }
  });
});

import { bleedingOnActiveDays, packDay, packDays, pillStatus, withdrawalDays, type PillConfig } from '@/lib/pill';
import type { Dose } from '@/lib/types';
describe('pill mode', () => {
  const cfg: PillConfig = { enabled: true, type: '21-7', packStart: '2026-12-01', time: '09:00' };
  it('knows the pack day and the break week', () => {
    expect(packDay(cfg, '2026-12-01')).toMatchObject({ day: 1, kind: 'active', pillDue: true, pack: 0 });
    expect(packDay(cfg, '2026-12-21')).toMatchObject({ day: 21, kind: 'active' });
    expect(packDay(cfg, '2026-12-22')).toMatchObject({ day: 22, kind: 'break', pillDue: false });
    expect(packDay(cfg, '2026-12-29')).toMatchObject({ day: 1, kind: 'active', pack: 1 });
    expect(packDay(cfg, '2026-11-30')).toMatchObject({ day: 28, kind: 'break', pack: -1 });
  });
  it('supports placebo, 24+4, continuous and progestin-only', () => {
    expect(packDay({ ...cfg, type: '21-7p' }, '2026-12-22')).toMatchObject({ kind: 'placebo', pillDue: true });
    expect(packDay({ ...cfg, type: '24-4' }, '2026-12-24')).toMatchObject({ kind: 'active' });
    expect(packDay({ ...cfg, type: '24-4' }, '2026-12-25')).toMatchObject({ kind: 'placebo' });
    expect(packDay({ ...cfg, type: '28' }, '2026-12-28')).toMatchObject({ kind: 'active' });
    expect(withdrawalDays({ ...cfg, type: 'pop' }, '2026-12-01', 60).size).toBe(0);
    expect(withdrawalDays(cfg, '2026-12-01', 28).size).toBe(7);
    expect(packDays(cfg, '2026-12-10').map((d) => d.kind).filter((k) => k === 'break')).toHaveLength(7);
  });
  it('counts streaks and the last 30 days, skipping break days', () => {
    const doses: Dose[] = [];
    for (let i = 1; i <= 21; i++) doses.push({ date: `2026-12-${String(i).padStart(2, '0')}`, status: 'taken' });
    doses[4].status = 'late';
    doses[9].status = 'missed';
    const st = pillStatus(cfg, doses, '2026-12-25'); // break day
    expect(st.today.pillDue).toBe(false);
    expect(st.streak).toBe(11); // days 11..21, break days skipped
    expect(st.last30).toMatchObject({ due: 21, taken: 19, late: 1, missed: 1, notLogged: 0 });
    const st2 = pillStatus(cfg, [...doses, { date: '2026-12-29', status: 'taken' }], '2026-12-29');
    expect(st2.takenToday?.status).toBe('taken');
    expect(st2.streak).toBe(12);
  });
  it('flags bleeding on active days', () => {
    expect(bleedingOnActiveDays(cfg, [{ date: '2026-12-05', flow: 'az' }, { date: '2026-12-23', flow: 'orta' }], '2026-12-25')).toEqual(['2026-12-05']);
  });
});
