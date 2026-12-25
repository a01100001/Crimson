'use client';
// Getting onto the home screen. In the browser the app is only a tab, and a tab
// gets closed; on an iPhone the app on the home screen also has a memory of its
// own, so signing in has to wait until she is in there.
import { isIos, isStandalone } from './push';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
const W = () => window as unknown as { __install?: InstallPrompt };

/** She came in through the code on the card: this is the second phone, and it's hers. */
export const invited = (): boolean => /[?&]join\b/.test(location.search) || /(?:^|; )join=1/.test(document.cookie);

export const isPhone = (): boolean => isIos() || /Android/.test(navigator.userAgent);
export const wantsHome = (): boolean => isPhone() && !isStandalone();

export const canInstall = (): boolean => !!W().__install;
/** The phone's own question. True once she has said yes to it. */
export async function install(): Promise<boolean> {
  const p = W().__install;
  if (!p) return false;
  W().__install = undefined; // it works once
  await p.prompt();
  return (await p.userChoice).outcome === 'accepted';
}
