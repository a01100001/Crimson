// The story in chapters, in a room that answers taps. The story is invented, and so are its days.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ trace: null as string | null, paper: null as string | null, left: [] as string[][], peeps: 0, passes: 0, went: [] as string[] }));
vi.mock('@/fokus/life', async (real) => ({ ...(await real<object>()), doing: () => ({ spot: 'rug', clip: 'sit', key: 'life.idle' }) }));
vi.mock('@/components/fokus/room', () => ({
  webgl: () => true,
  loadModel: () => new Promise(() => undefined),
  openRoom: async () => ({ go: (s: string, _c: string, then?: () => void) => { h.went.push(s); then?.(); }, play() {}, feed() {}, look() {}, wool() {}, records() {}, shelf: () => false, invite() {}, glow() {}, settle() {}, hit: () => null, spot: () => 'rug', poke: () => null, paper: () => h.paper, furnish: (l: string[]) => h.left.push(l), trace: () => h.trace, peep: () => h.peeps++, pass: (then: () => void) => { h.passes++; then(); }, rage() {}, calm() {}, pause() {}, dispose() {} }),
}));
import { AppProvider } from '@/components/AppContext';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { readState } from '@/components/fokus/useFokus';
import { freshFokus, type FokusState } from '@/fokus/brain';
import { FIRST_TALE } from '@/fokus/pace';
import { WEEK } from '@/fokus/week';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

const STORY = `=== b1 | film | Button One
part: button 1
from: 2030-03-04
wait: case
after: drawer
touch: case | Not yet.
touch: drawer | ~Hello.
ask: q1
lead: l

=== b2 | film | Button Two
part: button 2
from: 2030-03-08
due: open -drawer
after: slip lost
tonight: shades | Two
sheet: slip | Not here. | Under the hat.
says: one
turn:
clue: hat | The back
hint: 1 | | Turn it.
hint: 2 | Somebody | {n} days. // And you.
quick: Somebody | {n} minutes.
low: It can wait.
ask: What now?
lead: l`;
const iso = (d: string) => new Date(`2030-03-${d}`).toISOString();
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); h.trace = h.paper = null; h.left = []; h.peeps = h.passes = 0; });
afterEach(() => { cleanup(); vi.useRealTimers(); });

async function home(now: string, told: Record<string, string>, more: Partial<FokusState> = {}, moods: string[] = [], tales = STORY) {
  h.left = [];
  vi.setSystemTime(new Date(`2030-03-${now}`));
  const { her } = await pair();
  await her.put('fokusPack', { tales, at: iso('01T09:00') }, { naturalKey: 'pack' });
  if (moods.length) await her.put('log', { date: `2030-03-${now.slice(0, 2)}`, moods }, { naturalKey: 'today' });
  const all = { [FIRST_TALE]: '01T12:00', ...told }, found = Object.fromEntries(['talk', 'things', 'kiss', 'garden', 'cards', 'castle', 'blanket', 'letters'].map((k) => [k, '2030-03-01']));
  await her.put('fokusState', { ...freshFokus(), arrived: iso('01T09:00'), met: iso('01T09:00'), row: '2030-03-01', intro: iso('01T09:00'), week: Object.fromEntries(WEEK.map((k) => [k, '2030-03-01'])), found, told: Object.fromEntries(Object.entries(all).map(([k, d]) => [k, { c: 0, at: iso(d) }])), after: Object.keys(all), ...more }, { naturalKey: 'state' });
  render(<AppProvider vault={her} prefsId={await her.idFor('prefs', 'shared')} meta={{ v: 1, role: 'tracker', mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as never}><FokusScreen /></AppProvider>);
  await waitFor(() => expect(h.left.length).toBeGreaterThan(0));
  return her;
}
const tap = () => act(async () => void fireEvent.click(screen.getByRole('img', { name: /./ })));
const press = (e: Element) => act(async () => void fireEvent.click(e));
const st = (v: Vault) => readState(v).season;

it('stands by the door until its day, says "Hello" out of a drawer after that, and starts when she touches it on the next', async () => {
  await home('02T12:00', {});
  expect(h.left.at(-1)).toEqual(['case']);
  h.trace = 'case';
  await tap();
  await screen.findByText('Not yet.');
  cleanup();
  await home('05T12:00', { b1: '04T12:00' });
  expect(h.left.at(-1)).toEqual(['drawer']);
  h.trace = 'drawer';
  await tap();
  expect(document.querySelector('.fk-small')?.textContent).toBe('Hello.');
  expect(h.peeps).toBe(1);
  cleanup();
  await home('08T12:00', { b1: '04T12:00' });
  expect(h.left.at(-1)).toEqual(['open']);
  await tap();
  expect(await screen.findByRole('dialog', { name: 'Foküs' })).toBeTruthy(); // the tale is on
}, 20_000);

it('has a paper with a back: he says something to each touch, and it is written down when she finds it', async () => {
  const v = await home('08T12:20', { b1: '04T12:00', b2: '08T12:05' });
  h.paper = 'slip';
  await tap();
  const paper = screen.getByRole('dialog', { name: 'Not here.' }), page = paper.querySelector('.pp-turn')!;
  expect(paper.querySelector('.pp-says')!.textContent).toBe('one');
  expect(st(v)?.clues).toBeUndefined();
  await press(page);
  expect(page.className).toContain('pp-over');
  await waitFor(() => expect(st(v)?.clues?.hat?.at).toBeTruthy());
  expect(st(v)?.sheets).toEqual({ slip: 2 });
  await waitFor(() => expect(paper.querySelector('.pp-says')!.textContent).toBe('Somebody: “15 minutes.”'));
}, 20_000);

it('lets two of them pass the window once, with him out of the way', async () => {
  const v = await home('08T19:30', { b1: '04T12:00', b2: '08T12:05' });
  await waitFor(() => expect(h.passes).toBe(1), { timeout: 9000 });
  expect(h.went).toContain('bowl');
  await waitFor(() => expect(st(v)?.nights?.b2).toBe('2030-03-08'));
}, 20_000);

it('drops one hint a visit, and somebody else is less patient', async () => {
  const v = await home('11T12:00', { b1: '04T12:00', b2: '08T12:05' }, { season: { nights: { b2: '2030-03-08' }, clues: { hat: { n: 1, last: '2030-03-10' } } } });
  await waitFor(() => expect(document.querySelector('.fk-guest')?.textContent).toBe('Somebody3 days.'), { timeout: 9500 });
  await waitFor(() => expect(st(v)?.clues?.hat).toEqual({ n: 2, last: '2030-03-11' }));
  await press(document.querySelector('.fk-guest')!);
  expect(document.querySelector('.fk-guest')?.textContent).toBe('SomebodyAnd you.');
}, 20_000);

it('says on a hard day that it can wait, and offers nothing', async () => {
  const v = await home('08T12:00', { b1: '04T12:00' }, {}, ['aglamakli']);
  expect(screen.queryByText('What now?')).toBeNull();
  await waitFor(() => expect(document.querySelector('.fk-bubble')?.textContent).toBe('It can wait.'), { timeout: 11_000 });
  await waitFor(() => expect(st(v)?.low).toBe('2030-03-08'));
}, 20_000);

const GONE = `=== c1 | film | One
part: late 1
from: 2030-03-08
after: parcel grey away
touch: parcel | It's dark.
ask: q
lead: l

=== c2 | film | Two
part: late 2
from: 2030-03-09
hour: 21
bell: Knock.
due: parcel grey away
after: -parcel -grey -away
then: x
ask: What was that?
lead: l`;
it('leaves the room empty while the story has him, except on a hard day, and offers the next one at its hour', async () => {
  const told = { c1: '08T12:00' };
  await home('09T12:00', told, {}, [], GONE);
  expect(h.left.at(-1)).toEqual(['away', 'grey', 'parcel']);
  expect(screen.queryByText('What was that?')).toBeNull();
  h.trace = 'parcel';
  await tap();
  await screen.findByText("It's dark.");
  expect((screen.getByText('Feed him') as HTMLButtonElement).disabled).toBe(true);
  cleanup();
  await home('09T12:00', told, {}, ['aglamakli'], GONE);
  expect(h.left.at(-1)).toEqual(['grey', 'parcel']);
  cleanup();
  await home('09T21:05', told, {}, [], GONE);
  await screen.findByText('What was that?', {}, { timeout: 9000 });
}, 30_000);

const TRAIL = `=== d1 | film | One
part: ball 1
from: 2030-03-04
sheet: tag | Seven | Ask twice.
says: A tag.
turn: Oh.
clue: S | The string
trail: rug | In here.
trail: jar | There.
quick: Somebody | {n} minutes.
ask: q
lead: l

=== d2 | film | Two
part: ball 2
from: 2030-03-08
after: register
sheet: register | Three of them | Upstairs.
pick: A loud one | No.
pick: * A quiet one | That's him.
clue: L | The list
hint: 1 lift | A bird | I'm standing.
ask: q
lead: l`;
it('lets her follow something through his room, and what was at the end of it opens by itself', async () => {
  const v = await home('04T12:20', { d1: '04T12:10' }, {}, [], TRAIL);
  expect(h.left.at(-1)).toEqual(['trail0']);
  h.trace = 'strand';
  await tap();
  await screen.findByText('In here.');
  await waitFor(() => expect(h.left.at(-1)).toEqual(['trail1']));
  expect(h.went).toContain('bowl'); // he's sitting in front of it
  await tap();
  await screen.findByText('There.');
  await waitFor(() => expect(st(v)?.clues?.S?.at).toBeTruthy());
  const tag = await screen.findByRole('dialog', { name: 'Seven' }, { timeout: 4000 });
  expect(tag.querySelector('.pp-says')!.textContent).toBe('A tag.');
}, 20_000);
it('has a page to choose from: the wrong line gets a word, the right one an address', async () => {
  const v = await home('08T12:20', { d1: '04T12:00', d2: '08T12:05' }, {}, [], TRAIL);
  h.trace = 'register';
  await tap();
  const page = screen.getByRole('dialog', { name: 'Three of them' }), says = () => page.querySelector('.pp-says')!.textContent;
  await press(screen.getByRole('button', { name: 'A loud one' }));
  expect(says()).toBe('No.');
  expect(page.textContent).not.toContain('Upstairs.');
  await press(screen.getByRole('button', { name: 'A quiet one' }));
  expect(says()).toBe("That's him.");
  expect(page.textContent).toContain('Upstairs.');
  await waitFor(() => expect(st(v)?.clues?.L?.at).toBeTruthy());
}, 20_000);

it('asks her something on the day after, and a small voice has the last word', async () => {
  const her = await home('05T12:00', { b1: '04T12:00' }, {}, [], STORY.replace('ask: q1', 'morning: How many did you wake up with? | Two! | One. | ~Sorry.\nask: q1'));
  await screen.findByText('How many did you wake up with?', {}, { timeout: 5000 });
  await waitFor(() => expect(st(her)?.nights?.['morning.b1']).toBe('2030-03-05'));
  await press(screen.getByRole('button', { name: 'One.' }));
  await screen.findByText('Sorry.');
  expect(h.peeps).toBe(1);
}, 12000);
