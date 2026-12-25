'use client';
import { ar } from './ar';
import { en, type Strings } from './en';

export type Lang = 'en' | 'ar';
export const LANGS: Record<Lang, Strings> = { en, ar };
const KEY = 'dongu.lang';

export function readLang(): Lang {
  try {
    const l = localStorage.getItem(KEY);
    if (l === 'en' || l === 'ar') return l;
  } catch {
    /* ignore */
  }
  return 'en';
}

export function applyLang(l: Lang) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = l === 'ar' ? 'ar-LY' : 'en';
  document.documentElement.dir = LANGS[l].meta.dir;
}

/** "{n} days" + {n: 3} -> "3 days" */
export function fmt(s: string, vars: Record<string, string | number> = {}): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** What the server says is not written for her: some of it is Turkish, some of it is about security purposes. */
const SERVER: [RegExp, string][] = [
  [/^Davet kodu geçersiz/, 'err.invite'],
  [/^Bu hesap zaten/, 'err.member'],
  [/^Bu çift zaten/, 'err.full'],
  [/^Giriş gerekli/, 'err.signIn'],
  [/^Çift bulunamadı/, 'err.noCouple'],
  [/only request this after/, 'err.tooSoon'],
  [/^(Failed to fetch|Load failed|NetworkError)/, 'err.offline'],
];
export const errorKey = (e: unknown): string => {
  const m = e instanceof Error ? e.message : String(e);
  return SERVER.find(([r]) => r.test(m))?.[1] ?? m;
};

export function errorText(s: Strings, e: unknown): string {
  const m = errorKey(e);
  if (m === 'err.tooSoon') return fmt(s.errors[m], { n: String(e).match(/after (\d+)/)?.[1] ?? 60 });
  return (s.errors as Record<string, string>)[m] ?? (m.startsWith('err.') ? s.errors['err.generic'] : m);
}

function utcDate(d: string) {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, day, 12));
}

export function dateLong(s: Strings, d: string): string {
  return new Intl.DateTimeFormat(s.meta.locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(utcDate(d));
}
export function dateShort(s: Strings, d: string): string {
  return new Intl.DateTimeFormat(s.meta.locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(utcDate(d));
}
export function monthTitle(s: Strings, y: number, m0: number): string {
  return new Intl.DateTimeFormat(s.meta.locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m0, 15)));
}
export function weekdaysShort(s: Strings): string[] {
  // 2024-01-01 was a Monday
  return Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(s.meta.locale, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i, 12))));
}
export function timeAgo(s: Strings, iso: string): string {
  return new Intl.DateTimeFormat(s.meta.locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

export { en, ar };
export type { Strings };
