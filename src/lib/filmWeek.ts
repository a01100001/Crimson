// How often a film turns up on her phone, and which ones she has found. The
// big ones come at most three times in a week; whatever she has seen once she
// keeps, and watching it again costs nothing. His phone has no limit.
import { EXCUSES, EXCUSES_AT_FIRST } from '@/data/excuses';
import { startOf } from './blanket';
import { addDays, diffDays, todayLocal, weekdayMon0, type ISODate } from './dates';
import { findFilm, FILMS, type FilmInfo, type FilmName } from './films';
import type { Vault } from './vault';

export const WEEK_MAX = 3;

export interface Watched {
  /** the day on which she first saw each of them */
  first: Partial<Record<FilmName, ISODate>>;
  /** the Monday that `n` counts from */
  week: ISODate;
  n: number;
  /** the excuses that she has had, until all of them have been round */
  said: number[];
}

const monday = (d: ISODate) => addDays(d, -weekdayMon0(d));

export function watched(vault: Vault, today = todayLocal()): Watched {
  const w = vault.list('fokusImage').find((x) => x.data.watched)?.data.watched, week = monday(today);
  return { first: w?.first ?? {}, week, n: w?.week === week ? w.n : 0, said: w?.said ?? [] };
}
const keep = (vault: Vault, w: Watched) => vault.put('fokusImage', { dataUrl: '', at: new Date().toISOString(), from: 'tracker', watched: w }, { naturalKey: 'films:watched' });

export const filmsLeft = (vault: Vault, today = todayLocal()) => Math.max(0, WEEK_MAX - watched(vault, today).n);

/** She has seen this one. `counts`: it was one of the week's. */
export async function sawFilm(vault: Vault, name: FilmName, counts: boolean, today = todayLocal()): Promise<void> {
  const w = watched(vault, today);
  if (!counts && w.first[name]) return;
  await keep(vault, { ...w, first: { ...w.first, [name]: w.first[name] ?? today }, n: w.n + (counts ? 1 : 0) });
}

/** Twelve, and one more for every month that she has been here. */
export function excusesBy(today: ISODate, since?: ISODate): number {
  return Math.min(EXCUSES.length, EXCUSES_AT_FIRST + (since ? Math.max(0, Math.floor(diffDays(since, today) / 30.44)) : 0));
}

/** The next one that she hasn't had. None comes back before all of them have been round. */
export async function nextExcuse(vault: Vault, today = todayLocal()): Promise<string> {
  const w = watched(vault, today), n = excusesBy(today, startOf(vault));
  const free = Array.from({ length: n }, (_, i) => i).filter((i) => !w.said.includes(i));
  // all of them used: start again, but not with the one she had last
  const i = free[0] ?? (w.said.at(-1) === 0 ? 1 : 0);
  await keep(vault, { ...w, said: free.length ? [...w.said, i] : [i] });
  return EXCUSES[i];
}

/** The films on the shelf. Hers: what she has found, oldest first. His: all that are on this phone. */
export function shelf(vault: Vault, hers: boolean): { found: { film: FilmInfo; day?: ISODate }[]; hidden: number } {
  const first = watched(vault).first;
  const all = FILMS.flatMap((name) => { const film = findFilm(vault, name); return film ? [{ film, day: hers ? first[name] : undefined }] : []; });
  if (!hers) return { found: all, hidden: 0 };
  const found = all.filter((x) => x.day).sort((a, b) => a.day!.localeCompare(b.day!));
  return { found, hidden: all.length - found.length };
}
