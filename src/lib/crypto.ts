// Client-side encryption. Every health record is encrypted on the phone
// before it is stored anywhere (IndexedDB or Supabase). The key is derived
// from a passphrase that only the two of you know; it never leaves the device
// and is kept as a non-extractable CryptoKey.

const PBKDF2_ITERATIONS = 600_000; // OWASP 2023 recommendation for PBKDF2-SHA256
const enc = new TextEncoder();
const dec = new TextDecoder();

export interface Keys {
  aes: CryptoKey; // AES-256-GCM, encrypt/decrypt
  mac: CryptoKey; // HMAC-SHA256, deterministic record ids
}

export interface Sealed {
  iv: string; // base64
  ct: string; // base64
}

function subtle(): SubtleCrypto {
  const s = globalThis.crypto?.subtle;
  if (!s) throw new Error('err.noCrypto');
  return s;
}

export function b64(bytes: ArrayBuffer | Uint8Array): string {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}

export function unb64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const u = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}

export function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  const u = new Uint8Array(new ArrayBuffer(n));
  globalThis.crypto.getRandomValues(u);
  return u;
}

export function newSalt(): string {
  return b64(randomBytes(16));
}

export function randomId(): string {
  return Array.from(randomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function deriveKeys(passphrase: string, saltB64: string, iterations = PBKDF2_ITERATIONS): Promise<Keys> {
  const normalized = passphrase.normalize('NFKC');
  if (normalized.length < 8) throw new Error('err.passShort');
  const s = subtle();
  const base = await s.importKey('raw', enc.encode(normalized), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(
    await s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(saltB64), iterations }, base, 512),
  );
  const aes = await s.importKey('raw', bits.slice(0, 32), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  const mac = await s.importKey('raw', bits.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  bits.fill(0);
  return { aes, mac };
}

/** Encrypts a JSON value. `aad` binds the ciphertext to its record id + kind. */
export async function seal(keys: Keys, value: unknown, aad: string): Promise<Sealed> {
  const iv = randomBytes(12);
  const ct = await subtle().encrypt(
    { name: 'AES-GCM', iv, additionalData: enc.encode(aad) },
    keys.aes,
    enc.encode(JSON.stringify(value)),
  );
  return { iv: b64(iv), ct: b64(ct) };
}

export async function open<T = unknown>(keys: Keys, sealed: Sealed, aad: string): Promise<T> {
  const pt = await subtle().decrypt(
    { name: 'AES-GCM', iv: unb64(sealed.iv), additionalData: enc.encode(aad) },
    keys.aes,
    unb64(sealed.ct),
  );
  return JSON.parse(dec.decode(pt)) as T;
}

/** For big things (a song): the bytes themselves, with the iv in front. No text in between, so it stays as small as it was. */
export async function sealBytes(keys: Keys, bytes: Uint8Array<ArrayBuffer>, aad: string): Promise<Uint8Array<ArrayBuffer>> {
  const iv = randomBytes(12);
  const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(aad) }, keys.aes, bytes));
  const out = new Uint8Array(new ArrayBuffer(12 + ct.length));
  out.set(iv);
  out.set(ct, 12);
  return out;
}
export async function openBytes(keys: Keys, box: Uint8Array<ArrayBuffer>, aad: string): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: box.slice(0, 12), additionalData: enc.encode(aad) }, keys.aes, box.slice(12)));
}

/**
 * Deterministic, opaque id for records that have a natural key (a date).
 * The server sees only this hash, never the date itself.
 */
export async function stableId(keys: Keys, kind: string, naturalKey: string): Promise<string> {
  const sig = new Uint8Array(await subtle().sign('HMAC', keys.mac, enc.encode(`${kind}:${naturalKey}`)));
  return Array.from(sig.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

const CHECK_TEXT = 'dongu-ok';

/** A small encrypted value stored with the couple so a wrong passphrase is caught at once. */
export async function makeCheck(keys: Keys): Promise<Sealed> {
  return seal(keys, CHECK_TEXT, 'check');
}

export async function verifyCheck(keys: Keys, check: Sealed): Promise<boolean> {
  try {
    return (await open<string>(keys, check, 'check')) === CHECK_TEXT;
  } catch {
    return false;
  }
}
