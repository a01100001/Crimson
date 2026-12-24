import { describe, expect, it } from 'vitest';
import { billLines, footnotes, knock, KNOCKS, yearReport } from '@/fokus/restaurant';
import { addPhoto, isOver, readBook, readIous, removePhoto, settle, signBill, writePage } from '@/lib/book';
import { removeDinner } from '@/lib/menu';
import { MemoryKV, PHOTO_ID, Vault } from '@/lib/vault';
import { pair } from './fake-server';

const pic = 'data:image/jpeg;base64,AAAA';
const evening = async () => {
  const p = await pair();
  const id = await p.him.put('fokusGift', { text: '', at: '2026-12-24T10:00:00.000Z', dinner: { date: '2026-12-31', time: '20:00', menu: ['Fish'], arrives: '2026-12-30' } });
  const both = async () => { for (let i = 0; i < 2; i++) { await p.him.sync(); await p.her.sync(); } };
  await both();
  return { ...p, id, both };
};

describe('the guest book', () => {
  it('has a page once the evening has begun, and keeps both of their sentences', async () => {
    const { her, him, server, id, both } = await evening();
    expect(readBook(her, '2026-12-31', 20 * 60)).toEqual([]);
    expect(isOver(her.get('fokusGift', id)!.dinner!, '2026-12-31', 21 * 60)).toBe(true);
    server.down = true;
    await Promise.all([writePage(her, id, 'tracker', 'We burned the rice'), addPhoto(her, id, 'tracker', pic)]);
    await writePage(him, id, 'partner', 'SHE burned the rice');
    server.down = false;
    await both();
    for (const v of [her, him]) {
      const [e] = readBook(v, '2027-01-02', 0);
      expect(e.pages.tracker).toMatchObject({ text: 'We burned the rice', photos: [expect.stringMatching(`^${PHOTO_ID}[0-9a-f]{23}$`)] });
      expect(e.pages.partner?.text).toBe('SHE burned the rice');
      expect((await v.read('fokusImage', e.pages.tracker!.photos[0]))?.dataUrl).toBe(pic);
    }
    for (const r of server.rows.values()) expect(r.ct).not.toContain('AAAA');
    await removeDinner(him, id); // not once somebody has written in it
    expect(readBook(him, '2027-01-02', 0)).toHaveLength(1);
  });

  it('does not open the photos when the app starts, but still exports them', async () => {
    const p = await pair();
    const kv = new MemoryKV();
    const phone = new Vault(kv, (p.her as unknown as { keys: never }).keys);
    const id = await phone.put('fokusGift', { text: '', at: '2026-01-01T00:00:00.000Z', dinner: { date: '2026-01-01', time: '20:00', menu: [], arrives: '2026-01-01' } });
    await addPhoto(phone, id, 'tracker', pic);
    const again = new Vault(kv, (p.her as unknown as { keys: never }).keys);
    let opened = 0;
    const get = kv.get.bind(kv);
    kv.get = async (k: string) => { if (k.includes(PHOTO_ID)) opened++; return get(k) as never; };
    await again.load();
    expect(opened).toBe(0);
    expect(again.list('fokusImage')).toEqual([]);
    const photo = readBook(again, '2026-02-01', 0)[0].pages.tracker!.photos[0];
    expect((await again.exportPlain()).guestBookPhotos).toMatchObject([{ id: photo, dataUrl: pic }]);
    await removePhoto(again, id, 'tracker', photo);
    expect(await again.read('fokusImage', photo)).toBeUndefined();
    expect(readBook(again, '2026-02-01', 0)[0].pages.tracker!.photos).toEqual([]);
  });

  it('fetches photos in their own time, and carries on where it stopped', async () => {
    const { her, him, server, id } = await evening();
    for (let i = 0; i < 5; i++) await addPhoto(him, id, 'partner', pic + i);
    await him.sync();
    const plain = server.remote();
    let pages = 0;
    const remote = {
      ...plain,
      pull: async (s: string | null) => (await plain.pull(s)).filter((r) => !r.id.startsWith(PHOTO_ID)),
      pullPhotos: async (a: { at: string; id: string } | null) => {
        if (++pages === 2) throw new Error('offline');
        return [...server.rows.values()].filter((r) => r.id.startsWith(PHOTO_ID)).sort((x, y) => (x.updated_at + x.id < y.updated_at + y.id ? -1 : 1)).filter((r) => !a || r.updated_at > a.at || (r.updated_at === a.at && r.id > a.id)).slice(0, 2);
      },
    };
    const fresh = new Vault(new MemoryKV(), (her as unknown as { keys: never }).keys, remote);
    await fresh.sync();
    const ids = readBook(fresh, '2027-01-02', 0)[0].pages.partner!.photos;
    const have = async () => (await Promise.all(ids.map((x) => fresh.read('fokusImage', x)))).filter(Boolean).length;
    expect(await have()).toBe(2);
    await fresh.sync();
    expect(await have()).toBe(5);
    expect(pages).toBe(5); // 2 + stopped + 2 + 1 + nothing left
  });

  it('splits the bill once, and only the other one can call it paid', async () => {
    const { her, him, id, both } = await evening();
    await signBill(her, id, 'tracker', 'kisses', 11);
    await signBill(her, id, 'tracker', 'dishes', 1);
    await signBill(him, id, 'partner', 'massage', 15);
    await both();
    expect(readIous(him).map((x) => [x.owes, x.what, x.n]).sort()).toEqual([['partner', 'massage', 15], ['tracker', 'kisses', 11]]);
    await settle(her, readIous(her).find((x) => x.owes === 'partner')!.id);
    await both();
    expect(readIous(him).find((x) => x.owes === 'partner')?.paidAt).toBeTruthy();
    expect(readIous(him).find((x) => x.owes === 'tracker')?.paidAt).toBeUndefined();
  });
});

describe('what he writes in it', () => {
  it('uses every note before one comes back, and says the same on both phones', () => {
    const e = Array.from({ length: 30 }, (_, i) => ({ id: `e${i}`, at: `2026-${String(i).padStart(4, '0')}`, words: i % 3 ? '' : 'fish and salad' }));
    const a = footnotes(e);
    expect(new Set(a.values()).size).toBe(30);
    expect(footnotes([...e].reverse())).toEqual(a);
  });
  it('makes a different bill and a different report every time', () => {
    expect(billLines(0, ['Fish'])).not.toEqual(billLines(1, ['Fish']));
    expect(new Set([...yearReport(2026).stats, ...yearReport(2027).stats, ...yearReport(2028).stats].map((x) => x.small)).size).toBe(18);
    // invented numbers must never look like something from her health records
    for (let y = 2026; y < 2060; y++) for (const x of yearReport(y).stats) expect(x.small).not.toMatch(/pill|period|cycle|mood|cramp|dose|bleed/i);
  });
  it('never lets Sir Dent in', () => {
    for (const k of KNOCKS) expect(k.yes).toMatch(/full|not coming in|sent it back|I said no/i);
    expect(knock(3, 1, 0).pic).toBe('plain');
    expect(new Set(Array.from({ length: 8 }, (_, i) => knock(0, 0, i).pic)).size).toBe(8);
    expect(new Set(Array.from({ length: 12 }, (_, i) => knock(5, i, 0).says)).size).toBe(12);
  });
});
