// What the other phone may say about what has just happened. The server gets an
// opaque code instead of a word: only the two phones can work out which is which.
import type { Role, Signal } from './types';

/** Whatever isn't here stays "a sign": her buttons, the hot one, letters and the capsule. */
export const HINTS = ['kiss', 'note', 'read', 'cards', 'full', 'wish', 'stock'] as const;
export type Hint = (typeof HINTS)[number];
const OF: Record<string, Hint> = { kiss: 'kiss', note: 'note', letter: 'read', cards: 'cards', wish: 'wish', stock: 'stock' };

export function hintOf(x: Pick<Signal, 'code'> | undefined, kind: string): Hint | undefined {
  if (!x) return undefined;
  // the kiss or note that filled him in rings a second time, as a debt
  if (kind === 'gift' && (x.code === 'kiss' || x.code === 'note')) return 'full';
  if (kind !== 'signal' && kind !== 'gift') return undefined;
  return Object.hasOwn(OF, x.code) ? OF[x.code] : undefined;
}

type Ids = { idFor(kind: 'signal', naturalKey: string): Promise<string> };
export const codeFor = (vault: Ids, h: Hint) => vault.idFor('signal', `push:${h}`);

export interface Voice { lines: Record<string, string[]>; codes: Record<string, string> }

/** His lines for this phone, and what the codes stand for. */
export async function voiceFor(vault: Ids, role: Role, lines: Record<string, string[]>): Promise<Voice> {
  const out: Voice = { lines: {}, codes: {} }, mine = `push.to.${role === 'partner' ? 'him' : 'her'}.`;
  for (const [k, v] of Object.entries(lines)) {
    if (k.startsWith(mine)) out.lines[k.slice(mine.length)] = v;
    else if (/^push\.to\.[a-z]+$/.test(k)) out.lines[k.slice(8)] = v;
  }
  // the names that the worker uses
  if (out.lines.sign) { out.lines.signal = out.lines.sign; delete out.lines.sign; }
  if (out.lines.bell) { out.lines.reminder = out.lines.bell; delete out.lines.bell; }
  for (const h of HINTS) out.codes[await codeFor(vault, h)] = h;
  return out;
}
