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
}
export const OCCASIONS = ['her', 'him', 'us', 'heart', 'dinner'] as const;
export type Occasion = (typeof OCCASIONS)[number];
/** Names that stay on their phones; these are what everybody else sees. */
export const PUBLIC_NAMES = { queen: 'Queen Vesper', lord: 'Lord Grumblewick', squire: 'Sir Spud', house: 'The Restaurant That Isn’t There' };
export type Names = typeof PUBLIC_NAMES;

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
      const m = l.match(/^(ask|lead|moral|trophy|on|from|a|b|\?)(?::\s*|\s+)(.*)$/);
      if (l === '=') into = t.end;
      else if (!m) into.push(parseShot(l));
      else if (m[1] === 'ask') t.ask = m[2];
      else if (m[1] === 'lead') t.lead = m[2];
      else if (m[1] === 'on') t.on = m[2] as Occasion;
      else if (m[1] === 'from') t.from = m[2].trim();
      else if (m[1] === '?') t.question = m[2];
      else if (m[1] === 'trophy') { const [prop, ...name] = m[2].split(','); t.trophy = { prop: prop.trim(), name: name.join(',').trim() }; }
      else if (m[1] === 'moral') { const [w, z] = m[2].split('|').map((x) => x.trim()); t.moral = w; t.zoom = (z as Zoom) || 'slow'; }
      else { const [label, later = ''] = m[2].split('//').map((x) => x.trim()); const c: Choice = { label, later, shots: [] }; t.choices.push(c); into = c.shots; }
    }
    out.push(t);
  }
  return out;
}
