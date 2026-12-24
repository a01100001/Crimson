'use client';
// Fetched in a quiet moment, so a letter also opens without a connection.
import { lazy } from 'react';

const load = () => import('./LettersScreen');
export const Letters = lazy(() => load().then((m) => ({ default: m.LettersScreen })));
export function warmLetters(): void {
  if (navigator.onLine === false) return;
  const go = () => void load().catch(() => undefined);
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(go, { timeout: 15_000 });
  else setTimeout(go, 6000);
}
