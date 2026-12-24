// The guest book of their restaurant: one page an evening, a sentence from
// each of them, photos, and the bill. It has to last for years, so nothing in
// here is ever overwritten by the other phone.
import type { ISODate } from './dates';
import type { Dinner, Role } from './types';
import { photoId, type Vault } from './vault';

export interface Page { text: string; photos: string[] }
export type Currency = 'kisses' | 'massage' | 'breakfast' | 'dishes';
export interface Iou { id: string; dinner: string; owes: Role; what: Currency; n: number; at: string; paidAt?: string }
export interface Evening {
  id: string;
  dinner: Dinner;
  /** when it was written down */
  at: string;
  pages: Partial<Record<Role, Page>>;
}
export const PHOTOS_EACH = 6;
/** Roughly 370 KB each on the server, which has room for 500 MB in all. */
export const PHOTOS_MANY = 1000;

export const isOver = (d: Dinner, today: ISODate, minutes: number): boolean => {
  if (d.date !== today) return d.date < today;
  const [h, m] = (d.time || '20:00').split(':').map(Number);
  return minutes >= h * 60 + (m || 0) + 45; // give them time to sit down
};

/** Every evening that has been, newest first. */
export function readBook(vault: Vault, today: ISODate, minutes: number): Evening[] {
  const all = vault.list('fokusGift');
  const pages = new Map<string, Evening['pages']>();
  for (const x of all) {
    const p = x.data.page;
    if (!p) continue;
    pages.set(p.dinner, { ...pages.get(p.dinner), [p.from]: { text: x.data.text, photos: p.photos ?? [] } });
  }
  return all
    .filter((x) => x.data.dinner && (isOver(x.data.dinner, today, minutes) || pages.has(x.id)))
    .map((x) => ({ id: x.id, dinner: x.data.dinner!, at: x.data.at, pages: pages.get(x.id) ?? {} }))
    .sort((a, b) => b.dinner.date.localeCompare(a.dinner.date) || b.at.localeCompare(a.at));
}

// One write to a page at a time, so that a photo and a sentence saved in the
// same moment don't lose each other.
let chain: Promise<unknown> = Promise.resolve();
const change = (vault: Vault, dinner: string, from: Role, fn: (p: Page) => Page): Promise<void> => {
  const run = chain.then(async () => {
    const id = await vault.idFor('fokusGift', `page:${dinner}:${from}`);
    const cur = vault.get('fokusGift', id);
    const p = fn({ text: cur?.text ?? '', photos: cur?.page?.photos ?? [] });
    await vault.put('fokusGift', { text: p.text, at: cur?.at ?? new Date().toISOString(), page: { dinner, from, photos: p.photos } }, { id });
  });
  chain = run.catch(() => undefined);
  return run;
};
export const writePage = (vault: Vault, dinner: string, from: Role, text: string) => change(vault, dinner, from, (p) => ({ ...p, text: text.trim().slice(0, 300) }));

export async function addPhoto(vault: Vault, dinner: string, from: Role, dataUrl: string): Promise<void> {
  // The photo first: a page must never point at something that wasn't saved.
  const id = await vault.put('fokusImage', { dataUrl, at: new Date().toISOString(), from }, { id: photoId() });
  await change(vault, dinner, from, (p) => ({ ...p, photos: [...p.photos, id].slice(0, PHOTOS_EACH) }));
}
export async function removePhoto(vault: Vault, dinner: string, from: Role, id: string): Promise<void> {
  await change(vault, dinner, from, (p) => ({ ...p, photos: p.photos.filter((x) => x !== id) }));
  await vault.remove('fokusImage', id);
}
/** An evening from before the app, or one that nobody was invited to. */
export const addEvening = (vault: Vault, date: ISODate): Promise<string> => vault.put('fokusGift', { text: '', at: new Date().toISOString(), dinner: { date, time: '20:00', menu: [], arrives: date } });

// ---- the bill
export function readIous(vault: Vault): Iou[] {
  return vault.list('fokusGift').filter((x) => x.data.iou).map((x) => ({ id: x.id, at: x.data.at, ...x.data.iou! })).sort((a, b) => b.at.localeCompare(a.at));
}
export async function signBill(vault: Vault, dinner: string, owes: Role, what: Currency, n: number): Promise<void> {
  const id = await vault.idFor('fokusGift', `iou:${dinner}:${owes}`);
  if (vault.get('fokusGift', id)) return;
  await vault.put('fokusGift', { text: '', at: new Date().toISOString(), iou: { dinner, owes, what, n } }, { id });
}
export async function settle(vault: Vault, id: string): Promise<void> {
  const x = vault.get('fokusGift', id);
  if (x?.iou && !x.iou.paidAt) await vault.put('fokusGift', { ...x, iou: { ...x.iou, paidAt: new Date().toISOString() } }, { id });
}
