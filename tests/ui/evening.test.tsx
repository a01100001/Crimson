// The evening itself, on her phone, and the small calendar on his.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ slow: 0, went: [] as string[], settled: [] as unknown[][] }));
vi.mock('@/components/fokus/room', () => ({
  webgl: () => true,
  loadModel: async () => { throw new Error('no 3D in a test'); },
  openRoom: async () => (await new Promise((r) => setTimeout(r, h.slow)), { go: (s: string) => h.went.push(s), play() {}, feed() {}, look() {}, wool() {}, records() {}, shelf: () => false, invite() {}, glow() {}, hit: () => null, spot: () => 'near', poke: () => null, paper: () => null, furnish() {}, trace: () => null, rage() {}, calm() {}, pause() {}, dispose() {}, settle: (...a: unknown[]) => h.settled.push(a) }),
}));
import { AppProvider } from '@/components/AppContext';
import { EveningTools } from '@/components/fokus/EveningTools';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { freshFokus, type FokusState } from '@/fokus/brain';
import { FIRST_TALE } from '@/fokus/pace';
import { addDays, todayLocal, weekdayMon0 } from '@/lib/dates';
import { eveningsOf, isEvening, saveEvenings } from '@/lib/evenings';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

const D = '2030-05-10', ago = (n: number) => addDays(D, -n);
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); h.slow = 0; h.went = []; h.settled = []; });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const show = async (v: Vault, role: 'tracker' | 'partner', ui: React.ReactNode) => render(<AppProvider vault={v} prefsId={await v.idFor('prefs', 'shared')} meta={{ v: 1, role, mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as never}>{ui}</AppProvider>);
async function open(time: string, st: Partial<FokusState> = {}, on = true) {
  vi.setSystemTime(new Date(`${D}T${time}`));
  const { her } = await pair();
  if (on) await saveEvenings(her, { dates: { [D]: true } }, D);
  await her.put('fokusState', { ...freshFokus(), met: `${ago(4)}T10:00:00`, arrived: `${ago(4)}T10:00:00`, visit: D, told: { [FIRST_TALE]: { c: 0, at: `${ago(1)}T10:00:00` } }, intro: `${ago(3)}T10:00:00`, week: { home: ago(4), chat: ago(3), lamp: ago(2), us: ago(1) }, ...st }, { naturalKey: 'state' });
  await show(her, 'tracker', <FokusScreen />);
  return () => her.list('fokusState')[0].data;
}
const click = (name: string | RegExp) => act(async () => void fireEvent.click(screen.getByRole('button', { name })));
const T = { timeout: 9000 };

it('he comes in, sits down, says his piece, and the garden waits for another day', async () => {
  const state = await open('20:10:00');
  await waitFor(() => expect(h.settled[0]).toEqual([true, 'sit', ['cups'], false]));
  await screen.findByText(/I've cancelled everything/, {}, T);
  expect(state().week?.garden).toBeUndefined();
  await waitFor(() => expect(state().sat).toEqual({ on: D, n: 1 }));
  await click('Shove up, then.');
  expect(screen.getByText(/That's your cushion/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Cancelled what?' })).toBeNull();
  // nothing on her screen says that this was arranged
  expect(document.body.textContent).not.toMatch(/Evenings with|Every week on|undefined/);
  expect(screen.queryByText('A note from Foküs')).toBeNull();
}, 20000);

it('waits for a room that takes its time, and then says all of it', async () => {
  h.slow = 5500;
  await open('20:10:00');
  await screen.findByText(/I've cancelled everything/, {}, { timeout: 14000 });
  expect(screen.getByRole('button', { name: 'Cancelled what?' })).toBeTruthy();
}, 20000);

it('is already there when she comes back, and doesn’t start again', async () => {
  const state = await open('21:30:00', { sat: { on: D, n: 1 } });
  await waitFor(() => expect(h.settled[0]).toEqual([true, 'sit', ['cups'], true]));
  await waitFor(() => expect(document.querySelector('.fk-bubble')?.textContent).toBeTruthy());
  await act(async () => new Promise((r) => setTimeout(r, 5000)));
  expect(screen.queryByText(/I've cancelled everything/)).toBeNull();
  expect(state().sat).toEqual({ on: D, n: 1 });
}, 20000);

it('any other evening is as it was', async () => {
  await open('20:10:00', {}, false);
  await screen.findByRole('button', { name: 'Follow the light' }, T);
  expect(h.settled).toEqual([]);
}, 20000);

it('on his phone: a day of the week, and single dates on top of it', async () => {
  vi.setSystemTime(new Date(`${D}T12:00:00`));
  const { him } = await pair();
  await show(him, 'partner', <EveningTools />);
  expect(screen.getByRole('status').textContent).toBe('No evening picked yet.');
  const [week, dates] = screen.getAllByRole('group').map((g) => within(g).getAllByRole('button'));
  await act(async () => { fireEvent.click(week[(weekdayMon0(D) + 1) % 7]); });
  await act(async () => { fireEvent.click(dates[1]); fireEvent.click(dates[3]); });
  await waitFor(() => expect([1, 3, 8].map((n) => isEvening(eveningsOf(him), addDays(D, n)))).toEqual([false, true, true]));
  expect(him.list('fokusGift')).toHaveLength(1);
  expect(dates.map((b) => b.getAttribute('aria-pressed') === 'true')).toEqual([3, 8].reduce((a, i) => ((a[i] = true), a), Array(14).fill(false)));
});

it('a save that takes its time never comes out on top of a later one', async () => {
  vi.setSystemTime(new Date(`${D}T12:00:00`));
  const { him } = await pair(), put = him.put.bind(him) as (...a: unknown[]) => Promise<string>;
  const waits = [120, 60, 0]; // the first tap is the slowest
  him.put = (async (...a: unknown[]) => { const ms = waits.shift() ?? 0; await new Promise((r) => setTimeout(r, ms)); return put(...a); }) as never;
  await show(him, 'partner', <EveningTools />);
  const dates = within(screen.getAllByRole('group')[1]).getAllByRole('button'), lit = () => dates.map((b, i) => (b.getAttribute('aria-pressed') === 'true' ? i : -1)).filter((i) => i >= 0);
  await act(async () => { for (const i of [1, 3, 5]) fireEvent.click(dates[i]); });
  expect(lit()).toEqual([1, 3, 5]);
  await act(async () => new Promise((r) => setTimeout(r, 500)));
  expect(eveningsOf(him).dates).toEqual(Object.fromEntries([1, 3, 5].map((n) => [addDays(D, n), true])));
  expect(lit()).toEqual([1, 3, 5]);
});
