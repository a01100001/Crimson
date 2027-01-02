// Her own bed: every seed she gets can be planted, the way there is shown, and a
// save from before any of this carries over exactly as it was.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLands } from '@/fokus/walk/place';
import { freshWalk, have, job, merge, seeds, turn, work, type WalkSave } from '@/fokus/walk/save';
import { Walk } from '@/fokus/walk/walk';
import { C } from '@/fokus/yard/px';
import { en } from '@/i18n/en';
import { ar } from '@/i18n/ar';

const garden = readFileSync('content/fokus/walk/garden.txt', 'utf8');
const [home] = parseLands(garden);
const day = (n: number) => new Date(Date.UTC(2031, 0, 1 + n)).toISOString().slice(0, 10);
const run = (w: Walk, secs: number) => { for (let i = 0; i < secs * 30; i++) w.update(1 / 30); };

/** A save written by the app as it was before this change: no letters, no long stories, no favours counted. Made-up days. */
const OLD = JSON.stringify({
  day: day(0), place: 'garden',
  bag: { 'seed:carrot': 2, 'seed:date': 1, 'seed:strawberry': 2, 'seed:chilli': 1, flower: 3, stick: 1 },
  folk: { 'garden.fox': { met: true, done: 0 }, 'garden.snail': { met: true, done: 1, day: day(0) } },
  stamps: { garden: 1 }, open: ['garden'], been: ['garden'], since: { garden: day(0) },
  got: ['garden|62,300'], plots: [{ k: 'carrot', s: 1, wet: true }, null, null, null, null, null], notes: ['garden|0'],
});

describe('an old save', () => {
  it('carries over unchanged: the bag, the seeds, the bed, the stamps, who she has met', () => {
    const old = JSON.parse(OLD) as WalkSave, s = turn(old, day(1));
    expect(s.bag).toEqual(old.bag);
    expect(s.stamps).toEqual({ garden: 1 });
    expect(s.folk).toEqual(old.folk);
    expect(s.notes).toEqual(['garden|0']);
    expect(s.plots[0]).toEqual({ k: 'carrot', s: 2, wet: false }); // it was watered, so it grew in the night
    expect(s.plots.slice(1)).toEqual([null, null, null, null, null]);
    // the same day twice changes nothing at all
    expect(turn(old, day(0))).toBe(old);
    // joined with an older copy of itself (the way it is stored) nothing is lost
    const m = merge(s, old);
    expect(m.bag).toEqual(old.bag);
    expect(m.plots).toEqual(s.plots);
    expect(m.stamps).toEqual(old.stamps);
    expect(JSON.parse(JSON.stringify(m))).toEqual(m);
  });

  it('every seed she can get goes in the bed, from the old save on', () => {
    let s = turn(JSON.parse(OLD) as WalkSave, day(1));
    expect(seeds(s).sort()).toEqual(['carrot', 'chilli', 'date', 'strawberry']);
    for (const [i, k] of [[1, 'date'], [2, 'strawberry'], [3, 'chilli'], [4, 'carrot']] as const) {
      expect(job(s, i)).toBe('plant');
      s = work(s, i, k);
      expect(s.plots[i]).toEqual({ k, s: 0, wet: false });
    }
    expect(have(s, 'seed:date')).toBe(0);
    expect(have(s, 'seed:strawberry')).toBe(1);
    expect(have(s, 'flower')).toBe(3); // nothing else in the bag is touched
  });
});

describe('the way to her bed', () => {
  const fresh = (s: WalkSave) => new Walk(160, 200, { season: 'summer', hour: 12, rain: false, place: home, her: '' }, s);

  it('points at the bed only when there is something to do there', () => {
    expect(fresh(freshWalk(day(0))).bed).toBeUndefined(); // no seeds, nothing growing
    const s = turn(JSON.parse(OLD) as WalkSave, day(1)), w = fresh(s);
    expect(w.bed).toMatchObject({ i: 1, job: 'plant', at: home.patch[1] }); // planting comes first
    const full = { ...s, bag: {} };
    expect(fresh(full).bed).toMatchObject({ i: 0, job: 'water' });
    expect(fresh({ ...full, plots: full.plots.map((p) => (p ? { ...p, wet: true } : p)) }).bed).toBeUndefined(); // all watered: nothing to nag about
  });

  it('draws a green arrow to it from the door, and none when there is nothing to do', () => {
    const green = C('#9be37a'), shows = (s: WalkSave) => { const w = fresh(s); w.update(0.05); return w.draw().d.some((c) => c === green); };
    const s = turn(JSON.parse(OLD) as WalkSave, day(1));
    expect(shows(s)).toBe(true);
    expect(shows({ ...s, bag: {}, plots: s.plots.map((p) => (p ? { ...p, wet: true } : p)) })).toBe(false);
  });

  it('"Take me to my bed" walks her there from the door and plants when she arrives', () => {
    const w = fresh(turn(JSON.parse(OLD) as WalkSave, day(1)));
    let got: unknown = null;
    w.onReach = (n) => { got = n; };
    expect(Math.hypot(w.me.x - home.patch[1][0], w.me.y - home.patch[1][1])).toBeGreaterThan(150); // it really is a long way
    expect(w.toBed()).toBe(true);
    run(w, 30);
    expect(got).toEqual({ k: 'plot', i: 1, job: 'plant' });
    expect(Math.hypot(w.me.x - home.patch[1][0], w.me.y - home.patch[1][1])).toBeLessThan(24);
  });

  it('there is no bed away from his garden', () => {
    const away = parseLands(`${garden}\n== hill | A hill | sand | 320x300\nstart 60,220\nbus 60,200\n`)[1];
    const w = new Walk(160, 200, { season: 'summer', hour: 12, rain: false, place: away, her: '' }, turn(JSON.parse(OLD) as WalkSave, day(1)));
    expect(w.bed).toBeUndefined();
    expect(w.toBed()).toBe(false);
  });

  it('says where a seed goes, in both languages', () => {
    for (const w of [en.fokus.walk, ar.fokus.walk]) for (const k of ['seedBed', 'seedAway', 'toBed', 'bedHome'] as const) expect(w[k]).toBeTruthy();
    expect(garden).toMatch(/patch -76,390 3x2/); // the bed is where Foküs says it is: west, by the hay
  });
});
