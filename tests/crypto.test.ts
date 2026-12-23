import { describe, expect, it } from 'vitest';
import { deriveKeys, makeCheck, newSalt, open, seal, stableId, verifyCheck } from '@/lib/crypto';

const FAST = 1000; // keep tests quick; the app uses 600k iterations

describe('crypto', () => {
  it('round-trips and binds to aad', async () => {
    const salt = newSalt();
    const k = await deriveKeys('çok gizli parola', salt, FAST);
    const s = await seal(k, { flow: 'orta', note: 'şişkinlik' }, 'log:abc');
    expect(s.ct).not.toContain('orta');
    expect(await open(k, s, 'log:abc')).toEqual({ flow: 'orta', note: 'şişkinlik' });
    await expect(open(k, s, 'log:other')).rejects.toBeTruthy();
  });

  it('rejects a wrong passphrase and short passphrases', async () => {
    const salt = newSalt();
    const k1 = await deriveKeys('dogru-parola-123', salt, FAST);
    const k2 = await deriveKeys('yanlis-parola-123', salt, FAST);
    const check = await makeCheck(k1);
    expect(await verifyCheck(k1, check)).toBe(true);
    expect(await verifyCheck(k2, check)).toBe(false);
    await expect(deriveKeys('kisa', salt, FAST)).rejects.toThrow();
  });

  it('gives the same opaque id on both phones and hides the date', async () => {
    const salt = newSalt();
    const a = await deriveKeys('ortak parola 2026', salt, FAST);
    const b = await deriveKeys('ortak parola 2026', salt, FAST);
    const idA = await stableId(a, 'log', '2026-12-23');
    expect(idA).toMatch(/^[0-9a-f]{32}$/);
    expect(await stableId(b, 'log', '2026-12-23')).toBe(idA);
    expect(await stableId(a, 'log', '2026-12-24')).not.toBe(idA);
    expect(idA).not.toContain('2026');
  });

  it('treats differently-normalised Unicode as the same passphrase', async () => {
    const salt = newSalt();
    const a = await deriveKeys('ş\u0327ifre-parola', salt, FAST).catch(() => null);
    expect(a).not.toBeNull();
    const k1 = await deriveKeys('café-parola', salt, FAST);
    const k2 = await deriveKeys('cafe\u0301-parola', salt, FAST);
    const s = await seal(k1, 1, 'x');
    expect(await open(k2, s, 'x')).toBe(1);
  });
});
