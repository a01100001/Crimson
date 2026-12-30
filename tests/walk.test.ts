import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAST_NAMES } from '@/fokus/yard/cast';
import { look, person } from '@/fokus/walk/people';
import { holds, landsOf, parseLands, type Land } from '@/fokus/walk/place';
import { favour, finished, freshWalk, give, heard, job, lying, meet, merge, missing, newsOf, idles, over, yet, nights, pickUp, total, turn, unlock, wantOf, work, type WalkSave } from '@/fokus/walk/save';
import { ICONS } from '@/fokus/walk/things';
import { Walk } from '@/fokus/walk/walk';
import { playThrough, unreachable } from './walk-keys';

const garden = readFileSync('content/fokus/walk/garden.txt', 'utf8');
// a made-up place behind it, so that the way there is tested as well
const FAR = `== hill | A hill | sand | 320x300
needs 5
rest 2
season summer
start 60,220
bus 60,200
pool 220,120 40x26
road 8 : 0,230 60,230 200,200
put olive : 100,100 140,240
item pebble | a pebble | pebbles
pick pebble 2 : 120,150 180,240 260,220
seat 240,200 l
folk hen | A hen | spyhen | 160,170 l
> Hello. | One // Then one. | Two // fox: Then two.
want pebble 2 | Two.
thanks Thanks.
goes 200,220
~ Hm.
`;
const day = (n: number) => new Date(Date.UTC(2031, 0, 1 + n)).toISOString().slice(0, 10);

describe('places to walk to', () => {
  const lands = parseLands(`${garden}\n${FAR}`), [home, hill] = lands;
  it('reads a place, and says so when it cannot', () => {
    expect(home.id).toBe('garden');
    expect(hill.folk[0].hello[0].pick?.map((x) => x.label)).toEqual(['One', 'Two']);
    expect(hill.folk[0].wants[0]).toMatchObject({ item: 'pebble', n: 2, goes: [200, 220] });
    expect(() => parseLands('== x | X | sand | 200x200\nwhatever 3')).toThrow(/whatever/);
  });
  it('draws everybody and everything that it names', () => {
    for (const l of lands) {
      for (const f of l.folk) if (f.id !== 'fox') expect(f.look.startsWith('person ') || CAST_NAMES.includes(f.look), f.look).toBe(true);
      for (const p of l.picks) { expect(ICONS).toContain(p.item); expect(l.items[p.item] ?? home.items[p.item], p.item).toBeTruthy(); }
    }
    const p = person(look('small beard hair:curls#331100 top:flowers#ffffff#ff0000'), 's', 'walk', 1);
    expect(p.d.some((c) => c !== 0)).toBe(true);
  });
  it('lets her reach every person, every spot and the bus', () => { expect(unreachable(lands)).toEqual([]); }, 30_000);
  it('can be played to the end, and opens the next place after a few days, not on the first', () => {
    const r = playThrough(lands, day);
    expect(r.left).toEqual([]);
    expect(r.opened.hill).toBeGreaterThanOrEqual(2);
    expect(r.opened.hill).toBeLessThanOrEqual(7);
  });
});

describe('the rules', () => {
  const lands = parseLands(`${garden}\n${FAR}`), [home, hill] = lands as [Land, Land];
  const goat = home.folk.find((f) => f.id === 'goat')!;
  it('one favour a day, a stamp for each, and a thing given is gone', () => {
    let s: WalkSave = give(freshWalk(day(0)), 'stick', 1);
    const snail = home.folk.find((f) => f.id === 'snail')!;
    expect(favour(s, home, goat)).toBeNull();
    s = favour(s, home, snail)!;
    expect(s.stamps.garden).toBe(1);
    expect(s.bag.stick).toBeUndefined();
    expect(wantOf(s, home, snail)).toBeUndefined();
    expect(wantOf(turn(s, day(1)), home, snail)?.item).toBe('feather');
  });
  it('gives the first present once', () => {
    const fox = home.folk.find((f) => f.id === 'fox')!, s = meet(freshWalk(day(0)), home, fox);
    expect(s.bag['seed:carrot']).toBe(2);
    expect(meet(s, home, fox).bag['seed:carrot']).toBe(2);
  });
  it('grows only what was watered, a step a night, and gives a seed back', () => {
    let s = give(freshWalk(day(0)), 'seed:carrot', 1);
    s = work(s, 0);
    expect(job(s, 0)).toBe('water');
    s = turn(s, day(1));
    expect(s.plots[0]?.s).toBe(0);
    for (let i = 1; i <= 3; i++) s = turn(work(s, 0), day(i + 1));
    expect(job(s, 0)).toBe('reap');
    s = work(s, 0);
    expect(s.bag).toEqual({ carrot: 2, 'seed:carrot': 1 });
  });
  it('lays things out once a day, and not twice the same', () => {
    let s = freshWalk(day(0));
    const a = lying(home, s);
    expect(lying(home, s)).toEqual(a);
    s = pickUp(s, home, a[0]);
    expect(lying(home, s).length).toBe(a.length - 1);
    expect(lying(home, turn(s, day(1))).length).toBe(a.length);
  });
  it('opens the next place with enough stamps, once', () => {
    const s = turn({ ...freshWalk(day(0)), stamps: { garden: 4 } }, day(2));
    expect(missing(s, lands, hill)).toBe(1);
    expect(unlock(s, lands)[1]).toBeUndefined();
    const [n, l] = unlock({ ...s, stamps: { garden: 5 } }, lands);
    expect(l?.id).toBe('hill');
    expect(unlock(n, lands)[1]).toBeUndefined();
    const early = { ...freshWalk(day(0)), stamps: { garden: 9 } };
    expect(nights(early, lands, hill)).toBe(2);
    expect(unlock(early, lands)[1]).toBeUndefined();
    expect(finished({ ...s, stamps: { garden: total(home) } }, home)).toBe(false); // stamps alone don't say who has had what
    expect(finished({ ...s, folk: Object.fromEntries(home.folk.map((f) => [`garden.${f.id}`, { met: true, done: f.wants.length }])) }, home)).toBe(true);
  });
  it('loses nothing when two phones have walked', () => {
    const a = { ...freshWalk(day(3)), stamps: { garden: 2 }, open: ['garden'] }, b = { ...freshWalk(day(1)), stamps: { garden: 5 }, open: ['garden', 'hill'], notes: ['garden|0'] };
    const m = merge(a, b);
    expect(m).toMatchObject({ day: day(3), stamps: { garden: 5 }, open: ['garden', 'hill'], notes: ['garden|0'] });
  });
});

// what he has told her decides who is about: made-up tales here, his own in the family file
const FAMILY = `== garden
[one] folk late | Somebody new | hedgehog | 100,300 r
> New here.
want stick 1 | A stick.
thanks Ta.
more goat
[one] > About the first one.
[two/three] ~ About either.
[one] want feather 1 | A feather, since then.
thanks Kind.
gets seed:carrot 2
[one !two] put sign : 60,300
[two] hush | Forgotten.
== hill | A hill | sand | 320x300
start 60,220
item pebble | a pebble | pebbles
folk hen | A hen | spyhen | 160,170 l
shy 160,170 260,60
~ Sorry.
[two] act talk
`;
describe('stories that she has seen', () => {
  const at = (...seen: string[]) => landsOf(garden, FAMILY, (t) => seen.includes(t));
  const goat = (l: Land) => l.folk.find((f) => f.id === 'goat')!;
  it('reads a condition', () => {
    const seen = (t: string) => t === 'a';
    expect([holds('a', seen), holds('b', seen), holds('b/a', seen), holds('!a', seen), holds('a !b', seen), holds('a !b/a', seen)]).toEqual([true, false, true, false, true, false]);
  });
  it('keeps back whoever belongs to a story that she has not seen, with all of his lines', () => {
    const [home, hill] = at();
    expect(home.folk.some((f) => f.id === 'late')).toBe(false);
    expect(goat(home).news).toEqual(goat(parseLands(garden)[0]).news);
    expect(goat(home).later).toEqual([]);
    expect(goat(home).idle).toEqual(goat(parseLands(garden)[0]).idle);
    expect(goat(home).wants).toEqual(goat(parseLands(garden)[0]).wants);
    expect(home.hush).toBeUndefined();
    expect(hill.folk[0].act).toBe('stand');
    expect(JSON.stringify(at())).not.toMatch(/New here|first one|About either|since then|Forgotten/);
  });
  it('lets them come once she has', () => {
    const [home] = at('one');
    expect(home.folk.find((f) => f.id === 'late')).toMatchObject({ name: 'Somebody new', wants: [{ item: 'stick', thanks: [{ text: 'Ta.' }] }] });
    expect(goat(home).later).toMatchObject([{ since: 'one', item: 'feather', gets: [['seed:carrot', 2]] }]);
    expect(home.own.some((t) => t.n === 'sign' && t.x === 60)).toBe(true);
    expect(at('three')[0].own.some((t) => t.n === 'sign' && t.x === 60)).toBe(false);
    expect(goat(at('three')[0]).idle).toContain('About either.');
  });
  it('says it once and asks for it once, and still has his old wishes afterwards', () => {
    const [home] = at('one'), g = goat(home);
    let s = meet(give(give(freshWalk(day(0)), 'feather', 1), 'flower', 1), home, g);
    expect(newsOf(s, home, g)?.say).toEqual([{ text: 'About the first one.' }]);
    s = heard(s, home, g, 'one');
    expect(newsOf(s, home, g)).toBeUndefined();
    expect(wantOf(s, home, g)?.item).toBe('feather');
    s = turn(favour(s, home, g)!, day(1));
    expect(wantOf(s, home, g)?.item).toBe('flower');
    s = turn(favour(s, home, g)!, day(2));
    expect(wantOf(s, home, g)).toBeUndefined();
    const m = merge(s, { ...freshWalk(day(1)), folk: { 'garden.goat': { met: true, done: 0, said: ['two'] } } }).folk['garden.goat'];
    expect(m).toMatchObject({ done: 1, had: ['one'] });
    expect(m.said?.sort()).toEqual(['one', 'two']);
  });
  it('has nothing to ask on a day when nobody knows who he is', () => {
    const [home] = at('one', 'two'), g = goat(home);
    expect(home.hush).toBe('Forgotten.');
    expect(wantOf(freshWalk(day(0)), home, g)).toBeUndefined();
    const w = new Walk(120, 160, { season: 'winter', hour: 12, rain: false, place: home, her: '' }, freshWalk(day(0)));
    w.update(0.05);
    expect(w.draw().d.every((c) => c !== 0)).toBe(true);
  });
  it('leaves the garden as it was when the family file makes no sense', () => { expect(landsOf(garden, '== x | X | sand | 100x100\nnonsense 3').map((l) => l.id)).toEqual(['garden']); });
  it('knows what she has done here, and tells it as it goes on', () => {
    const [l] = parseLands(`== hill | A hill | sand | 320x300
plot A Hill
item pebble | a pebble | pebbles
look 60,60 | the stone | A stone. // {The stone} Hello.
+ Still a stone.
[@hen:1] look 90,60 | the hole | A hole.
folk hen | A hen | spyhen | 160,170 l
want pebble 1 | One.
thanks Ta.
[@hen:1] > So that was one.
[!@end] ~ Before.
[@end] ~ After.
folk cat | A cat | cat | 60,170 l
[@hen:1] end > {A hen} That was it. // all: It was.
`), [hen, cat] = l.folk;
    expect(l.looks[0].say).toEqual([[{ text: 'A stone.' }, { who: 'The stone', text: 'Hello.' }], [{ text: 'Still a stone.' }]]);
    let s: WalkSave = give({ ...freshWalk(day(0)), folk: { 'hill.hen': { met: true, done: 0 }, 'hill.cat': { met: true, done: 0 } } }, 'pebble', 1);
    expect([yet(s, l, l.looks[1].when), yet(s, l, '!@hen:1'), newsOf(s, l, hen), newsOf(s, l, cat), idles(s, l, hen)]).toEqual([false, true, undefined, undefined, ['Before.']]);
    s = favour(s, l, hen)!;
    expect(yet(s, l, l.looks[1].when)).toBe(true);
    expect(newsOf(s, l, hen)?.say).toEqual([{ text: 'So that was one.' }]);
    expect(newsOf(s, l, cat)).toMatchObject({ end: true, say: [{ who: 'A hen', text: 'That was it.' }, { who: 'all', text: 'It was.' }] });
    s = over(s, l);
    expect(over(s, l)).toBe(s);
    expect(idles(s, l, hen)).toEqual(['After.']);
  });
  it('has an end to the story of the garden, whatever she does first', () => {
    const [home] = parseLands(garden);
    expect(home.plot).toBeTruthy();
    expect(playThrough([home], day).save.been).toContain('end:garden');
  });
  it('lets somebody shy run away before she gets there', () => {
    const hill = at()[1], w = new Walk(160, 200, { season: 'summer', hour: 12, rain: false, place: hill, her: '' }, freshWalk(day(0)));
    let ran = 0; w.onShy = () => { ran++; };
    w.place_(130, 180);
    for (let i = 0; i < 60; i++) w.update(1 / 30);
    expect(ran).toBe(1);
    expect(w.folk.find((f) => f.id === 'hen')!.at).toEqual([260, 60]);
    expect(w.near).toBeNull();
  });
});

describe('on her feet', () => {
  const lands = parseLands(`${garden}\n${FAR}`), hill = lands[1], make = () => new Walk(160, 200, { season: 'winter', hour: 12, rain: false, place: hill, her: '' }, freshWalk(day(0)));
  const run = (w: Walk, secs: number) => { for (let i = 0; i < secs * 30; i++) w.update(1 / 30); };
  it('walks with the thumb and stops at the water', () => {
    const w = make(), x = w.me.x;
    w.stick = [1, 0]; run(w, 1);
    expect(w.me.x).toBeGreaterThan(x + 50);
    w.stick = [0.7, -0.7]; run(w, 6);
    expect(hill.wet(w.me.x, w.me.y)).toBe(false);
    w.stick = [0, 0]; run(w, 0.2);
    expect(w.me.act).toBe('stand');
  });
  it('goes to what she taps, and he comes along', () => {
    const w = make(); let got = '';
    w.onReach = (n) => { got = n.k === 'folk' ? n.f.id : n.k; };
    w.go(160 - 80 + 0 + 80, 0); // somewhere up there first
    run(w, 1);
    const f = w.folk.find((q) => q.id === 'hen')!;
    w.cam = [...f.at] as [number, number];
    w.go(80, 100 - 10); run(w, 8);
    expect(got).toBe('hen');
    const his = (w as unknown as { fox: { x: number; y: number } }).fox;
    expect(Math.hypot(his.x - w.me.x, his.y - w.me.y)).toBeLessThan(60);
  });
  it('fishes: too early, in time, too late', () => {
    const g = lands[0], w = new Walk(160, 200, { season: 'summer', hour: 12, rain: false, place: g, her: '' }, freshWalk(day(0)));
    w.place_(...g.fish[0].at); w.cast(0); run(w, 0.5);
    expect(w.pull()).toBe('early');
    w.cast(0); for (let i = 0; i < 400 && !w.biting; i++) w.update(1 / 30);
    expect(w.biting).toBe(true);
    expect(w.pull()).toBe('got');
    w.cast(0); for (let i = 0; i < 400 && !w.biting; i++) w.update(1 / 30);
    run(w, 1.6);
    expect(w.pull()).toBe('late');
  });
  it('paints a picture everywhere, at any hour, in the rain, and with less motion', () => {
    for (const l of lands) for (const o of [{ season: 'winter', hour: 12, rain: false }, { season: 'autumn', hour: 23, rain: true }, { season: 'summer', hour: 19, rain: false, reduced: true }] as const) {
      const w = new Walk(120, 160, { ...o, place: l, her: '' }, freshWalk(day(0)));
      w.update(0.05);
      expect(w.draw().d.every((c) => c !== 0)).toBe(true);
    }
  });
});
