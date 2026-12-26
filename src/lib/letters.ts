// Sealed letters, and a capsule that stays shut for a year.
//
// They travel as `fokusGift` records, so the server needs nothing new and they
// never hold back a pill entry (see LATER_KINDS). Nobody writes over what the
// other one wrote: a letter is his record, "I opened it" is hers, and it
// carries a copy of what she read, so an opened letter can't change or vanish.
//
// Once a seal is broken both of them know, and neither can undo it. A letter
// with a day on it stays shut until then, and its seal breaks by itself: both
// phones work that out from the date, so nothing has to be sent.
//
// What "sealed" means: the app doesn't show it. Both phones have the key to
// everything (that is what lets a new phone get it all back), so somebody who
// takes the app apart could read ahead. A real lock would need a key that is
// kept in one place only, and a key like that can be lost within a year.
import { isValidDate, toUTC, type ISODate } from './dates';
import type { Role } from './types';
import type { Vault } from './vault';

export type LetterEntry =
  /** his: a draft until `sealed`; the letter itself is the record's text */
  | { k: 'letter'; label: string; idea?: string; sealed?: string; /** the day its seal breaks by itself */ on?: ISODate }
  /** hers: she has read it. The text is what she read */
  | { k: 'opened'; of: string; seal: string; label: string; idea?: string; on?: ISODate }
  | { k: 'capsule'; starts: ISODate; opens: ISODate; by: Role }
  /** one note each; a draft until `sealed` */
  | { k: 'note'; capsule: string; from: Role; sealed?: string };

type Of<K extends LetterEntry['k']> = Extract<LetterEntry, { k: K }>;
export const LETTER_MAX = 12_000;
export const LABEL_MAX = 90;

const now = () => new Date().toISOString();
const all = <K extends LetterEntry['k']>(vault: Vault, k: K) =>
  vault.list('fokusGift').flatMap((x) => (x.data.letter?.k === k ? [{ id: x.id, at: x.data.at, text: x.data.text, e: x.data.letter as Of<K> }] : []));

// One write at a time, so that a draft that is still being saved can't land on
// top of the letter that was sealed a moment later.
let chain: Promise<unknown> = Promise.resolve();
const inTurn = <T>(fn: () => Promise<T>): Promise<T> => {
  const run = chain.then(fn);
  chain = run.catch(() => undefined);
  return run;
};

// ---------------------------------------------------------------- letters

export interface Letter { id: string; label: string; idea?: string; text: string; at: string; sealed?: string; on?: ISODate; /** when she read it */ opened?: string; /** he took it back before his phone had heard that she had read it: this is her copy */ copy?: boolean }
export interface Opened { id: string; label: string; idea?: string; text: string; at: string; sealed: string; on?: ISODate }

const openedKey = (id: string, seal: string) => `letter:opened:${id}:${seal}`;
/** Its day has come: the seal is broken, whether or not anybody has looked. */
export const isBroken = (l: { sealed?: string; on?: ISODate }, today: ISODate) => !!l.sealed && !!l.on && today >= l.on;

/** "The seal was seen breaking on this phone", kept with the other things that were seen. */
export const brokeKey = (l: { id: string; sealed?: string }) => `${l.id}${l.sealed}#`;

/** What she hasn't read yet, oldest first. Without the words: nobody needs them before the seal is broken. */
export function sealedFor(vault: Vault): Omit<Letter, 'text'>[] {
  const gone = new Set(all(vault, 'opened').map((o) => o.e.of + o.e.seal));
  return all(vault, 'letter')
    .filter((l) => l.e.sealed && !gone.has(l.id + l.e.sealed))
    .map((l) => ({ id: l.id, label: l.e.label, idea: l.e.idea, at: l.at, sealed: l.e.sealed, on: l.e.on }))
    .sort((a, b) => a.sealed!.localeCompare(b.sealed!) || a.id.localeCompare(b.id));
}
/** What she has read, the latest first. */
export const openedBy = (vault: Vault): Opened[] =>
  all(vault, 'opened').map((o) => ({ id: o.id, label: o.e.label, idea: o.e.idea, text: o.text, at: o.at, sealed: o.e.seal, on: o.e.on })).sort((a, b) => b.at.localeCompare(a.at));

/** His side: drafts, sealed ones, and everything she has read. */
export function written(vault: Vault): Letter[] {
  const read = all(vault, 'opened'), at = new Map(read.map((o) => [o.e.of + o.e.seal, o.at]));
  const mine: Letter[] = all(vault, 'letter').map((l) => ({ id: l.id, label: l.e.label, idea: l.e.idea, text: l.text, at: l.at, sealed: l.e.sealed, on: l.e.on, opened: l.e.sealed ? at.get(l.id + l.e.sealed) : undefined }));
  const now = new Set(mine.map((l) => l.id + (l.sealed ?? '')));
  const copies = read.filter((o) => !now.has(o.e.of + o.e.seal)).map((o): Letter => ({ id: o.id, label: o.e.label, idea: o.e.idea, text: o.text, at: o.at, sealed: o.e.seal, on: o.e.on, opened: o.at, copy: true }));
  return [...mine, ...copies].sort((a, b) => Number(!!a.sealed) - Number(!!b.sealed) || b.at.localeCompare(a.at));
}

export interface Draft { label: string; idea?: string; text: string; on?: ISODate }
const extras = (d: { idea?: string; on?: ISODate }) => ({ ...(d.idea ? { idea: d.idea } : {}), ...(d.on && isValidDate(d.on) ? { on: d.on } : {}) });
/** Saves a draft, a new one when there's no id yet. A sealed letter is left alone. */
export const saveDraft = (vault: Vault, id: string, d: Draft): Promise<void> => inTurn(async () => {
  const cur = vault.get('fokusGift', id);
  if (cur?.letter?.k === 'letter' && cur.letter.sealed) return;
  const label = d.label.slice(0, LABEL_MAX), text = d.text.slice(0, LETTER_MAX);
  if (!cur && !text.trim() && !label.trim()) return;
  if (cur?.letter?.k === 'letter' && cur.text === text && cur.letter.label === label && cur.letter.idea === d.idea && cur.letter.on === d.on) return;
  await vault.put('fokusGift', { text, at: cur?.at ?? now(), letter: { k: 'letter', label, ...extras(d) } }, { id });
});
export const sealLetter = (vault: Vault, id: string, d: Draft): Promise<void> => inTurn(async () => {
  if (!d.text.trim() || !d.label.trim()) return;
  const cur = vault.get('fokusGift', id);
  if (cur?.letter?.k === 'letter' && cur.letter.sealed) return;
  await vault.put('fokusGift', { text: d.text.slice(0, LETTER_MAX), at: cur?.at ?? now(), letter: { k: 'letter', label: d.label.trim().slice(0, LABEL_MAX), ...extras(d), sealed: now() } }, { id });
});
/** Back to a draft, only while the seal is whole. Sealed again it is a new envelope. */
export const takeBack = (vault: Vault, id: string, today: ISODate): Promise<boolean> => inTurn(async () => {
  const cur = vault.get('fokusGift', id), l = cur?.letter;
  if (!cur || l?.k !== 'letter' || !l.sealed || isBroken(l, today)) return false;
  if (all(vault, 'opened').some((o) => o.e.of === id && o.e.seal === l.sealed)) return false;
  await vault.put('fokusGift', { ...cur, letter: { k: 'letter', label: l.label, ...extras(l) } }, { id });
  return true;
});
/** Only a draft can be thrown away. */
export const dropDraft = (vault: Vault, id: string): Promise<void> => inTurn(async () => {
  const cur = vault.get('fokusGift', id);
  if (cur?.letter?.k === 'letter' && !cur.letter.sealed) await vault.remove('fokusGift', id);
});

/** She reads it: written down before a word is shown, and for good. A letter with a day on it can't be opened before. */
export const openLetter = (vault: Vault, id: string, today: ISODate): Promise<Opened | undefined> => inTurn(async () => {
  const cur = vault.get('fokusGift', id), l = cur?.letter;
  if (!cur || l?.k !== 'letter' || !l.sealed || (l.on && !isBroken(l, today))) return undefined;
  const key = await vault.idFor('fokusGift', openedKey(id, l.sealed));
  if (!vault.get('fokusGift', key)) await vault.put('fokusGift', { text: cur.text, at: now(), letter: { k: 'opened', of: id, seal: l.sealed, label: l.label, ...extras(l) } }, { id: key });
  return openedBy(vault).find((o) => o.id === key);
});

// ---------------------------------------------------------------- the capsule

export interface Note { id: string; text: string; sealed?: string }
export interface Capsule { id: string; starts: ISODate; opens: ISODate; at: string; notes: Partial<Record<Role, Note>>; /** both notes are in */ closed: boolean }

/** The same day next year. The 29th of February has to make do with the 28th. */
export function yearAfter(d: ISODate): ISODate {
  const y = Number(d.slice(0, 4)) + 1, next = `${y}${d.slice(4)}`;
  return isValidDate(next) ? next : `${y}-02-28`;
}
/** The day to suggest: their own day when the family file knows it, or today. */
export function suggestStart(today: ISODate, us?: string): ISODate {
  if (!us) return today;
  const y = Number(today.slice(0, 4));
  for (const x of [`${y}-${us}`, `${y + 1}-${us}`]) if (isValidDate(x) && x >= today) return x;
  return today;
}

/** Every capsule, the newest first. */
export function capsules(vault: Vault): Capsule[] {
  const notes = all(vault, 'note');
  return all(vault, 'capsule').map((c) => {
    const of = (r: Role): Note | undefined => {
      const n = notes.find((x) => x.e.capsule === c.id && x.e.from === r);
      return n && { id: n.id, text: n.text, sealed: n.e.sealed };
    };
    const her = of('tracker'), him = of('partner');
    return { id: c.id, starts: c.e.starts, opens: c.e.opens, at: c.at, notes: { ...(her ? { tracker: her } : {}), ...(him ? { partner: him } : {}) }, closed: !!(her?.sealed && him?.sealed) };
  }).sort((a, b) => b.starts.localeCompare(a.starts) || a.at.localeCompare(b.at));
}
/** She finds out on the day itself; until then only the one who set it knows. */
export const capsulesFor = (vault: Vault, me: Role, today: ISODate): Capsule[] =>
  capsules(vault).filter((c) => me === 'partner' || c.starts <= today || !!c.notes.tracker);
export const isReady = (c: Capsule, today: ISODate) => today >= c.opens;

export const setCapsule = (vault: Vault, by: Role, starts: ISODate, id?: string): Promise<void> => inTurn(async () => {
  if (!isValidDate(starts)) return;
  const cur = id ? capsules(vault).find((c) => c.id === id) : undefined;
  // once somebody has put a note in, the day is the day
  if (id && (!cur || cur.notes.tracker?.sealed || cur.notes.partner?.sealed)) return;
  await vault.put('fokusGift', { text: '', at: cur?.at ?? now(), letter: { k: 'capsule', starts, opens: yearAfter(starts), by } }, id ? { id } : {});
});

const noteId = (vault: Vault, capsule: string, from: Role) => vault.idFor('fokusGift', `capsule:note:${capsule}:${from}`);
export const saveNote = (vault: Vault, capsule: string, from: Role, text: string, seal = false): Promise<void> => inTurn(async () => {
  const id = await noteId(vault, capsule, from), cur = vault.get('fokusGift', id);
  if (cur?.letter?.k === 'note' && cur.letter.sealed) return;
  if (seal ? !text.trim() : (cur?.text ?? '') === text) return;
  await vault.put('fokusGift', { text: text.slice(0, LETTER_MAX), at: cur?.at ?? now(), letter: { k: 'note', capsule, from, ...(seal ? { sealed: now() } : {}) } }, { id });
});
/** Possible until the other note is in as well; from then on it is shut. */
export const takeNoteBack = (vault: Vault, capsule: string, from: Role, today: ISODate): Promise<void> => inTurn(async () => {
  const c = capsules(vault).find((x) => x.id === capsule), n = c?.notes[from];
  if (!c || !n?.sealed || c.closed || isReady(c, today)) return;
  await vault.put('fokusGift', { text: n.text, at: vault.get('fokusGift', n.id)?.at ?? now(), letter: { k: 'note', capsule, from } }, { id: n.id });
});

// ---------------------------------------------------------------- what's new, on this phone

const SEEN = 'dg-letters-seen';
const seen = (): Set<string> => {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
};
const keys = (vault: Vault, me: Role, today: ISODate): string[] => [
  ...(me === 'tracker' ? sealedFor(vault).map((l) => l.id + l.sealed + (isBroken(l, today) ? '*' : '')) : written(vault).filter((l) => l.opened || isBroken(l, today)).map((l) => `${l.id}${l.sealed}${l.opened ? '!' : '*'}`)),
  ...capsulesFor(vault, me, today).flatMap((c) => (isReady(c, today) ? [`${c.id}!`] : me === 'tracker' ? [c.id] : [])),
];
export const hasNews = (vault: Vault, me: Role, today: ISODate): boolean => {
  const k = keys(vault, me, today);
  if (!k.length) return false;
  const s = seen();
  return k.some((x) => !s.has(x));
};
/** A capsule that is ready stays news until it has been opened. */
export function markSeen(vault: Vault, me: Role, today: ISODate, opened?: string) {
  const ready = new Set(capsulesFor(vault, me, today).filter((c) => isReady(c, today)).map((c) => `${c.id}!`));
  const s = seen();
  const add = keys(vault, me, today).filter((k) => !ready.has(k) && !s.has(k));
  if (opened && !s.has(`${opened}!`)) add.push(`${opened}!`);
  if (!add.length) return;
  try {
    localStorage.setItem(SEEN, JSON.stringify([...s, ...add]));
  } catch {
    /* private mode: the dot stays, nothing else happens */
  }
}
/** Has the opening been watched on this phone? A new phone simply gets to see it again. */
export const wasOpened = (capsule: string) => seen().has(`${capsule}!`);

/** The next day on which something opens by itself: a capsule for both of them, a letter for her. */
export const nextOpening = (vault: Vault, me: Role, today: ISODate): ISODate | undefined =>
  [...capsulesFor(vault, me, today).filter((c) => c.opens >= today && (c.notes.tracker?.sealed || c.notes.partner?.sealed)).map((c) => c.opens), ...(me === 'tracker' ? sealedFor(vault).flatMap((l) => (l.on && l.on >= today ? [l.on] : [])) : [])].sort()[0];

/** 0 when it was closed, 1 on the day it opens. */
export const elapsed = (c: Pick<Capsule, 'starts' | 'opens'>, today: ISODate) => Math.min(1, Math.max(0, (toUTC(today) - toUTC(c.starts)) / (toUTC(c.opens) - toUTC(c.starts))));

// ---------------------------------------------------------------- the plain copy in Settings

/** Her backup file holds everything in plain words. These stay in it, so nothing is lost, but not readable at a glance. */
export function veil(data: { text: string; letter?: LetterEntry; evening?: object }, vault: Vault, today: ISODate): object {
  if (data.evening) return { sealedTextBase64: btoa(JSON.stringify(data.evening)) };
  const e = data.letter;
  if (!e || (e.k !== 'letter' && e.k !== 'note')) return data;
  if (e.k === 'note' && capsules(vault).some((c) => c.id === e.capsule && isReady(c, today))) return data;
  let s = '';
  for (const b of new TextEncoder().encode(data.text)) s += String.fromCharCode(b);
  const { text: _, ...rest } = data;
  return { ...rest, sealedTextBase64: btoa(s) };
}
