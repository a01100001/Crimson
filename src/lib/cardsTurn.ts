// The light half of lib/cards.ts: whose turn it is, without the rules of the
// game, so the menu can show a dot and the first screen stays small.
import type { CardsEntry } from './cards';
import type { Role } from './types';
import type { Vault } from './vault';

export const entries = (vault: Vault) => vault.list('fokusGift').flatMap((x) => (x.data.cards ? [{ id: x.id, c: x.data.cards as CardsEntry }] : []));
const load = <T,>(k: string): T | undefined => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? undefined; } catch { return undefined; } };
export const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
export { load };

/** The match on the table, the newest one, with its moves up to the first that hasn't arrived yet. */
export function latest(vault: Vault) {
  const all = entries(vault), m = all.flatMap(({ c }) => (c.k === 'match' || c.k === 'duel' ? [c] : [])).sort((a, b) => b.no - a.no)[0]; if (!m) return undefined;
  const id = `${m.no}.${m.seed}`, by = new Map<number, Extract<CardsEntry, { k: 'move' }>>();
  let won: Extract<CardsEntry, { k: 'result' }>['won'] | undefined;
  for (const { c } of all) { if (c.k === 'move' && c.match === id) by.set(c.n, c); if (c.k === 'result' && c.no === m.no) won = c.won; }
  if (won === 'none') return undefined;
  const moves = []; while (by.has(moves.length)) moves.push(by.get(moves.length)!);
  return { id, match: m, moves, won };
}

// how much of the match has been watched is only this phone's business
const SEEN = 'dg-cards-seen';
export const seenMoves = (id: string): number => { const x = load<{ id: string; n: number }>(SEEN); return x?.id === id ? x.n : 0; };
export const setSeenMoves = (id: string, n: number) => { if (n > seenMoves(id)) save(SEEN, { id, n }); };

/** What the other one has left for me: a turn to take, or something to watch. */
export function waiting(vault: Vault, me: Role): 'mine' | 'moved' | 'theirs' | undefined {
  const p = latest(vault); if (!p) return undefined;
  const fresh = seenMoves(p.id) < p.moves.length, next = p.moves.at(-1)?.next ?? (p.match.first === 0 ? 'tracker' : 'partner');
  if (next === 'over') return fresh ? 'moved' : undefined;
  return next === me ? (fresh ? 'moved' : 'mine') : 'theirs';
}
