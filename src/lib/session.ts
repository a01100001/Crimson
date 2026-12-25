'use client';
// Setup, unlock and reset. Holds the role, mode and the passphrase-derived
// keys (as non-extractable CryptoKeys in IndexedDB, never as raw bytes).

import { deriveKeys, makeCheck, newSalt, verifyCheck, type Keys, type Sealed } from './crypto';
import { idbKV, wipeLocal } from './kv-idb';
import { cloudConfigured, coupleInfo, sb, supabaseRemote } from './supabase';
import type { Role } from './types';
import { Vault } from './vault';

export interface Meta {
  v: 1;
  role: Role;
  mode: 'local' | 'cloud';
  salt: string;
  check: Sealed;
  coupleId?: string;
  userId?: string;
  email?: string;
}

const META = 'meta';
const KEYS = 'keys';

export async function loadMeta(): Promise<Meta | undefined> {
  return idbKV.get<Meta>(META);
}

export async function loadKeys(): Promise<Keys | undefined> {
  return idbKV.get<Keys>(KEYS);
}

async function save(meta: Meta, keys: Keys) {
  await idbKV.set(KEYS, keys);
  await idbKV.set(META, meta);
}

export async function openVault(meta: Meta, keys: Keys): Promise<Vault> {
  const remote = meta.mode === 'cloud' && meta.coupleId && meta.userId ? supabaseRemote(meta.coupleId, meta.userId) : undefined;
  const v = new Vault(idbKV, keys, remote, { his: meta.role === 'partner' });
  await v.load();
  if (remote) {
    v.startLive();
    void v.sync();
  }
  return v;
}

export async function setupLocal(role: Role, passphrase: string): Promise<Meta> {
  const salt = newSalt();
  const keys = await deriveKeys(passphrase, salt);
  const meta: Meta = { v: 1, role, mode: 'local', salt, check: await makeCheck(keys) };
  await save(meta, keys);
  return meta;
}

// ---------------------------------------------------------------- cloud

export async function sendLoginCode(email: string, opts: { known?: boolean } = {}): Promise<void> {
  const { error } = await sb().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: !opts.known } });
  if (error) throw new Error(error.message);
}

export async function verifyLoginCode(email: string, code: string): Promise<string> {
  const { data, error } = await sb().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  if (error || !data.user) throw new Error('err.code');
  return data.user.id;
}

export async function currentUserId(): Promise<string | undefined> {
  if (!cloudConfigured) return undefined;
  const { data } = await sb().auth.getUser();
  return data.user?.id;
}

/** First phone: makes the couple and returns the invite code for the second phone. */
export async function createCouple(role: Role, passphrase: string, email: string): Promise<{ meta: Meta; inviteCode: string }> {
  const userId = await currentUserId();
  if (!userId) throw new Error('err.signIn');
  const salt = newSalt();
  const keys = await deriveKeys(passphrase, salt);
  const check = await makeCheck(keys);
  const { data, error } = await sb().rpc('create_couple', { p_salt: salt, p_check_iv: check.iv, p_check_ct: check.ct, p_role: role });
  if (error) throw new Error(error.message);
  const row = (data as { couple_id: string; invite_code: string }[])[0];
  const meta: Meta = { v: 1, role, mode: 'cloud', salt, check, coupleId: row.couple_id, userId, email };
  await save(meta, keys);
  return { meta, inviteCode: row.invite_code };
}

/** Second phone: joins with the code and the same passphrase. */
export async function joinCouple(code: string, role: Role, passphrase: string, email: string): Promise<Meta> {
  const userId = await currentUserId();
  if (!userId) throw new Error('err.signIn');
  // The code works once, and it may have worked already: the passphrase was wrong that time.
  const mine = await coupleInfo();
  if (mine) return finishWithPassphrase(mine, passphrase, userId, email);
  const { data, error } = await sb().rpc('join_couple', { p_code: code, p_role: role });
  if (error) throw new Error(error.message);
  const row = (data as { couple_id: string; salt: string; check_iv: string; check_ct: string }[])[0];
  return finishWithPassphrase({ couple_id: row.couple_id, salt: row.salt, check_iv: row.check_iv, check_ct: row.check_ct, my_role: role }, passphrase, userId, email);
}

/** Same account on a new phone (or after reinstall). */
export async function rejoinExisting(passphrase: string, email: string): Promise<Meta> {
  const userId = await currentUserId();
  if (!userId) throw new Error('err.signIn');
  const info = await coupleInfo();
  if (!info) throw new Error('err.noCouple');
  return finishWithPassphrase(info, passphrase, userId, email);
}

async function finishWithPassphrase(
  info: { couple_id: string; salt: string; check_iv: string; check_ct: string; my_role: Role },
  passphrase: string,
  userId: string,
  email: string,
): Promise<Meta> {
  const keys = await deriveKeys(passphrase, info.salt);
  const check = { iv: info.check_iv, ct: info.check_ct };
  if (!(await verifyCheck(keys, check))) throw new Error('err.passWrong');
  const meta: Meta = { v: 1, role: info.my_role, mode: 'cloud', salt: info.salt, check, coupleId: info.couple_id, userId, email };
  await save(meta, keys);
  return meta;
}

export async function newInviteCode(): Promise<string> {
  const { data, error } = await sb().rpc('new_invite');
  if (error) throw new Error(error.message);
  return data as string;
}

/** The server forgot this phone (or is a new one, filled from the backup). Same
 * account, same space: only the sign-in is new, nothing on the phone is touched. */
export async function signInAgain(meta: Meta, code: string): Promise<void> {
  const userId = await verifyLoginCode(meta.email ?? '', code);
  if (userId === meta.userId && (await coupleInfo())?.couple_id === meta.coupleId) return;
  await sb().auth.signOut();
  throw new Error('err.noCouple');
}

/** Removes everything from this phone. Cloud data stays for the other phone. */
export async function resetThisDevice(): Promise<void> {
  try {
    if (cloudConfigured) await sb().auth.signOut();
  } catch {
    /* offline is fine */
  }
  await wipeLocal();
  try {
    localStorage.clear();
    const regs = await navigator.serviceWorker?.getRegistrations?.();
    for (const r of regs ?? []) {
      const sub = await r.pushManager?.getSubscription();
      await sub?.unsubscribe();
    }
  } catch {
    /* ignore */
  }
}
