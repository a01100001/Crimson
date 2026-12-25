'use client';
import { cloudConfigured, sb } from './supabase';

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

export function pushSupported(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export function isIos(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

/** iOS only delivers web push to apps added to the Home Screen (iOS 16.4+). */
export function needsInstallForPush(): boolean {
  return isIos() && !isStandalone();
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | undefined> {
  if (!('serviceWorker' in navigator)) return undefined;
  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  } catch {
    return undefined;
  }
}

function urlB64ToBytes(s: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const b = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

export function pushReady(): boolean {
  return cloudConfigured && !!VAPID;
}

export async function currentPushState(): Promise<'on' | 'off' | 'denied' | 'unsupported'> {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  return sub ? 'on' : 'off';
}

export async function enablePush(): Promise<void> {
  if (!pushSupported()) throw new Error('err.pushUnsupported');
  if (!pushReady()) throw new Error('err.pushNotReady');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('err.pushDenied');
  const reg = (await registerServiceWorker()) ?? (await navigator.serviceWorker.ready);
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToBytes(VAPID) }));
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const { error } = await sb().from('push_subscriptions').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
  if (error) throw new Error(error.message);
}

export async function disablePush(): Promise<void> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    if (cloudConfigured) await sb().from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
    await sub.unsubscribe();
  }
}

/** The service worker reads this to show neutral titles and the right icon. */
export interface SwTexts {
  signal: string;
  gift: string;
  sos: string;
  claim: string;
  reminder: string;
  pill?: string;
  fokus?: string;
}

export async function writeSwConfig(cfg: { name: string; icon: string; texts: SwTexts; /** lines he may use; [] = keep the neutral text */ pillLines?: string[]; nudgeLines?: string[]; helloLines?: string[]; storyLines?: string[]; storyUntil?: number; /** the story that a line starts when it is tapped */ stories?: Record<string, string> }) {
  try {
    const c = await caches.open('dongu-cfg');
    await c.put('/__sw-config', new Response(JSON.stringify(cfg), { headers: { 'Content-Type': 'application/json' } }));
  } catch {
    /* caches unavailable (private mode) */
  }
}
