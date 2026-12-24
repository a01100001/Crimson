import { describe, expect, it } from 'vitest';
import { BAT, EMPTY, Game, KEG, LANCE_H, LANCE_V, RELIC, SUN, VOID, isSpecial, rng, type Level } from '@/game/engine';
import { LEVELS, NAMES, ROOMS, TIPS, starsFor } from '@/game/levels';
import { choose, round } from '@/game/players';
import { freshProgress, merge, reached } from '@/game/castle';
import { roomArt } from '@/game/rooms';
import { LOST, WON, WORDS } from '@/game/words';
import { chestOpened, openChest, packChest, readPrize, readProgress, saveProgress } from '@/lib/castle';
import { pair } from './fake-server';

/** A board written out by hand. Letters a to f are the six tiles, - | o b s the special ones. */
function board(rows: string[], o: Partial<Level> = {}): Game {
  const map = rows.map((r) => r.replace(/[a-f\-|obs]/g, '.'));
  const g = new Game({ n: 1, map, tiles: [1, 2, 3, 4, 5, 6], goals: { c1: 99 }, moves: 20, ...o }, rng(7));
  [...rows.join('')].forEach((c, i) => {
    const k = 'abcdef'.indexOf(c);
    if (k >= 0) g.kind[i] = k + 1;
    else if ('-|obs'.includes(c)) g.kind[i] = [LANCE_H, LANCE_V, KEG, BAT, SUN]['-|obs'.indexOf(c)];
  });
  g.steps = [];
  return g;
}
const firstClear = (g: Game) => g.steps!.find((s) => s.t === 'clear') as Extract<NonNullable<Game['steps']>[number], { t: 'clear' }>;

describe('the rules', () => {
  it('only swaps that make something count, and a wrong one costs nothing', () => {
    const g = board(['abcd', 'badc', 'acba', 'dbdc']);
    expect(g.play(0, 3)).toBe(false); // not neighbours
    expect(g.play(14, 15)).toBe(false);
    expect(g.left).toBe(20);
    const h = board(['abcd', 'badc', 'adcb', 'cbad']);
    expect(h.play(4, 5)).toBe(true); // a under a, over a
    expect(h.left).toBe(19);
    expect(h.goals.c1).toBeLessThanOrEqual(96);
  });
  it('four in a line, four in a square, a corner and five in a line', () => {
    const four = board(['aabac', 'cdaed', 'dcbdc', 'cdcfd']);
    four.play(2, 7);
    expect(firstClear(four).made[0]).toMatchObject({ at: 2, kind: LANCE_H });
    const square = board(['aabc', 'dacd', 'eabd', 'fcde']);
    square.play(4, 8 + 1); // not neighbours
    const sq = board(['aacb', 'abad', 'cdbc', 'dcde']);
    sq.play(5, 6);
    expect(firstClear(sq).made[0].kind).toBe(BAT);
    const corner = board(['aabc', 'cdad', 'bcac', 'dbdb']);
    corner.play(2, 3); // nothing yet
    const el = board(['bcade', 'cdaed', 'aabcd', 'dcacb', 'cbdec']);
    el.play(12, 17);
    expect(firstClear(el).made[0].kind).toBe(KEG);
    const five = board(['aabaa', 'cdadc', 'dcbcd', 'cdcdc']);
    five.play(2, 7);
    expect(firstClear(five).made[0]).toMatchObject({ at: 2, kind: SUN });
  });
  it('specials go off when tapped, and one sets off another', () => {
    const g = board(['bcde', 'c-d|', 'debc', 'ebcd']);
    g.play(5, 5);
    const gone = firstClear(g).gone.map((x) => x.at);
    for (const i of [4, 5, 6, 7, 3, 11, 15]) expect(gone).toContain(i);
  });
  it('a sun takes every tile of the kind it is swapped with', () => {
    const g = board(['bade', 'csab', 'dabc', 'ebca']);
    g.play(5, 6); // with an a
    expect(firstClear(g).gone.filter((x) => x.kind === 1)).toHaveLength(4);
    expect(g.goals.c1).toBeLessThanOrEqual(95);
  });
  it('crates break beside a match, chains hold a tile, webs go under one', () => {
    const g = board(['abcd', 'badc', 'adcb', 'cbad']);
    g.web[4] = 1; g.lock[8] = 1;
    g.goals = { web: 1 };
    expect(g.legal(8, 9)).toBe(false);
    g.play(4, 5);
    const s = firstClear(g);
    expect(s.webs).toContain(4);
    expect(s.locks).toContain(8);
    expect(g.won).toBe(true);
    const c = new Game({ n: 1, map: ['...', '...', 'c..'], tiles: [1, 2, 3], goals: { crate: 1 }, moves: 5 }, rng(3));
    [1, 2, 3, 2, 1, 1].forEach((k, i) => { c.kind[i] = k; });
    c.play(0, 3);
    expect(c.won).toBe(true);
  });
  it('his things are collected on the floor and nowhere else', () => {
    const g = new Game({ n: 1, map: ['r..', '...', '...', '...'], tiles: [1, 2, 3, 4], goals: { relic: 1 }, moves: 9 }, rng(5));
    [RELIC, 2, 3, 1, 4, 2, 1, 3, 4, 2, 1, 3].forEach((k, i) => { g.kind[i] = k; });
    g.play(9, 10);
    expect(g.won).toBe(true);
  });
  it('ink spreads when it is left alone, and what grew has to go too', () => {
    const g = new Game({ n: 1, map: ['.....', '.....', '.....', '....i'], tiles: [1, 2, 3, 4], goals: { ink: 1 }, moves: 9 }, rng(5));
    const m = g.moves().find((x) => { const p = g.peek(x); return p.goals.ink === 1; })!;
    let grew = false;
    for (let i = 0; i < 6 && !grew && !g.won; i++) { g.steps = []; const k = i ? g.moves()[0] : m; g.play(k.a, k.b); grew = g.steps.some((s) => s.t === 'ink'); }
    expect(grew || g.won).toBe(true);
    if (grew) expect(g.goals.ink).toBe([...g.kind].filter((k) => k === 13).length);
  });
  it('never leaves a hole that could be filled, a finished match, or a board without a move', () => {
    for (const l of LEVELS) {
      const rand = rng(l.n * 31);
      const g = new Game(l, rand);
      for (let i = 0; i < 12 && !g.won; i++) {
        const m = choose(g, 'careless', rand)!;
        expect(g.play(m.a, m.b)).toBe(true);
        const ids = [...g.id].filter((_, j) => g.kind[j] !== VOID && g.kind[j] !== EMPTY);
        expect(new Set(ids).size).toBe(ids.length);
        expect(g.matches()).toHaveLength(0);
        if (!g.won) expect(g.moves().length).toBeGreaterThan(0);
        for (let x = 0; x < g.w; x++) { let open = true; for (let y = 0; y < g.h && open; y++) { const k = g.kind[y * g.w + x]; if (k === VOID) continue; if (k > 12 || g.lock[y * g.w + x]) open = false; else expect(k).not.toBe(EMPTY); } }
      }
    }
  });
  it('the same seed plays the same round', () => {
    const run = () => { const r = rng(99), g = new Game(LEVELS[41], r); for (let i = 0; i < 8; i++) { const m = choose(g, 'careful', r)!; g.play(m.a, m.b); } return [...g.kind].join(); };
    expect(run()).toBe(run());
  });
  it('leftover moves turn into swords, never into a loss', () => {
    const g = new Game(LEVELS[0], rng(4));
    g.goals = {};
    g.steps = [];
    g.bonus(5);
    expect(g.steps.some((s) => s.t === 'bonus')).toBe(true);
    expect([...g.kind].filter(isSpecial).length).toBeLessThanOrEqual(3);
  });
});

describe('a hundred levels', () => {
  it('are all there, short, named and explained', () => {
    expect(LEVELS).toHaveLength(100);
    expect(new Set(NAMES).size).toBe(100);
    for (const l of LEVELS) {
      expect(new Set(l.map.map((r) => r.length)).size).toBe(1);
      expect(Object.keys(l.goals).length).toBeGreaterThan(0);
      for (const k of Object.keys(l.goals)) if (/^c\d$/.test(k)) expect(l.tiles).toContain(Number(k[1]));
      if (l.moves) { expect(l.moves).toBeGreaterThanOrEqual(6); expect(l.moves).toBeLessThanOrEqual(24); }
      else { expect(l.seconds).toBeGreaterThanOrEqual(30); expect(l.seconds).toBeLessThanOrEqual(45); }
    }
    for (const t of Object.values(TIPS)) { expect(WORDS.en.tips[t!]).toBeTruthy(); expect(WORDS.ar.tips[t!]).toBeTruthy(); }
    for (const r of ROOMS) { expect(roomArt(r)).toContain('<svg'); expect(WORDS.ar.rooms[r]).toBeTruthy(); }
  });
  it('can every one of them be won', () => {
    for (const l of LEVELS) {
      let won = false;
      for (let seed = 1; seed <= 25 && !won; seed++) won = round(l, 'careful', l.n * 1000 + seed).won;
      expect(won, `level ${l.n}`).toBe(true);
    }
  });
  it('stars are for what was left over', () => {
    const l = LEVELS[9];
    expect(starsFor(l, 0)).toBe(1);
    expect(starsFor(l, Math.ceil(l.moves! * 0.2))).toBe(2);
    expect(starsFor(l, l.moves!)).toBe(3);
  });
  it('says the same things in both languages, and never uses a dash', () => {
    const shape = (o: unknown): unknown => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o);
    expect(shape(WORDS.ar)).toEqual(shape(WORDS.en));
    expect(JSON.stringify([WORDS, WON, LOST, NAMES])).not.toMatch(/[—–]/);
  });
});

describe('what is kept', () => {
  it('never loses a star, whichever phone was last', () => {
    expect(merge({ stars: { 1: 3, 2: 1 } }, { stars: { 1: 1, 2: 2, 3: 1 }, chest: 'x' })).toEqual({ stars: { 1: 3, 2: 2, 3: 1 }, chest: 'x' });
    expect(reached(freshProgress())).toBe(1);
    expect(reached({ stars: { 1: 1, 2: 1, 4: 3 } })).toBe(3);
  });
  it('each has a castle of their own, offline too, and it comes through later', async () => {
    const { her, him, server } = await pair();
    server.down = true;
    await saveProgress(her, 'tracker', { stars: { 1: 2 } });
    await saveProgress(her, 'tracker', { stars: { 1: 1, 2: 3 } });
    await saveProgress(him, 'partner', { stars: { 1: 1 } });
    expect(readProgress(her, 'tracker').stars).toEqual({ 1: 2, 2: 3 });
    server.down = false;
    await her.sync(); await him.sync(); await her.sync(); await him.sync();
    expect(readProgress(him, 'tracker').stars).toEqual({ 1: 2, 2: 3 });
    expect(readProgress(her, 'partner').stars).toEqual({ 1: 1 });
    expect(her.list('fokusGift').filter((x) => x.data.castle)).toHaveLength(2);
  });
  it('the chest becomes a debt once, and changing it later changes nothing she already has', async () => {
    const { her, him } = await pair();
    await openChest(her);
    expect(her.list('reward')).toHaveLength(0); // nothing inside yet
    await packChest(him, '  A weekend away  ');
    await him.sync(); await her.sync();
    expect(readPrize(her)).toBe('A weekend away');
    await openChest(her); await openChest(her);
    expect(her.list('reward')).toHaveLength(1);
    expect(her.list('reward')[0].data).toMatchObject({ text: 'A weekend away', round: 0 });
    expect(her.list('reward')[0].data.keptAt).toBeTruthy();
    await packChest(him, 'A biscuit');
    await him.sync(); await her.sync(); await openChest(her);
    expect(chestOpened(her)).toBe('A weekend away');
  });
});
