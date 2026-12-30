// His list of what she gets to see: he watches it on his phone, hers never
// hears of it, and she's told that he can see how far she has got.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ thing: null as string | null, called: [] as boolean[], lit: [] as string[][], sat: [] as boolean[] }));
vi.mock('@/fokus/life', async (real) => ({ ...(await real<object>()), doing: () => ({ spot: 'rug', clip: 'sit', key: 'life.idle' }) }));
vi.mock('@/components/fokus/room', () => ({
  webgl: () => !!h.lit,
  loadModel: async () => { throw new Error('no 3D in a test'); },
  openRoom: async () => ({ go() {}, play() {}, feed() {}, look() {}, wool() {}, records() {}, shelf: () => false, invite: (on: boolean) => h.called.push(on), glow: (l: string[]) => h.lit.push(l), settle: (on: boolean) => h.sat.push(on), hit: () => null, spot: () => 'rug', poke: () => h.thing, paper: () => null, furnish() {}, trace: () => null, rage() {}, calm() {}, pause() {}, dispose() {} }),
}));
import { AppProvider } from '@/components/AppContext';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { SeesSettings } from '@/components/SeesPicker';
import { freshFokus, type FokusState } from '@/fokus/brain';
import { FIRST_TALE } from '@/fokus/pace';
import { WEEK } from '@/fokus/week';
import { addDays, todayLocal } from '@/lib/dates';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

afterEach(() => { cleanup(); h.thing = null; h.called = []; h.lit = []; h.sat = []; });
const ago = (n: number) => addDays(todayLocal(), -n);
const show = async (v: Vault, role: 'tracker' | 'partner', what = <FokusScreen />) => render(<AppProvider vault={v} prefsId={await v.idFor('prefs', 'shared')} meta={{ v: 1, role, mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as never}>{what}</AppProvider>);
const click = (name: string | RegExp) => act(async () => void fireEvent.click(screen.getAllByRole('button', { name })[0]));
const T = { timeout: 9000 };

async function his(st?: Partial<FokusState>) {
  const { server, her, him } = await pair('none');
  if (st) { await her.put('fokusState', { ...freshFokus(), ...st }, { naturalKey: 'state' }); await her.sync(); }
  await him.sync();
  await show(him, 'partner');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Backstage' })).toBeTruthy(), T);
  await screen.findByText(/She’s heard/, {}, T); // his words have loaded
  const rows = JSON.stringify([...server.rows]);
  return { same: async () => { await him.sync(); expect(await him.pending()).toBe(0); expect(JSON.stringify([...server.rows])).toBe(rows); } };
}

it('plays the door, the lamp and the announcement for him, and her phone never hears of it', async () => {
  const { same } = await his();
  await click('Backstage');
  const list = await screen.findByRole('dialog', { name: 'Backstage' });
  expect(within(list).getByText('Next: The knock on the door')).toBeTruthy();
  await click(/Watch The knock/);
  await screen.findByRole('dialog', { name: 'The door' }, T);
  await click('Later'); // back to the list
  await screen.findByRole('dialog', { name: 'Backstage' });
  await click(/Watch Don’t touch the lamp/);
  await screen.findByText(/don't touch the lamp/, {}, T);
  await click('What lamp?');
  await waitFor(() => expect(h.lit.at(-1)).toContain('lamp'));
  h.thing = 'lamp';
  await act(async () => void fireEvent.click(screen.getByRole('img', { name: /./ })));
  expect(screen.getByText(/Four seconds/)).toBeTruthy();
  await click('Backstage');
  await click(/Watch False alarm/);
  await screen.findByRole('button', { name: 'Take a seat' }, T);
  await click('Close');
  await screen.findByRole('dialog', { name: 'Backstage' });
  await click(/Watch Why there’s no film today/);
  expect(await screen.findByRole('dialog', { name: 'Why there’s no film today' })).toBeTruthy();
  await same();
}, 40000);

it('asks him nothing about his own phone, and sends him nowhere', async () => {
  const { same } = await his({ arrived: `${ago(3)}T10:00:00`, week: { home: ago(3) } });
  await click('Backstage');
  await click(/Watch Where have you been/);
  await screen.findByText(/Where have YOU been/, {}, T);
  await click('Growing up. It took ages.');
  await click('You’ve shrunk.');
  await screen.findByText(/May I knock on your phone/);
  await click('Go on, then.');
  await click('Anything else?');
  await click('Show me');
  expect(screen.queryByText(/Two things matter/)).toBeNull();
  await same();
}, 30000);

it('lets the garden call him too, and then it stops', async () => {
  const { same } = await his({ arrived: `${ago(3)}T10:00:00` });
  await click('Backstage');
  await click(/Watch The night the garden calls/);
  await click(await screen.findByRole('button', { name: 'Follow the light' }, T).then(() => 'Follow the light'));
  await screen.findByText(/You weren't meant to find this/, {}, T);
  expect(h.called).toContain(true);
  await click('Back inside');
  await waitFor(() => expect(h.called.at(-1)).toBe(false));
  await same();
}, 30000);

it('sits with him for an evening from the list, and clears up before the next one', async () => {
  const { same } = await his({ arrived: `${ago(3)}T10:00:00`, sat: { on: todayLocal(), n: 1 } });
  await click('Backstage');
  await waitFor(() => expect(screen.getByText('Evenings with her')).toBeTruthy(), T);
  expect(screen.getAllByText(/For a hard day/).length).toBeGreaterThan(0);
  await click(/Watch I've cancelled everything/);
  await click(await screen.findByRole('button', { name: 'Shove up, then.' }, T).then(() => 'Shove up, then.'));
  expect(screen.getByText(/shoved up since six/)).toBeTruthy();
  expect(h.sat).toEqual([true]);
  await click('Backstage');
  await waitFor(() => expect(screen.getAllByRole('button', { name: /Watch Budge over/ }).length).toBe(1), T);
  await click(/Watch Budge over/);
  await screen.findByRole('button', { name: 'What is it?' }, T);
  expect(h.sat).toEqual([true, false, true]);
  await same();
}, 30000);

it('shows a part of the month and not the day when she keeps her days to herself', async () => {
  await his({ arrived: `${ago(3)}T10:00:00`, told: { [FIRST_TALE]: { c: 0, at: `${ago(3)}T10:00:00` } } });
  await click('Backstage');
  const list = await screen.findByRole('dialog', { name: 'Backstage' });
  await waitFor(() => expect(within(list).getAllByText(/Seen (early|mid|late) /).length).toBeGreaterThan(0), T);
  expect(within(list).getByText('1 of 8')).toBeTruthy(); // the way in: only the door
}, 20000);

it('tells her: next to her choice, and he says it himself once', async () => {
  const { her } = await pair('none');
  await show(her, 'tracker', <SeesSettings />);
  expect(screen.getByText(/One thing he sees either way/)).toBeTruthy();
  cleanup();
  h.lit = null as never; // no 3D: the tale is told in words
  const week = Object.fromEntries(WEEK.map((k, i) => [k, ago(20 - i)])), found = Object.fromEntries(['talk', 'things', 'kiss', 'garden', 'cards', 'castle', 'blanket', 'letters'].map((k) => [k, ago(9)]));
  await her.put('fokusState', { ...freshFokus(), arrived: `${ago(30)}T10:00:00`, met: `${ago(30)}T10:00:00`, visit: todayLocal(), alarm: todayLocal().slice(0, 7), week, found, told: { [FIRST_TALE]: { c: 0, at: `${ago(20)}T10:00:00` } } }, { naturalKey: 'state' });
  const { container } = await show(her, 'tracker');
  await waitFor(() => expect(container.querySelector('.fk-ask-him')).toBeTruthy(), T);
  expect(screen.queryByRole('button', { name: 'Backstage' })).toBeNull();
  await act(async () => void fireEvent.click(container.querySelectorAll('.fk-ask-him')[container.querySelectorAll('.fk-ask-him').length - 1]));
  const st = () => her.list('fokusState')[0].data;
  await waitFor(() => expect(st().begun).toBeTruthy());
  expect(st().offer?.id).toBe(st().begun!.id);
  await act(async () => void fireEvent.click(document.querySelector('.fk-sheet .wrap button')!));
  await waitFor(() => expect(Object.keys(st().told)).toHaveLength(2));
  await click('Close');
  await screen.findByText(/seat in the back row/, {}, T);
  await click('Can he hear us?');
  expect(screen.getByText(/stays in my good ear/)).toBeTruthy();
  await waitFor(() => expect(st().row).toBe(todayLocal()));
}, 30000);

it('takes him for a walk where she can walk, and back to the list', async () => {
  const { same } = await his();
  localStorage.removeItem('fk-walk');
  await click('Backstage');
  await click(/Watch The King Was a Scarecrow/);
  await screen.findByRole('button', { name: 'Map' }, T);
  await click('Back inside');
  await screen.findByRole('dialog', { name: 'Backstage' }, T);
  expect(localStorage.getItem('fk-walk')).toBeNull();
  await same();
});
