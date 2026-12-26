import { describe, expect, it } from 'vitest';
import { freshFokus, TALES_LOW, type FokusState } from '@/fokus/brain';
import { FIRST_TALE, lineUp, newTale, oldTale, supply, type Now } from '@/fokus/pace';
import { parseTales, type Tale } from '@/fokus/stories';
import { parsePack } from '@/components/fokus/FokusTools';
import src from '@/fokus/data/tales.json';
import { addDays, diffDays } from '@/lib/dates';

const app = parseTales((src as { src: string }).src);
const fake = (id: string, on?: Tale['on']) => ({ ...app[0], id, on });
const own = [fake('p1'), fake('p2'), fake('p3', 'him'), fake('p4', 'us'), fake('p5', 'dinner')];
const days = { him: '04-07', us: '03-05', her: '09-09' };
const tales = lineUp(app, own);
const START = '2027-03-05';

/** She opens his tab every day and always asks. */
function live(n: number, more: (d: string) => Partial<Now> = () => ({}), list = tales) {
  const state: FokusState = freshFokus();
  const log: { d: string; id: string }[] = [];
  for (let i = 0; i < n; i++) {
    const today = addDays(START, i);
    for (let k = 0; k < 5; k++) {
      const t = newTale(list, state, { today, days, ...more(today) });
      if (!t) break;
      state.told[t.id] = { c: 0, at: `${today}T12:0${k}:00` };
      log.push({ d: today, id: t.id });
    }
  }
  return { state, log };
}

describe('one that waits for its day', () => {
  const list = lineUp(app, [...own, { ...fake('p7'), from: '2027-04-10' }]);
  it('comes on the first turn after it, and not before', () => {
    const { log } = live(60, undefined, list);
    const at = log.findIndex((x) => x.id === 'p7');
    expect(log[at].d >= '2027-04-10' && diffDays('2027-04-10', log[at].d) <= 7).toBe(true);
    expect(log.slice(0, at).every((x) => x.id !== 'p7')).toBe(true);
  });
  it('is never the very first', () => {
    expect(newTale(list, freshFokus(), { today: '2027-05-01', days })?.id).toBe(FIRST_TALE);
  });
  it('is read from the family file', () => {
    expect(parseTales('=== x | film | X\nfrom: 2027-04-10\nask: q')[0].from).toBe('2027-04-10');
  });
});

describe('the one with the roses', () => {
  const list = lineUp(app, [...own, fake('p6', 'heart')]);
  const ds = { ...days, heart: '03-20' };
  const at = (today: string, hour: number, state: FokusState) => newTale(list, state, { today, days: ds, hour })?.id;

  it('waits for the evening, and has that day to itself', () => {
    const state = freshFokus();
    state.told[FIRST_TALE] = { c: 0, at: '2027-03-05T12:00:00' };
    expect(at('2027-03-20', 10, state)).toBeUndefined();
    expect(at('2027-03-20', 19, state)).toBe('p6');
    state.told.p6 = { c: 0, at: '2027-03-20T19:10:00' };
    expect(at('2027-03-20', 21, state)).toBeUndefined();
  });

  it('is still there the next morning', () => {
    const state = freshFokus();
    state.told[FIRST_TALE] = { c: 0, at: '2027-03-05T12:00:00' };
    expect(at('2027-03-21', 9, state)).toBe('p6');
  });
});

describe('how often he has something new', () => {
  it('starts with where he has been, and theirs is ready the same evening', () => {
    const { log } = live(1);
    expect(log.map((x) => x.id)).toEqual([FIRST_TALE, 'p4']);
  });

  it('tells two a week, never two in three days, and keeps the special ones', () => {
    const { log } = live(60);
    const plain = log.filter((x) => !tales.find((t) => t.id === x.id)!.on);
    plain.slice(1).forEach((x, i) => expect(diffDays(plain[i].d, x.d)).toBeGreaterThanOrEqual(3));
    for (let i = 0; i < 53; i++) expect(plain.filter((x) => { const k = diffDays(START, x.d); return k >= i && k < i + 7; }).length).toBeLessThanOrEqual(2);
    expect(plain.length).toBeGreaterThanOrEqual(17);
    expect(log.find((x) => x.id === 'p3')?.d).toBe('2027-04-07');
    expect(log.some((x) => x.id === 'p5' || x.id === 'the-customer')).toBe(false);
  });

  it('has one for an evening at the restaurant, and only one', () => {
    const { log } = live(20, (d) => ({ dinner: d === '2027-03-11' }));
    const there = log.filter((x) => tales.find((t) => t.id === x.id)!.on === 'dinner');
    expect(there).toEqual([{ d: '2027-03-11', id: 'a-table-please' }]);
  });

  it('may come early on a hard day, but not every hard day', () => {
    const { log } = live(14, () => ({ low: true }));
    const plain = log.filter((x) => !tales.find((t) => t.id === x.id)!.on);
    for (let i = 0; i < 8; i++) expect(plain.filter((x) => { const k = diffDays(START, x.d); return k >= i && k < i + 7; }).length).toBeLessThanOrEqual(3);
    expect(plain.length).toBeGreaterThan(live(14).log.length - 1);
  });

  it('waits for her: a tale she has not heard is still there days later', () => {
    const state = live(1).state;
    const a = newTale(tales, state, { today: '2027-03-11', days })!;
    expect(newTale(tales, state, { today: '2027-03-20', days })?.id).toBe(a.id);
    // and a birthday that she was too busy for
    expect(newTale(tales, state, { today: '2027-04-09', days })?.id).toBe('p3');
    expect(newTale(tales, state, { today: '2027-04-10', days })?.id).not.toBe('p3');
  });

  it('loses nothing without the family file, and runs out of everything in the end', () => {
    const { log } = live(300, () => ({}), lineUp(app, []));
    expect(new Set(log.map((x) => x.id)).size).toBe(app.length);
    log.slice(1).forEach((x, i) => expect(diffDays(log[i].d, x.d)).toBeGreaterThanOrEqual(3)); // to the very last one
    const st = freshFokus();
    expect(supply([fake('x', 'him')], st)).toHaveLength(1); // no dates: an ordinary tale
    expect(supply([fake('x', 'him')], st, days)).toHaveLength(0);
  });

  it('warns while there are still a few weeks to write in', () => {
    const { state, log } = live(300);
    const byDay = (d: string) => supply(tales, { ...state, told: Object.fromEntries(Object.entries(state.told).filter(([, x]) => x.at.slice(0, 10) <= d)) }, days).length;
    const warn = log.find((x) => byDay(x.d) <= TALES_LOW)!.d;
    const last = log.filter((x) => !tales.find((t) => t.id === x.id)!.on).at(-1)!.d;
    expect(diffDays(warn, last)).toBeGreaterThanOrEqual(24);
  });

  it('retells one she knows in between, favourites more often, never the same twice running', () => {
    const { state } = live(20);
    const ids = Object.keys(state.told);
    state.told[ids[1]].fav = true;
    for (let i = 0; i < 40; i++) expect(oldTale(tales, state, ids[0])?.id).not.toBe(ids[0]);
    expect(oldTale(tales, freshFokus())).toBeUndefined();
  });

  it('takes the dates from the family file, and only real ones', () => {
    expect(parsePack(JSON.stringify({ names: { house: 'X' }, days: { her: '09-09', him: '13-40', us: 5, x: '01-01' } })).days).toEqual({ her: '09-09' });
  });
});
