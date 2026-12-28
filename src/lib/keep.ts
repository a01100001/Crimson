'use client';
// Keeping her log on the phone for years, with no server and no internet.
//
// The log lives in this phone's own storage (IndexedDB). A phone may clear a
// web app's storage when it runs out of space, unless the app has asked to
// keep it ("persistent storage"). Phones answer that question by themselves:
// an iPhone usually says yes to an app opened from the Home Screen, a browser
// tab often hears no. Asking costs nothing and never shows a prompt on iPhone.

export type Kept = 'kept' | 'maybe' | 'unknown';

export async function keptState(): Promise<Kept> {
  try {
    const st = navigator.storage;
    if (!st?.persisted) return 'unknown';
    return (await st.persisted()) ? 'kept' : 'maybe';
  } catch {
    return 'unknown';
  }
}

/** Asks once per opening; quiet when the phone says no or has no such thing. */
export async function askToKeep(): Promise<Kept> {
  try {
    const st = navigator.storage;
    if (!st?.persist) return 'unknown';
    if (await st.persisted?.()) return 'kept';
    return (await st.persist()) ? 'kept' : 'maybe';
  } catch {
    return 'unknown';
  }
}

/** How much this app keeps on the phone, in MB, if the phone says. */
export async function usedMB(): Promise<number | undefined> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e?.usage === undefined ? undefined : Math.round(e.usage / 1e5) / 10;
  } catch {
    return undefined;
  }
}

/** Opened from the Home Screen rather than in a browser tab. */
export function onHomeScreen(): boolean {
  try {
    return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}

const LAST = 'dongu.logCopy';
export const lastCopy = (): string | undefined => {
  try {
    return localStorage.getItem(LAST) ?? undefined;
  } catch {
    return undefined;
  }
};
export const markCopy = (day: string) => {
  try {
    localStorage.setItem(LAST, day);
  } catch {
    /* a full phone: the file was still made */
  }
};

/** Hands a file to her: the share sheet where there is one (an iPhone app from the
 * Home Screen can't download), a plain download otherwise. */
export async function handOver(name: string, text: string, type: string): Promise<'shared' | 'saved' | 'cancelled'> {
  const file = typeof File === 'function' ? new File([text], name, { type }) : undefined;
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (file && nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: name });
      return 'shared';
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'cancelled';
      // anything else: fall through to the download
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return 'saved';
}
