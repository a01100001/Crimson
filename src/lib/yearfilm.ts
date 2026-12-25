// The film of their year. It opens on their day, once there's a year behind
// it, and it's made on the phone, from what the two of them have written there.
//
// What goes in is a short list, on purpose: kisses, her notes to him, his notes
// that Foküs has handed over, their evenings in the guest book, debts paid, and
// the colours of the blanket. Nothing about her period, her pill, her log or a
// hug SOS, no pictures from the hot button, and nothing that's still sealed.
import { visible, yarnFor, yearsLater, type Row } from './blanket';
import { readBook } from './book';
import { addDays, diffDays, todayLocal, type ISODate } from './dates';
import { coloursOf } from './sharing';
import type { Role } from './types';
import type { Vault } from './vault';

export interface Premiere { day: ISODate; from: ISODate; /** the last day that's in it */ to: ISODate; year: number }
/** A year that has only just begun doesn't make a film. */
const ENOUGH = 300;

/** Every film that has come out. `us` is their day, 'MM-DD', from the family file; without it, the day she arrived. */
export function premieres(start: ISODate | undefined, today: ISODate, us?: string): Premiere[] {
  if (!start) return [];
  const on = us && /^\d\d-\d\d$/.test(us) ? us : start.slice(5);
  // a year that has 29 February in it, so that yearsLater can put it right in the others
  const first = `2000-${on}`;
  const out: Premiere[] = [];
  let from = start;
  for (let y = Number(start.slice(0, 4)); ; y++) {
    const day = yearsLater(first, y - 2000);
    if (day > today) return out;
    if (diffDays(from, day) < ENOUGH) continue;
    out.push({ day, from, to: addDays(day, -1), year: Number(addDays(day, -183).slice(0, 4)) });
    from = day;
  }
}

export interface Note { text: string; from: Role; date: ISODate }
export interface Evening { date: ISODate; lines: { text: string; from: Role }[]; photo?: string }
export interface YearData {
  premiere: Premiere;
  kisses: number;
  /** the day with the most of them */
  best?: { date: ISODate; n: number };
  /** kisses and notes, month by month */
  months: { key: string; n: number }[];
  notes: Note[];
  noteCount: number;
  evenings: Evening[];
  eveningCount: number;
  paid: number;
  owed: number;
  rows: Row[];
}

/** a few of them, spread over the year; the ones with something to say */
export function spread<T>(list: T[], n: number, worth: (x: T) => number): T[] {
  if (list.length <= n) return list;
  return Array.from({ length: n }, (_, i) => {
    const part = list.slice(Math.floor((i * list.length) / n), Math.floor(((i + 1) * list.length) / n));
    return part.reduce((a, b) => (worth(b) > worth(a) ? b : a));
  });
}
/** long enough to mean something, short enough to read */
const readable = (t: string) => (t.length > 140 ? 1 : Math.min(60, t.length));

export function gather(vault: Vault, p: Premiere, see: { role: Role; shareHot?: boolean }): YearData {
  const within = (iso: string) => { const d = todayLocal(new Date(iso)); return d >= p.from && d <= p.to; };
  const signals = vault.list('signal').map((x) => x.data).filter((x) => x.from === 'tracker' && within(x.at)).sort((a, b) => a.at.localeCompare(b.at));
  const kisses = signals.filter((x) => x.code === 'kiss');
  const notes = signals.filter((x) => x.code === 'note' && x.text?.trim());
  const byDay = new Map<ISODate, number>();
  for (const k of kisses) { const d = todayLocal(new Date(k.at)); byDay.set(d, (byDay.get(d) ?? 0) + 1); }
  const best = [...byDay].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];

  const months: YearData['months'] = [];
  for (let d = p.from; d <= p.to; d = addDays(d, 1)) if (months[months.length - 1]?.key !== d.slice(0, 7)) months.push({ key: d.slice(0, 7), n: 0 });
  // a year from the middle of a month to the middle of the same one has thirteen
  if (months.length === 13) months.pop();
  for (const x of [...kisses, ...notes]) { const key = todayLocal(new Date(x.at)).slice(0, 7); (months.find((m) => m.key === key) ?? months[months.length - 1]).n++; }

  const found = new Set(vault.list('fokusState').flatMap((x) => x.data.gifts ?? []));
  // only a plain note counts: every other kind of record that travels with them has a field of its own
  const his = vault.list('fokusGift').filter((x) => found.has(x.id) && Object.keys(x.data).every((k) => k === 'text' || k === 'at') && x.data.text.trim() && within(x.data.at));
  const said: Note[] = [
    ...spread(notes, 2, (x) => readable(x.text!)).map((x): Note => ({ text: x.text!.trim(), from: 'tracker', date: todayLocal(new Date(x.at)) })),
    ...spread(his.sort((a, b) => a.data.at.localeCompare(b.data.at)), 2, (x) => readable(x.data.text)).map((x): Note => ({ text: x.data.text.trim(), from: 'partner', date: todayLocal(new Date(x.data.at)) })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const book = readBook(vault, addDays(p.to, 1), 0).filter((e) => e.dinner.date >= p.from && e.dinner.date <= p.to).reverse()
    .map((e): Evening => ({
      date: e.dinner.date,
      lines: (['tracker', 'partner'] as const).flatMap((r) => (e.pages[r]?.text ? [{ text: e.pages[r]!.text, from: r }] : [])),
      photo: e.pages.tracker?.photos[0] ?? e.pages.partner?.photos[0],
    }));
  const told = book.filter((e) => e.lines.length || e.photo);

  const rewards = vault.list('reward').map((x) => x.data);
  const logs = new Map(vault.list('log').map((x) => [x.data.date, visible(x.data.moods ?? [], see)]));
  const only = see.role === 'partner' ? coloursOf(vault)?.days : undefined;
  const rows: Row[] = [];
  for (let d = p.from; d <= p.to; d = addDays(d, 1)) { const moods = logs.get(d) ?? []; rows.push({ date: d, yarn: only?.[d] ?? yarnFor(moods), moods }); }

  return {
    premiere: p,
    kisses: kisses.length,
    best: best && { date: best[0], n: best[1] },
    months,
    notes: said,
    noteCount: notes.length + his.length,
    evenings: spread(told, 3, (e) => (e.photo ? 100 : 0) + Math.min(80, e.lines.reduce((n, l) => n + l.text.length, 0))),
    eveningCount: book.length,
    paid: rewards.filter((r) => r.paidAt && within(r.paidAt)).length,
    owed: rewards.filter((r) => (r.keptAt || r.claimedAt) && !r.paidAt && diffDays(todayLocal(new Date(r.earnedAt)), p.to) >= 0).length,
    rows,
  };
}
