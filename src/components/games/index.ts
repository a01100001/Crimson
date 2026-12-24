'use client';
// Loaded only when somebody wants to play, and fetched in a quiet moment
// before that, so the first screen stays light and it all opens offline.
import { lazy } from 'react';

const load = () => import('./GamesScreen');
export const Games = lazy(() => load().then((m) => ({ default: m.GamesScreen })));
export function warmGames(): void {
  if (navigator.onLine === false) return;
  const go = () => void load().catch(() => undefined);
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(go, { timeout: 12_000 });
  else setTimeout(go, 5000);
}
