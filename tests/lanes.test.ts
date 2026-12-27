import { beforeEach, describe, expect, it } from 'vitest';
import { think } from '@/games/cards/bot';
import { CARD, CARDS, dealtIn, FOOT } from '@/games/cards/cards';
import { apply, attacks, deal, legal, power, replay, type Move, type Side, type Table, type War } from '@/games/cards/engine';
import { dealDecks, DECK, dice, pack } from '@/games/cards/decks';
import { KIT, kitOf, kitWords, plain, READY_LANES, weighLanes } from '@/games/cards/lanes';
import { CAST } from '@/games/cards/stage/cast';
import { entries } from '@/lib/cardsTurn';
import { readDeck, readMet, readPair, startPair } from '@/lib/cards';
import { pair } from './fake-server';

beforeEach(() => { (globalThis as { localStorage?: unknown }).localStorage ??= (() => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; })(); });

/** two hands as given, and some others behind them */
const lay = (a: string[], b: string[], first: Side = 0): Table => {
  const fill = (h: string[]) => [...h, ...['bear', 'lord', 'uncle', 'moon', 'granny', 'lovers', 'duke', 'squire', 'heron', 'echo', 'egg', 'owls'].filter((c) => !h.includes(c))].slice(0, DECK);
  return deal(1, first, 6, { piles: [fill(a), fill(b)], rules: 2 });
};
const go = (t: Table, ...ms: Move[]) => ms.reduce((x, m) => { const r = apply(x, m); expect(r.table, JSON.stringify(m)).not.toBe(x); return r.table; }, t);
const uid = (t: Table, card: string, side?: Side) => t.field.find((u) => u.card === card && (side === undefined || u.side === side))!.uid;

describe('the lanes: the cards', () => {
  it('gives every card a number, at most one of six marks, and words for it in both languages', () => {
    for (const id of Object.keys(KIT)) expect(CARD[id], id).toBeTruthy();
    for (const c of CARDS) { const k = kitOf(c.id); expect(k.p, c.id).toBeGreaterThan(0); for (const l of ['en', 'ar'] as const) { const w = kitWords(c.id, l); expect(w.text, c.id).toBeTruthy(); expect(w.text).not.toContain('{n}'); } }
    const kinds = new Set(Object.values(KIT).map((k) => k.k).filter(Boolean)); expect(kinds.size).toBeLessThanOrEqual(6);
  });
  it('has footsoldiers with faces of their own, who never come in the old shared deck', () => {
    expect(FOOT.length).toBeGreaterThanOrEqual(6);
    for (const f of FOOT) { expect(CAST[f], f).toBeTruthy(); expect(plain(f)).toBe(true); expect(CARD[f].skill).toBeUndefined(); }
    for (let ed = 1; ed <= 6; ed++) expect(dealtIn(ed).some((c) => c.foot)).toBe(false);
  });
  it('packs a ready deck of twenty, a third of it footsoldiers', () => {
    expect(new Set(READY_LANES).size).toBe(DECK); expect(READY_LANES.filter(plain).length).toBeGreaterThanOrEqual(6);
  });
});

describe('the lanes: the rules', () => {
  it('lets somebody who was already there attack across, once a turn, and the one who starts it hits first', () => {
    let t = go(lay(['bear'], ['pikeman']), { t: 'ready', swap: [] }, { t: 'play', card: 'bear', row: 'mud' });
    expect(attacks(t, 0)).toEqual([]); // nobody to go for, and he's only just got there
    t = go(t, { t: 'end' }, { t: 'ready', swap: [] }, { t: 'play', card: 'pikeman', row: 'mud' }, { t: 'end' });
    const a = attacks(t, 0); expect(a).toEqual([{ t: 'attack', unit: uid(t, 'bear'), target: uid(t, 'pikeman') }]);
    t = go(t, a[0]);
    expect(t.field.map((u) => u.card)).toEqual(['bear']); expect(power(t, t.field[0])).toBe(7); // the pikeman never got to hit back
    expect(t.own!.grave![1]).toEqual(['pikeman']);
    expect(attacks(t, 0)).toEqual([]); // that was this turn's
    expect(legal(t, { t: 'end' })).toBe(true); // an attack is a turn
  });
  it('has whoever’s attacked hit back with whatever it’s got left', () => {
    let t = go(lay(['pikeman'], ['bear']), { t: 'ready', swap: [] }, { t: 'play', card: 'pikeman', row: 'mud' }, { t: 'end' }, { t: 'ready', swap: [] }, { t: 'play', card: 'bear', row: 'mud' }, { t: 'end' });
    t = go(t, { t: 'attack', unit: uid(t, 'pikeman'), target: uid(t, 'bear') });
    expect(power(t, t.field.find((u) => u.card === 'bear')!)).toBe(3); expect(power(t, t.field.find((u) => u.card === 'pikeman')!)).toBe(1); expect(t.own!.grave).toEqual([[], []]); // 7 − 4 = 3, and 4 − 3 = 1
  });
  it('only lets them get at a guard first, in her lane', () => {
    let t = go(lay(['boot', 'tache'], ['dog', 'page']), { t: 'ready', swap: [] }, { t: 'play', card: 'tache', row: 'court' }, { t: 'end' }, { t: 'ready', swap: [] }, { t: 'play', card: 'page', row: 'court' }, { t: 'play', card: 'dog', row: 'court' }, { t: 'end' });
    expect(attacks(t, 0).map((a) => a.target)).toEqual([uid(t, 'dog')]);
  });
  it('throws cards back only at the start', () => {
    const t = go(lay(['bear'], ['bear']), { t: 'ready', swap: [] });
    expect(legal(t, { t: 'swap', cards: [t.hands[0][1]] })).toBe(false);
  });
  it('steals once a match, and the one who loses a card draws another', () => {
    let t = go(lay(['ambassador', 'butler'], ['bear']), { t: 'ready', swap: [] }); const theirs = t.hands[1].length;
    t = go(t, { t: 'play', card: 'ambassador', row: 'court' });
    expect(t.hands[0]).toHaveLength(10); expect(t.hands[1]).toHaveLength(theirs); expect(t.own!.stole).toEqual([true, false]);
    const before = t.hands[0].length; t = go(t, { t: 'play', card: 'butler', row: 'court' }); expect(t.hands[0]).toHaveLength(before - 1);
  });
  it('lets a spy look for something better, without making a hand any bigger', () => {
    let t = go(lay(['dad'], ['bear']), { t: 'ready', swap: [] }); const n = t.hands[0].length;
    t = go(t, { t: 'play', card: 'dad', row: 'court' }); expect(t.hands[0]).toHaveLength(n - 1);
  });
  it('brings the strongest back from the graveyard, without its skill; and a round’s end sends everybody home, not to the graveyard', () => {
    let t = go(lay(['bear', 'troll'], ['pikeman', 'turnip']), { t: 'ready', swap: [] }, { t: 'play', card: 'bear', row: 'mud' }, { t: 'end' }, { t: 'ready', swap: [] }, { t: 'play', card: 'pikeman', row: 'mud' }, { t: 'end' });
    t = go(t, { t: 'attack', unit: uid(t, 'bear'), target: uid(t, 'pikeman') }, { t: 'end' }, { t: 'play', card: 'turnip', row: 'mud' }, { t: 'end' });
    t = go(t, { t: 'attack', unit: uid(t, 'bear'), target: uid(t, 'turnip') }); expect(t.own!.grave![1]).toEqual(['pikeman', 'turnip']);
    t = go(t, { t: 'leave' }, { t: 'leave' }); expect(t.round).toBe(2); expect(t.own!.grave![0]).toEqual([]); expect(t.gone[0]).toContain('bear');
  });
  it('ends every match with legal moves only, against himself, and tells it the same way twice', () => {
    const pool = [...dealtIn(6).map((c) => c.id), ...FOOT];
    for (let s = 1; s <= 30; s++) {
      const r = dice(s), war: War = { piles: dealDecks(pack(pool, r, 0.5, weighLanes), READY_LANES, s, weighLanes), rules: 2, swaps: [3, 4], sky: s % 2 ? 'snow' : undefined };
      let t = deal(s, (s & 1) as Side, 6, war); const moves: Move[] = [];
      for (let i = 0; i < 600 && t.over === undefined; i++) { const m = think(t, { care: s % 3 ? 1 : 0, rand: r }); expect(legal(t, m), `${s}:${i} ${JSON.stringify(m)}`).toBe(true); moves.push(m); t = apply(t, m).table; }
      expect(t.over).toBeDefined(); expect(replay(s, (s & 1) as Side, moves, 6, war)).toEqual(t);
    }
  });
  it('plays a match that began before the lanes the old way', () => {
    const t = deal(3, 0, 6, { piles: [READY_LANES, READY_LANES] });
    expect(t.own!.rules).toBeUndefined(); expect(t.own!.grave).toBeUndefined();
  });
});

describe('the lanes: two phones', () => {
  it('lays a new match as a duel, so that a phone from before never plays it by the old rules', async () => {
    const { her, him } = await pair();
    await startPair(her, 'tracker', '2030-03-01', undefined, 42); await her.sync(); await him.sync();
    expect(entries(him).find((x) => x.c.k === 'duel' || x.c.k === 'match')!.c.k).toBe('duel');
    expect(readPair(him)!.war!.rules).toBe(2); expect(readPair(him)!.table.own!.grave).toEqual([[], []]);
  });
  it('knows every footsoldier from the first day, and fills a new deck with them', async () => {
    const { her } = await pair();
    for (const f of FOOT) expect(readMet(her, 'tracker', '2030-03-01')).toContain(f);
    expect(readDeck(her, 'tracker', '2030-03-01').cards.filter(plain).length).toBeGreaterThanOrEqual(6);
  });
});
