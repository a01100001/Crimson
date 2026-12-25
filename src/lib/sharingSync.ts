'use client';
// Her answer, told to the database as well: a yes or a no, and nothing else.
import { choiceOf, writeChoice, type Sees } from './sharing';
import { sb } from './supabase';
import type { Vault } from './vault';

const KEY = 'dongu.sees';
const told = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** False when the database hasn't had its update yet; his phone keeps to her answer without it. */
async function tell(on: boolean): Promise<boolean> {
  const { error } = await sb().rpc('share_cycle', { p_on: on });
  if (error?.code === 'PGRST202') return false;
  if (error) throw new Error('err.offline');
  localStorage.setItem(KEY, String(on));
  return true;
}

export async function chooseSees(vault: Vault, sees: Sees, cloud: boolean): Promise<void> {
  // Opening it needs the database first: his phone asks for everything as soon as it hears.
  if (cloud && sees === 'all') await tell(true);
  await writeChoice(vault, sees);
  // Closing it never waits for anything. If this doesn't get through, the next start does it.
  if (cloud && sees !== 'all') await tell(false).catch(() => undefined);
}

/** Once per start: whatever didn't get through last time. */
export async function settleSees(vault: Vault): Promise<void> {
  const c = choiceOf(vault);
  if (!c || told() === String(c.sees === 'all')) return;
  if ((await tell(c.sees === 'all')) && c.sees === 'all') await writeChoice(vault, 'all'); // so that his phone asks again
}
