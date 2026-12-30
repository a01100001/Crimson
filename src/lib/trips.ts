// Something happened that both of them already know about, or he has news of
// his own, and Foküs asks him, on his phone only, whether it should become one
// of his trips outside. Nothing is sent anywhere and nobody is told: if he says
// yes, she finds it the next time she goes out after the fox.
//
// What can set it off is only what his phone already shows him: a card match
// that she won, and a note that she sent him. Never her pill, her cycle, her
// log or how her day was. One question a week at most, and his answer is kept
// so that he isn't asked twice.
import { diffDays, todayLocal, type ISODate } from './dates';
import type { Vault } from './vault';

export type TripKind = 'cards' | 'note' | 'news';
export interface TripEntry {
  /** what it was about, so the same thing isn't asked twice */
  id: string;
  kind: TripKind;
  /** his own words, for the news: a sign in the garden */
  what?: string;
  answer: 'add' | 'skip';
}
export const NEWS_MAX = 60;
const WEEK = 7;

export interface Trip { id: string; kind: TripKind; what?: string; at: string }
const all = (vault: Vault) => vault.list('fokusGift').flatMap((x) => (x.data.trip ? [{ ...x.data.trip, at: x.data.at, rec: x.id }] : []));

/** what Foküs would like to ask him about, if anything */
export function toAsk(vault: Vault, today: ISODate): { id: string; kind: Exclude<TripKind, 'news'> } | null {
  const had = all(vault);
  if (had.some((t) => t.kind !== 'news' && diffDays(todayLocal(new Date(t.at)), today) < WEEK)) return null;
  const asked = new Set(had.map((t) => t.id));
  const recent = (day: ISODate) => diffDays(day, today) >= 0 && diffDays(day, today) < WEEK;
  for (const x of vault.list('fokusGift')) {
    const c = x.data.cards;
    if (c?.k === 'result' && c.won === 'tracker' && recent(c.day) && !asked.has(`cards-${c.no}`)) return { id: `cards-${c.no}`, kind: 'cards' };
  }
  for (const x of vault.list('signal')) {
    const s = x.data;
    if (s.code === 'note' && s.from === 'tracker' && recent(todayLocal(new Date(s.at))) && !asked.has(`note-${s.at}`)) return { id: `note-${s.at}`, kind: 'note' };
  }
  return null;
}

export function answer(vault: Vault, id: string, kind: TripKind, yes: boolean, what?: string): Promise<string> {
  const words = what?.trim().slice(0, NEWS_MAX);
  const trip: TripEntry = { id, kind, answer: yes ? 'add' : 'skip', ...(words ? { what: words } : {}) };
  return vault.put('fokusGift', { text: '', at: new Date().toISOString(), trip }, { naturalKey: `trip:${id}` });
}

/** the trips he said yes to, oldest first; `seen` is what her phone has played */
export function added(vault: Vault, seen: Record<string, string> = {}): (Trip & { seen?: string })[] {
  return all(vault).filter((t) => t.answer === 'add').map((t) => ({ id: t.id, kind: t.kind, what: t.what, at: t.at, seen: seen[t.id] })).sort((a, b) => a.at.localeCompare(b.at));
}
/** the next one she hasn't seen */
export const waitingTrip = (vault: Vault, seen?: Record<string, string>) => added(vault, seen).find((t) => !t.seen);
