import { describe, expect, it } from 'vitest';
import { parsePack } from '@/components/fokus/FokusTools';
import { findFilm, parseFilms, readFilm, saveFilms } from '@/lib/films';
import { LATER_KINDS } from '@/lib/types';
import { MemoryKV, Vault } from '@/lib/vault';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { FakeServer, pair } from './fake-server';

const pic = 'data:image/webp;base64,AAAA';
const bytes = (n: number, k = 7) => Buffer.from(Uint8Array.from({ length: n }, (_, i) => (i * k) % 251));
const film = (n = 500_000, k = 7) => ({ type: 'video/mp4', data: bytes(n, k).toString('base64'), sound: bytes(900, 3).toString('base64'), first: pic, still: pic, short: [1, 3] });

describe('the short films', () => {
  it('reads them from the family file, and leaves out whatever it can’t use', () => {
    expect(parseFilms({ kiss: film(10), him: { ...film(10), type: 'text/html' }, her: { ...film(10), still: 'https://example.com/x.png' }, other: film(10) }).map((f) => f.name)).toEqual(['kiss']);
    expect(parseFilms({ kiss: { ...film(10), short: [3, 1] } })[0].short).toBeUndefined();
    expect(parseFilms(undefined)).toEqual([]);
    expect(parsePack(JSON.stringify({ names: { queen: 'x' } })).films).toBeUndefined();
    expect(parsePack(JSON.stringify({ films: { kiss: film(10) } })).films).toHaveLength(1);
    expect(() => parsePack(JSON.stringify({ films: { kiss: 1 } }))).toThrow();
  });

  it('travels to the other phone in pieces that the server takes, and comes out the same', async () => {
    const { her, him, server } = await pair();
    await saveFilms(him, parseFilms({ kiss: film() }), 'partner');
    await him.sync(); await him.sync();
    expect(await him.pending()).toBe(0);
    for (const r of server.rows.values()) { expect(r.ct.length).toBeLessThan(400_000); expect(LATER_KINDS.has(r.kind)).toBe(true); expect(r.kind).toBe('fokusImage'); }
    await her.sync();
    const f = findFilm(her, 'kiss')!, got = (await readFilm(her, f))!;
    expect(Buffer.from(await got.picture.arrayBuffer()).equals(bytes(500_000))).toBe(true);
    expect(Buffer.from(await got.music!.arrayBuffer()).equals(bytes(900, 3))).toBe(true);
    expect(f.short).toEqual([1, 3]);
    // only the note about it is kept in memory
    expect(her.list('fokusImage')).toHaveLength(1);
    expect(JSON.stringify(await her.exportPlain()).length).toBeLessThan(5000);
  });

  it('shows nothing until every piece has arrived', async () => {
    const { him, server } = await pair();
    await saveFilms(him, parseFilms({ kiss: film() }), 'partner'); await him.sync(); await him.sync();
    const f = findFilm(him, 'kiss')!; await him.remove('fokusImage', f.parts[1]);
    expect(await readFilm(him, f)).toBeUndefined();
    expect(server.rows.size).toBe(f.parts.length + 1);
  });

  it('a new cut replaces the old one, and the same file twice changes nothing', async () => {
    const kv = new MemoryKV(), v = new Vault(kv, await deriveKeys('bizim ortak parolamız', newSalt(), 1000), new FakeServer().remote());
    await saveFilms(v, parseFilms({ him: film() }), 'partner'); const a = findFilm(v, 'him')!;
    await saveFilms(v, parseFilms({ him: film() }), 'partner'); expect(findFilm(v, 'him')!.parts).toEqual(a.parts);
    await saveFilms(v, parseFilms({ him: film(300_000, 11) }), 'partner'); const b = findFilm(v, 'him')!;
    expect(b.id).not.toBe(a.id); expect(await v.read('fokusImage', a.parts[0])).toBeUndefined(); expect((await readFilm(v, b))!.picture.size).toBe(300_000);
  });
});
