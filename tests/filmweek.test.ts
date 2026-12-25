import { describe, expect, it } from 'vitest';
import { EXCUSES, EXCUSES_AT_FIRST } from '@/data/excuses';
import { addDays } from '@/lib/dates';
import { excusesBy, filmsLeft, nextExcuse, sawFilm, shelf, watched } from '@/lib/filmWeek';
import { FILMS, parseFilms, saveFilms } from '@/lib/films';
import { pair } from './fake-server';

const pic = 'data:image/webp;base64,AAAA', MON = '2030-03-04';
const all = () => parseFilms(Object.fromEntries(FILMS.map((n, i) => [n, { type: 'video/mp4', data: Buffer.from(`film ${i}`).toString('base64'), first: pic, still: pic }])));

describe('films a week', () => {
  it('three from Monday to Sunday, and three again on Monday', async () => {
    const { her } = await pair();
    for (const d of [0, 3, 6]) { expect(filmsLeft(her, addDays(MON, d))).toBeGreaterThan(0); await sawFilm(her, 'him', true, addDays(MON, d)); }
    expect(filmsLeft(her, addDays(MON, 6))).toBe(0); expect(filmsLeft(her, addDays(MON, 7))).toBe(3);
    await sawFilm(her, 'full', true, addDays(MON, 6)); expect(filmsLeft(her, addDays(MON, 6))).toBe(0);
    await sawFilm(her, 'kiss', false, addDays(MON, 8)); expect(filmsLeft(her, addDays(MON, 8))).toBe(3);
  });

  it('keeps the day she found each, also on a new phone, and shows nothing she hasn’t found', async () => {
    const { her, him } = await pair(); await saveFilms(him, all(), 'partner'); await him.sync(); await him.sync(); await her.sync();
    expect(shelf(her, true)).toEqual({ found: [], hidden: 4 }); expect(shelf(him, false).found).toHaveLength(4);
    await sawFilm(her, 'him', true, addDays(MON, 1)); await sawFilm(her, 'kiss', false, MON); await sawFilm(her, 'him', true, addDays(MON, 9)); await her.sync(); await him.sync();
    const s = shelf(her, true); expect(s.found.map((x) => [x.film.name, x.day])).toEqual([['kiss', MON], ['him', addDays(MON, 1)]]); expect(s.hidden).toBe(2);
    expect(watched(him, addDays(MON, 9)).first).toEqual(watched(her, addDays(MON, 9)).first);
  });

  it('twelve excuses, one more each month, none twice before all have been round', async () => {
    expect(EXCUSES_AT_FIRST).toBe(12); expect(new Set(EXCUSES).size).toBe(EXCUSES.length);
    expect(excusesBy(MON)).toBe(12); expect(excusesBy(addDays(MON, 29), MON)).toBe(12); expect(excusesBy(addDays(MON, 31), MON)).toBe(13); expect(excusesBy(addDays(MON, 366), MON)).toBe(24); expect(excusesBy(addDays(MON, 3000), MON)).toBe(24);
    const { her } = await pair(); await her.put('signal', { code: 'kiss', from: 'tracker', at: `${MON}T12:00:00Z` });
    const got: string[] = []; for (let i = 0; i < 12; i++) got.push(await nextExcuse(her, MON));
    expect(new Set(got).size).toBe(12);
    expect(await nextExcuse(her, addDays(MON, 40))).toBe(EXCUSES[12]); // the new one goes first
    const again = await nextExcuse(her, addDays(MON, 41)); expect(got).toContain(again); expect(await nextExcuse(her, addDays(MON, 41))).not.toBe(again);
  });

  it('is polite about dashes and never fills in more than his name', () => {
    for (const x of EXCUSES) { expect(x).not.toMatch(/[—–]/); expect(x.replaceAll('{him}', '')).not.toMatch(/[{}]/); }
  });
});
