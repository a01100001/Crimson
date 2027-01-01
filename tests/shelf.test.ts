import { describe, expect, it } from 'vitest';
import { freshFokus, type FokusState } from '@/fokus/brain';
import src from '@/fokus/data/tales.json';
import { FIRST_TALE, bookTale, lineUp, newTale, type Now } from '@/fokus/pace';
import { parseTales } from '@/fokus/stories';
import { programme } from '@/lib/backstage';
import { addDays } from '@/lib/dates';

// an invented story that starts on an invented day, one that opens that day,
// one kept for an anniversary, and one that waits for her word about a book
const MORE = `
=== c1 | film | Chapter One
part: thing 1
from: 2030-05-10
ask: q
lead: l
den mid | :sit | - | - | One.
moral: And that is why. | slow
trophy: jar, A Jar

=== c2 | film | Chapter Two
part: thing 2
from: 2030-05-20
then: on-a-mission
ask: q
lead: l
den mid | :sit | - | - | Two.
moral: And that is why. | slow
trophy: jar, A Jar

=== opener | comic | The Opener
from: 2030-05-10
first: yes
ask: q
lead: l
den mid | :sit | - | - | A present.
moral: And that is why. | slow
trophy: jar, A Jar

=== ours | comic | Ours
on: us
ask: q
lead: l
den mid | :sit | - | - | Us.
moral: And that is why. | slow
trophy: jar, A Jar

=== after | slides | Afterwards
on: book
needs: opener
ask: q
lead: l
den mid | :sit | - | - | The first page.
moral: And that is why. | slow
trophy: jar, A Jar
`;
const app = parseTales((src as { src: string }).src);
const tales = lineUp(app, parseTales(MORE));
const days = { us: '05-10' };

function seen(ids: string[], at = '2030-05-01'): FokusState {
  const s = freshFokus();
  for (const id of [FIRST_TALE, ...ids]) s.told[id] = { c: 0, at: `${at}T10:00:00` };
  return s;
}
const now = (today: string, x: Partial<Now> = {}): Now => ({ today, days, ...x });

describe('one that opens its day', () => {
  it('waits for its day', () => {
    expect(newTale(tales, seen([]), now('2030-05-09'))?.id).not.toBe('opener');
  });
  it('comes before the story in chapters and before the anniversary, then they follow on the same day', () => {
    const s = seen([]), got: string[] = [];
    for (let k = 0; k < 4; k++) {
      const t = newTale(tales, s, now('2030-05-10'));
      if (!t) break;
      got.push(t.id);
      s.told[t.id] = { c: 0, at: `2030-05-10T1${k}:00:00` };
    }
    expect(got.slice(0, 3)).toEqual(['opener', 'c1', 'ours']);
  });
  it('still comes first if she missed its day', () => {
    expect(newTale(tales, seen([]), now('2030-05-12'))?.id).toBe('opener');
  });
  it('waits on a hard day, and so does everything else new', () => {
    expect(newTale(tales, seen([]), now('2030-05-10', { low: true }))?.id).not.toBe('opener');
  });
  it('does not come twice', () => {
    expect(newTale(tales, seen(['opener']), now('2030-05-11'))?.id).not.toBe('opener');
  });
});

describe('the book', () => {
  it('is not asked about before she has heard why she is making one', () => {
    expect(bookTale(tales, seen([]))).toBeUndefined();
    expect(bookTale(tales, seen(['opener']))?.id).toBe('after');
  });
  it('never comes by itself', () => {
    const s = seen(['opener', 'c1', 'ours']);
    for (let i = 0; i < 60; i++) expect(newTale(tales, s, now(addDays('2030-05-11', i)))?.id).not.toBe('after');
  });
  it('comes once she has said it is finished, and then the shelf is gone', () => {
    const s = { ...seen(['opener', 'c1', 'c2', 'ours']), book: '2030-06-01' };
    expect(newTale(tales, s, now('2030-06-01', { book: true }))?.id).toBe('after');
    expect(bookTale(tales, s)).toBeUndefined();
  });
  it('shows on his list as kept for that day', () => {
    const acts = programme({ tales, state: seen(['opener']), today: '2030-05-11', days, films: { first: {}, said: [] }, sees: 'all' } as never);
    const row = acts.flatMap((a) => a.scenes).find((x) => x.id === 'tale.after');
    expect(row?.on).toBe('book');
  });
});
