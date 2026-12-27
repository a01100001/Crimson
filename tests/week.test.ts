import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { freshFokus, type FokusState } from '@/fokus/brain';
import { alarmAt, alarmFor, alarmOn, calling, hintsFor, HIDDEN, introFor, TURN_KEYS, turnOf, WEEK, type Intro } from '@/fokus/week';
import lines from '@/fokus/data/lines.json';
import { helloTimes, moment, PER_WEEK, ration, type Want } from '@/lib/fokusSync';
import { addDays, diffDays } from '@/lib/dates';

const D = (n: number) => addDays('2027-01-14', n);
const arrived = (x: Partial<FokusState> = {}): FokusState => ({ ...freshFokus(), arrived: '2027-01-14T18:00:00', ...x });
const L = lines as Record<string, string[]>;

describe('her first week', () => {
  it('shows one thing a day, in order, and a day without her is not a day', () => {
    let st = arrived();
    const seen: [string, Intro][] = [];
    for (const n of [0, 1, 2, 5, 6, 7, 9, 10]) {
      const k = introFor(st, D(n));
      if (!k) continue;
      seen.push([D(n), k]);
      st = { ...st, week: { ...st.week, [k]: D(n) } };
      expect(introFor(st, D(n))).toBeUndefined();
    }
    expect(seen.map((x) => x[1])).toEqual([...WEEK]);
    expect(introFor(st, D(30))).toBeUndefined();
    expect(introFor(freshFokus(), D(0))).toBeUndefined(); // he is still outside
  });
  it('waits on a hard day, and skips what she has found by herself', () => {
    const st = arrived({ week: { home: D(0), chat: D(1), lamp: D(2) } });
    expect(introFor(st, D(3), true)).toBeUndefined();
    expect(introFor(st, D(3))).toBe('us');
    expect(introFor(st, D(3), false, { kiss: D(1) })).toBe('garden');
    expect(introFor(arrived(), D(0), true)).toBe('home');
    // somebody who already knows the chat doesn't hear about it twice
    expect(introFor(arrived({ week: { home: D(0) }, intro: '2027-01-14T20:00:00' }), D(1))).toBe('lamp');
  });
  it('keeps the garden calling until she has been out there', () => {
    const st = arrived({ week: { garden: D(4) } });
    expect(calling(st, D(4), {})).toBe(true);
    expect(calling(st, D(4), { garden: D(2) })).toBe(true);
    expect(calling(st, D(4), { garden: D(4) })).toBe(false);
    expect(calling(st, D(5), {})).toBe(false);
  });
  it('has words for everything, and every answer leads somewhere', () => {
    for (const k of [...TURN_KEYS, 'week.garden.in', 'alarm.ask', 'alarm.say', 'alarm.low', 'push.alarm', ...HIDDEN.flatMap((h) => [`hint.${h.id}`, `push.find.${h.id}`])]) expect(L[k]?.length, k).toBeGreaterThan(0);
    for (const w of WEEK) if (w !== 'chat') for (const c of turnOf(w)!.chips) if (c.to) expect(turnOf(c.to), c.to).toBeTruthy();
  });
});

describe('what she has not found', () => {
  const st = arrived({ intro: '2027-01-15T18:00:00', week: { home: D(0), lamp: D(2), us: D(3), garden: D(4), cards: D(5), blanket: D(6) } });
  const all = { talk: D(1), things: D(2), kiss: D(3), cards: D(5), blanket: D(6), castle: D(8), letters: D(9) };
  it('stirs after three days, says it once after ten, writes once after twenty-one, and then lets go', () => {
    const at = (n: number, s = st) => hintsFor(s, all, D(n), moment(D(n), 720).getTime());
    expect(at(6)).toEqual({ stir: [] });
    expect(at(7).stir).toEqual(['garden']);
    expect(at(7).say).toBeUndefined();
    expect(at(14).say).toBe('garden');
    const said = { ...st, hints: { garden: { n: 1, last: D(14) } } };
    expect(at(16, said)).toEqual({ stir: ['garden'], push: { id: 'garden', from: D(25) } });
    const wrote = { ...st, hints: { garden: { n: 1, last: D(14), push: moment(D(25), 1020).toISOString() } } };
    expect(at(24, wrote).push).toBeTruthy();
    expect(at(26, wrote)).toEqual({ stir: [] });
  });
  it('says one thing at a time, never two days in a row, and nothing about what is not there', () => {
    const h = hintsFor(st, {}, D(20), 0);
    expect(h.say).toBe('talk');
    expect(hintsFor({ ...st, hints: { talk: { n: 1, last: D(19) } } }, {}, D(20), 0).say).toBeUndefined();
    expect(hintsFor({ ...st, hints: { talk: { n: 1, last: D(18) } } }, {}, D(20), 0).say).toBe('things');
    expect(hintsFor(st, {}, D(30), 0, (f) => f !== 'letters').stir).not.toContain('letters');
    expect(hintsFor(st, all, D(60)).stir).toEqual(['garden']);
  });
});

describe('three a week', () => {
  const most = (ts: number[]) => Math.max(0, ...ts.map((t) => ts.filter((x) => x >= t && x < t + 7 * 864e5).length));
  it('never goes over it in any seven days, however often the plan is written again', () => {
    const sent: number[] = [];
    let plan: Want[] = [];
    for (let d = 0; d < 180; d++) {
      const now = moment(D(d), 540).getTime();
      sent.push(...plan.filter((x) => x.at <= now).map((x) => x.at));
      const wants: Want[] = helloTimes(D(d), 10, '21:00').map((x) => ({ at: moment(x.date, x.minutes).getTime(), why: 'hello' }));
      if (d % 9 === 0) wants.push({ at: now + 5e6, why: 'comfort' });
      const a = alarmFor(arrived(), D(d), '21:00');
      if (a) wants.push({ at: moment(a.date, a.minutes).getTime(), why: 'alarm', show: 'alarm' });
      plan = ration(now, sent, wants);
      expect(most([...sent.filter((t) => t > now - 7 * 864e5), ...plan.map((x) => x.at)])).toBeLessThanOrEqual(PER_WEEK);
    }
    expect(most(sent)).toBeLessThanOrEqual(PER_WEEK);
    expect(sent.length).toBeGreaterThan(40); // and he hasn't gone quiet
  });
  it('gives the place of a hello to something with a reason', () => {
    const t = (n: number) => moment(D(n), 720).getTime(), hello = [1, 2, 3, 4].map((n): Want => ({ at: t(n), why: 'hello' }));
    // a chapter with an hour of its own comes before the hellos of that week
    expect(ration(t(0), [], [...hello, { at: t(3), why: 'story', show: 'chapter' }]).filter((x) => x.why === 'story')).toHaveLength(1);
    expect(ration(t(0), [], [...hello, { at: t(5), why: 'alarm' }, { at: t(6), why: 'capsule' }]).map((x) => x.why)).toEqual(['hello', 'alarm', 'capsule']);
    expect(ration(t(0), [], hello).map((x) => x.at)).toEqual([t(1), t(3)]); // room to breathe
    expect(ration(t(0), [t(-1), t(-2), t(-3)], hello).map((x) => x.at)).toEqual([t(4)]);
  });
});

describe('the important announcement', () => {
  it('comes once a month, by day, far from the pill, not on their days, and not in her first two weeks', () => {
    for (let i = 0; i < 24; i++) {
      const m = addDays('2027-01-15', i * 30.5 | 0).slice(0, 7), a = alarmAt(m, '13:00');
      expect(a.date.slice(0, 7)).toBe(m);
      expect(a.minutes).toBeGreaterThanOrEqual(660);
      expect(a.minutes).toBeLessThanOrEqual(1200);
      expect(Math.abs(a.minutes - 780)).toBeGreaterThanOrEqual(180);
      expect(alarmAt(m, '13:00', [a.date.slice(5)]).date).not.toBe(a.date);
    }
    expect(diffDays('2027-01-14', alarmFor(arrived(), D(0))!.date)).toBeGreaterThanOrEqual(14);
    const a = alarmFor(arrived(), '2027-03-01')!;
    expect(a.date.slice(0, 7)).toBe('2027-03');
    expect(alarmOn(a, a.date, a.minutes - 1)).toBe(false);
    expect(alarmOn(a, a.date, a.minutes)).toBe(true);
    expect(alarmOn(a, addDays(a.date, 1), 23 * 60)).toBe(false);
    expect(alarmFor(arrived({ alarm: '2027-03' }), a.date)!.date.slice(0, 7)).toBe('2027-04');
  });
  it('can’t be mistaken for the pill or for a call for help', () => {
    expect(L['push.alarm']).toEqual(['Important announcement.']);
    const sw = readFileSync('public/sw.js', 'utf8');
    expect(sw).toMatch(/&show=alarm'\) \{[^}]*face\('alarm'\)[^}]*silent = true/);
  });
});
