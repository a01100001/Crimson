// Reward catalog for the silhouette meter. rewards.json is the list Ata
// approved (content/rewards-approved.json in the project folder); replace the file to
// change it. Keep ids stable: earned rewards refer to them.
import catalog from './rewards.json';

export interface Reward {
  id: string;
  category: string;
  text: string;
  cost?: string;
}
export interface RewardCategory {
  id: string;
  label_en: string;
}

export const CATEGORIES: RewardCategory[] = catalog.categories;
export const REWARDS: Reward[] = catalog.items;
export const MAX_REROLLS = 3;

export function rewardById(id: string | undefined): Reward | undefined {
  return id ? REWARDS.find((r) => r.id === id) : undefined;
}

/** Random item in a category, avoiding the ones already shown for this reward. */
export function rollReward(category: string, exclude: string[] = [], rand: () => number = secureRandom): Reward | undefined {
  const pool = REWARDS.filter((r) => r.category === category);
  const fresh = pool.filter((r) => !exclude.includes(r.id));
  const from = fresh.length ? fresh : pool;
  return from.length ? from[Math.floor(rand() * from.length)] : undefined;
}

function secureRandom(): number {
  const u = new Uint32Array(1);
  globalThis.crypto.getRandomValues(u);
  return u[0] / 2 ** 32;
}
