import { describe, expect, it, vi } from 'vitest';
import { addDisc } from '@/lib/vinyl';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { writeChoice } from '@/lib/sharing';
import { MemoryKV, Vault } from '@/lib/vault';
import { FakeServer } from './fake-server';

/** Two phones that can be closed and opened again, like the real app every day. */
async function phones() {
  const salt = newSalt();
  const keys = await deriveKeys('bizim ortak parolamız', salt, 1000);
  const server = new FakeServer();
  const hers = new MemoryKV();
  const his = new MemoryKV();
  const openHers = async () => { const v = new Vault(hers, keys, server.remote()); await v.load(); return v; };
  const openHis = async () => { const v = new Vault(his, keys, server.remote(), { his: true }); await v.load(); return v; };
  const her = await openHers();
  await writeChoice(her, 'all');
  await her.sync();
  const him = await openHis();
  await him.sync();
  return { server, hers, his, openHers, openHis, her, him };
}
const note = (text: string) => ({ text, when: 'any' as const });
const texts = (v: Vault) => v.list('note').map((n) => n.data.text).sort();

describe('the server is not what it was', () => {
  it('put back from an old backup, it is filled again from the phones', async () => {
    const { server, her, him, openHers, openHis } = await phones();
    await her.put('note', note('in the backup'));
    await her.sync();
    const backup = new Map(server.rows);
    await her.put('note', note('hers, after the backup'));
    await her.put('period', { start: '2026-12-24' }, { naturalKey: '2026-12-24' });
    await him.put('note', note('his, after the backup'));
    await him.sync(); await her.sync(); await him.sync();
    const all = ['hers, after the backup', 'his, after the backup', 'in the backup'];
    expect(texts(her)).toEqual(all);

    server.rollBack(backup);
    const her2 = await openHers();
    await her2.sync();
    const him2 = await openHis();
    await him2.sync();
    expect(texts(her2)).toEqual(all);
    expect(texts(him2)).toEqual(all);
    expect(him2.list('period')).toHaveLength(1);
    expect(await her2.pending() + await him2.pending()).toBe(0);
    expect(server.rows.size).toBe((await openHers().then(async (v) => { await v.sync(); return server.rows; })).size);

    // a third phone, with nothing on it, finds everything there
    const fresh = await openHers();
    expect(texts(fresh)).toEqual(all);
  });

  it('noticed even when the other phone has already written something new', async () => {
    const { server, her, him, openHis } = await phones();
    await him.put('note', note('only on his phone by now'));
    await him.sync(); await him.sync();
    server.rollBack();
    await her.put('note', note('hers, first after the loss'));
    await her.sync();
    const him2 = await openHis();
    await him2.sync();
    expect([...server.rows.values()].filter((r) => r.kind === 'note')).toHaveLength(2);
    expect(texts(him2)).toEqual(['hers, first after the loss', 'only on his phone by now']);
  });

  it('gets its songs back as well, though no backup has them', async () => {
    const { server, him, openHis } = await phones();
    await addDisc(him, new File([new Uint8Array(900).fill(3)], 'x.mp3'), []);
    await him.sync(); await him.sync();
    await vi.waitFor(() => expect(server.files.size).toBe(1));
    server.rollBack(); server.files.clear();
    const him2 = await openHis();
    await him2.sync();
    await vi.waitFor(() => expect(server.files.size).toBe(1));
    await vi.waitFor(async () => expect(await him2.filesWaiting()).toBe(0));
  });

  it('a deleted record stays deleted', async () => {
    const { server, her, openHers } = await phones();
    const id = await her.put('note', note('take it back'));
    await her.sync(); await her.sync();
    const backup = new Map(server.rows);
    await her.remove('note', id);
    await her.sync(); await her.sync();
    server.rollBack(backup);
    const again = await openHers();
    await again.sync();
    expect(texts(again)).toEqual([]);
    expect(server.rows.get(id)!.deleted).toBe(true);
  });

  it('does nothing extra on an ordinary day', async () => {
    const { server, her, openHers } = await phones();
    await her.put('note', note('an ordinary day'));
    await her.sync(); await her.sync();
    const before = JSON.stringify([...server.rows]);
    const again = await openHers();
    await again.sync();
    expect(JSON.stringify([...server.rows])).toBe(before);
  });

  it('sends a big pile in several loads and loses none', async () => {
    const { server, her, openHers } = await phones();
    for (let i = 0; i < 240; i++) await her.put('note', note(`n${i}`));
    await her.sync(); await her.sync();
    server.rollBack();
    const again = await openHers();
    await again.sync();
    expect([...server.rows.values()].filter((r) => r.kind === 'note')).toHaveLength(240);
    expect(await again.pending()).toBe(0);
  });
});

describe('the server has forgotten this phone', () => {
  it('keeps what is written, says so, and sends it after signing in', async () => {
    const { server, openHers } = await phones();
    server.forgot = true;
    const her = await openHers();
    await her.put('note', note('while signed out'));
    await her.sync();
    expect(her.signedOut).toBe(true);
    expect(await her.pending()).toBe(1);
    expect(texts(her)).toEqual(['while signed out']);
    server.forgot = false;
    await her.welcomeBack();
    expect(her.signedOut).toBe(false);
    expect(await her.pending()).toBe(0);
  });

  it('no internet is not the same as signed out', async () => {
    const { server, openHers } = await phones();
    server.down = true;
    const her = await openHers();
    await her.sync();
    expect(her.signedOut).toBe(false);
    server.down = false;
    await her.sync();
    expect(her.lastSyncError).toBeUndefined();
  });
});
