'use client';
// App lock: Face ID / Touch ID / fingerprint through WebAuthn (platform
// authenticator), or a PIN. This is a privacy screen on top of the phone's
// own lock; the data itself is protected by encryption.

import { APP_NAME } from './content';
import { b64, randomBytes, unb64 } from './crypto';

export interface LockConfig {
  kind: 'none' | 'bio' | 'pin';
  credId?: string;
  pinSalt?: string;
  pinHash?: string;
  pinLen?: number;
  afterMs: number; // lock again after this long in the background
}

const KEY = 'dongu.lock';
const FAILS = 'dongu.lock.fails';

export function getLock(): LockConfig {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as LockConfig;
  } catch {
    /* ignore */
  }
  return { kind: 'none', afterMs: 120_000 };
}

export function setLock(c: LockConfig) {
  localStorage.setItem(KEY, JSON.stringify(c));
}

export async function bioAvailable(): Promise<boolean> {
  try {
    return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
  } catch {
    return false;
  }
}

export async function enrollBio(): Promise<string> {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: APP_NAME, id: location.hostname },
      user: { id: randomBytes(16), name: APP_NAME, displayName: APP_NAME },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
      attestation: 'none',
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error('err.cancelled');
  return b64(cred.rawId);
}

export async function unlockBio(credId: string): Promise<boolean> {
  try {
    const res = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [{ type: 'public-key', id: unb64(credId) }],
        userVerification: 'required',
        timeout: 60_000,
      },
    });
    return !!res;
  } catch {
    return false;
  }
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: 150_000 }, base, 256);
  return b64(bits);
}

export async function makePin(pin: string): Promise<Pick<LockConfig, 'pinSalt' | 'pinHash' | 'pinLen'>> {
  if (!/^\d{4,8}$/.test(pin)) throw new Error('err.pin');
  const pinSalt = b64(randomBytes(16));
  return { pinSalt, pinHash: await hashPin(pin, pinSalt), pinLen: pin.length };
}

/** Returns ms to wait before the next try (0 = ok to try). */
export function pinCooldown(): number {
  const f = JSON.parse(localStorage.getItem(FAILS) ?? '{"n":0,"at":0}') as { n: number; at: number };
  if (f.n < 5) return 0;
  const wait = Math.min(300_000, 30_000 * 2 ** (f.n - 5));
  return Math.max(0, f.at + wait - Date.now());
}

export async function checkPin(c: LockConfig, pin: string): Promise<boolean> {
  if (!c.pinSalt || !c.pinHash || pinCooldown() > 0) return false;
  const ok = (await hashPin(pin, c.pinSalt)) === c.pinHash;
  const f = JSON.parse(localStorage.getItem(FAILS) ?? '{"n":0,"at":0}') as { n: number; at: number };
  localStorage.setItem(FAILS, JSON.stringify(ok ? { n: 0, at: 0 } : { n: f.n + 1, at: Date.now() }));
  return ok;
}
