// Where the castle game keeps things: one record for each of them, one for
// what he puts in the last chest, and a debt in the ledger once she opens it.
// They travel as `fokusGift` records, so the server needs nothing new, and
// they never hold back a pill entry (see LATER_KINDS).
import { freshProgress, merge, type Progress } from '@/game/castle';
import type { Role } from './types';
import type { Vault } from './vault';

const WINS = 'castle:100';
const progressKey = (of: Role) => `castle:progress:${of}`;
const now = () => new Date().toISOString();

export function readProgress(vault: Vault, of: Role): Progress {
  // two copies can only come from two phones that hadn't talked yet
  return vault.list('fokusGift').reduce<Progress>((p, x) => (x.data.castle?.what === 'progress' && x.data.castle.of === of ? merge(p, x.data.castle.progress) : p), freshProgress());
}
export function readPrize(vault: Vault): string {
  return vault.list('fokusGift').find((x) => x.data.castle?.what === 'prize')?.data.text ?? '';
}

let chain: Promise<unknown> = Promise.resolve();
const inTurn = (fn: () => Promise<void>): Promise<void> => {
  const run = chain.then(fn);
  chain = run.catch(() => undefined);
  return run;
};
export const saveProgress = (vault: Vault, of: Role, p: Progress): Promise<void> => inTurn(async () => {
  const had = readProgress(vault, of), next = merge(had, p);
  if (JSON.stringify(had) === JSON.stringify(next)) return;
  await vault.put('fokusGift', { text: '', at: now(), castle: { what: 'progress', of, progress: next } }, { naturalKey: progressKey(of) });
});
export const packChest = (vault: Vault, text: string): Promise<void> => inTurn(async () => {
  await vault.put('fokusGift', { text: text.trim().slice(0, 300), at: now(), castle: { what: 'prize' } }, { naturalKey: 'castle:prize' });
});
/** She has opened it: he owes her what was inside. Once, however often she looks. */
export const openChest = (vault: Vault): Promise<void> => inTurn(async () => {
  const text = readPrize(vault);
  const id = await vault.idFor('reward', WINS);
  if (!text || vault.get('reward', id)) return;
  await vault.put('reward', { round: 0, earnedAt: now(), keptAt: now(), rerolls: 0, text }, { id });
});
export const chestOpened = (vault: Vault): string | undefined => vault.list('reward').find((r) => r.data.text && r.data.round === 0)?.data.text;
