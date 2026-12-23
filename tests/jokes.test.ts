import { describe, expect, it } from 'vitest';
import { JOKES, JOKE_COUNT, jokeText, pickJoke, poolFor, type JokeState } from '@/lib/jokes';

describe('678-joke cycle', () => {
  it('has 678 unique jokes, each in English and Arabic', () => {
    expect(JOKE_COUNT).toBe(678);
    expect(new Set(JOKES.map((j) => j.id)).size).toBe(678);
    expect(new Set(JOKES.map((j) => j.en.toLowerCase())).size).toBe(678);
    for (const j of JOKES) {
      expect(j.en.length).toBeGreaterThan(10);
      expect(j.ar.length).toBeGreaterThan(5);
      expect(j.en).not.toMatch(/<|>|https?:/);
    }
  });

  it('keeps one joke per day, never repeats in a round, then starts over from the top', () => {
    const pool = poolFor('pillActive');
    let st: JokeState | undefined;
    const seen = new Set<string>();
    const d0 = Date.UTC(2027, 0, 1);
    const day = (i: number) => new Date(d0 + i * 86_400_000).toISOString().slice(0, 10);
    let wrappedAt = -1;
    for (let i = 0; i < pool.length + 3; i++) {
      const p = pickJoke(st, 'pillActive', day(i));
      // Opening the app again on the same day gives the same joke.
      expect(pickJoke(p.state, 'pillActive', day(i)).joke.id).toBe(p.joke.id);
      expect(pickJoke(p.state, 'pillActive', day(i)).changed).toBe(false);
      if (p.wrapped) {
        wrappedAt = i;
        expect(p.joke.id).toBe(pool[0].id); // back to the top
        expect(p.state.round).toBe(2);
      } else if (wrappedAt < 0) {
        expect(seen.has(p.joke.id)).toBe(false);
        seen.add(p.joke.id);
      }
      st = p.state;
    }
    expect(wrappedAt).toBe(pool.length);
    expect(seen.size).toBe(pool.length);
    expect(Object.keys(st!.picks).length).toBeLessThanOrEqual(7);
  });

  it('only shows jokes that fit the day', () => {
    const p = pickJoke(undefined, 'pillBreak', '2027-01-01');
    expect(['any', 'pillBreak']).toContain(p.joke.phase);
    expect(poolFor('pillBreak').every((j) => j.phase === 'any' || j.phase === 'pillBreak')).toBe(true);
  });

  it('fills in his name', () => {
    const j = JOKES.find((x) => x.en.includes('{him}'))!;
    expect(jokeText(j, 'en', 'Ata')).toContain('Ata');
    expect(jokeText(j, 'en', 'Ata')).not.toContain('{him}');
  });
});
