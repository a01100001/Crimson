'use client';
// Is he sitting with her tonight? Her phone only.
import type { FokusState } from '@/fokus/brain';
import { eveningOf, nodsOff, stays, type Scenes } from '@/fokus/evening';
import { eveningsOf, isEvening } from '@/lib/evenings';
import type { Vault } from '@/lib/vault';

export function eveningNow(vault: Vault, her: boolean, state: FokusState, now = new Date()) {
  if (!her) return {};
  const e = eveningsOf(vault);
  const s = stays(state, now, (d) => isEvening(e, d), (d) => vault.list('fokusGift').some((g) => g.data.dinner?.date === d));
  return { stays: s, evening: s === 'now' ? eveningOf(now) : undefined, dozing: s === 'now' && nodsOff(now) };
}
let loading: Promise<Scenes> | undefined;
/** Only loaded on an evening that needs them. */
export const loadScenes = () => (loading ??= import('@/fokus/data/evenings.json').then((x) => x.default as unknown as Scenes).catch((e) => { loading = undefined; throw e; }));
