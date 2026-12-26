// Where the card game keeps things. A match is one record, every move is one
// more, and nothing is ever written over: two phones that haven't talked for a
// day still end up at the same table. They travel as `fokusGift` records, so
// the server needs nothing new, and they never hold back a pill entry.
import { EDITION, FAVOURS } from '@/games/cards/cards';
import { apply, legal, replay, type Move, type Side, type Table } from '@/games/cards/engine';
import { entries, latest, load, save } from './cardsTurn';
import { diffDays, todayLocal, type ISODate } from './dates';
import type { Role } from './types';
import type { Vault } from './vault';

export { seenMoves, setSeenMoves, waiting } from './cardsTurn';
export type Winner = Role | 'draw' | 'none';
export type CardsEntry =
  | { k: 'match'; no: number; seed: number; first: Side; world: number; by: Role; final?: number; /** which cards were in the box; none means the first edition */ ed?: number }
  | { k: 'move'; match: string; n: number; by: Role; m: Move; /** whose turn it is after this */ next: Role | 'over' }
  | { k: 'result'; no: number; won: Winner; day: ISODate; final?: number };

export const SIDE: Record<Role, Side> = { tracker: 0, partner: 1 };
export const roleOf = (s: Side): Role => (s === 0 ? 'tracker' : 'partner');
export interface Pair { id: string; no: number; seed: number; first: Side; world: number; final?: number; ed?: number; moves: Move[]; table: Table; result?: Winner }
export interface Result { no: number; won: Winner; day: ISODate; final?: number }

/** What has to happen before an edition comes out of the box. The first two are
 * there from the start. After that she gets a fortnight to learn the game, and
 * then two of them wait until Foküs has told the story that they're from: a card
 * must never be the one to give it away. An edition also waits for the one before it. */
export const COMES: { ed: number; days?: number; tales?: string[] }[] = [{ ed: 3, days: 14 }, { ed: 4, tales: ['left-sock-5'] }, { ed: 5, tales: ['left-sock-8', 'left-sock-12'] }];
export function openBox(vault: Vault, today: ISODate): number {
  const st = vault.list('fokusState')[0]?.data, came = st?.arrived ?? st?.met; let ed = 2;
  for (const c of COMES) { if ((c.days !== undefined && !(came && diffDays(todayLocal(new Date(came)), today) >= c.days)) || (c.tales && !c.tales.some((id) => st?.told?.[id]))) break; ed = c.ed; }
  return Math.min(ed, EDITION);
}
/** What one phone may look at, in the album and against the fox. He helped to
 * make them, so he has them all. She waits for the box, and so does every
 * match between the two of them. */
export const boxFor = (vault: Vault, role: Role, today: ISODate): number => (role === 'partner' ? EDITION : openBox(vault, today));

const now = () => new Date().toISOString();

export function readResults(vault: Vault): Result[] {
  return entries(vault).flatMap(({ c }) => (c.k === 'result' ? [{ no: c.no, won: c.won, day: c.day, final: c.final }] : [])).sort((a, b) => a.no - b.no);
}
export function readPair(vault: Vault): Pair | undefined {
  const p = latest(vault); if (!p) return undefined;
  const { no, seed, first, world, final, ed } = p.match, moves = p.moves.map((x) => x.m);
  return { id: p.id, no, seed, first, world, final, ed, moves, table: replay(seed, first, moves, ed ?? 1), result: p.won };
}

let chain: Promise<unknown> = Promise.resolve();
const inTurn = <T>(fn: () => Promise<T>): Promise<T> => { const run = chain.then(fn); chain = run.catch(() => undefined); return run; };
const put = (vault: Vault, key: string, cards: CardsEntry) => vault.put('fokusGift', { text: '', at: now(), cards }, { naturalKey: `cards:${key}` });

/** Lays the table. Whoever does it, they take turns at going first. */
export const startPair = (vault: Vault, by: Role, today: ISODate, us?: string, seed = crypto.getRandomValues(new Int32Array(1))[0]): Promise<void> => inTurn(async () => {
  const cur = readPair(vault); if (cur && cur.table.over === undefined) return; // there's one on the table already
  const results = readResults(vault), last = Math.max(0, ...entries(vault).map(({ c }) => (c.k === 'move' ? 0 : c.no))), no = last + 1, year = Number(today.slice(0, 4));
  const final = us && today.slice(5) === us && !results.some((r) => r.final === year) ? year : undefined;
  // the last match has been told; only who won it is kept
  for (const x of entries(vault)) if (x.c.k === 'move' || (x.c.k === 'match' && x.c.no < no)) await vault.remove('fokusGift', x.id);
  await put(vault, `match:${no}`, { k: 'match', no, seed, first: (no % 2 ? 0 : 1) as Side, world: no % 3, by, ed: openBox(vault, today), ...(final ? { final } : {}) });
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
export interface BotMatch { id: string; seed: number; first: Side; world: number; at: string; bot: true; ed?: number; moves: Move[] }
export const readBot = () => load<BotMatch>('dg-cards-fox');
export const saveBot = (m: BotMatch) => save('dg-cards-fox', m);
