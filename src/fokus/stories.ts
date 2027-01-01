// Reads the tales he tells. The format is described at the top of
// content/fokus/tales/01-first-six.txt.
import { parseShot, type Shot } from './stage/shots';

export type Format = 'comic' | 'slides' | 'film';
export type Zoom = 'slow' | 'crash' | 'creep' | 'wrong' | 'late' | 'tilt';
export const ZOOMS: Zoom[] = ['slow', 'crash', 'creep', 'wrong', 'late', 'tilt'];
export interface Choice { label: string; later: string; shots: Shot[] }
export interface Tale {
  id: string;
  format: Format;
  title: string;
  ask: string;
  lead: string;
  shots: Shot[];
  question?: string;
  choices: Choice[];
  end: Shot[];
  moral: string;
  zoom: Zoom;
  trophy: { prop: string; name: string };
  /** kept for a day of its own: her day, his, theirs, the one with the roses, or an evening at the restaurant */
  on?: Occasion;
  /** not before this day, and then before the others: 'YYYY-MM-DD', only ever in the family file */
  from?: string;
  /** on its day it comes first, even before a story in chapters that starts that day */
  first?: boolean;
  /** the tale she has to have heard before this one can come */
  needs?: string;
  /** a film without colours */
  look?: 'grey';
  /** what she sees before he begins, when he isn't just sitting there */
  open?: Shot;
  /** ... and what the button says then */
  go?: string;
  /** what's playing under a film */
  tune?: 'cello';
  /** one chapter of a longer story: what it needs, and what it leaves behind (src/fokus/season.ts) */
  part?: Part;
}
/** Paper that can be picked up and turned over. */
export interface Sheet { id: string; front: string[]; back: string[]; /** what he says to each touch; at the `turn`-th it is turned over */ says: string[]; turn: number; /** lines to choose from: the right one turns it over */ picks?: { words: string; says: string; right?: boolean }[] }
/** Somebody drops a hint so many days after the chapter: who, what, and what they say to somebody else afterwards. */
export interface Nudge { day: number; who: string; say: string; then?: string; /** the paper lifts a corner by itself */ lift?: boolean }
export interface Clue { id: string; title: string; sheet?: string; nudges: Nudge[]; /** something to follow through his room, from one place to the next; at the last one she has it */ trail?: { at: string; say: string }[]; /** what they say when she has been quick: {n} minutes */ quick?: { who: string; say: string } }
export interface Part {
  /** which story, and which turn; two with the same turn are two ways to go */
  of: string; n: number;
  /** clues that she has solved, chapters that she has seen; '!' for hasn't */
  if: string[];
  /** its day counts for more than its turn */
  jump?: boolean;
  hour?: number;
  /** only on a day like this, or at the latest on that one */
  when?: { sky: 'wet' | 'apart'; until: string };
  /** what stands in his room before its day, on it, and from then on ('-x' takes x away) */
  wait: string[]; due: string[]; after: string[];
  /** the other tales come back after this one, these first */
  then?: string[];
  /** what passes the window on the evening of that day, and what it is called */
  tonight?: { id: string; title: string };
  /** the story so far, for somebody who comes to this chapter without the one before it */
  recap?: Shot[];
  /** what she's told about herself, where a caption says {know}: the last clue that she has solved, or the one with no name */
  know?: { clue: string; say: string }[];
  /** a question for the day after, her answers, and what is said to all of them */
  morning?: { say: string; chips: string[]; then: string };
  /** he leads over to the tale of a day of theirs */
  bridge?: string;
  /** the words on her lock screen when its hour has come */
  bell?: string;
  /** what he says on a hard day in its place */
  low?: string;
  touch: Record<string, string>;
  sheets: Sheet[];
  clue?: Clue;
}
export const OCCASIONS = ['her', 'him', 'us', 'heart', 'dinner', 'book'] as const;
export type Occasion = (typeof OCCASIONS)[number];
/** Names that stay on their phones; these are what everybody else sees. */
export const PUBLIC_NAMES = { queen: 'Queen Vesper', lord: 'Lord Grumblewick', squire: 'Sir Spud', house: 'The Restaurant That Isn’t There' };
export type Names = typeof PUBLIC_NAMES;

const words = (s: string) => s.split(/[\s,]+/).filter(Boolean);
const HEAD = /^(part|if|jump|hour|when|wait|due|after|then|tonight|bridge|low|bell|touch|sheet|says|turn|pick|clue|trail|hint|quick|recap|know|morning):\s*(.*)$/;
/** One line of a chapter's head. `sheet` starts a paper; the lines under it are about that one. */
function chapter(t: Tale, k: string, v: string) {
  const p = (t.part ??= { of: '', n: 0, if: [], wait: [], due: [], after: [], touch: {}, sheets: [] });
  const bits = v.split('|').map((x) => x.trim()), sheet = p.sheets.at(-1);
  if (k === 'part') { const m = v.match(/^(?:(\w+)\s+)?(\d+)$/); if (!m) throw new Error(`bad part "${v}"`); p.of = m[1] ?? ''; p.n = Number(m[2]); }
  else if (k === 'if' || k === 'wait' || k === 'due' || k === 'after' || k === 'then') p[k] = words(v);
  else if (k === 'jump') p.jump = true;
  else if (k === 'hour') p.hour = Number(v);
  else if (k === 'when') { const m = v.match(/^(wet|apart) until (\d{4}-\d\d-\d\d)$/); if (!m) throw new Error(`bad when "${v}"`); p.when = { sky: m[1] as 'wet', until: m[2] }; }
  else if (k === 'tonight') p.tonight = { id: bits[0], title: bits[1] ?? bits[0] };
  else if (k === 'bridge' || k === 'low' || k === 'bell') p[k] = v;
  else if (k === 'touch') p.touch[bits[0]] = bits[1] ?? '';
  else if (k === 'sheet') p.sheets.push({ id: bits[0], front: (bits[1] ?? '').split(' / '), back: (bits[2] ?? '').split(' / '), says: [], turn: Infinity });
  else if (k === 'says' && sheet) sheet.says.push(v);
  else if (k === 'turn' && sheet) { sheet.turn = sheet.says.length + 1; sheet.says.push(v); }
  else if (k === 'pick' && sheet) (sheet.picks ??= []).push({ words: bits[0].replace(/^\*\s*/, ''), says: bits[1] ?? '', ...(v.startsWith('*') ? { right: true } : {}) });
  else if (k === 'recap') (p.recap ??= []).push({ ...parseShot(v), now: / now\b/.test(v.split('|')[0]) });
  else if (k === 'know') (p.know ??= []).push({ clue: bits[0], say: bits[1] ?? '' });
  else if (k === 'morning') { if (bits.length < 3) throw new Error(`bad morning "${v}"`); p.morning = { say: bits[0], chips: bits.slice(1, -1), then: bits.at(-1)! }; }
  else if (k === 'clue') p.clue = { id: bits[0], title: bits[1] ?? bits[0], sheet: sheet?.id, nudges: [] };
  else if (k === 'hint' && p.clue) { const m = v.match(/^(\d+)\s*(lift)?\s*\|\s*([^|]*)\|\s*(.*)$/); if (!m) throw new Error(`bad hint "${v}"`); const [say, then] = m[4].split('//').map((x) => x.trim()); p.clue.nudges.push({ day: Number(m[1]), who: m[3].trim(), say, ...(then ? { then } : {}), ...(m[2] ? { lift: true } : {}) }); }
  else if (k === 'trail' && p.clue) (p.clue.trail ??= []).push({ at: bits[0], say: bits[1] ?? '' });
  else if (k === 'quick' && p.clue) p.clue.quick = { who: bits[0], say: bits[1] ?? '' };
  else throw new Error(`"${k}" has nothing to belong to`);
}

export function parseTales(src: string, names: Partial<Names> = {}): Tale[] {
  const n: Names = { ...PUBLIC_NAMES, ...names };
  const text = src.replace(/\{(queen|lord|squire|house)\}/g, (_, k: keyof Names) => n[k]);
  const out: Tale[] = [];
  for (const block of text.split(/^=== /m).slice(1)) {
    const [head, ...lines] = block.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    const [id, format, title] = head.split('|').map((x) => x.trim());
    const t: Tale = { id, format: format as Format, title, ask: '', lead: '', shots: [], choices: [], end: [], moral: '', zoom: 'slow', trophy: { prop: '', name: '' } };
    let into = t.shots;
    for (const l of lines) {
      const m = l.match(/^(ask|lead|moral|trophy|on|from|first|needs|look|tune|open|go|press|music|under|a|b|\?)(?::\s*|\s+)(.*)$/);
      const head = l.match(HEAD);
      if (l === '=') into = t.end;
      else if (head) chapter(t, head[1], head[2].trim());
      else if (!m) into.push(t.part ? { ...parseShot(l), now: / now\b/.test(l.split('|')[0]) } : parseShot(l));
      else if (m[1] === 'ask') t.ask = m[2];
      else if (m[1] === 'lead') t.lead = m[2];
      else if (m[1] === 'on') t.on = m[2] as Occasion;
      else if (m[1] === 'from') t.from = m[2].trim();
      else if (m[1] === 'first') t.first = true;
      else if (m[1] === 'needs') t.needs = m[2].trim();
      else if (m[1] === 'look') t.look = m[2].trim() as Tale['look'];
      else if (m[1] === 'tune') t.tune = m[2].trim() as Tale['tune'];
      else if (m[1] === 'open') t.open = parseShot(m[2]);
      else if (m[1] === 'go') t.go = m[2];
      // these three belong to the picture above them
      else if (m[1] === 'press') into[into.length - 1].press = m[2];
      else if (m[1] === 'music') into[into.length - 1].music = m[2].trim() as Shot['music'];
      else if (m[1] === 'under') into[into.length - 1].under = parseShot(m[2]);
      else if (m[1] === '?') t.question = m[2];
      else if (m[1] === 'trophy') { const [prop, ...name] = m[2].split(','); t.trophy = { prop: prop.trim(), name: name.join(',').trim() }; }
      else if (m[1] === 'moral') { const [w, z] = m[2].split('|').map((x) => x.trim()); t.moral = w; t.zoom = (z as Zoom) || 'slow'; }
      else { const [label, later = ''] = m[2].split('//').map((x) => x.trim()); const c: Choice = { label, later, shots: [] }; t.choices.push(c); into = c.shots; }
    }
    out.push(t);
  }
  return out;
}
