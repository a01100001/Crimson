import { describe, expect, it } from 'vitest';
import { songTags } from '@/lib/tags';
import { addDisc, discs, editDisc, FEELS, feelsFor, nameOf, OLD, pickDisc, removeDisc, sleeve, SONG_MAX, soundOf, type Disc, type Feel } from '@/lib/vinyl';
import { MOODS } from '@/lib/content';
import { pair } from './fake-server';

const enc = new TextEncoder();
const cat = (...p: (Uint8Array | number[] | string)[]) => { const a = p.map((x) => (typeof x === 'string' ? Uint8Array.from(x, (c) => c.charCodeAt(0)) : Uint8Array.from(x))); const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const be = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const seven = (n: number) => [(n >>> 21) & 127, (n >>> 14) & 127, (n >>> 7) & 127, n & 127];
const frame = (id: string, d: Uint8Array) => cat(id, be(d.length), [0, 0], d);
const mp3 = (...f: Uint8Array[]) => { const b = cat(...f, new Uint8Array(20)); return cat('ID3', [3, 0, 0], seven(b.length), b, new Uint8Array(500).fill(9)); };
const utf16 = (s: string) => cat([1, 0xff, 0xfe], new Uint8Array(new Uint16Array([...s].map((c) => c.charCodeAt(0))).buffer));
const box = (id: string, d: Uint8Array) => cat(be(d.length + 8), id, d);
const until = async (f: () => boolean | Promise<boolean>) => { for (let i = 0; i < 200 && !(await f()); i++) await new Promise((r) => setTimeout(r, 5)); expect(await f()).toBe(true); };
const file = (name: string, n = 5000, k = 7) => new File([Uint8Array.from({ length: n }, (_, i) => (i * k) % 251)], name);
const disc = (id: string, ...feels: Feel[]): Disc => ({ id, feels, file: id, bytes: 1, print: id, title: id, band: '', type: 'audio/mpeg', at: id });

describe('what a music file says about itself', () => {
  it('reads mp3, in the encodings that Turkish files come in', () => {
    const pic = cat([0], 'image/jpeg', [0, 3, 0], [0xff, 0xd8, 1, 2]);
    expect(songTags(mp3(frame('TIT2', cat([0], [0xdd, 0xfe, 0xfd, 0xf0])), frame('TPE1', utf16('Güz')), frame('APIC', pic)))).toEqual({ title: 'İşığ', band: 'Güz', cover: { type: 'image/jpeg', bytes: Uint8Array.from([0xff, 0xd8, 1, 2]) } });
  });
  it('reads m4a and flac', () => {
    const data = (s: string) => box('data', cat(be(1), be(0), enc.encode(s)));
    const ilst = box('ilst', cat(box('\xa9nam', data('Şey')), box('\xa9ART', data('Biri'))));
    expect(songTags(cat(box('ftyp', cat('M4A ', be(0))), box('mdat', new Uint8Array(40)), box('moov', box('udta', box('meta', cat(be(0), ilst))))))).toEqual({ title: 'Şey', band: 'Biri' });
    const le = (n: number) => be(n).reverse(), c = (s: string) => cat(le(enc.encode(s).length), enc.encode(s));
    const v = cat(c('me'), le(2), c('TITLE=Bir'), c('artist=İki'));
    expect(songTags(cat('fLaC', [0x84], be(v.length).slice(1), v))).toEqual({ title: 'Bir', band: 'İki' });
  });
  it('survives rubbish', () => {
    for (const b of [new Uint8Array(0), cat('ID3', [3, 0, 0, 127, 127, 127, 127], 'TIT2', be(4e9)), cat(be(20), 'ftyp', be(3), 'moov', be(2)), cat('fLaC', [0x84, 255, 255, 255, 255, 255, 255, 127])]) expect(songTags(b)).toBeTypeOf('object');
    expect(nameOf('03 - Some Band - A_Song (Official Video).mp3')).toEqual({ band: 'Some Band', title: 'A Song' });
    expect(nameOf('99 Things.m4a')).toEqual({ band: '', title: '99 Things' });
  });
});

describe('which record goes on', () => {
  it('knows what every mood wants', () => { for (const m of MOODS) expect(feelsFor([m])).toHaveLength(1); });
  it('fits her day, goes to the neighbours when there is nothing, and doesn’t repeat itself', () => {
    const all = [disc('a', 'loud'), disc('b', 'hug'), disc('c'), disc('d', 'party'), disc('e', 'hug')];
    const some = (moods: string[], heard: string[] = [], from = all) => new Set(Array.from({ length: 40 }, (_, i) => pickDisc(from, moods, heard, () => i / 40)?.id));
    expect(some(['aglamakli'])).toEqual(new Set(['b', 'e']));
    expect(some(['aglamakli'], ['b'])).toEqual(new Set(['e']));
    expect(some(['romantic'])).toEqual(new Set(['c'])); // one for any day
    expect(some(['sinirli'], [], [all[1], all[3]])).toEqual(new Set(['d']));
    expect(some([])).toEqual(new Set(['a', 'b', 'c', 'd', 'e']));
    expect(some(['sinirli'], ['a'])).toEqual(new Set(['c'])); // not the same one twice
    expect(some(['sinirli'], ['a'], [all[0]])).toEqual(new Set(['a']));
    expect(pickDisc([], ['hot'])).toBeUndefined();
    const heard: string[] = [];
    for (let i = 0; i < 5; i++) heard.push(pickDisc(all, [], heard)!.id);
    expect(new Set(heard).size).toBeGreaterThan(3);
  });
  it('draws the same sleeve every time', () => { expect(sleeve('x')).toEqual(sleeve('x')); expect(new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((x) => JSON.stringify(sleeve(x)))).size).toBeGreaterThan(4); });
});

describe('the songs themselves', () => {
  it('go to the other phone as noise, outside the table, and come out the same', async () => {
    const { her, him, server } = await pair();
    const f = file('A Band - One.mp3', 700_000);
    expect(await addDisc(him, f, ['love'])).toBeUndefined();
    await him.sync(); await until(async () => (await him.filesWaiting()) === 0);
    expect(server.files.size).toBe(1);
    const up = [...server.files.values()][0];
    expect(up.length).toBe(700_028); // no bigger than it was
    expect(Buffer.from(up).includes(Buffer.from(await f.slice(0, 40).arrayBuffer()))).toBe(false);
    for (const r of server.rows.values()) expect(r.ct.length).toBeLessThan(3000);
    await her.sync();
    const [d] = discs(her);
    expect(d).toMatchObject({ title: 'One', band: 'A Band', feels: ['love'], type: 'audio/mpeg' });
    const got = await soundOf(her, d);
    expect(Buffer.from(await got!.arrayBuffer()).equals(Buffer.from(await f.arrayBuffer()))).toBe(true);
    server.down = true; // and from now on it's hers, also without internet
    expect((await soundOf(her, d))!.size).toBe(700_000);
  });
  it('refuses what can’t be played, is too big or is there already', async () => {
    const { him } = await pair();
    expect(await addDisc(him, file('x.ogg'), [])).toBe('kind');
    expect(await addDisc(him, { name: 'x.mp3', size: SONG_MAX + 1 } as File, [])).toBe('big');
    expect(await addDisc(him, file('x.mp3', 0), [])).toBe('read');
    expect(await addDisc(him, file('x.mp3'), [])).toBeUndefined();
    expect(await addDisc(him, file('other name.mp3'), [])).toBe('twice');
    expect(FEELS).toHaveLength(5);
  });
  it('waits when the box isn’t there yet, holds nothing else up, and goes later', async () => {
    const { her, him, server } = await pair();
    server.noBox = true;
    await addDisc(him, file('x.mp3'), []); await him.sync();
    expect(await him.filesWaiting()).toBe(1); expect(him.lastSyncError).toBeUndefined(); expect(await him.pending()).toBe(0);
    await her.sync(); expect(await soundOf(her, discs(her)[0])).toBeUndefined();
    server.noBox = false;
    await him.sync(); await until(async () => (await him.filesWaiting()) === 0);
    expect((await soundOf(her, discs(her)[0]))!.size).toBe(5000);
  });
  it('comes off the shelf everywhere, and can be renamed', async () => {
    const { her, him, server } = await pair();
    await addDisc(him, file('x.mp3'), []); await until(async () => (await him.filesWaiting()) === 0);
    await editDisc(him, discs(him)[0].id, { title: 'New', feels: ['party'] }); await him.sync(); await her.sync();
    expect(discs(her)[0]).toMatchObject({ title: 'New', feels: ['party'] });
    await removeDisc(him, discs(him)[0]); await him.sync(); await until(() => server.files.size === 0); await her.sync();
    expect(discs(her)).toEqual([]);
  });
  it('the one song from before the shelf stands on it too', async () => {
    const { him } = await pair();
    for (const part of [1, 0]) await him.put('fokusSong', { song: '2026-12-24T10:00:00Z', name: 'Us - Humming.mp3', type: 'audio/mpeg', part, of: 2, data: btoa(part ? 'cd' : 'ab') });
    const [d] = discs(him);
    expect(d).toMatchObject({ id: OLD, title: 'Humming', band: 'Us' });
    expect(await (await soundOf(him, d))!.text()).toBe('abcd');
    await removeDisc(him, d); expect(discs(him)).toEqual([]);
  });
});
