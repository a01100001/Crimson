// Her first week with him, and the things that she hasn't found yet. Pure
// rules: what is due today, how loudly he may mention it, and when he stops.
import type { FokusState, Lines } from './brain';
import { hash } from './life';
import type { Thing } from './stage/poke';
import type { Clip } from './stage/anim';
import { addDays, diffDays, todayLocal, type ISODate } from '@/lib/dates';

/** one a day, in this order. A day on which she doesn't come is not a day. */
export const WEEK = ['home', 'chat', 'lamp', 'us', 'garden', 'cards', 'blanket'] as const;
export type Intro = (typeof WEEK)[number];
/** where a tap can take her */
export type Find = 'things' | 'talk' | 'kiss' | 'garden' | 'cards' | 'blanket' | 'castle' | 'letters';
export type Found = Partial<Record<Find, ISODate>>;

/** The day's introduction, if there is one left and she hasn't had one today. On a hard day it waits, and so it
 * does while he sits with her (`stays`: 'now'); on the day of such an evening ('day') he doesn't call her outside. */
export function introFor(st: FokusState, today: ISODate, low = false, found: Found = {}, stays?: 'day' | 'now'): Intro | undefined {
  if (!(st.arrived ?? st.met)) return undefined;
  const seen = { ...(st.intro ? { chat: todayLocal(new Date(st.intro)) } : {}), ...st.week };
  if (Object.values(seen).some((d) => d >= today)) return undefined;
  // what she has found by herself needs no introduction; the garden's evening and the wool are worth it anyway
  const next = WEEK.find((k) => !seen[k] && !(k === 'us' && found.kiss) && !(k === 'cards' && found.cards));
  // the week begins at the door. Anybody who came in before there was a week has seen the house
  return (low || stays === 'now' || (stays && next === 'garden')) && next !== 'home' ? undefined : next;
}
/** The garden goes on calling for the rest of that day, until she has been out there. */
export const calling = (st: FokusState, today: ISODate, found: Found) => st.week?.garden === today && found.garden !== today;

// ------------------------------------------------------------ what he says

/** One thing that he says, and what she can say to it. */
export interface Turn { say: string; clip?: Clip; chips: { t: string; to?: string; /** or simply what he says to that */ then?: string; find?: Find; go?: 'today'; /** ask the phone for notifications, then go on */ ring?: 'yes' | 'no' }[] }
export const LATER = 'Later';
const TURNS: Record<string, Turn> = {
  home: { say: 'week.home', clip: 'think', chips: [{ t: 'Growing up. It took ages.', to: 'home.grew' }, { t: 'Looking for you.', to: 'home.looked' }, { t: 'Me? YOU were the one who left.', to: 'home.left' }] },
  'home.grew': { say: 'week.home.grew', clip: 'laugh', chips: [{ t: 'You’ve shrunk.', to: 'home.house' }] },
  'home.looked': { say: 'week.home.looked', clip: 'hug', chips: [{ t: 'Don’t get used to it.', to: 'home.house' }] },
  'home.left': { say: 'week.home.left', clip: 'shrug', chips: [{ t: 'A likely story.', to: 'home.house' }] },
  'home.house': { say: 'week.home.house', clip: 'tell', chips: [{ t: 'Show me', go: 'today' }, { t: LATER }] },
  'home.log': { say: 'week.home.log', clip: 'tell', chips: [{ t: 'Show me', go: 'today' }, { t: LATER }] },
  'home.ring': { say: 'week.home.ring', clip: 'think', chips: [{ t: 'Go on, then.', ring: 'yes' }, { t: 'Not yet.', ring: 'no' }] },
  'home.rang': { say: 'week.home.rang', clip: 'laugh', chips: [{ t: 'Anything else?', to: 'home.house' }] },
  'home.unrung': { say: 'week.home.unrung', clip: 'shrug', chips: [{ t: 'Anything else?', to: 'home.house' }] },
  lamp: { say: 'week.lamp', clip: 'point', chips: [{ t: 'Fine. I won’t.', to: 'lamp.wont' }, { t: 'What lamp?', to: 'lamp.what' }] },
  'lamp.wont': { say: 'week.lamp.wont', clip: 'stare', chips: [] },
  'lamp.what': { say: 'week.lamp.what', clip: 'stare', chips: [] },
  'lamp.did': { say: 'week.lamp.did', clip: 'shout', chips: [{ t: 'Everything?', to: 'lamp.all' }] },
  'lamp.all': { say: 'week.lamp.all', clip: 'shrug', chips: [] },
  us: { say: 'week.us', clip: 'tell', chips: [{ t: 'Show me', find: 'kiss' }, { t: LATER }] },
  garden: { say: 'week.garden', chips: [{ t: 'Follow the light', find: 'garden' }, { t: LATER }] },
  'garden.known': { say: 'week.garden.known', chips: [{ t: 'Follow the light', find: 'garden' }, { t: LATER }] },
  cards: { say: 'week.cards', clip: 'brag', chips: [{ t: 'Deal', find: 'cards' }, { t: LATER }] },
  row: { say: 'row', clip: 'tell', chips: [{ t: 'Is he eating popcorn?', to: 'row.corn' }, { t: 'Can he hear us?', to: 'row.talk' }] },
  'row.corn': { say: 'row.corn', clip: 'shrug', chips: [{ t: 'And can he hear us?', to: 'row.talk' }] },
  'row.talk': { say: 'row.talk', clip: 'laugh', chips: [] },
  blanket: { say: 'week.blanket', clip: 'knit', chips: [{ t: 'Show me', find: 'blanket' }, { t: LATER }] },
};
export const turnOf = (id: string): Turn | undefined => TURNS[id];
export const TURN_KEYS = Object.values(TURNS).map((x) => x.say);
/** the same words every time, because they are only said once */
export const wordsFor = (lines: Lines, key: string) => (lines[key] ?? [])[0] ?? '';

// ------------------------------------------------------------ surprises she hasn't found

interface Hidden { id: Find; /** counted from the day of this introduction ... */ after?: Intro; /** ... or from so many days after he moved in */ day: number; /** what stirs in his room */ thing?: Thing }
export const HIDDEN: Hidden[] = [
  { id: 'talk', after: 'chat', day: 1 },
  { id: 'things', after: 'lamp', day: 2, thing: 'lamp' },
  { id: 'kiss', after: 'us', day: 3 },
  { id: 'garden', after: 'garden', day: 4, thing: 'door' },
  { id: 'cards', after: 'cards', day: 5 },
  { id: 'blanket', after: 'blanket', day: 6, thing: 'bed' },
  { id: 'castle', day: 8 },
  { id: 'letters', day: 9 },
];
export const STEPS = { stir: 3, say: 10, push: 21 };
/** ignored this often, he lets it go */
export const ENOUGH = 2;
export interface Hint { /** how often he has said it */ n: number; last?: ISODate; /** the moment of the one notification */ push?: string }
const times = (h: Hint | undefined, now: number) => (h?.n ?? 0) + (h?.push && Date.parse(h.push) < now ? 1 : 0);

export interface Hints { /** stirs or shines by itself */ stir: Find[]; /** he may drop it into the conversation, today */ say?: Find; /** the one that may go to her lock screen, and from which day on */ push?: { id: Find; from: ISODate } }
export function hintsFor(st: FokusState, found: Found, today: ISODate, now = Date.now(), can: (f: Find) => boolean = () => true): Hints {
  const out: Hints = { stir: [] };
  const from = st.arrived ?? st.met;
  if (!from) return out;
  const home = todayLocal(new Date(from)), said = Object.values(st.hints ?? {}).map((h) => h!.last).filter(Boolean).sort().at(-1);
  const pushes: { id: Find; from: ISODate }[] = [];
  for (const h of HIDDEN) {
    const mark = st.hints?.[h.id], n = times(mark, now);
    if (found[h.id] || n >= ENOUGH || !can(h.id)) continue;
    // an introduction that hasn't happened yet comes first
    if (h.after && !st.week?.[h.after] && !(h.after === 'chat' && st.intro) && diffDays(home, today) < 14) continue;
    const since = (h.after && st.week?.[h.after]) || addDays(home, h.day), days = diffDays(since, today);
    if (days >= STEPS.stir) out.stir.push(h.id);
    // one thing a day, and not two days in a row
    if (!out.say && !n && days >= STEPS.say && (!said || diffDays(said, today) >= 2)) out.say = h.id;
    if (n === 1 && mark?.last && !(mark.push && Date.parse(mark.push) < now)) {
      const a = addDays(since, STEPS.push), b = addDays(mark.last, 5);
      pushes.push({ id: h.id, from: a > b ? a : b });
    }
  }
  out.push = pushes.sort((a, b) => a.from.localeCompare(b.from))[0];
  return out;
}

// ------------------------------------------------------------ the important announcement

/**
 * Once a month, on a day and at an hour that only he knows, never within three
 * hours of her pill and never on a day of theirs. None in her first two weeks:
 * she has to know his voice before he may waste it.
 */
export function alarmAt(month: string, pillTime?: string, not: string[] = []): { date: ISODate; minutes: number } {
  let day = 4 + (hash(`${month}alarm`) % 22);
  while (not.includes(`${month.slice(5)}-${String(day).padStart(2, '0')}`)) day++;
  const [h, m] = (pillTime ?? '').split(':').map(Number), pill = Number.isFinite(h) ? h * 60 + (m || 0) : undefined;
  const slots = Array.from({ length: 19 }, (_, i) => 660 + i * 30).filter((x) => pill === undefined || Math.abs(x - pill) >= 180);
  return { date: `${month}-${String(day).padStart(2, '0')}`, minutes: slots[hash(`${month}at`) % slots.length] };
}
export const FIRST_ALARM = 14;
/** The one that is on, or coming: it waits for her for three days. */
export function alarmFor(st: FokusState, today: ISODate, pillTime?: string, not: string[] = []): { date: ISODate; minutes: number } | undefined {
  const from = st.arrived ?? st.met;
  if (!from) return undefined;
  const month = today.slice(0, 7), next = addDays(`${month}-28`, 5).slice(0, 7);
  for (const m of [month, next]) {
    const a = alarmAt(m, pillTime, not);
    if (st.alarm !== m && diffDays(a.date, today) <= 3 && diffDays(todayLocal(new Date(from)), a.date) >= FIRST_ALARM) return a;
  }
  return undefined;
}
export const alarmOn = (a: { date: ISODate; minutes: number } | undefined, today: ISODate, minutes: number) => !!a && (a.date < today || (a.date === today && a.minutes <= minutes)) && minutes >= 540 && minutes < 1320;
