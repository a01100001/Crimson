// The letterbox, what the lamps burn, and who comes when one of them is lit.
import { describe, expect, it } from 'vitest';
import { landsOf } from '@/fokus/walk/place';
import { inBox, openMail, postOf, sealed } from '@/fokus/walk/post';
import { begin, casesOf, crewDue, crewId, feed, forward, going, hungry, lacks, lit } from '@/fokus/walk/saga';
import { dark, freshWalk, give, merge, turn, unlock, type WalkSave } from '@/fokus/walk/save';
import { MAPS, parsePack, withPack } from '@/components/fokus/FokusTools';
import { Walk } from '@/fokus/walk/walk';

const GARDEN = '== garden | A garden | garden\nstart 86,142\nbus 272,566\npost 44,150';
const FAMILY = `== hill | A hill | sand | 320x300
needs 1
rest 0
lamp one
start 60,220
bus 60,120

== case pie | Who Ate the Pie?
goal Find out.
lamp one garden 246,250 | The first one
lamp two garden 208,472 | The second one
lamp shy garden 86,284 | The shy one
burns one dark
burns two darker
burns shy last
fuel one stick 2, flower 1 | It's hungry.
feed one stick | Crackle.
fuel two flower 1 | So is this one.
fuel shy later stick 1 | And this one.
crew one | {Moth} Good evening. // fox: Hello.
crew two pinwheel 300,300 | {Moth} Again.
chapter dark | Dark
step garden fill one | Feed it
< It's empty.
> It's full.
step garden look 246,250 | Look | the lamp
> It's on.
lamp one
chapter darker | Darker
step garden fill two | Feed it
> It's full.
lamp two
chapter last | Last
step garden fill shy | Feed it
> It's full.
lamp shy

== post
mail hello | The fox | Hello. // It's me.
gets stick 1
[@pie:1 !@pie:2] mail hint | The fox | It wants a flower.
[@hill] mail far | Somebody | From far away.
[a-tale] mail told | Somebody else | You know me now.
gets flower 5
mail later | The fox | Not yet.
from 2031-03-01`;
const day = '2031-01-10', s0 = freshWalk(day), [pie] = casesOf(FAMILY), lands = landsOf(GARDEN, FAMILY);

describe('what the lamps burn', () => {
  it('takes what she has, a bit at a time, and says what is missing', () => {
    let s: WalkSave = begin(give(give(s0, 'stick', 1), 'flower', 4), pie);
    const one = hungry(s, pie)!;
    expect(one.id).toBe('one');
    s = feed(s, pie, one, 'stick');
    expect([lacks(s, pie, one), s.bag.stick]).toEqual([[['stick', 1], ['flower', 1]], undefined]);
    s = feed(feed(s, pie, one, 'flower'), pie, one, 'flower');
    expect(s.bag.flower).toBe(3); // no more than it wants
    s = feed(give(s, 'stick', 5), pie, one, 'stick');
    expect([lacks(s, pie, one), s.bag.stick]).toEqual([[], 4]);
  });
  it('burns until its chapter begins, and the next one can be fed before that', () => {
    const on = (s: WalkSave) => lit(s, [pie], 'garden').map((l) => `${l.id}:${l.low ? 'low' : l.on ? 'on' : 'out'}${l.open ? '?' : ''}`).join(' ');
    expect(on(s0)).toBe('one:on two:on shy:on');
    let s = begin(s0, pie);
    expect(on(s)).toBe('one:out? two:on shy:on');
    while (going(s, [pie])) s = forward(s, going(s, [pie])!, day);
    expect(on(s)).toBe('one:on two:low? shy:on');
    s = begin(s, pie); s = forward(s, going(s, [pie])!, day);
    // he doesn't say anything about the last one, until he does
    expect([hungry(s, pie), on(s)]).toEqual([undefined, 'one:on two:on shy:on']);
    expect(hungry(begin(s, pie), pie)?.id).toBe('shy');
  });
  it('keeps what two phones have put in', () => {
    const s = begin(give(give(s0, 'stick', 2), 'flower', 1), pie), one = hungry(s, pie)!;
    expect(lacks(merge(feed(s, pie, one, 'stick'), feed(s, pie, one, 'flower')), pie, one)).toEqual([]);
  });
});

describe('who comes when it is lit', () => {
  it('opens the next place, and only then', () => {
    let s: WalkSave = { ...s0, stamps: { garden: 3 } };
    expect([dark(s, lands[1]), unlock(s, lands)[1]]).toEqual([true, undefined]);
    s = begin(s, pie); s = forward(forward(s, going(s, [pie])!, day), going(forward(s, going(s, [pie])!, day), [pie])!, day);
    expect(crewDue(s, [pie], 'garden')?.id).toBe('one');
    s = { ...s, notes: [crewId('one')] };
    expect([crewDue(s, [pie], 'garden'), unlock(s, lands)[1]?.id]).toEqual([undefined, 'hill']);
    // the stamps count as before
    expect(unlock({ ...s, stamps: {} }, lands)[1]).toBeUndefined();
  });
  it('flies in, works, and says so once', () => {
    for (const reduced of [false, true]) {
      const w = new Walk(200, 200, { season: 'winter', hour: 20, rain: false, place: lands[0], her: '', reduced, post: () => true }, s0);
      let n = 0;
      w.shift([246, 250], [258, 588], () => n++);
      w.stick = [1, 0]; const x = w.me.x;
      for (let i = 0; i < 240; i++) { w.update(0.033); if (i % 20 === 0) w.draw(); }
      expect([n, w.me.x]).toEqual([1, x]);
      w.offWork();
      for (let i = 0; i < 80; i++) w.update(0.033);
      expect(w.crew).toBeNull();
      expect(w.me.x).toBeGreaterThan(x);
    }
  });
});

describe('his letterbox', () => {
  const none = postOf(FAMILY, () => false), all = postOf(FAMILY);
  it('leaves out who she has not met, with what he sent', () => {
    expect(none.map((m) => [m.id, m.gets.length])).toEqual([['hello', 1], ['hint', 0], ['far', 0], ['later', 0]]);
    expect(all.find((m) => m.id === 'told')?.gets).toEqual([['flower', 5]]);
    expect([postOf(undefined), postOf('== hill | A hill | sand | 10x10')]).toEqual([[], []]);
  });
  it('has one letter a day, and the right one', () => {
    let s = openMail(s0, inBox(s0, none)!);
    expect([s.bag.stick, inBox(s, none)]).toEqual([1, undefined]);
    s = turn(s, '2031-01-11');
    expect(inBox(s, none)).toBeUndefined();
    expect(inBox({ ...s, cases: { pie: { ch: 1, flags: [], lamps: [], pages: [] } } }, none)?.id).toBe('hint');
    expect(inBox({ ...s, cases: { pie: { ch: 2, flags: [], lamps: [], pages: [] } } }, none)).toBeUndefined();
    expect(inBox({ ...s, been: ['garden', 'hill'] }, none)?.id).toBe('far');
    expect(inBox(turn(s, '2031-03-01'), none)?.id).toBe('later');
    expect(merge(s, { ...s0, post: { read: ['far'], day: '2031-01-12' } }).post).toEqual({ read: ['far', 'hello'], day: '2031-01-12' });
  });
});

describe('the letter with the seal', () => {
  it('is there once, and only if he has written it', () => {
    expect([sealed(s0), sealed(s0, '  '), sealed(s0, 'Hello'), sealed({ ...s0, notes: ['letter'] }, 'Hello')]).toEqual([false, false, true, false]);
  });
  it('comes with a family file, or stays as he wrote it', () => {
    const p = parsePack(JSON.stringify({ add: true, letter: ' Dear you, ' }));
    expect(withPack({ letter: 'Old', maps: 'x' }, p)).toMatchObject({ letter: 'Dear you,', maps: 'x' });
    for (const add of [true, false]) expect(withPack({ letter: 'Mine' }, parsePack(JSON.stringify({ add, maps: FAMILY })))).toMatchObject({ letter: 'Mine' });
  });
  it('has room for every place and story in the file', () => {
    const long = `${FAMILY}\n${'# more\n'.repeat(50_000)}`;
    expect(long.length).toBeLessThan(MAPS);
    expect(parsePack(JSON.stringify({ maps: long })).maps).toBe(long);
  });
});
