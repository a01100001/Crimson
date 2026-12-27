// Where the card game keeps things. A match is one record, every move is one
// more, and nothing is ever written over: two phones that haven't talked for a
// day still end up at the same table. They travel as `fokusGift` records, so
// the server needs nothing new, and they never hold back a pill entry.
import { CARD, dealtIn, EDITION, FAVOURS, FOOT } from '@/games/cards/cards';
import { READY_LANES, RULES, weighLanes } from '@/games/cards/lanes';
import { dealDecks, dearest, dice, DECK, mend, pack, READY, START, threeOf, within } from '@/games/cards/decks';
import { apply, legal, replay, SWAPS, type Move, type Side, type Sky, type Table, type War } from '@/games/cards/engine';
import { entries, latest, load, save } from './cardsTurn';
import { diffDays, todayLocal, type ISODate } from './dates';
import type { Role } from './types';
import type { Vault } from './vault';

export { seenMoves, setSeenMoves, waiting } from './cardsTurn';
export type Winner = Role | 'draw' | 'none';
export type CardsEntry =
  // a match by the lanes is a 'duel', so that a phone that hasn't heard of them never plays it by the old rules
  | { k: 'match' | 'duel'; no: number; seed: number; first: Side; world: number; by: Role; final?: number; /** which cards were in the box; none means the first edition */ ed?: number; /** both decks, in the order they're dealt; none means one shared deck, the way it used to be */ war?: War }
  | { k: 'move'; match: string; n: number; by: Role; m: Move; /** whose turn it is after this */ next: Role | 'over' }
  | { k: 'result'; no: number; won: Winner; day: ISODate; final?: number }
  // `no` is on every one of these, because older versions of the app look for the highest
  | { k: 'deck'; no: 0; by: Role; cards: string[] }
  | { k: 'met'; no: number; by: Role; card: string }
  | { k: 'taken'; no: number; card: string }
  | { k: 'duo'; no: 0; id: string };

export const SIDE: Record<Role, Side> = { tracker: 0, partner: 1 };
export const roleOf = (s: Side): Role => (s === 0 ? 'tracker' : 'partner');
export interface Pair { id: string; no: number; seed: number; first: Side; world: number; final?: number; ed?: number; war?: War; moves: Move[]; table: Table; result?: Winner }
export interface Result { no: number; won: Winner; day: ISODate; final?: number }

/** What has to happen before an edition comes out of the box. The first two are
 * there from the start. After that she gets a fortnight to learn the game, and
 * then two of them wait until Foküs has told the story that they're from: a card
 * must never be the one to give it away. An edition also waits for the one before it. */
export const COMES: { ed: number; days?: number; tales?: string[] }[] = [{ ed: 3, days: 14 }, { ed: 4, tales: ['left-sock-5'] }, { ed: 5, tales: ['left-sock-8', 'left-sock-12'] }, { ed: 6, days: 28 }];
export function openBox(vault: Vault, today: ISODate): number {
  const st = vault.list('fokusState')[0]?.data, came = st?.arrived ?? st?.met; let ed = 2;
  for (const c of COMES) { if ((c.days !== undefined && !(came && diffDays(todayLocal(new Date(came)), today) >= c.days)) || (c.tales && !c.tales.some((id) => st?.told?.[id]))) break; ed = c.ed; }
  return Math.min(ed, EDITION);
}
/** What one phone may look at, in the album and against the fox. He helped to
 * make them, so he has them all. She waits for the box, and so does every
 * match between the two of them. */
export { RULES };
export const boxFor = (vault: Vault, role: Role, today: ISODate): number => (role === 'partner' ? EDITION : openBox(vault, today));

const now = () => new Date().toISOString();

export function readResults(vault: Vault): Result[] {
  return entries(vault).flatMap(({ c }) => (c.k === 'result' ? [{ no: c.no, won: c.won, day: c.day, final: c.final }] : [])).sort((a, b) => a.no - b.no);
}
export function readPair(vault: Vault): Pair | undefined {
  const p = latest(vault); if (!p) return undefined;
  const { no, seed, first, world, final, ed, war } = p.match, moves = p.moves.map((x) => x.m);
  return { id: p.id, no, seed, first, world, final, ed, war, moves, table: replay(seed, first, moves, ed ?? 1, war), result: p.won };
}

let chain: Promise<unknown> = Promise.resolve();
const inTurn = <T>(fn: () => Promise<T>): Promise<T> => { const run = chain.then(fn); chain = run.catch(() => undefined); return run; };
const put = (vault: Vault, key: string, cards: CardsEntry) => vault.put('fokusGift', { text: '', at: now(), cards }, { naturalKey: `cards:${key}` });

/** Lays the table. Whoever does it, they take turns at going first. */
export const startPair = (vault: Vault, by: Role, today: ISODate, us?: string, seed = crypto.getRandomValues(new Int32Array(1))[0], sky?: Sky): Promise<void> => inTurn(async () => {
  const cur = readPair(vault); if (cur && cur.table.over === undefined) return; // there's one on the table already
  const results = readResults(vault), last = Math.max(0, ...entries(vault).map(({ c }) => (c.k === 'move' ? 0 : c.no))), no = last + 1, year = Number(today.slice(0, 4));
  const final = us && today.slice(5) === us && !results.some((r) => r.final === year) ? year : undefined;
  // nobody has said which one they're keeping, so it's the one who'd be missed the most
  const claim = readClaim(vault); if (claim) await put(vault, `taken:${claim.no}`, { k: 'taken', no: claim.no, card: claim.from[0] });
  const box = openBox(vault, today), first = (no % 2 ? 0 : 1) as Side, sore = sorry(vault), war: War = { piles: dealDecks(readDeck(vault, 'tracker', today).cards, readDeck(vault, 'partner', today).cards, seed, RULES ? weighLanes : undefined), swaps: [SWAPS + (sore === 'tracker' ? 1 : 0), SWAPS + (sore === 'partner' ? 1 : 0)], ...(sky ? { sky } : {}), ...(RULES ? { rules: RULES } : {}) };
  // the last match has been told; only who won it is kept
  for (const x of entries(vault)) if (x.c.k === 'move' || ((x.c.k === 'match' || x.c.k === 'duel') && x.c.no < no)) await vault.remove('fokusGift', x.id);
  await put(vault, `match:${no}`, { k: war.rules ? 'duel' : 'match', no, seed, first, world: no % 3, by, ed: box, war, ...(final ? { final } : {}) });
});

/** One move of mine. Answers true when it's the other one's turn to look. */
export const movePair = (vault: Vault, by: Role, n: number, m: Move, today: ISODate): Promise<boolean> => inTurn(async () => {
  const p = readPair(vault); if (!p || p.moves.length !== n || p.table.turn !== SIDE[by] || !legal(p.table, m)) return false;
  const t = apply(p.table, m).table;
  await put(vault, `${p.id}:${n}`, { k: 'move', match: p.id, n, by, m, next: t.over !== undefined ? 'over' : roleOf(t.turn) });
  if (t.over !== undefined) { await put(vault, `result:${p.no}`, { k: 'result', no: p.no, won: t.over === 'draw' ? 'draw' : roleOf(t.over), day: today, ...(p.final ? { final: p.final } : {}) }); return true; }
  return t.turn !== SIDE[by];
});
/** Clears the table without a winner. */
export const dropPair = (vault: Vault, today: ISODate): Promise<void> => inTurn(async () => { const p = readPair(vault); if (p && p.table.over === undefined) await put(vault, `result:${p.no}`, { k: 'result', no: p.no, won: 'none', day: today }); });

// ---- who you know, and who's coming with you
const kept = (results: Result[]) => results.filter((r) => r.won !== 'none');
/** the one who lost the last match may throw one more back in the next */
const sorry = (vault: Vault): Role | undefined => { const r = kept(readResults(vault)).at(-1); return r?.won === 'tracker' ? 'partner' : r?.won === 'partner' ? 'tracker' : undefined; };

/** Somebody's card, sitting in the other one's tower. There's never more than one, and it goes home when its owner wins. */
export interface Hostage { card: string; of: Role; no: number }
export function readHostage(vault: Vault): Hostage | undefined {
  const took = new Map(entries(vault).flatMap(({ c }) => (c.k === 'taken' ? [[c.no, c.card] as const] : []))); let h: Hostage | undefined;
  for (const r of kept(readResults(vault))) { if (r.won !== 'tracker' && r.won !== 'partner') continue; if (h) { if (r.won === h.of) h = undefined; continue; } const card = took.get(r.no); if (card && CARD[card]) h = { card, of: r.won === 'tracker' ? 'partner' : 'tracker', no: r.no }; }
  return h;
}
/** Somebody has won, has nobody yet, and may keep one of the three that the other one brought. */
export function readClaim(vault: Vault): { no: number; by: Role; from: string[] } | undefined {
  const p = latest(vault), r = kept(readResults(vault)).at(-1); if (!p?.match.war || !r || r.no !== p.match.no || (r.won !== 'tracker' && r.won !== 'partner')) return undefined;
  if (readHostage(vault) || cameHome(vault) || entries(vault).some(({ c }) => c.k === 'taken' && c.no === r.no)) return undefined;
  const from = dearest(p.match.war.piles[SIDE[r.won] ? 0 : 1]); return from.length ? { no: r.no, by: r.won, from } : undefined;
}
/** the last match brought somebody home, and that was the prize */
function cameHome(vault: Vault): boolean {
  const took = new Map(entries(vault).flatMap(({ c }) => (c.k === 'taken' ? [[c.no, c.card] as const] : []))); let of: Role | undefined, home = false;
  for (const r of kept(readResults(vault))) { home = false; if (r.won !== 'tracker' && r.won !== 'partner') continue; if (of) { if (r.won === of) { of = undefined; home = true; } continue; } if (took.has(r.no)) of = r.won === 'tracker' ? 'partner' : 'tracker'; }
  return home;
}
export const takeCard = (vault: Vault, by: Role, card: string) => inTurn(async () => { const c = readClaim(vault); if (c?.by === by && c.from.includes(card)) await put(vault, `taken:${c.no}`, { k: 'taken', no: c.no, card }); });

const mine = (vault: Vault, by: Role) => entries(vault).flatMap(({ c }) => (c.k === 'met' && c.by === by && CARD[c.card] && !CARD[c.card].favour ? [c] : [])).sort((a, b) => a.no - b.no);
/** Everybody that somebody knows, without the hostage: the ones from the start, the ones from the boxes that have been opened since, and one for every match that was played to the end. */
export function readMet(vault: Vault, by: Role, today: ISODate, box = openBox(vault, today)): string[] {
  const later = dealtIn(box).filter((c) => (c.since ?? 1) > 2).map((c) => c.id); return [...new Set([...START, ...FOOT, ...mine(vault, by).map((c) => c.card), ...later])].filter((c) => CARD[c].foot || (CARD[c].since ?? 1) <= box);
}
/** Everybody that somebody can really bring: a hostage counts for whoever's holding it. */
export function readHave(vault: Vault, by: Role, today: ISODate, box = openBox(vault, today)): string[] {
  const met = readMet(vault, by, today, box), h = readHostage(vault); return !h ? met : h.of === by ? met.filter((c) => c !== h.card) : [...met, h.card];
}
/** Three to meet, and one of them's yours. Both of you get as many of these as there are finished matches, whoever won. */
export function readMeet(vault: Vault, by: Role, today: ISODate): { no: number; from: string[] } | undefined {
  const done = new Set(mine(vault, by).map((c) => c.no)), met = readMet(vault, by, today), rest = dealtIn(Math.min(2, openBox(vault, today))).map((c) => c.id).filter((c) => !met.includes(c)); if (!rest.length) return undefined;
  const r = kept(readResults(vault)).find((x) => !done.has(x.no)); return r ? { no: r.no, from: threeOf(rest, r.no * 2 + SIDE[by]) } : undefined;
}
export const meetCard = (vault: Vault, by: Role, card: string, today: ISODate) => inTurn(async () => { const m = readMeet(vault, by, today); if (m?.from.includes(card)) await put(vault, `met:${m.no}:${by}`, { k: 'met', no: m.no, by, card }); });

/** The deck that somebody goes to war with. He can pack cards that are only out on his phone, for the fox; between the two of them, somebody else takes their places. `own` says that they packed it themselves. */
export function readDeck(vault: Vault, by: Role, today: ISODate, box = openBox(vault, today)): { cards: string[]; own: boolean } {
  const have = readHave(vault, by, today, box), d = entries(vault).flatMap(({ c }) => (c.k === 'deck' && c.by === by ? [c.cards] : []))[0]; return { cards: RULES ? mend(d ?? READY_LANES, have, READY_LANES, weighLanes) : mend(d ?? READY, have), own: !!d };
}
export const saveDeck = (vault: Vault, by: Role, cards: string[], today: ISODate) => inTurn(async () => { if (cards.length === DECK && within(readHave(vault, by, today, boxFor(vault, by, today)), cards)) await put(vault, `deck:${by}`, { k: 'deck', no: 0, by, cards }); });
/** the fox brings whoever he runs into, as long as they're out of the box */
export const foxWar = (vault: Vault, me: Role, today: ISODate, seed: number, sky?: Sky): War => { const box = boxFor(vault, me, today), my = readDeck(vault, me, today, box).cards;
  if (RULES) { const his = pack([...dealtIn(box).map((c) => c.id), ...FOOT], dice(seed ^ 0xf0c5), 0.6, weighLanes); return { piles: SIDE[me] === 0 ? dealDecks(my, his, seed, weighLanes) : dealDecks(his, my, seed, weighLanes), ...(sky ? { sky } : {}), rules: RULES }; }
  const his = pack(dealtIn(box).map((c) => c.id), dice(seed ^ 0xf0c5), 0.6); return { piles: SIDE[me] === 0 ? dealDecks(my, his, seed) : dealDecks(his, my, seed), ...(sky ? { sky } : {}) }; };

/** Two who turned out to know each other. Nothing says that there are any until it has happened. */
export const readDuos = (vault: Vault): string[] => entries(vault).flatMap(({ c }) => (c.k === 'duo' ? [c.id] : []));
export const foundDuo = (vault: Vault, id: string) => inTurn(async () => { if (!readDuos(vault).includes(id)) await put(vault, `duo:${id}`, { k: 'duo', no: 0, id }); });

/** A favour opens for both of them when a reward of its kind has really been done. */
export function openFavours(vault: Vault): string[] {
  const done = new Set(vault.list('reward').filter((r) => r.data.paidAt && r.data.category).map((r) => r.data.category));
  return FAVOURS.filter((f) => done.has(f.favour)).map((f) => f.id);
}

export interface Cup { /** days until the final; 0 is today */ days?: number; /** today's final has been played */ played: boolean; score: Record<Role, number>; names: { year: number; won: Role | 'draw' }[] }
export function readCup(vault: Vault, today: ISODate, us?: string): Cup {
  const results = readResults(vault), year = Number(today.slice(0, 4)), names = results.flatMap((r) => (r.final && r.won !== 'none' ? [{ year: r.final, won: r.won }] : [])).sort((a, b) => b.year - a.year);
  const of = (y: number) => (us === '02-29' && new Date(y, 1, 29).getMonth() !== 1 ? `${y}-02-28` : `${y}-${us}`), next = us ? (of(year) >= today ? of(year) : of(year + 1)) : undefined, since = us ? (of(year) <= today ? of(year) : of(year - 1)) : '';
  const score = { tracker: 0, partner: 0 }; for (const r of results) if (!r.final && r.day >= since && (r.won === 'tracker' || r.won === 'partner')) score[r.won]++;
  return { days: next ? diffDays(today, next) : undefined, played: names.some((n) => n.year === year), score, names };
}

// ---- the match against the fox stays on this phone
export interface BotMatch { id: string; seed: number; first: Side; world: number; at: string; bot: true; ed?: number; war?: War; moves: Move[] }
export const readBot = () => load<BotMatch>('dg-cards-fox');
export const saveBot = (m: BotMatch) => save('dg-cards-fox', m);
