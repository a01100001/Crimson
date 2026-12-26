// What does her good on a bad day: to watch, to hear, to do. Both of them add
// to it; what the app knows by itself fills the gaps (components/care/words.ts).
import type { LoveNote, Role } from './types';
import type { Vault } from './vault';

export const KINDS = ['watch', 'hear', 'do'] as const;
export type Kind = (typeof KINDS)[number];
export type When = LoveNote['when'];
export const WHENS: When[] = ['any', 'pms', 'period'];
export const TIP_MAX = 140;
export interface ComfortEntry { kind: Kind; when: When; from: Role; link?: string }
export interface Tip { id: string; text: string; at: string; kind: Kind; when: When; from: Role; link?: string }

/** Only a plain https address; anything else is nothing at all. */
export function safeLink(raw: string): string | undefined {
  const t = raw.trim();
  if (!t || t.length > 500 || /\s/.test(t)) return undefined;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
    return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.') ? u.href : undefined;
  } catch {
    return undefined;
  }
}

export function comforts(vault: Vault): Tip[] {
  return vault.list('fokusGift')
    .flatMap((x) => (x.data.comfort && x.data.text ? [{ id: x.id, text: x.data.text, at: x.data.at, ...x.data.comfort, link: x.data.comfort.link && safeLink(x.data.comfort.link) }] : []))
    .sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
}
export async function addComfort(vault: Vault, text: string, e: ComfortEntry): Promise<void> {
  const { link, ...rest } = e;
  await vault.put('fokusGift', { text: text.trim().slice(0, TIP_MAX), at: new Date().toISOString(), comfort: { ...rest, ...(link ? { link } : {}) } });
}

/** Which of them fit: on any day only the ones for any day, on a hard one the ones for that as well. */
export const fits = <T extends { when: When }>(list: T[], when: When): T[] => list.filter((x) => x.when === when || x.when === 'any').sort((a, b) => Number(b.when === when) - Number(a.when === when));

/** One a day, theirs before the app's, and the next one with every tap. */
export function oneFor<T>(theirs: T[], ours: T[], day: number, turn: number): T | undefined {
  const spin = (l: T[]) => l.map((_, i) => l[(i + day) % l.length]);
  const all = [...spin(theirs), ...spin(ours)];
  return all.length ? all[turn % all.length] : undefined;
}

// ---- "new from him", on her phone alone
const SEEN = 'dongu.comfortSeen';
export function seenUntil(): string {
  try {
    return localStorage.getItem(SEEN) ?? '';
  } catch {
    return '';
  }
}
export function markSeen(): void {
  try {
    localStorage.setItem(SEEN, new Date().toISOString());
  } catch {
    /* then they stay new */
  }
}
