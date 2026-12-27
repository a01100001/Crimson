// Somebody to play against when the other one's asleep. He looks at his own
// cards and the table, never at your hand.
import { CARD, ROWS } from './cards';
import { weigh } from './decks';
import { apply, attacks, canTrap, clone, lanes, legal, MAX_PLAYS, other, plays, printed, sum, swaps, type Move, type Side, type Table } from './engine';
import { weighLanes } from './lanes';

/** roughly what a card is worth in somebody's hand; found by letting two of him play thousands of matches */
const FEEL: Partial<Record<string, number>> = { sock: 4, uncle: 8, starknight: 7.5, lovers: 7.5, purplestar: 5.5, tortoise: 8.5, mum: 8, dad: 7.5, cheeks: 8, dj: 8, father: 8, mother: 9, brother: 7, bird: 8, dent: 8, dragon: 8, warlock: 8, echo: 7.5, letter: 9, treaty: 7, granny: 6, exchange: 5, ambassador: 5, egg: 7, weekend: 8, butler: 6, snail: 7, queen: 8, dog: 6, sword: 7, box: 10, kazoo: 11, door: 11, fort: 9, hands: 9, chocolate: 9, tickets: 11, squire: 6, lord: 7.5, knight: 6.5, mage: 6.5, lamppost: 5, unfinished: 6, cavalry: 6, heron: 5.5, volcano: 6.5, owls: 7, beetroot: 7.5, cactus: 7.5, hat: 7, troll: 8, sun: 7, goat: 6, radishes: 6.5, kettle: 5.5, boot: 6.5 };
export const feel = (id: string) => FEEL[id] ?? CARD[id].power + (CARD[id].skill ? 1 : 0);

export interface Mood { /** 0 plays the first thing that looks nice, 1 thinks about it */ care: number; rand: () => number; /** it's dark outside */ night?: boolean }

/** with decks: what a card's good for, measured, and never less than a bit */
const help = (id: string) => 5 + weigh(id) * 0.8, helpLanes = (id: string) => LANE_BOT.base + weighLanes(id) * LANE_BOT.per;
/** how he thinks about a hand, with the lanes; found by letting him play himself */
export const LANE_BOT = { base: 5, per: 0.8, swap: 6.9, foe: 6.4, scale: 1 };
/** what he's allowed to know. Your hand, your deck and what's under a trap are only shapes to him, and so is his own luck */
function blind(t: Table, me: Side, rand: () => number): Table {
  const b = clone(t), own = b.own!, them = other(me), mine = own.piles[me]; b.rng = Math.floor(rand() * 2 ** 31); b.hands[them] = b.hands[them].map(() => 'bear'); own.piles[them] = own.piles[them].map(() => 'bear');
  for (let i = mine.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [mine[i], mine[j]] = [mine[j], mine[i]]; } own.traps[them] = undefined; /* he knows that there's one, and not where */ return b;
}

/** what the table looks like to him: points now, and cards for later */
const lead = (t: Table, me: Side) => sum(t, me) - sum(t, other(me));

export function think(real: Table, mood: Mood = { care: 1, rand: Math.random }): Move {
  const t = real.own ? blind(real, real.turn, mood.rand) : real, worth = lanes(t) ? helpLanes : t.own ? help : feel, foe = lanes(t) ? LANE_BOT.foe : 6.4, later = (x: Table, s: Side) => x.hands[s].reduce((q, c) => q + worth(c), 0) - x.hands[other(s)].length * foe;
  const me = t.turn, them = other(me), hand = t.hands[me];
  if (!t.ready[me]) return { t: 'ready', swap: mood.care ? [...hand].sort((a, b) => worth(a) - worth(b)).slice(0, swaps(t, me)).filter((c) => worth(c) < (lanes(t) ? LANE_BOT.swap : t.own ? 6.9 : 6.6)) : [] };
  if (t.own && !lanes(t) && mood.care && t.round > 1 && !t.plays && swaps(t, me)) { const bad = [...hand].sort((a, b) => worth(a) - worth(b))[0]; if (worth(bad) < 6.9 && t.own.piles[me].length) return { t: 'swap', cards: [bad] }; }
  // with the lanes: one attack a turn, if it's worth it, before anything's put down
  if (lanes(t) && t.ready[me]) { const at = attacks(t, me); if (at.length) { const here = lead(t, me), best = at.map((m) => ({ m, g: lead(apply(t, m).table, me) - here + (1 - mood.care) * (mood.rand() - 0.5) * 12 })).reduce((a, b) => (b.g > a.g ? b : a)); if (best.g > 0.5) return best.m; } }
  const now = lead(t, me), must = t.candles[me] === 1, can = t.candles[them] === 1, free = t.left[them];
  if (free && now > 0) return { t: 'leave' };
  if (t.plays >= MAX_PLAYS && !free) return { t: 'end' };
  const tries: { m: Move; gain: number; cost: number; score: number }[] = plays(t, me, mood.night).map((m) => { const r = apply(t, m), a = r.table, over = a.round !== t.round || a.over !== undefined; const gain = over ? (a.rounds.at(-1)!.won === me ? 40 : 0) : lead(a, me) - now + (a.locked[them] && !t.locked[them] ? 2.5 : 0); const cost = later(t, me) - later(a, me); const extra = CARD[m.card].skill === 'anyminute' ? (must && can ? -2 : 5) : CARD[m.card].skill === 'dayoff' ? (must && can ? 0 : 3) : CARD[m.card].skill === 'tomorrow' ? Math.min(3, hand.length * 0.4) : CARD[m.card].skill === 'constantly' ? Math.min(3, hand.length * 0.4) : CARD[m.card].skill === 'occupied' ? (free ? 0 : 3) : CARD[m.card].skill === 'shield' ? 1.5 : CARD[m.card].skill === 'bolts' ? 2 : 0; return { m, gain, cost: over ? 0 : cost, score: gain + extra - (over ? 0 : cost) + (1 - mood.care) * (mood.rand() - 0.5) * 10 + mood.rand() * 0.6 }; });
  if (t.own && !free && canTrap(t, me) && hand.length > 3) { // where would they put their foot, and what's it worth to him that they do?
    const sure = Math.min(0.8, t.hands[them].length * 0.09); for (const card of hand) { const gain = sure * (Math.min(6.5, printed(t, card)) + 2.5), cost = worth(card), row = ROWS[Math.floor(mood.rand() * 3)]; tries.push({ m: { t: 'trap', card, row }, gain, cost, score: gain - cost + (1 - mood.care) * (mood.rand() - 0.5) * 10 + mood.rand() * 0.6 }); }
  }
  if (!tries.length) return legal(t, { t: 'end' }) ? { t: 'end' } : { t: 'leave' };
  if (free) { // he's behind and they've gone: what's the cheapest way to win, if there is one?
    const wins = tries.filter((x) => now + x.gain > 0).sort((a, b) => a.cost - b.cost); if (wins.length) return wins[0].m;
    const hope = tries.map((x) => x.gain).sort((a, b) => b - a).slice(0, Math.min(3, hand.length)).reduce((a, b) => a + b, 0) * 0.9;
    const uniq = new Set(tries.map((x) => (x.m.t === 'play' ? x.m.card : ''))).size; if (must || (now + hope > 0 && uniq >= 2 && hand.length > (can ? 2 : 4))) return [...tries].sort((a, b) => b.gain - a.gain)[0].m; return { t: 'leave' };
  }
  const n = hand.length, theirs = t.hands[them].length;
  if (t.plays > 0) { if (must && now < -9) return pick(tries); return { t: 'end' }; }
  if (!must) {
    // the first round is for finding out what they're ready to throw away
    if (t.round === 1 && n > 7) return pick(tries); // he's not somebody who leaves before the soup
    const nerve = mood.rand() * 5; // so that nobody can set a clock by him
    if (now >= 6 + nerve && n <= 7 && t.round === 1) return { t: 'leave' };
    if (now >= 14) return { t: 'leave' };
    if (now <= -15 && !can) return { t: 'leave' };
    if (t.round === 1 && ((n <= 6 && now > 1 + nerve) || (n <= 6 && now < -4 - nerve * 2) || n <= 3)) return { t: 'leave' };
    if (can && n <= 3 && now < -6) return { t: 'leave' };
    if (can && now >= 7 && n < theirs) return { t: 'leave' };
  } else if (now > theirs * 8 + 4) return { t: 'leave' };
  return pick(tries);
  function pick(x: typeof tries): Move { return x.reduce((a, b) => (b.score > a.score ? b : a)).m; }
}
