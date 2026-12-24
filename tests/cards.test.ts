import { beforeEach, describe, expect, it } from 'vitest';
import { think } from '@/games/cards/bot';
import { CARD, CARDS, FAVOURS } from '@/games/cards/cards';
import { apply, deal, legal, replay, type Move, type Side } from '@/games/cards/engine';
import { SKILLS } from '@/games/cards/skills';
import { dropPair, movePair, openFavours, readCup, readPair, readResults, roleOf, setSeenMoves, startPair, waiting } from '@/lib/cards';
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
