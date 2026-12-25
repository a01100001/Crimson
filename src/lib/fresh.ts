'use client';
/** the build this page was loaded with; empty on a developer's machine */
export const BUILD = process.env.NEXT_PUBLIC_BUILD ?? '';

/** Is there a newer one? Not knowing (no internet, an odd answer) counts as no. */
export async function newerBuild(mine = BUILD): Promise<boolean> {
  if (!mine) return false;
  try {
    const r = await fetch('/version', { cache: 'no-store' });
    const live = r.ok ? ((await r.json()) as { build?: unknown }).build : '';
    return typeof live === 'string' && !!live && live !== mine;
  } catch {
    return false;
  }
}

/** The newest worker first, then the newest page. Nothing that is stored here is touched. */
export async function refresh(): Promise<void> {
  const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  await reg?.update().catch(() => undefined);
  location.reload();
}
