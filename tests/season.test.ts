import { describe, expect, it } from 'vitest';
import { sideAt, startAt } from '@/components/fokus/Turning';
import { freshFokus, type FokusState } from '@/fokus/brain';
import src from '@/fokus/data/tales.json';
import { FIRST_TALE, lineUp, newTale, supply, type Now } from '@/fokus/pace';
import { bell, bridge, nudge, nudged, openClue, passed, pulled, season, sheetOf, solved, tonight, touched, touchedSheet, traces, trail, known, morning } from '@/fokus/season';
import { parseTales, type Tale } from '@/fokus/stories';
import { place, programme } from '@/lib/backstage';
import { addDays } from '@/lib/dates';

// an invented story about an invented button, on invented days
const STORY = `
=== b1 | film | Button One
part: button 1
from: 2030-03-10
wait: case
due: case
after: drawer
touch: case | Not yet.
touch: drawer | ~Hello.
bridge: The button would like to hear this one too.
low: It can wait.
ask: q
lead: l
den mid now | :sit | - | - | Here it is.
? Whose is it?
a: Mine // later a
den mid | :sit | - | - | Yours.
b: Yours // later b
den mid | :sit | - | - | Mine.
=
moral: And that is why. | slow
trophy: jar, A Jar

=== b2 | film | Button Two
part: button 2
from: 2030-03-14
due: -drawer open
after: -drawer -open empty slip lost
touch: drawer | It's gone.
tonight: shades | Two at the window
sheet: lost | It rolled away. | OLD
says: one
turn: two
says: three
sheet: slip | Not here. / (Here.) | Under the hat.
says: a
says: b
turn:
clue: hat | The back of it
hint: 2 | | Turn it.
hint: 4 | Somebody | {n} days. // And you.
hint: 6 lift | Nobody | Oops.
quick: Somebody | {n} minutes.
ask: q
lead: l

=== b3 | film | Button Three, Hat
part: button 3
from: 2030-03-20
if: hat

=== b3b | film | Button Three, No Hat
part: button 3
from: 2030-03-20
if: !hat

=== b4 | film | Button Four
part: button 4
from: 2030-03-22
when: wet until 2030-03-26

=== b5 | film | Button Five
part: button 5
from: 2030-03-28
hour: 17
then: later-two, later-one

=== b6 | film | The End
part: button 6
from: 2030-06-02
if: b5

=== b6b | film | The End, From the Beginning
part: button 6
from: 2030-06-02
if: !b5
jump: yes
`;
const family = [...parseTales(STORY), { ...parseTales('=== later-one | film | x')[0] }, { ...parseTales('=== later-two | film | y')[0] }, { ...parseTales('=== ours | film | z\non: us')[0] }];
const app = parseTales((src as { src: string }).src), tales = lineUp(app, family), days = { us: '03-10' };
const at = (d: string, h = 12) => `${d}T${String(h).padStart(2, '0')}:00:00`;
const had = (o: Record<string, string>, more: Partial<FokusState> = {}): FokusState => ({ ...freshFokus(), told: Object.fromEntries(Object.entries(o).map(([k, d]) => [k, { c: 0, at: at(d) }])), ...more });
const base = { [FIRST_TALE]: '2030-03-02' };

/** She comes every day but these, and hears everything that he has. */
function live(from: string, n: number, st: FokusState, o: { skip?: string[]; more?: (d: string) => Partial<Now>; list?: Tale[] } = {}) {
  const log: [string, string][] = [];
  for (let i = 0; i < n; i++) {
    const d = addDays(from, i);
    if (o.skip?.includes(d)) continue;
    for (let k = 0; k < 6; k++) {
      const t = newTale(o.list ?? tales, st, { today: d, days, hour: 18, ...o.more?.(d) });
      if (!t) break;
      st = { ...st, told: { ...st.told, [t.id]: { c: 0, at: at(d, 18) } } };
      log.push([d, t.id]);
    }
  }
  return { st, log };
}

describe('a story in chapters', () => {
  it('is read from the head of a tale, and an ordinary tale has none of it', () => {
    const b2 = family.find((t) => t.id === 'b2')!.part!;
    expect(b2).toMatchObject({ of: 'button', n: 2, due: ['-drawer', 'open'], tonight: { id: 'shades', title: 'Two at the window' } });
    expect(b2.clue).toEqual({ id: 'hat', title: 'The back of it', sheet: 'slip', quick: { who: 'Somebody', say: '{n} minutes.' }, nudges: [{ day: 2, who: '', say: 'Turn it.' }, { day: 4, who: 'Somebody', say: '{n} days.', then: 'And you.' }, { day: 6, who: 'Nobody', say: 'Oops.', lift: true }] });
    expect(b2.sheets.map((x) => [x.id, x.turn, x.says.length])).toEqual([['lost', 2, 3], ['slip', 3, 3]]);
    expect(family[0].shots[0]).toMatchObject({ set: 'den', cam: 'mid', now: true });
    expect(app.every((t) => !t.part)).toBe(true);
    expect(() => parseTales('=== x | film | X\npart: one')).toThrow();
  });
  it('keeps its order, one a day, with nothing new in between but a day of theirs; then the two that waited, and then the rest', () => {
    const { log } = live('2030-03-08', 50, had(base));
    expect(log.slice(0, 7)).toEqual([['2030-03-08', app.filter((t) => t.id !== FIRST_TALE)[0].id], ['2030-03-10', 'b1'], ['2030-03-10', 'ours'], ['2030-03-14', 'b2'], ['2030-03-20', 'b3b'], ['2030-03-26', 'b4'], ['2030-03-28', 'b5']]);
    expect(log.slice(7, 9).map((x) => x[1])).toEqual(['later-two', 'later-one']);
    expect(app.some((t) => t.id === log[9][1])).toBe(true);
  });
  it('waits for her when she is away, and then catches up a day at a time', () => {
    const { log } = live('2030-03-10', 20, had(base), { skip: ['2030-03-10', '2030-03-11', '2030-03-12', '2030-03-13', '2030-03-14', '2030-03-15'] });
    expect(log.slice(0, 3)).toEqual([['2030-03-16', 'b1'], ['2030-03-17', 'b2'], ['2030-03-20', 'b3b']]);
  });
  it('goes the way of the clue, and comes early on the right sort of day', () => {
    const { log } = live('2030-03-19', 10, solved(had({ ...base, b1: '2030-03-10', b2: '2030-03-14' }), 'hat'), { more: (d) => ({ wet: d === '2030-03-23' }) });
    expect(log.map((x) => x.join(' '))).toEqual(['2030-03-20 b3', '2030-03-23 b4', '2030-03-28 b5']);
  });
  it('does not come at night, before its hour, on a hard day, or while he has stopped it', () => {
    const st = had({ ...base, b1: '2030-03-10' }), n = { today: '2030-03-14', days, hour: 12 };
    expect(newTale(tales, st, n)?.id).toBe('b2');
    for (const hour of [3, 8, 22]) expect(newTale(tales, st, { ...n, hour })).toBeUndefined();
    expect(newTale(tales, st, { ...n, low: true })).toBeUndefined();
    expect(season(tales, st, { ...n, low: true }).held?.id).toBe('b2');
    expect(newTale(tales, st, { ...n, off: true })?.part).toBeUndefined();
    expect(newTale(tales, st, { ...n, off: true })).toBeDefined(); // the others come back in the meantime
    const five = had({ ...base, b1: '2030-03-10', b2: '2030-03-14', b3: '2030-03-20', b4: '2030-03-22' });
    expect(newTale(tales, five, { ...n, today: '2030-03-28', hour: 16 })).toBeUndefined();
    expect(newTale(tales, five, { ...n, today: '2030-03-28', hour: 17 })?.id).toBe('b5');
  });
  it('never comes before he has said where he was', () => {
    expect(newTale(tales, freshFokus(), { today: '2030-03-14', days, hour: 12 })?.id).toBe(FIRST_TALE);
  });
  it('has an ending for somebody who missed the rest', () => {
    const n = { today: '2030-06-02', days: {}, hour: 18 };
    expect(newTale(tales, had({ ...base, b1: '2030-05-30' }), n)?.id).toBe('b6b');
    expect(newTale(tales, had({ ...base, b1: '2030-03-10', b5: '2030-03-28' }), n)?.id).toBe('b6');
  });
  it('is not part of the stock, and a family file without one changes nothing', () => {
    expect(supply(tales, freshFokus()).some((t) => t.part)).toBe(false);
    const plain = lineUp(app, family.filter((t) => !t.part));
    expect(tales.filter((t) => !t.part).map((t) => t.id)).toEqual(plain.map((t) => t.id));
    expect(season(plain, had(base), { today: '2030-03-14' })).toEqual({ shut: false, first: [] });
  });
});

describe('what it leaves in his room', () => {
  const see = (st: FokusState, today: string) => traces(tales, st, { today, hour: 12 });
  it('changes with the chapters', () => {
    expect(see(had(base), '2030-03-03')).toEqual(['case']);
    expect(see(had({ ...base, b1: '2030-03-10' }), '2030-03-12')).toEqual(['drawer']);
    expect(see(had({ ...base, b1: '2030-03-10' }), '2030-03-14')).toEqual(['open']);
    expect(see(had({ ...base, b1: '2030-03-10', b2: '2030-03-14' }), '2030-03-15')).toEqual(['empty', 'lost', 'slip']);
  });
  it('answers when she touches it', () => {
    expect(touched(tales, had(base), 'case')).toBe('Not yet.');
    expect(touched(tales, had({ ...base, b1: '2030-03-10' }), 'drawer')).toBe('~Hello.');
    expect(touched(tales, had({ ...base, b1: '2030-03-10', b2: '2030-03-14' }), 'drawer')).toBe('It\'s gone.');
    expect(touched(tales, had(base), 'lamp')).toBeUndefined();
  });
  it('lets somebody pass the window once, on that evening or the next, until the story goes on', () => {
    const st = had({ ...base, b1: '2030-03-10', b2: '2030-03-14' });
    expect(tonight(tales, st, 12)).toBeUndefined();
    expect(tonight(tales, st, 19)?.id).toBe('b2');
    expect(tonight(tales, passed(st, 'b2', '2030-03-14'), 19)).toBeUndefined();
    expect(tonight(tales, had({ ...base, b2: '2030-03-14', b3: '2030-03-20' }), 19)).toBeUndefined();
  });
  it('leads over to the tale of a day of theirs, on that day', () => {
    const ours = family.find((t) => t.id === 'ours')!, st = had({ ...base, b1: '2030-03-10' });
    expect(bridge(tales, st, ours, '2030-03-10')).toContain('The button');
    expect(bridge(tales, st, ours, '2030-03-11')).toBeUndefined();
    expect(bridge(tales, st, app[1], '2030-03-10')).toBeUndefined();
  });
});

describe('the clue', () => {
  const st = had({ ...base, b1: '2030-03-10', b2: '2030-03-14' });
  it('gets one hint a visit, and an absence costs her nothing', () => {
    expect(nudge(tales, st, '2030-03-15')).toBeUndefined();
    expect(nudge(tales, st, '2030-03-19')).toMatchObject({ days: 5, nudge: { say: 'Turn it.' } });
    const one = nudged(st, 'hat', '2030-03-19');
    expect(nudge(tales, one, '2030-03-19')).toBeUndefined();
    expect(nudge(tales, one, '2030-03-20')).toMatchObject({ nudge: { who: 'Somebody' } });
  });
  it('goes quiet when she has it, and when the story has gone on', () => {
    expect(openClue(tales, st)?.clue.id).toBe('hat');
    expect(openClue(tales, solved(st, 'hat'))).toBeUndefined();
    expect(nudge(tales, solved(st, 'hat'), '2030-03-19')).toBeUndefined();
    expect(nudge(tales, { ...st, told: { ...st.told, b3b: { c: 0, at: at('2030-03-20') } } }, '2030-03-21')).toBeUndefined();
    const first = solved(st, 'hat', 'x');
    expect(solved(first, 'hat', 'y')).toBe(first);
  });
  it('stays open past a chapter that has no say in it', () => {
    const more = [...parseTales(STORY.replace(/part: button (\d)/g, (_, n: string) => `part: button ${+n > 2 ? +n + 1 : n}`)), ...parseTales('=== mid | film | Between\npart: button 3')];
    const on = { ...st, told: { ...st.told, mid: { c: 0, at: at('2030-03-16') } } };
    expect(nudge(more, on, '2030-03-18')).toMatchObject({ clue: { id: 'hat' }, days: 4 });
    expect(openClue(more, { ...on, told: { ...on.told, b3b: { c: 0, at: at('2030-03-20') } } })).toBeUndefined();
  });
  it('is on the back of a paper: it turns at its touch, and then as often as she likes', () => {
    const slip = sheetOf(tales, 'slip')!, lost = sheetOf(tales, 'lost')!;
    expect([0, 1, 2, 3, 4, 5].map((i) => sideAt(slip, i))).toEqual([{ back: false, says: 'a' }, { back: false, says: 'b' }, { back: true, says: '' }, { back: false, says: '' }, { back: true, says: '' }, { back: false, says: '' }]);
    expect([0, 1, 2, 3].map((i) => [sideAt(lost, i).back, sideAt(lost, i).says])).toEqual([[false, 'one'], [true, 'two'], [true, 'three'], [false, '']]);
    expect([0, 1, 2, 3, 7].map((n) => startAt(slip, n))).toEqual([0, 1, 2, 1, 1]);
    expect(touchedSheet(touchedSheet(st, 'slip', 3), 'slip', 1).season?.sheets).toEqual({ slip: 3 });
  });
});

describe('behind the scenes', () => {
  const run = (st: FokusState, today: string, off = false) => programme({ state: { ...st, arrived: at('2030-03-02') }, tales, films: { first: {}, week: today, n: 0, said: [] }, days, today, hour: 12, off, sees: 'all' });
  const list = (st: FokusState, today: string) => run(st, today).find((a) => a.id === 'season')!.scenes;
  it('has an act of its own, in order, with both ways while either can still come', () => {
    const x = list(had({ ...base, b1: '2030-03-10', b2: '2030-03-14' }), '2030-03-15');
    expect(x.map((y) => y.id)).toEqual(['tale.b1', 'tale.b2', 'window.b2', 'clue.hat', 'tale.b3', 'tale.b3b', 'tale.b4', 'tale.b5', 'tale.b6', 'tale.b6b']);
    expect(x.find((y) => y.id === 'clue.hat')).toMatchObject({ mark: 'open', hints: [0, 3], play: 'paper', of: 'slip' });
    expect(x.find((y) => y.id === 'tale.b3')).toMatchObject({ path: { clue: 'The back of it', yes: true }, day: '2030-03-20' });
    expect(x.find((y) => y.id === 'tale.b3b')).toMatchObject({ mark: 'next', path: { yes: false } });
    expect(run(had(base), '2030-03-15').find((a) => a.id === 'tales')!.scenes.some((y) => /^b\d/.test(y.of ?? ''))).toBe(false);
  });
  it('drops the way that she didn’t go, and says what is next', () => {
    const st = solved(had({ ...base, b1: '2030-03-10', b2: '2030-03-14', b3: '2030-03-20' }), 'hat', at('2030-03-16')), x = list(st, '2030-03-21');
    expect(x.map((y) => y.id)).not.toContain('tale.b3b');
    expect(x.find((y) => y.id === 'clue.hat')).toMatchObject({ mark: 'seen', day: '2030-03-16' });
    // at the latest: it doesn't know about the weather
    expect(place(run(st, '2030-03-21'), st).next).toMatchObject({ id: 'tale.b4', day: '2030-03-26' });
    expect(place(run(st, '2030-03-21', true), st).next?.id).not.toBe('tale.b4');
  });
});

describe('a chapter with an hour of its own', () => {
  const T = parseTales(`=== c1 | film | One
part: late 1
from: 2030-05-01
after: parcel grey away
ask: q
lead: l

=== c2 | film | Two
part: late 2
from: 2030-05-02
hour: 21
bell: Knock.
after: -parcel -grey -away
then: x
ask: q
lead: l`);
  const at = (told: Record<string, string>) => ({ ...freshFokus(), told: Object.fromEntries(Object.entries(told).map(([k, v]) => [k, { c: 0, at: new Date(v).toISOString() }])) }) as FokusState;
  it('waits for its hour, and has the whole evening', () => {
    const st = at({ c1: '2030-05-01T12:00' }), on = (hour: number, today = '2030-05-02') => season(T, st, { today, hour }).offer?.id;
    expect([9, 20, 21, 23].map((h) => on(h))).toEqual([undefined, undefined, 'c2', 'c2']);
    expect(on(21, '2030-05-01')).toBeUndefined();
  });
  it('is announced for the first evening that it can be told, and not on a hard day', () => {
    expect(bell(T, at({}), { today: '2030-04-28', hour: 9 })?.day).toBe('2030-05-02');
    expect(bell(T, at({}), { today: '2030-05-02', hour: 9 })?.day).toBe('2030-05-03'); // the one before it comes first
    const st = at({ c1: '2030-05-01T12:00' });
    expect(bell(T, st, { today: '2030-05-01', hour: 13 })).toEqual({ id: 'c2', line: 'Knock.', day: '2030-05-02', hour: 21 });
    expect(bell(T, st, { today: '2030-05-02', hour: 9 })?.day).toBe('2030-05-02');
    expect(bell(T, st, { today: '2030-05-02', hour: 9, low: true })?.day).toBe('2030-05-03');
    expect(bell(T, st, { today: '2030-05-02', hour: 22 })?.day).toBe('2030-05-03');
    expect(bell(T, st, { today: '2030-05-02', hour: 9, off: true })).toBeUndefined();
    expect(bell(T, at({ c1: '2030-05-01T12:00', c2: '2030-05-02T21:10' }), { today: '2030-05-02', hour: 22 })).toBeUndefined();
  });
  it('takes him out of his room and brings him back', () => {
    expect(traces(T, at({ c1: '2030-05-01T12:00' }), { today: '2030-05-02', hour: 9 })).toEqual(['away', 'grey', 'parcel']);
    expect(traces(T, at({ c1: '2030-05-01T12:00', c2: '2030-05-02T21:10' }), { today: '2030-05-02', hour: 22 })).toEqual([]);
  });
});

describe('something to follow, and something to choose from', () => {
  const T = parseTales(`=== d1 | film | One
part: ball 1
from: 2030-05-01
sheet: tag | Seven | Ask twice.
turn: Oh.
clue: S | The string
trail: rug | In here.
trail: pot | Through this.
trail: jar | There.
hint: 1 | | Pull.

=== d2 | film | Two
part: ball 2
from: 2030-05-04
sheet: list | Three of them / pick | Upstairs.
pick: A loud one | No.
pick: * A quiet one | That's him.
clue: L | The list

=== d3 | film | Three
part: ball 3
from: 2030-05-06
if: L

=== d3b | film | Three, Later
part: ball 3
from: 2030-05-06
if: !L
jump: yes
recap: den mid now | :sit | - | - | So far: a ball.
den mid | :sit | - | - | Here.`);
  const at = (told: Record<string, string>): FokusState => ({ ...freshFokus(), told: Object.fromEntries(Object.entries(told).map(([k, d]) => [k, { c: 0, at: `${d}T12:00:00` }])) });
  it('goes on from one place to the next, and at the last one she has it', () => {
    let s = at({ d1: '2030-05-01' });
    const room = () => traces(T, s, { today: '2030-05-02' });
    for (const step of [0, 1, 2]) {
      expect(trail(T, s)?.step).toBe(step);
      expect(room()).toEqual([`trail${step}`]);
      expect(openClue(T, s)?.clue.id).toBe('S');
      s = pulled(s, trail(T, s)!.clue, step);
    }
    expect(room()).toEqual(['trail3']);
    expect(openClue(T, s)).toBeUndefined();
    expect(nudge(T, s, '2030-05-03')).toBeUndefined();
    // the next chapter has tidied up
    s = { ...s, told: { ...s.told, ...at({ d2: '2030-05-04' }).told } };
    expect(trail(T, s)).toBeUndefined();
    expect(room()).toEqual([]);
  });
  it('knows which line is the right one', () => {
    expect(sheetOf(T, 'list')?.picks?.map((x) => [x.words, !!x.right])).toEqual([['A loud one', false], ['A quiet one', true]]);
  });
  it('tells her the story so far when its day has overtaken the one before, and not otherwise', () => {
    const o = (told: Record<string, string>) => season(T, at(told), { today: '2030-05-06', hour: 12 }).offer;
    expect(o({ d1: '2030-05-01' })).toMatchObject({ id: 'd3b', shots: [{ cap: 'So far: a ball.' }, { cap: 'Here.' }] });
    expect(o({ d1: '2030-05-01', d2: '2030-05-04' })?.shots.map((x) => x.cap)).toEqual(['Here.']);
  });
});

describe('what is in it about her, and the day after', () => {
  const T = parseTales(`=== c1 | film | One
part: coin 1
from: 2030-04-01
clue: X | An x
ask: q
lead: l

=== c2 | film | Two
part: coin 2
from: 2030-04-05
know: X | You saw the x.
know: | You came the long way.
morning: How many? | Two! | One. | ~Sorry.
ask: q
lead: l
den mid now | - | - | - | {know}

=== c3 | film | Three
part: coin 3
if: plain
ask: q
lead: l

=== c4 | film | Four
part: coin 4
if: c2
jump: yes
from: 2030-04-20
hour: 17
ask: q
lead: l

=== c5 | film | Another
part: other 1
from: 2030-04-19
ask: q
lead: l

=== plain | film | Plain
ask: q
lead: l`);
  const by = (id: string) => T.find((t) => t.id === id)!, st = (told: Record<string, string>): FokusState => ({ ...freshFokus(), told: Object.fromEntries(Object.entries(told).map(([k, d]) => [k, { c: 0, at: `${d}T12:00:00` }])) });
  it('says which clue she had, or that she had none', () => {
    const a = st({ c1: '2030-04-01' });
    expect(known(by('c2'), a).shots[0].cap).toBe('You came the long way.');
    expect(known(by('c2'), solved(a, 'X')).shots[0].cap).toBe('You saw the x.');
    expect(known(by('c1'), a)).toBe(by('c1'));
  });
  it('asks once, on one of the days after, and not in the evening', () => {
    const a = st({ c1: '2030-04-01', c2: '2030-04-05' }), at = (today: string, hour = 9, x = a) => morning(T, x, { today, hour })?.say;
    expect(at('2030-04-05')).toBeUndefined();
    expect(at('2030-04-06')).toBe('How many?');
    expect(at('2030-04-06', 20)).toBeUndefined();
    expect(at('2030-04-10')).toBeUndefined();
    expect(at('2030-04-07', 9, passed(a, 'morning.c2', '2030-04-06'))).toBeUndefined();
    expect(morning(T, a, { today: '2030-04-06', hour: 9 })).toMatchObject({ chips: ['Two!', 'One.'], then: '~Sorry.' });
  });
  it('can wait for another story, and says so behind the scenes', () => {
    const a = st({ c1: '2030-04-01', c2: '2030-04-05' }), offer = (x: FokusState, today: string, hour = 18) => season(T, x, { today, hour }).offer?.id;
    expect(offer(a, '2030-04-07')).toBeUndefined();
    expect(offer({ ...a, told: { ...a.told, plain: { c: 0, at: '2030-04-07T12:00:00' } } }, '2030-04-07')).toBe('c3');
    const s = programme({ state: { ...a, arrived: '2030-03-01' }, tales: T, films: { first: {}, said: [] }, days: {}, today: '2030-04-07', hour: 12, sees: true } as unknown as Parameters<typeof programme>[0]).find((x) => x.id === 'season')!.scenes;
    expect(s.find((x) => x.of === 'c3')!.path).toEqual({ clue: 'Plain', yes: true, seen: true });
  });
  it('has its own day to itself', () => {
    const a = st({ c1: '2030-04-01', c2: '2030-04-05' }), offer = (today: string, hour: number) => season(T, a, { today, hour }).offer?.id;
    expect(offer('2030-04-19', 12)).toBe('c5');
    expect(offer('2030-04-20', 12)).toBeUndefined();
    expect(offer('2030-04-20', 18)).toBe('c4');
  });
  it('has a clue in the list once, though there are two ways to it', () => {
    const two = parseTales(`=== d1 | film | A
part: dot 1
if: z
sheet: slip | f | b
clue: Y | The back
ask: q
lead: l

=== d2 | film | B
part: dot 1
if: !z
sheet: slip | f | b
clue: Y | The back
ask: q
lead: l`);
    const s = programme({ state: { ...freshFokus(), arrived: '2030-03-01' }, tales: two, films: { first: {}, said: [] }, days: {}, today: '2030-04-07', hour: 12, sees: true } as unknown as Parameters<typeof programme>[0]).find((x) => x.id === 'season')!.scenes;
    expect(s.filter((x) => x.id === 'clue.Y')).toHaveLength(1);
  });
});
