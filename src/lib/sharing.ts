// What he sees of her cycle is hers to decide, and until she has decided it's
// nothing. Three answers: everything, one colour a day for the blanket, or none.
//
// It isn't a curtain on his screen. Unless she has said "everything", his phone
// doesn't fetch these records, doesn't keep them, and throws away what it had;
// the database (20261225000000_sharing.sql) doesn't hand them to him either.
//
// The honest limit: both phones share one passphrase, so whoever runs the
// database and knows the passphrase could dig for it. The app never will.
import type { Yarn } from './blanket';
import type { ISODate } from './dates';
import type { RecordKind, RecordMap, SharedPrefs } from './types';
import type { Vault } from './vault';

export type Sees = 'all' | 'colours' | 'none';
export const SEES: Sees[] = ['all', 'colours', 'none'];
/** Written by her phone only. */
export interface Choice { sees: Sees; at: string }

/** Her cycle, her pill, her moods and notes, and the jokes picked to go with them. */
export const PRIVATE_KINDS: ReadonlySet<RecordKind> = new Set<RecordKind>(['period', 'log', 'doseEvent', 'jokeState']);

/** Is this the record that holds her answer? It travels as a second 'prefs' record. */
export const asChoice = (kind: RecordKind, data: unknown): Choice | undefined => {
  const d = data as Partial<Choice> | null;
  return kind === 'prefs' && d && typeof d.at === 'string' && SEES.includes(d.sees as Sees) ? (d as Choice) : undefined;
};
export function choiceOf(vault: Vault): Choice | undefined {
  for (const x of vault.list('prefs')) {
    const c = asChoice('prefs', x.data);
    if (c) return c;
  }
}
export async function writeChoice(vault: Vault, sees: Sees): Promise<void> {
  const c: Choice = { sees, at: new Date().toISOString() };
  await vault.put('prefs', c as unknown as RecordMap['prefs'], { naturalKey: 'sees' });
}

// ---------------------------------------------------------------- her own settings

/** These say as much about her as the calendar does, so they don't sit with the shared settings. */
export const OWN_KEYS = ['pill', 'defaultCycle', 'defaultPeriod', 'luteal'] as const;
export type OwnPrefs = Partial<Pick<SharedPrefs, (typeof OWN_KEYS)[number]>>;
const isOwn = (k: string) => (OWN_KEYS as readonly string[]).includes(k);

export function splitPrefs(p: Partial<SharedPrefs>): { own: OwnPrefs; shared: Partial<SharedPrefs> } {
  const e = Object.entries(p);
  return { own: Object.fromEntries(e.filter(([k]) => isOwn(k))), shared: Object.fromEntries(e.filter(([k]) => !isOwn(k))) };
}
export const ownOf = (vault: Vault): OwnPrefs => vault.list('period').find((x) => x.data.own)?.data.own ?? {};
/** A 'period' record without a start, so that every rule about her periods covers it too. */
export async function writeOwn(vault: Vault, p: OwnPrefs): Promise<void> {
  await vault.put('period', { start: '', own: { ...ownOf(vault), ...p } }, { naturalKey: 'own' });
}

// ---------------------------------------------------------------- only the colours

/** One colour a day and the day it began. No moods, no words. */
export interface Colours { start?: ISODate; days: Record<ISODate, Yarn> }
const find = (vault: Vault) => vault.list('prefs').find((x) => (x.data as { colours?: Colours }).colours);
export const coloursOf = (vault: Vault): Colours | undefined => (find(vault)?.data as { colours?: Colours } | undefined)?.colours;
/** Keeps them in step with her log, and takes them away when they aren't his any more. */
export async function writeColours(vault: Vault, c: Colours | undefined): Promise<void> {
  const old = find(vault);
  if (!c) return old && vault.remove('prefs', old.id);
  const colours: Colours = { start: c.start, days: Object.fromEntries(Object.entries(c.days).sort(([a], [b]) => a.localeCompare(b))) };
  if (JSON.stringify(coloursOf(vault)) === JSON.stringify(colours)) return;
  await vault.put('prefs', { colours } as unknown as RecordMap['prefs'], { naturalKey: 'colours' });
}
