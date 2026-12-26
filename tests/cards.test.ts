import { beforeEach, describe, expect, it } from 'vitest';
import { think } from '@/games/cards/bot';
import { CARD, CARDS, dealtIn, EDITION, FAVOURS } from '@/games/cards/cards';
import { apply, deal, legal, needs, plays, power, replay, stuck, sum, type Move, type Side, type Table } from '@/games/cards/engine';
import { SKILLS } from '@/games/cards/skills';
import { dropPair, movePair, openBox, openFavours, readCup, readPair, readResults, roleOf, setSeenMoves, startPair, waiting } from '@/lib/cards';
import { CATEGORIES } from '@/data/rewards';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { pair } from './fake-server';

const rand = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
beforeEach(() => { (globalThis as { localStorage?: unknown }).localStorage ??= (() => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear() }; })(); localStorage.clear(); });

describe('the cards', () => {
  it('has fifty and more to deal, one of everybody, each with words and a face', () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
    expect(CARDS.filter((c) => !c.favour).length).toBeGreaterThanOrEqual(50);
    for (const c of CARDS) { expect(c.name && c.quote && c.story, c.id).toBeTruthy(); if (c.skill) expect(SKILLS[c.skill], c.skill).toBeTruthy(); }
  });
  it('has a favour for every kind of reward, and never one for the pill', () => {
    expect(FAVOURS.map((f) => f.favour).sort()).toEqual(CATEGORIES.map((c) => c.id).sort());
  });
});

describe('the rules', () => {
  it('ends every match, with legal moves only, and tells it the same way twice', () => {
    for (let i = 0; i < 60; i++) {
      const r = rand(i + 1), seed = Math.floor(r() * 2 ** 31), first = (i % 2) as Side, moves: Move[] = []; let t = deal(seed, first);
      while (t.over === undefined) { const m = think(t, { care: i % 3 ? 0.8 : 0, rand: r }); expect(legal(t, m)).toBe(true); moves.push(m); t = apply(t, m).table; expect(moves.length).toBeLessThan(400); }
      expect(t.rounds.length).toBeLessThanOrEqual(3);
      expect(replay(seed, first, moves)).toEqual(t);
    }
  });
  it('says no to somebody else’s card and to a turn that isn’t yours', () => {
    const t = deal(7, 0), theirs = t.hands[1].find((c) => !t.hands[0].includes(c))!;
    expect(legal(t, { t: 'play', card: theirs, row: CARD[theirs].row === 'any' ? 'mud' : CARD[theirs].row as 'mud' })).toBe(false);
    expect(legal(t, { t: 'leave' }, 1)).toBe(false);
  });
});

/** plays the match that's on the table to its end, each on their own phone */
async function finish(her: Vault, him: Vault, day: string, r = rand(5)) {
  let rang = 0;
  for (let i = 0; i < 400; i++) {
    await her.sync(); await him.sync();
    const role: Role = roleOf(readPair(her)!.table.turn), v = role === 'tracker' ? her : him, p = readPair(v)!; if (p.table.over !== undefined) return { p, rang };
    if (await movePair(v, role, p.moves.length, think(p.table, { care: 0.8, rand: r }), day)) rang++;
  }
  throw new Error('the match never ended');
}

describe('one table, two phones', () => {
  it('carries a match from phone to phone, and rings only when the turn passes', async () => {
    const { her, him } = await pair();
    expect(waiting(her, 'tracker')).toBeUndefined();
    await startPair(her, 'tracker', '2030-03-01', undefined, 42); await her.sync(); await him.sync();
    expect(waiting(her, 'tracker')).toBe('mine'); expect(waiting(him, 'partner')).toBe('theirs');
    expect(await movePair(him, 'partner', 0, { t: 'leave' }, '2030-03-01')).toBe(false);
    expect(readPair(him)!.moves).toHaveLength(0);
    const { p, rang } = await finish(her, him, '2030-03-01');
    expect(readPair(her)!.table).toEqual(readPair(him)!.table);
    expect(rang).toBeGreaterThan(1); expect(rang).toBeLessThan(p.moves.length);
    expect(readResults(him)).toHaveLength(1);
    expect(waiting(him, 'partner')).toBe('moved');
    setSeenMoves(p.id, p.moves.length); expect(waiting(him, 'partner')).toBeUndefined();
  });
  it('keeps the turn while there’s no connection', async () => {
    const { her, him, server } = await pair();
    await startPair(her, 'tracker', '2030-03-01', undefined, 9);
    server.down = true; await movePair(her, 'tracker', 0, { t: 'ready', swap: [] }, '2030-03-01'); await her.sync().catch(() => undefined);
    expect(readPair(her)!.moves).toHaveLength(1);
    server.down = false; await her.sync(); await him.sync(); expect(readPair(him)!.moves).toHaveLength(1);
  });
  it('waits for a move that got lost on the way instead of guessing', async () => {
    const { her } = await pair();
    await startPair(her, 'tracker', '2030-03-01', undefined, 9);
    const id = readPair(her)!.id;
    await her.put('fokusGift', { text: '', at: '', cards: { k: 'move', match: id, n: 3, by: 'partner', m: { t: 'leave' }, next: 'tracker' } }, { naturalKey: `cards:${id}:3` });
    expect(readPair(her)!.moves).toHaveLength(0);
  });
  it('won’t lay a second table over a match, unless they clear it; then the other one goes first', async () => {
    const { her, him } = await pair();
    await startPair(her, 'tracker', '2030-03-01', undefined, 1); await startPair(her, 'tracker', '2030-03-01', undefined, 2);
    expect(readPair(her)!.seed).toBe(1);
    await dropPair(her, '2030-03-01'); expect(readPair(her)).toBeUndefined();
    await startPair(her, 'tracker', '2030-03-01', undefined, 3); await her.sync(); await him.sync();
    expect(readPair(him)).toMatchObject({ no: 2, seed: 3, first: 1 });
    expect(readCup(him, '2030-03-01').score).toEqual({ tracker: 0, partner: 0 });
  });
  it('throws away the old moves and keeps who won', async () => {
    const { her, him } = await pair();
    await startPair(her, 'tracker', '2030-03-01', undefined, 4); await finish(her, him, '2030-03-01');
    await startPair(him, 'partner', '2030-03-02', undefined, 5);
    expect(him.list('fokusGift').filter((x) => x.data.cards?.k === 'move')).toHaveLength(0);
    expect(readResults(him)).toHaveLength(1);
  });
});

describe('what real life opens', () => {
  it('opens a favour for both when the reward has been paid, and not before', async () => {
    const { her, him } = await pair(), r = { round: 1, earnedAt: 'x', rerolls: 0, category: 'pamper' as const, rewardId: 'x' };
    const id = await her.put('reward', { ...r, keptAt: 'x', claimedAt: 'x' }); await her.sync(); expect(openFavours(her)).toEqual([]);
    await her.put('reward', { ...r, keptAt: 'x', claimedAt: 'x', paidAt: 'x' }, { id }); await her.sync(); await him.sync();
    expect(openFavours(her)).toEqual(['hands']); expect(openFavours(him)).toEqual(['hands']);
  });
});

describe('the cup', () => {
  const US = '05-20'; // not theirs
  it('counts the days, plays one final, and engraves the winner', async () => {
    const { her, him } = await pair();
    expect(readCup(her, '2030-05-10', US).days).toBe(10); expect(readCup(her, '2030-05-21', US).days).toBe(364); expect(readCup(her, '2030-05-10').days).toBeUndefined();
    await startPair(her, 'tracker', '2030-05-10', US, 11); expect(readPair(her)!.final).toBeUndefined();
    const a = (await finish(her, him, '2030-05-10')).p.table.over;
    if (a !== 'draw') expect(readCup(her, '2030-05-19', US).score[roleOf(a as Side)]).toBe(1);
    await startPair(him, 'partner', '2030-05-20', US, 12); expect(readPair(him)!.final).toBe(2030);
    const b = (await finish(her, him, '2030-05-20')).p.table.over, cup = readCup(her, '2030-05-20', US);
    expect(cup).toMatchObject({ days: 0, played: true, score: { tracker: 0, partner: 0 }, names: [{ year: 2030, won: b === 'draw' ? 'draw' : roleOf(b as Side) }] });
    await startPair(her, 'tracker', '2030-05-20', US, 13); expect(readPair(her)!.final).toBeUndefined();
  }, 30_000);
});

/** a table with only these cards on it and in these hands; it's always side 0's turn */
function lay(mine: string[], theirs: string[], on: [string, Side][] = []): Table {
  const t = deal(1, 0); t.ready = [true, true]; t.hands = [[...mine], [...theirs]]; t.deck = t.deck.filter((c) => ![...mine, ...theirs, ...on.map((x) => x[0])].includes(c));
  for (const [c, side] of on) { const uid = t.uid++; t.field.push({ uid, card: c, side, owner: side, row: CARD[c].row === 'any' ? 'mud' : CARD[c].row as 'mud', base: CARD[c].power, mod: 0, round: 1 }); t.last[side] = uid; } return t;
}
const on = (t: Table, c: string) => t.field.find((u) => u.card === c)!;
const put = (t: Table, card: string, more: Partial<Extract<Move, { t: 'play' }>> = {}) => { const m: Move = { t: 'play', card, row: CARD[card].row === 'any' ? 'mud' : CARD[card].row as 'mud', ...more }; expect(legal(t, m)).toBe(true); return apply(t, m).table; };

const OLD: [number, Side, number, string][] = [[11,0,1,'27 46-63 5-5'],[12,1,2,'24 38-52 3-3'],[13,0,2,'29 30-70 6-11']];
describe('the ones who came later', () => {
  it('leaves the box of an older match alone', () => {
    expect(dealtIn(1)).toHaveLength(50); expect(dealtIn(2)).toHaveLength(51); expect(dealtIn(EDITION)).toHaveLength(56); expect(EDITION).toBe(Math.max(...CARDS.map((c) => c.since ?? 1)));
    // these matches were played by the version before this one, and they have to end the same way for ever
    for (const [seed, first, ed, want] of OLD) { const r = rand(seed); let t = deal(seed, first, ed), n = 0; while (t.over === undefined) { t = apply(t, plays(t).length && t.ready[t.turn] ? plays(t)[Math.floor(r() * plays(t).length)] : t.ready[t.turn] ? { t: 'leave' } : { t: 'ready', swap: [] }).table; n++; } expect(`${n} ${t.rounds.map((x) => x.sums.join('-')).join(' ')}`).toBe(want); }
  });
  it('has a sock who’s gone before anybody strong has landed, and finds somewhere dry', () => {
    let t = put(lay(['bear', 'pfft', 'moon'], ['goat', 'dog'], [['sock', 1]]), 'pfft'); expect(on(t, 'sock')).toMatchObject({ row: 'mud', mod: 0 });
    t = put(t, 'bear'); expect(on(t, 'sock')).toMatchObject({ row: 'tower', mod: 2 }); t.weather = ['gas'];
    expect(on(put(t, 'moon'), 'sock')).toMatchObject({ row: 'mud', mod: 4 });
  });
  it('has an uncle and a father-in-law who fight over the bill, whichever side they’re on', () => {
    for (const side of [0, 1] as Side[]) { const t = put(lay(['uncle', 'bear'], ['dog'], [['father', side]]), 'uncle'); expect(power(t, on(t, 'uncle'))).toBe(11); expect(power(t, on(t, 'father'))).toBe(6 + 3 + 4); }
    const r = apply(lay(['father', 'bear'], ['dog'], [['uncle', 1]]), { t: 'play', card: 'father', row: 'court' }); expect(r.events.some((e) => e.e === 'skill' && e.skill === 'bickers')).toBe(true);
    const alone = put(lay(['uncle', 'bear'], ['dog']), 'uncle'); expect(power(alone, on(alone, 'uncle'))).toBe(7);
  });
  it('has a shield that nothing of theirs gets past, for as long as she’s there', () => {
    let t = lay(['starknight', 'bear'], ['bird', 'dragon', 'cloud', 'sun'], [['knight', 0]]); t = put(t, 'starknight', { unit: on(t, 'knight').uid }); t = apply(t, { t: 'end' }).table;
    expect(on(put(t, 'bird'), 'knight')).toMatchObject({ mod: 0 }); expect(on(put(t, 'bird'), 'starknight').mute).toBe(true); expect(on(put(t, 'dragon'), 'knight')).toBeTruthy();
    const wet = put(t, 'cloud'); expect(power(wet, on(wet, 'knight'))).toBe(6); expect(power(wet, on(wet, 'starknight'))).toBe(CARD.starknight.power - 2);
    const self = put(lay(['starknight', 'bear'], ['sun']), 'starknight'); expect(on(self, 'starknight').ward).toBe(on(self, 'starknight').uid);
  });
  it('shuts a row for one turn, and never leaves anybody with nothing to do', () => {
    let t = put(lay(['lovers', 'bear', 'dog'], ['pfft', 'knight', 'goat']), 'lovers', { on: 'mud' }); t = apply(t, { t: 'end' }).table;
    expect(plays(t).map((m) => m.card + m.row).sort()).toEqual(['goatcourt', 'goattower']); expect(legal(t, { t: 'end' })).toBe(false);
    t.hands[1] = ['pfft', 'knight']; expect(stuck(t, 1)).toBe(true); expect(plays(t)).toHaveLength(0); expect(think(t)).toEqual({ t: 'end' }); t = apply(t, { t: 'end' }).table; expect(t.turn).toBe(0); expect(t.shut[1]).toBeUndefined(); t = apply(put(t, 'bear'), { t: 'end' }).table; expect(plays(t).length).toBeGreaterThan(0);
    // somebody who has already gone home can't keep a row shut from there
    let g = put(lay(['lovers', 'bear', 'dog'], ['pfft', 'knight']), 'lovers', { on: 'mud' }); g = apply(g, { t: 'leave' }).table; expect(plays(g).length).toBeGreaterThan(0);
  });
  it('has a star that sleeps through the day, and in the night does the last thing again', () => {
    const t = lay(['purplestar', 'bear'], ['dog'], [['bird', 0], ['treaty', 1], ['moon', 1]]), day = put(t, 'purplestar'); expect(on(day, 'purplestar')).toMatchObject({ shape: 'starbud', base: 6 }); expect(sum(day, 1)).toBe(16);
    const night = put(t, 'purplestar', { night: true }); expect(on(night, 'moon')).toMatchObject({ mute: true, mod: -2 }); expect(on(night, 'purplestar').shape).toBeUndefined();
    // it asks what the last one asked, and it can't be told to do nothing to nobody
    const v = lay(['purplestar', 'bear'], ['dog'], [['volcano', 0], ['bear', 1], ['moon', 1]]); expect(needs(v, 0, 'purplestar')).toBeUndefined(); expect(needs(v, 0, 'purplestar', true)).toEqual({ kind: 'row', rows: ['mud', 'tower'] }); expect(on(put(v, 'purplestar', { night: true, on: 'tower' }), 'moon').mod).toBe(-2);
    const plain = put(lay(['purplestar', 'goat'], ['dog'], [['bear', 0]]), 'purplestar', { night: true }); expect(on(plain, 'bear').mod).toBe(3); expect(on(put(lay(['purplestar', 'goat'], ['dog']), 'purplestar', { night: true }), 'purplestar').mod).toBe(3);
  });
  it('ends every match with every box, by day and by night, and tells it the same way twice', () => {
    for (let i = 0; i < 80; i++) {
      const r = rand(i + 900), seed = Math.floor(r() * 2 ** 31), first = (i % 2) as Side, ed = 3 + (i % 3), moves: Move[] = []; let t = deal(seed, first, ed);
      while (t.over === undefined) { const m = think(t, { care: i % 4 ? 0.8 : 0, rand: r, night: r() > 0.5 }); expect(legal(t, m)).toBe(true); moves.push(m); t = apply(t, m).table; expect(moves.length).toBeLessThan(400); }
      expect(replay(seed, first, JSON.parse(JSON.stringify(moves)), ed)).toEqual(t);
    }
  });
  it('comes out of the box a bit at a time, and never before its story', async () => {
    const { her, him } = await pair(), say = async (told: Record<string, unknown>) => { await her.put('fokusState', { seen: [], after: [], arrived: '2026-03-08T18:00:00Z', told } as never, { naturalKey: 'state' }); await her.sync(); await him.sync(); };
    expect(openBox(her, '2026-08-01')).toBe(2); await say({}); expect(openBox(her, '2026-03-21')).toBe(2); expect(openBox(her, '2026-03-22')).toBe(3); expect(openBox(him, '2026-03-22')).toBe(3);
    await say({ 'left-sock-8': { c: 0, at: '' } }); expect(openBox(her, '2026-08-01')).toBe(3); await say({ 'left-sock-5': { c: 0, at: '' } }); expect(openBox(her, '2026-04-01')).toBe(4); await say({ 'left-sock-5': { c: 0, at: '' }, 'left-sock-12': { c: 0, at: '' } }); expect(openBox(him, '2026-05-05')).toBe(5);
    await startPair(him, 'partner', '2026-03-15'); expect(readPair(him)!.ed).toBe(2);
  });
});
