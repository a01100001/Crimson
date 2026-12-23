// The daily joke cycle: 678 jokes in a fixed order. Each day shows the next
// joke she hasn't seen this round that fits the day (her pack day or cycle
// phase, or "any"). When no unseen joke fits, the round is over: it starts
// again from the top and Ata gets a heads-up to write new ones.
// State lives in the vault (encrypted, synced), so both phones agree.
import catalog from '@/data/jokes.json';

export type JokePhase = 'any' | 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'late' | 'unknown' | 'pillActive' | 'pillBreak';
export interface Joke {
  id: string;
  phase: JokePhase;
  en: string;
  ar: string;
}
export interface JokeState {
  round: number;
  seen: string[];
  /** date -> joke id, so a day keeps its joke; only the last few days are kept */
  picks: Record<string, string>;
  roundStartedAt: string;
  /** the round in which the "running low" heads-up was raised */
  lowRound?: number;
}

export const JOKES: Joke[] = catalog.items as Joke[];
export const JOKE_COUNT = JOKES.length;
/** Heads-up for Ata when this few unseen jokes are left for today's kind of day. */
export const LOW_AT = 14;

export function jokeById(id: string | undefined): Joke | undefined {
  return id ? JOKES.find((j) => j.id === id) : undefined;
}

export function poolFor(phase: string): Joke[] {
  return JOKES.filter((j) => j.phase === 'any' || j.phase === phase);
}

export function freshState(now = new Date()): JokeState {
  return { round: 1, seen: [], picks: {}, roundStartedAt: now.toISOString() };
}

export interface Pick {
  joke: Joke;
  state: JokeState;
  changed: boolean;
  /** true on the day a round ended and a new one began */
  wrapped: boolean;
  /** unseen jokes left for this kind of day, after today's */
  left: number;
}

export function pickJoke(prev: JokeState | undefined, phase: string, date: string, now = new Date()): Pick {
  const st = prev ?? freshState(now);
  const pool = poolFor(phase);
  const seen = new Set(st.seen);
  const left = () => pool.filter((j) => !seen.has(j.id)).length;
  const kept = jokeById(st.picks[date]);
  if (kept) return { joke: kept, state: st, changed: !prev, wrapped: false, left: left() };

  let next = pool.find((j) => !seen.has(j.id));
  let round = st.round;
  let wrapped = false;
  let roundStartedAt = st.roundStartedAt;
  if (!next) {
    // Round over: start again from the top.
    round += 1;
    wrapped = true;
    seen.clear();
    roundStartedAt = now.toISOString();
    next = pool[0];
  }
  seen.add(next.id);
  const days = Object.keys(st.picks).filter((d) => d !== date).sort().slice(-6);
  const picks: Record<string, string> = {};
  for (const d of days) picks[d] = st.picks[d];
  picks[date] = next.id;
  const state: JokeState = { ...st, round, seen: [...seen], picks, roundStartedAt };
  return { joke: next, state, changed: true, wrapped, left: left() };
}

/** Fill the joke's placeholders. */
export function jokeText(j: Joke, lang: 'en' | 'ar', him: string): string {
  return (lang === 'ar' ? j.ar || j.en : j.en).replaceAll('{him}', him);
}
