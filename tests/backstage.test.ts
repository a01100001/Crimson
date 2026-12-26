import { describe, expect, it } from 'vitest';
import { freshFokus, type FokusState } from '@/fokus/brain';
import tales from '@/fokus/data/tales.json';
import { FIRST_TALE, lineUp } from '@/fokus/pace';
import { parseTales } from '@/fokus/stories';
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
  it('is about the show and nothing else', () => {
    const st: Partial<FokusState> = { arrived: '2030-03-02T18:00:00', seen: ['secret'], fed: { at: '2030-03-08T03:00:00', food: 'ramen' }, visit: '2030-03-08', hints: { kiss: { n: 1 } }, found: { talk: '2030-03-08' }, gifts: ['g'] };
    expect(programme(now(st))).toEqual(programme(now({ arrived: st.arrived })));
    const ok = new Set<keyof Scene>(['id', 'play', 'of', 'title', 'mark', 'day', 'about', 'chose', 'on', 'count']);
    for (const x of programme(now(st)).flatMap((a) => a.scenes)) for (const k of Object.keys(x)) expect(ok.has(k as keyof Scene), k).toBe(true);
  });
});
