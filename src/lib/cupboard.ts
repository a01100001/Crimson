// What has to be in the house before her period: is it there, and who buys it.
// One small record per thing, encrypted like everything else.
//
// The day of the check is worked out on each phone. While she shares her cycle
// it comes a few days before her period. While she doesn't, it is the first of
// the month for both of them, because any other day would tell him her dates.
import { expectedStart, type Prediction } from './cycle';
import { addDays, diffDays, todayLocal, type ISODate } from './dates';
import { withdrawalDays, type PillConfig } from './pill';
import type { Role } from './types';
import type { Vault } from './vault';

export type Stock = 'ok' | 'low' | 'out';
export const STOCKS: Stock[] = ['ok', 'low', 'out'];
export const BASICS = ['pads', 'tampons', 'painkillers'] as const;
export type Basic = (typeof BASICS)[number];
export const isBasic = (x: string): x is Basic => (BASICS as readonly string[]).includes(x);
export const THING_MAX = 40;
export const THINGS_MAX = 12;

export interface CupboardEntry { item: string; /** none: nobody has counted it yet */ state?: Stock; by: Role; /** he has been to the shop */ bought?: boolean; /** not kept in this house */ gone?: boolean }
export interface Thing { item: string; /** what they called it; empty for the three that everybody starts with */ name: string; state?: Stock; by?: Role; at?: string; bought?: boolean }

export function things(vault: Vault): Thing[] {
  const all = new Map(vault.list('fokusGift').flatMap((x) => (x.data.cupboard ? [[x.data.cupboard.item, x.data] as const] : [])));
  const one = (item: string): Thing[] => {
    const d = all.get(item);
    return d?.cupboard!.gone ? [] : [{ item, name: d?.text ?? '', state: d?.cupboard!.state, by: d?.cupboard!.by, at: d?.at, bought: d?.cupboard!.bought }];
  };
  const own = [...all.values()].filter((d) => !isBasic(d.cupboard!.item)).map((d) => d.cupboard!.item).sort();
  return [...BASICS, ...own].flatMap(one);
}
/** The basics that they have thrown out, in case they want one back. */
export const goneBasics = (vault: Vault): Basic[] => { const have = new Set(things(vault).map((t) => t.item)); return BASICS.filter((b) => !have.has(b)); };

const write = (vault: Vault, t: Pick<Thing, 'item' | 'name'>, e: Omit<CupboardEntry, 'item'>) =>
  vault.put('fokusGift', { text: t.name, at: new Date().toISOString(), cupboard: { item: t.item, ...e } }, { naturalKey: `cupboard:${t.item}` });
export const count = (vault: Vault, t: Pick<Thing, 'item' | 'name'>, state: Stock, by: Role) => write(vault, t, { state, by });
export const bought = (vault: Vault, t: Pick<Thing, 'item' | 'name'>, by: Role) => write(vault, t, { state: 'ok', by, bought: true });
export const throwOut = (vault: Vault, t: Pick<Thing, 'item' | 'name'>, by: Role) => write(vault, t, { state: 'ok', by, gone: true });
/** Nobody has counted a new thing yet, so the next check asks for it. */
export async function keep(vault: Vault, name: string, by: Role): Promise<boolean> {
  const n = name.trim().replace(/\s+/g, ' ').slice(0, THING_MAX);
  if (!n || things(vault).length >= THINGS_MAX) return false;
  // the same name is the same thing, on both phones
  await write(vault, { item: `own:${n.toLowerCase()}`, name: n }, { by });
  return true;
}

export const short = (list: Thing[]): Thing[] => list.filter((t) => t.state === 'low' || t.state === 'out');

// ---------------------------------------------------------------- the day

export const AHEAD = 5;
/** Counted this recently, it doesn't have to be counted again. */
const FRESH = 7;
export interface Check { from: ISODate; to: ISODate; why: 'soon' | 'month' }

/** The check that is on, or the next one. `shares`: may both phones know her dates? */
export function checkOf(p: { today: ISODate; shares: boolean; pred?: Prediction; pill?: PillConfig }): Check {
  const { today, shares, pred, pill } = p;
  if (shares && pill?.enabled) {
    const off = withdrawalDays(pill, addDays(today, -1), 70);
    for (let i = 0; i < 69; i++) {
      const d = addDays(today, i);
      if (off.has(d) && !off.has(addDays(d, -1))) return { from: addDays(d, -AHEAD), to: d, why: 'soon' };
    }
  } else if (shares && pred?.hasData && pred.lastStart) {
    // counted from her last one: when she is late the prediction moves on every day, and nobody wants to be asked then
    const next = expectedStart(pred.lastStart, pred.avgCycle);
    // when it could come early, the check does too
    if (diffDays(next, today) <= 14) return { from: addDays(next, -AHEAD - (pred.irregular ? Math.round(pred.spread) : 0)), to: next, why: 'soon' };
  }
  const month = Number(today.slice(8)) > 7 ? `${addDays(`${today.slice(0, 7)}-28`, 5).slice(0, 7)}-01` : `${today.slice(0, 7)}-01`;
  return { from: month, to: addDays(month, 6), why: 'month' };
}

/** What has to be looked at in this check. What is on the list already is waiting for a shop, not for a look. */
export function toCount(list: Thing[], c: Check): Thing[] {
  return list.filter((t) => !t.state || (t.state === 'ok' && diffDays(todayLocal(new Date(t.at!)), c.from) > FRESH));
}
export const isOn = (c: Check, today: ISODate) => c.from <= today && today <= c.to;

/** His phone's two notes about it, at eleven in the morning: on the first day, and once more if nothing has come of it. */
export function notesFor(list: Thing[], c: Check): { date: ISODate; again: boolean }[] {
  const look = toCount(list, c).length > 0;
  return [...(look ? [{ date: c.from, again: false }] : []), ...(look || short(list).length ? [{ date: addDays(c.from, 3), again: true }] : [])];
}
