'use client';
import { cssVars, isThemeId, THEME_STORAGE_KEY, THEMES } from '@/lib/themes';
import type { ThemeId } from '@/lib/types';

export function readTheme(): ThemeId {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeId(t)) return t;
  } catch {
    /* ignore */
  }
  return 'ay';
}

export function applyTheme(id: ThemeId) {
  const t = THEMES[id];
  const r = document.documentElement;
  r.dataset.theme = id;
  for (const [k, v] of Object.entries(cssVars(t))) r.style.setProperty(k, v);
  r.style.colorScheme = t.dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.screen);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {
    /* ignore */
  }
  // The manifest reads this to pick the Home Screen icon colour.
  document.cookie = `th=${id}; path=/; max-age=31536000; samesite=lax; secure`;
}
