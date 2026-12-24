'use client';
// The game is loaded only when somebody plays, so it doesn't weigh on the
// first screen. `warmCastle` fetches it in a quiet moment while there is a
// connection; after that it opens offline too.
import { lazy } from 'react';

const load = () => import('./CastleGame');
export const Castle = lazy(() => load().then((m) => ({ default: m.CastleGame })));
export function warmCastle(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const go = () => {
    void load().catch(() => undefined);
    for (const f of ['brag', 'laugh', 'sad', 'stare', 'think', 'peek', 'listen']) void fetch(`/fokus/faces/${f}.webp`).catch(() => undefined);
  };
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(go, { timeout: 8000 });
  else setTimeout(go, 3000);
}
