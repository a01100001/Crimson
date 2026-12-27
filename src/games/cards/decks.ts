// Your own deck: twenty cards out of everybody that you've met. How much a card
// helps was measured, by letting the fox play tens of thousands of matches
// against himself. It isn't the number on it, and it's never shown: it's only
// there so that both first hands are about as good.
//
// Nothing in here is looked at again once a match has begun. The match keeps
// both decks in the order that they'll be dealt in, so these can change
// without touching a table that's already laid.
import { CARD } from './cards';
import type { Piles } from './engine';

export const DECK = 20;
const HELPS: Partial<Record<string, number>> = { cheeks: 6, dent: 6, dj: 6, dragon: 6, tortoise: 6, troll: 6, beetroot: 5, fokus: 5, lord: 5, mum: 5, queen: 5, warlock: 5, butler: 4, echo: 4, father: 4, mother: 4, vacuum: 4, weekend: 4, ambassador: 2, bird: 2, boot: 2, cavalry: 2, cloud: 2, dad: 2, dog: 2, duchess: 2, duke: 2, goat: 2, granny: 2, kettle: 2, lamppost: 2, moon: 2, owls: 2, purplestar: 2, radishes: 2, sock: 2, squire: 2, starknight: 2, sun: 2, sword: 2, treaty: 2, uncle: 2, volcano: 2, knight: 1, mage: 1 };
export const weigh = (id: string) => HELPS[id] ?? 3;
export type Weigh = (id: string) => number;
export const load = (ids: string[], w: Weigh = weigh) => ids.reduce((s, c) => s + w(c), 0);

/** mulberry32, the same one that the table uses */
export const dice = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const mix = <T,>(l: T[], r: () => number) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

/** Can it go to war like this? A hostage may be in it beside somebody of the same name. */
export const packed = (ids: string[]) => ids.length === DECK && ids.every((c) => CARD[c] && !CARD[c].favour);

/** The order that a deck's dealt in. Its cards go two by two, a strong one with
 * the next strongest: one of them's in the first hand, and the other one comes
 * later. `want` is how strong the first hand should be; it gets as near as it can. */
export function stack(ids: string[], r: () => number, want = load(ids) / 2, w: Weigh = weigh): string[] {
  const l = mix(ids, r).sort((a, b) => w(b) - w(a)), now: string[] = [], later: string[] = []; let off = load(ids, w) / 2 - want;
  for (let i = 0; i + 1 < l.length; i += 2) { const [a, b] = [l[i], l[i + 1]], d = (w(a) - w(b)) / 2, up = off === 0 ? r() < 0.5 : off < 0; now.push(up ? a : b); later.push(up ? b : a); off += up ? d : -d; }
  return [...mix(now, r), ...mix(later, r)];
}
/** Two decks, dealt so that both first hands are about as strong. A better deck shows later, and in how it's played. */
export const dealDecks = (a: string[], b: string[], seed: number, w: Weigh = weigh): Piles => { const r = dice(seed ^ 0x5ca1ab1e), m = (load(a, w) + load(b, w)) / 4; return [stack(a, r, m, w), stack(b, r, m, w)]; };

/** Twenty out of these for the fox: whoever comes, with a pull towards the good ones */
export const pack = (from: string[], r: () => number, pull = 0, w: Weigh = weigh): string[] => from.map((c) => [c, r() * 6 + w(c) * pull] as const).sort((x, y) => y[1] - x[1]).slice(0, DECK).map(([c]) => c);

/** Everybody that you know on the first day: the family, the fox, and enough of
 * the others for a war. The rest are met one at a time, after a match. */
export const START = ['fokus', 'knight', 'dent', 'beetroot', 'radishes', 'goat', 'bear', 'cavalry', 'troll', 'pfft', 'vacuum', 'cheeks', 'brother', 'mage', 'cloud', 'kettle', 'egg', 'hat', 'ghost', 'dj', 'bird', 'mum', 'boot', 'dog', 'queen', 'lord', 'squire', 'tortoise', 'father', 'dad', 'mother'];
/** what's in the cart if nobody packs it */
export const READY = ['fokus', 'knight', 'bear', 'cavalry', 'troll', 'cheeks', 'goat', 'mage', 'kettle', 'hat', 'dj', 'mum', 'bird', 'queen', 'lord', 'dog', 'tortoise', 'father', 'dad', 'mother'];

/** are they all in there, as many times as that? */
export const within = (all: string[], some: string[]) => { const h = [...all]; return some.every((c) => { const i = h.indexOf(c); if (i < 0) return false; h.splice(i, 1); return true; }); };
/** The same deck, without whoever has gone, and with the best of the ones who are left in their places. */
export function mend(deck: string[], have: string[], ready = READY, w: Weigh = weigh): string[] {
  const left = [...have], out: string[] = []; for (const c of deck.slice(0, DECK)) { const i = left.indexOf(c); if (i >= 0) out.push(...left.splice(i, 1)); }
  const order = (c: string) => (ready.includes(c) ? 10 : 0) + w(c); left.sort((a, b) => order(b) - order(a)); while (out.length < DECK && left.length) { const c = left.shift()!; if (!out.includes(c)) out.push(c); } return out;
}
/** Three to choose one from, or as many as there are. The same three on every phone, however often you look. */
export const threeOf = (from: string[], seed: number) => { const r = dice(seed * 7919 + 13); return mix([...from].sort(), r).slice(0, 3); };
/** The three that somebody would miss the most. */
export const dearest = (deck: string[]) => [...new Set(deck)].sort((a, b) => weigh(b) - weigh(a) || CARD[b].power - CARD[a].power || (a < b ? -1 : 1)).slice(0, 3);
