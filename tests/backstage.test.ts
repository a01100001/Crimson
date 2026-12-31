import { describe, expect, it } from 'vitest';
import { freshFokus, type FokusState } from '@/fokus/brain';
import tales from '@/fokus/data/tales.json';
import { FIRST_TALE, lineUp } from '@/fokus/pace';
import { parseTales } from '@/fokus/stories';
import { readFileSync } from 'node:fs';
import { parseLands } from '@/fokus/walk/place';
import { freshWalk, type WalkSave } from '@/fokus/walk/save';
import { place, programme, type Now, type Scene } from '@/lib/backstage';

const all = lineUp(parseTales((tales as { src: string }).src), []);
const now = (st: Partial<FokusState>, more: Partial<Now> = {}): Now => ({ state: { ...freshFokus(), ...st }, tales: all, films: { first: {}, week: '2030-03-04', n: 0, said: [] }, today: '2030-03-09', hour: 12, sees: 'all', ...more });
const find = (n: Now, id: string) => programme(n).flatMap((a) => a.scenes).find((x) => x.id === id)!;
const told = (...days: string[]) => Object.fromEntries(days.map((d, i) => [all[i].id, { c: 0, at: `${d}T12:00:00` }]));

describe('what he can look at behind the scenes', () => {
  it('has everything in it before she has let him in, and the door comes first', () => {
    const n = now({}), acts = programme(n);
    expect(acts.find((a) => a.id === 'tales')!.scenes).toHaveLength(all.length);
    expect(acts.flatMap((a) => a.scenes).some((x) => x.mark === 'seen')).toBe(false);
    expect(place(acts, n.state)).toEqual({ last: undefined, next: expect.objectContaining({ id: 'door', mark: 'next' }) });
    expect(acts.find((a) => a.id === 'alarm')!.scenes).toEqual([expect.objectContaining({ mark: 'later', day: undefined })]);
  });
  it('knows where she is: what she heard, what she chose, and the first day of the next one', () => {
    const n = now({ arrived: '2030-03-02T18:00:00', told: told('2030-03-02', '2030-03-07'), week: { home: '2030-03-02' } }), acts = programme(n);
    expect(find(n, `tale.${FIRST_TALE}`)).toMatchObject({ mark: 'seen', day: '2030-03-02', chose: all[0].choices[0].label });
    // two in a week, and three days in between
    expect(place(acts, n.state).next).toMatchObject({ id: `tale.${all[2].id}`, mark: 'next', day: '2030-03-10' });
    expect(place(acts, n.state).last).toMatchObject({ id: `tale.${all[1].id}` });
    expect(find(n, 'week.chat').mark).toBe('next');
    expect(find(n, 'week.lamp').mark).toBe('later');
  });
  it('says so when she has stopped halfway', () => {
    const n = now({ arrived: '2030-03-02T18:00:00', begun: { id: FIRST_TALE, at: '2030-03-02T18:05:00' } });
    expect(place(programme(n), n.state).next).toMatchObject({ id: `tale.${FIRST_TALE}`, mark: 'open' });
  });
  it('gives no day that would tell him about a rough one, unless she shows him everything', () => {
    // the second came a day after the first: that only happens on a hard day
    const st = { arrived: '2030-03-02T18:00:00', told: told('2030-03-04', '2030-03-05') };
    for (const sees of ['none', 'colours'] as const) {
      const x = find(now(st, { sees }), `tale.${all[1].id}`);
      expect(x.day).toBeUndefined();
      expect(x.about).toEqual({ month: '2030-03', part: 0 });
    }
    expect(find(now(st), `tale.${all[1].id}`).day).toBe('2030-03-05');
  });
  it('keeps the tales of their own days apart, and the films hidden until she finds them', () => {
    const own = { ...all[1], id: 'own', on: 'her' as const }, n = now({ arrived: '2030-03-02T18:00:00' }, { tales: [...all, own], days: { her: '06-01' }, films: { first: { kiss: '2030-03-03' }, week: '2030-03-04', n: 0, said: [0, 1] } });
    expect(programme(n).find((a) => a.id === 'tales')!.scenes.at(-1)).toMatchObject({ id: 'tale.own', on: 'her', mark: 'later' });
    expect(find(n, 'film.kiss')).toMatchObject({ mark: 'seen', day: '2030-03-03' });
    expect(find(n, 'film.full').mark).toBe('hidden');
    expect(find(n, 'excuses').count?.[0]).toBe(2);
  });
  it('has the evenings, and keeps quiet about the hard ones', () => {
    const s = (id: string) => ({ id, clip: 'sit' as const, things: [], say: `${id} here. More.`, chips: [], later: '' }), scenes = { all: [s('a'), s('b'), s('c')], low: [s('z')] };
    const on = (sat: FokusState['sat'], today = '2030-03-09', hour = 12) => programme(now({ arrived: '2030-03-02T18:00:00', sat }, { today, hour, evenings: { scenes, days: { dates: { '2030-03-09': true, '2030-03-12': true } } } })).find((a) => a.id === 'evenings')!.scenes;
    expect(on(undefined).map((x) => [x.title, x.mark, x.day])).toEqual([['a here.', 'next', '2030-03-09'], ['b here.', 'later', undefined], ['c here.', 'later', undefined], ['z here.', 'quiet', undefined]]);
    expect(on({ on: '2030-03-09', n: 1 }, '2030-03-09', 21)[1]).toMatchObject({ mark: 'next', day: '2030-03-12' });
    // a hard evening moves the date and not the count: nothing in his list may move with it, not even that night
    for (const h of [12, 21]) for (const d of ['2030-03-07', '2030-03-09']) expect(on({ on: d, n: 1 }, '2030-03-09', h)).toEqual(on({ on: '2030-03-05', n: 1 }, '2030-03-09', h));
    for (const x of on({ on: '2030-03-05', n: 1 }).filter((y) => y.mark === 'seen')) expect(x.day ?? x.about).toBeUndefined();
    expect(programme(now({})).some((a) => a.id === 'evenings')).toBe(false);
  });
  it('says from when a tale can come that waits for its day', () => {
    const list = all.map((t, i) => (i === 3 ? { ...t, from: '2030-05-01' } : t)), at = (st: Partial<FokusState>, today: string) => find(now({ arrived: '2030-03-02T18:00:00', ...st }, { tales: list, today }), `tale.${list[3].id}`);
    expect(at({ told: told('2030-03-02') }, '2030-03-09')).toMatchObject({ mark: 'later', day: '2030-05-01' });
    expect(at({ told: told('2030-03-02') }, '2030-05-02')).toMatchObject({ mark: 'next', day: '2030-05-02' });
  });
  it('says where she has walked to, and when the next place can open', () => {
    const lands = parseLands(`${readFileSync('content/fokus/walk/garden.txt', 'utf8')}\n== hill | A hill | sand | 320x300\nplot A Hen Too Many\nneeds 1\nrest 2\nfolk hen | A hen | spyhen | 160,170 l\n`);
    const at = (walk?: Partial<WalkSave>) => programme(now({ arrived: '2030-03-02T18:00:00', ...(walk ? { walk: { ...freshWalk('2030-03-09'), ...walk } } : {}) }, { lands })).find((a) => a.id === 'walk')!.scenes.filter((x) => x.of !== 'letter');
    expect(at().map((x) => x.mark)).toEqual(['next', 'later']);
    expect(at({ stamps: { garden: 2 } })).toEqual([expect.objectContaining({ mark: 'open', count: [2, expect.any(Number)] }), expect.objectContaining({ mark: 'next', title: 'A Hen Too Many (A hill)', day: '2030-03-11' })]);
    expect(at({ been: ['garden', 'end:garden'], open: ['garden', 'hill'] }).map((x) => x.mark)).toEqual(['seen', 'open']);
    expect(programme(now({})).some((a) => a.id === 'walk')).toBe(false);
    // his letter with the seal, and what comes into the box
    const post = [{ id: 'a', from: 'A', text: [], gets: [] }, { id: 'b', from: 'B', text: [], gets: [] }], first = (walk: Partial<WalkSave> | undefined, letter?: string) => programme(now({ arrived: '2030-03-02T18:00:00', ...(walk ? { walk: { ...freshWalk('2030-03-09'), ...walk } } : {}) }, { lands, post, letter })).find((a) => a.id === 'walk')!.scenes.slice(0, 2);
    expect(first(undefined)).toEqual([expect.objectContaining({ mark: 'later', none: true }), expect.objectContaining({ mark: 'later', count: [0, 2] })]);
    expect(first(undefined, 'Dear you').map((x) => x.mark)).toEqual(['next', 'later']);
    expect(first({ notes: ['letter'], post: { read: ['a'] } }, 'Dear you')).toEqual([expect.objectContaining({ mark: 'seen' }), expect.objectContaining({ mark: 'open', count: [1, 2] })]);
  });
  it('is about the show and nothing else', () => {
    const st: Partial<FokusState> = { arrived: '2030-03-02T18:00:00', seen: ['secret'], fed: { at: '2030-03-08T03:00:00', food: 'ramen' }, visit: '2030-03-08', hints: { kiss: { n: 1 } }, found: { talk: '2030-03-08' }, gifts: ['g'] };
    expect(programme(now(st))).toEqual(programme(now({ arrived: st.arrived })));
    const ok = new Set<keyof Scene>(['id', 'play', 'of', 'title', 'mark', 'day', 'about', 'chose', 'on', 'count']);
    for (const x of programme(now(st)).flatMap((a) => a.scenes)) for (const k of Object.keys(x)) expect(ok.has(k as keyof Scene), k).toBe(true);
  });
});
