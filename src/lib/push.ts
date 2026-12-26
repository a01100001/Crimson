'use client';
import { cloudConfigured, sb } from './supabase';
import type { Voice } from './notices';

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
  await save(sub);
}

async function save(sub: PushSubscription): Promise<void> {
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const { error } = await sb().from('push_subscriptions').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
  if (error) throw new Error(error.message);
}

/** 'arrived': it went to the server and came back. 'late': sent, but not seen
 *  here in time. 'local': the server is too old for this, so the phone showed
 *  one by itself, which proves only half of it. */
export type PushTest = 'arrived' | 'late' | 'local';

/** A real notification, all the way round, to this phone and no other. */
export async function testPush(local: { title: string; body: string }, wait = 25_000): Promise<PushTest> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!reg || !sub) throw new Error('err.pushOff');
  await reg.update().catch(() => undefined); // the newest worker knows what a test is
  await save(sub); // the server may have lost this phone
  let back = false;
  const onMsg = (e: MessageEvent) => { back ||= e.data?.type === 'test'; };
  navigator.serviceWorker.addEventListener('message', onMsg);
  try {
    const { data, error } = await sb().functions.invoke('send-push', { body: { test: sub.endpoint } });
    if (error) {
      // before it learnt about tests, the function answered 400: no signalId
      const status = (error as { context?: { status?: number } }).context?.status;
      if (status === 401) throw new Error('err.pushLogin');
      if (status !== 400) throw new Error('err.pushServer');
      await reg.showNotification(local.title, { body: local.body, icon: '/icons/paw-192.png', badge: '/icons/badge-paw-96.png', tag: 'test' });
      return 'local';
    }
    if (!(data as { sent?: number } | null)?.sent) throw new Error('err.pushRefused');
    for (const end = Date.now() + wait; !back && Date.now() < end; ) await new Promise((r) => setTimeout(r, 200));
    return back ? 'arrived' : 'late';
  } finally {
    navigator.serviceWorker.removeEventListener('message', onMsg);
  }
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
  test?: string;
}

export async function writeSwConfig(cfg: { name: string; icon: string; texts: SwTexts; /** no pictures there, so the titles get a small sign */ ios?: boolean; /** lines he may use; [] = keep the neutral text */ pillLines?: string[]; nudgeLines?: string[]; helloLines?: string[]; storyLines?: string[]; storyUntil?: number; /** the story that a line starts when it is tapped */ stories?: Record<string, string>; /** notes with words of their own, and the time that they are for */ special?: { from: number; to: number; line: string; show: string }[]; /** what he says when something comes from the other phone; none = the neutral texts */ voice?: Voice }) {
  try {
    const c = await caches.open('dongu-cfg');
    await c.put('/__sw-config', new Response(JSON.stringify(cfg), { headers: { 'Content-Type': 'application/json' } }));
  } catch {
    /* caches unavailable (private mode) */
  }
}
