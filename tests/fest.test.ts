import { describe, expect, it } from 'vitest';
import data from '@/fokus/data/yard.json';
import { festOn, placed } from '@/fokus/yard/fest';
import { outdoors } from '@/fokus/yard/plan';
import { parseYard } from '@/fokus/yard/script';

const acts = parseYard(data.src);

describe('tournament days', () => {
  const fests = [{ id: 'cup', day: '2030-03-10' }];
  it('gives way to a day that is already taken, and puts the poster up the day before', () => {
    const busy = (d: string) => d === '2030-03-10';
    expect(placed(fests, busy)[0].day).toBe('2030-03-11');
    expect(festOn('2030-03-10', fests, busy)?.look).toBe('eve');
    expect(festOn('2030-03-11', fests, busy)?.look).toBe('day');
    expect(festOn('2030-03-12', fests, busy)).toBeNull();
  });
  it('never sends him to the lists on an ordinary day, and always on a tournament day', () => {
    for (let m = 0; m < 24 * 60; m += 12) {
      expect(outdoors(acts, '2030-03-09', m).kind).not.toBe('fest');
      expect(outdoors(acts, '2030-03-11', m, 'day').kind).toBe('fest');
    }
  });
});
