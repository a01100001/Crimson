// The menu for their dinner, written from two phones.
// Every change is a record of its own that says which entry it replaces, so
// nothing is overwritten: if both change the same dish before their phones have
// talked, both versions stay on the menu, and a dish that was taken off can
// always be put back.
import type { Role } from './types';
import type { Vault } from './vault';

export const MENU_MAX = 12;
export const DISH_MAX = 80;

export interface Dish {
  id: string;
  text: string;
  /** who wrote it last; unknown for what came with the envelope */
  from?: Role;
  /** taken off the menu, and `text` is what it was */
  off: boolean;
}

interface Entry { id: string; text: string; from?: Role; replaces?: string; at: string }

export function readMenu(vault: Vault, dinnerId: string): { on: Dish[]; off: Dish[]; changes: { tracker: number; partner: number } } {
  const base = vault.get('fokusGift', dinnerId);
  const all = new Map<string, Entry>();
  (base?.dinner?.menu ?? []).forEach((text, i) => all.set(`${dinnerId}#${i}`, { id: `${dinnerId}#${i}`, text, at: `#${String(i).padStart(3, '0')}` }));
  const changes = { tracker: 0, partner: 0 };
  for (const x of vault.list('fokusGift')) {
    const d = x.data.dish;
    if (d?.dinner !== dinnerId) continue;
    all.set(x.id, { id: x.id, text: x.data.text, from: d.from, replaces: d.replaces, at: x.data.at });
    changes[d.from]++;
  }
  const replaced = new Set([...all.values()].map((e) => e.replaces).filter(Boolean));
  // A dish keeps its place on the page however often it is rewritten.
  const root = (e: Entry): string => {
    const seen = new Set<string>();
    let r = e;
    while (r.replaces && all.has(r.replaces) && !seen.has(r.id)) {
      seen.add(r.id);
      r = all.get(r.replaces)!;
    }
    return r.at + r.id;
  };
  const was = (e: Entry): string => {
    const seen = new Set<string>();
    let r: Entry | undefined = e;
    while (r && !r.text && !seen.has(r.id)) {
      seen.add(r.id);
      r = r.replaces ? all.get(r.replaces) : undefined;
    }
    return r?.text ?? '';
  };
  const heads = [...all.values()].filter((e) => !replaced.has(e.id)).map((e) => ({ e, key: root(e) })).sort((a, b) => (a.key + a.e.at + a.e.id < b.key + b.e.at + b.e.id ? -1 : 1));
  const dish = ({ e }: { e: Entry }): Dish => ({ id: e.id, text: e.text || was(e), from: e.from, off: !e.text });
  const on = heads.filter((h) => h.e.text).map(dish);
  const off = heads.filter((h) => !h.e.text).map(dish).filter((d) => d.text);
  return { on, off, changes };
}

/** Adds a dish, or rewrites one when `replaces` is given. An empty text takes it off. */
export async function writeDish(vault: Vault, dinnerId: string, from: Role, text: string, replaces?: string): Promise<void> {
  await vault.put('fokusGift', { text: text.trim().slice(0, DISH_MAX), at: new Date().toISOString(), dish: { dinner: dinnerId, from, replaces } });
}

/** An invitation goes with everything that was written on its menu. */
export async function removeDinner(vault: Vault, dinnerId: string): Promise<void> {
  const ids = vault.list('fokusGift').filter((x) => x.data.dish?.dinner === dinnerId).map((x) => x.id);
  if (vault.list('fokusGift').some((x) => x.data.page?.dinner === dinnerId && (x.data.text || x.data.page.photos?.length))) return; // somebody has written in the book
  for (const id of [...ids, dinnerId]) await vault.remove('fokusGift', id);
}
