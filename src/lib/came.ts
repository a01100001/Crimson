// The notification she has just tapped, left behind by the service worker.
const CAME = '/__sw-came', UNREAD = '/__sw-unread', FRESH = 5 * 60_000;
/** the ones with a big picture (public/fokus/notes/*-1b.webp) */
export const BIG = ['kiss', 'note', 'read', 'cards', 'sign', 'gift', 'claim', 'jokes', 'test'] as const;
export type BigPic = (typeof BIG)[number];
export interface Came { url: string; pic?: BigPic; line?: string }

export async function takeCame(now = Date.now()): Promise<Came | null> {
  try {
    const c = await caches.open('dongu-cfg'), r = await c.match(CAME);
    if (!r) return null;
    await c.delete(CAME);
    const x = (await r.json()) as Came & { at: number };
    if (!(now - x.at < FRESH) || typeof x.url !== 'string') return null;
    const pic = BIG.find((p) => p === x.pic);
    return { url: x.url, ...(pic && typeof x.line === 'string' ? { pic, line: x.line } : {}) };
  } catch {
    return null;
  }
}

/** She is here, so nothing is unread any more. */
export async function clearBadge(): Promise<void> {
  try {
    await (await caches.open('dongu-cfg')).delete(UNREAD);
    await (navigator as Navigator & { clearAppBadge?: () => Promise<void> }).clearAppBadge?.();
  } catch {
    /* no badge on this phone */
  }
}
