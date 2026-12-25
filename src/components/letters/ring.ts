import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';

/** She has read a letter, so he knows: that she did, not which one. Once for each letter. */
export async function tellHim(vault: Vault, opened: string): Promise<void> {
  const id = await vault.idFor('signal', `read:${opened}`);
  if (vault.get('signal', id)) return;
  await vault.put('signal', { code: 'letter', at: new Date().toISOString(), from: 'tracker' }, { id });
  if (vault.online) await vault.notifyPartner(id, 'signal').catch(() => undefined);
}

const QUIET = 6 * 3_600_000;
/**
 * Lets the other phone know, with the same neutral line as always: not what it
 * is, and never what is written on an envelope. Somebody who seals five in one
 * evening rings once.
 */
export async function ringOther(vault: Vault, me: Role, what: 'letters' | 'capsule'): Promise<void> {
  const id = await vault.idFor('signal', `ring:${what}:${me}`), last = vault.get('signal', id);
  if (last && Date.now() - Date.parse(last.at) < QUIET) return;
  await vault.put('signal', { code: what, at: new Date().toISOString(), from: me }, { id });
  if (vault.online) await vault.notifyPartner(id, 'gift').catch(() => undefined);
}
