import { describe, expect, it } from 'vitest';
import { landsOf, sift } from '@/fokus/walk/place';
import { asking, begin, casesOf, didJob, dueOn, forward, going, jobOf, lit, mayAsk, ready, refuse } from '@/fokus/walk/saga';
import { freshWalk, give, merge, turn, yet, type WalkSave } from '@/fokus/walk/save';
import { programme } from '@/lib/backstage';
import { freshFokus } from '@/fokus/brain';
import { addDays } from '@/lib/dates';
import { walkCase } from './walk-keys';

const GARDEN = '== garden | His garden | garden\nstart 86,142\nbus 272,566\nitem carrot | a carrot | carrots\nfolk hen | A hen | spyhen | 100,300 l\n~ Hm.\njob hen carrot 1 | A carrot? | Ta.\njob hen carrot 2 | Two of them? | Ta, ta.\n';
const FAMILY = `== garden
[@pie:1] hear hen : So there was a pie.
[%2=1] folk cat | A cat | cat | 60,170 l
== hill | A hill | sand | 320x300
needs 1
start 60,220
bus 60,120
== hill
[tale] folk crow | A crow | spyhen | 84,216 l
== case pie | The Pie
goal Find it.
lamp one garden 246,250 | A lamp
chapter a | One
from 2031-01-05
asks First? | Yes // Good. | No // Fine.
asks Second? | Yes // Good. | No // Fine.
[tale] cast crow garden 100,320 r stand | A crow | spyhen
idle crow | Caw.
step garden talk hen | Ask the hen
> Hello.
lamp one
gets carrot 2
chapter b | Two
rest 6
asks Now? | Yes // Good. | No // Fine.
step hill look 100,220 | Look | the plate
> It's there.
`;
const D = '2031-01-04', seen = (t: string) => t === 'tale', lands = landsOf(GARDEN, FAMILY, seen, 1), [pie] = casesOf(FAMILY, seen, 1);

describe('the long story', () => {
  it('is no place of its own, and can add to any place, on some days only', () => {
    expect(lands.map((l) => l.id)).toEqual(['garden', 'hill']);
    expect(lands[1].folk.map((f) => f.id)).toEqual(['crow']);
    expect(lands[0].folk.map((f) => f.id)).toEqual(['hen', 'cat']);
    expect(landsOf(GARDEN, FAMILY, () => false, 2).map((l) => l.folk.length)).toEqual([1, 0]);
    expect(sift('[%7=3] note 1,1 1 | x', () => false, 10)).toContain('note');
  });
  it('comes on its day, after a pause, and only when she can get there', () => {
    let s: WalkSave = freshWalk(D);
    expect(ready(s, [pie], lands, D)).toBeUndefined();
    expect(ready(s, [pie], lands, addDays(D, 1))?.ch.id).toBe('a');
    s = begin(s, pie);
    expect(going(s, [pie])?.st.cast.map((x) => x.id)).toEqual(['crow']);
    expect(lit(s, [pie], 'garden').map((x) => x.on)).toEqual([false]);
    s = forward(s, going(s, [pie])!, addDays(D, 1));
    expect([s.bag.carrot, lit(s, [pie], 'garden')[0].on, going(s, [pie])]).toEqual([2, true, undefined]);
    expect(yet(s, lands[0], '@pie:1')).toBe(true);
    expect(dueOn(s, pie, 1)).toBe(addDays(D, 7));
    expect(ready(s, [pie], lands, addDays(D, 9))).toBeUndefined(); // the bus doesn't go there yet
    s = { ...s, open: ['garden', 'hill'] };
    expect(ready(s, [pie], lands, addDays(D, 6))).toBeUndefined();
    expect(ready(s, [pie], lands, addDays(D, 7))?.ch.id).toBe('b');
  });
  it('asks once a day, waits a little longer after every no, and never says the same thing twice in a row', () => {
    let s: WalkSave = freshWalk(D), day = addDays(D, 1);
    const words: string[] = [], gaps: number[] = [];
    for (let i = 0; i < 4; i++) { words.push(asking(s, pie, pie.chapters[0])!.text); s = refuse(s, pie, day); let n = 0; while (!mayAsk(s, pie, day)) { day = addDays(day, 1); n++; } gaps.push(n); }
    expect(words).toEqual(['First?', 'Second?', 'Second?', 'Second?']);
    expect(gaps).toEqual([1, 2, 3, 3]);
  });
  it('loses nothing between two phones', () => {
    const a = begin(freshWalk(D), pie), b = forward(a, going(a, [pie])!, D), old = { ...a, day: addDays(D, 1), jobs: { n: 2 } };
    expect(merge(old, b).cases!.pie).toMatchObject({ ch: 1, lamps: ['one'] });
    expect(merge(b, old).jobs).toEqual({ n: 2 });
  });
  it('has one small thing a day, for good', () => {
    let s: WalkSave = freshWalk(D); const asks: string[] = [];
    for (let i = 0; i < 6; i++) { s = turn(give(s, 'carrot', 3), addDays(D, i)); const j = jobOf(s, lands)!; asks.push(j.ask[0].text); s = didJob(s, j, 2)!; expect(jobOf(s, lands)).toBeUndefined(); }
    expect(new Set(asks).size).toBe(2);
    expect(s.jobs!.n).toBe(6);
  });
  it('can be walked from one end to the other', () => { expect(walkCase(lands, pie, (n) => addDays(D, n)).trouble).toEqual([]); });
  it('tells him which part she is in, and nothing about what she said', () => {
    const now = (walk?: WalkSave) => programme({ state: { ...freshFokus(), arrived: `${D}T10:00:00`, ...(walk ? { walk } : {}) }, tales: [], films: { first: {}, week: D, n: 0, said: [] }, today: D, sees: 'all', cases: [pie], lands }).find((a) => a.id === 'errands')!.scenes;
    expect(now().map((x) => [x.mark, x.day])).toEqual([['next', '2031-01-05'], ['later', undefined]]);
    const s = begin(freshWalk(D), pie);
    expect(now(s)[0]).toMatchObject({ mark: 'open', of: 'pie:0' });
    expect(now(forward(s, going(s, [pie])!, D)).map((x) => [x.mark, x.day])).toEqual([['seen', undefined], ['next', addDays(D, 6)]]);
  });
});
