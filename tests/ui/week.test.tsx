// Her first week on her own phone: the lamp, the evening on which the garden
// calls, a surprise that she hasn't found, and the important announcement.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ shelf: false, thing: null as string | null, went: [] as string[], raged: [] as string[], called: [] as boolean[], lit: [] as string[][] }));
vi.mock('@/fokus/life', async (real) => ({ ...(await real<object>()), doing: () => ({ spot: 'rug', clip: 'sit', key: 'life.idle' }) }));
vi.mock('@/components/fokus/room', () => ({
  webgl: () => true,
  loadModel: async () => { throw new Error('no 3D in a test'); },
  openRoom: async () => ({ go: (s: string) => h.went.push(s), play() {}, feed() {}, look() {}, wool() {}, records() {}, shelf: () => h.shelf, invite: (on: boolean) => h.called.push(on), glow: (l: string[]) => h.lit.push(l), hit: () => null, spot: () => 'rug', poke: () => h.thing, paper: () => null, furnish() {}, trace: () => null, rage: (id: string) => h.raged.push(id), calm() {}, pause() {}, dispose() {} }),
}));
import { AppProvider } from '@/components/AppContext';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { freshFokus, type FokusState } from '@/fokus/brain';
import { play, playing, stop } from '@/components/records/player';
import { addDays, todayLocal } from '@/lib/dates';
import { setSound } from '@/lib/sound';
import { addDisc, discs } from '@/lib/vinyl';
import { pair } from '../fake-server';

beforeEach(() => { h.shelf = false; h.thing = null; h.went = []; h.raged = []; h.called = []; h.lit = []; });
afterEach(() => { stop(); cleanup(); history.replaceState(null, '', '/'); });
const ago = (n: number) => addDays(todayLocal(), -n);
async function open(st: Partial<FokusState>, url = '/', music = false) {
  history.replaceState(null, '', url);
  const { her } = await pair();
  await her.put('fokusState', { ...freshFokus(), met: `${ago(40)}T10:00:00`, arrived: `${ago(40)}T10:00:00`, visit: todayLocal(), ...st }, { naturalKey: 'state' });
  if (music) {
    setSound(true);
    URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => undefined;
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) { this.dispatchEvent(new Event('playing')); });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) { this.dispatchEvent(new Event('pause')); });
    await addDisc(her, new File([Uint8Array.from({ length: 900 }, (_, i) => (i * 3) % 251)], 'Band A - First.mp3'), ['party']);
    play(her, discs(her)[0]);
    await waitFor(() => expect(playing()).toMatchObject({ on: true, wait: false }));
  }
  render(<AppProvider vault={her} prefsId={await her.idFor('prefs', 'shared')} meta={{ v: 1, role: 'tracker', mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as never}><FokusScreen /></AppProvider>);
  return { state: () => her.list('fokusState')[0].data };
}
const click = (name: string | RegExp) => act(async () => void fireEvent.click(screen.getByRole('button', { name })));
const T = { timeout: 9000 };
const older = { home: ago(12), chat: ago(11), lamp: ago(10), us: ago(9) };

it('says not to touch the lamp, once, and has an answer ready', async () => {
  const { state } = await open({ intro: `${ago(2)}T10:00:00`, week: { home: ago(3) } });
  await screen.findByText(/don't touch the lamp/, {}, T);
  await waitFor(() => expect(state().week).toMatchObject({ lamp: todayLocal() }));
  await click('What lamp?');
  await waitFor(() => expect(h.lit.at(-1)).toContain('lamp'));
  h.thing = 'lamp';
  await act(async () => void fireEvent.click(screen.getByRole('img', { name: /./ })));
  expect(screen.getByText(/Four seconds/)).toBeTruthy();
  expect(h.raged).toEqual([]);
  await waitFor(() => expect(state().found?.things).toBe(todayLocal()));
});

it('goes dark on the fifth day, and lights up again once she has followed the light', async () => {
  const { state } = await open({ week: older });
  await screen.findByRole('button', { name: 'Follow the light' }, T);
  await click('Follow the light');
  expect(h.called).toContain(true);
  expect(h.went).toContain('out');
  expect(await screen.findByRole('dialog', { name: 'His garden' })).toBeTruthy();
  await screen.findByText(/You weren't meant to find this/, {}, T);
  await waitFor(() => expect(state().found?.garden).toBe(todayLocal()));
  expect(h.called.at(-1)).toBe(false);
}, 20000);

it('lets a surprise slip, takes her there, and counts how often he has said it', async () => {
  const week = { home: ago(30), chat: ago(29), lamp: ago(28), us: ago(27), garden: ago(26), cards: ago(25), blanket: ago(24) };
  const { state } = await open({ intro: `${ago(29)}T10:00:00`, week, found: { talk: ago(20), things: ago(20), kiss: ago(20), cards: ago(20), castle: ago(20), blanket: ago(20) } });
  await screen.findByText(/There's nothing behind that door/, {}, { timeout: 12000 });
  await waitFor(() => expect(state().hints?.garden).toMatchObject({ n: 1, last: todayLocal() }));
  await click('Show me');
  expect(await screen.findByRole('dialog', { name: 'His garden' })).toBeTruthy();
}, 20000);

it('holds the press conference that the notification promised, after she has sat down', async () => {
  const { state } = await open({ intro: `${ago(29)}T10:00:00`, week: { home: ago(30) } }, '/?tab=fokus&show=alarm');
  await screen.findByRole('button', { name: 'Take a seat' }, T);
  await click('Take a seat');
  await screen.findByText('*fart*', {}, T);
  await screen.findByText('“False alarm.”', {}, { timeout: 12000 });
  await screen.findByRole('button', { name: 'Thank you for your honesty' }, T);
  await click('Thank you for your honesty');
  expect(screen.queryByText('“False alarm.”')).toBeNull();
  // the save goes through the vault, which takes its time when the whole suite is running
  await waitFor(() => expect(state().alarm).toBe(todayLocal().slice(0, 7)), { timeout: 10000 });
  expect(location.search).toBe('?tab=fokus');
}, 30000);

it('a record waits for the evening of the garden, and up there is the door, not the shelf', async () => {
  await open({ week: older }, '/', true);
  await waitFor(() => expect(playing().on).toBe(false));
  await screen.findByRole('button', { name: 'Follow the light' }, T);
  h.shelf = true; h.thing = 'door';
  await act(async () => void fireEvent.click(screen.getByRole('img', { name: /./ })));
  expect(screen.queryByRole('dialog', { name: 'The record shelf' })).toBeNull();
  expect(await screen.findByRole('dialog', { name: 'His garden' })).toBeTruthy();
  expect(playing()).toMatchObject({ on: false, disc: { title: 'First' } });
}, 20000);

it('a record waits while he has something to announce, and then goes on', async () => {
  await open({ intro: `${ago(29)}T10:00:00`, week: { home: ago(30) } }, '/?tab=fokus&show=alarm', true);
  await screen.findByRole('button', { name: 'Take a seat' }, T);
  expect(playing().on).toBe(false);
  await click('Take a seat');
  await screen.findByRole('button', { name: 'Thank you for your honesty' }, { timeout: 25000 });
  expect(playing().on).toBe(false);
  await click('Thank you for your honesty');
  expect(playing()).toMatchObject({ on: true, disc: { title: 'First' } });
}, 40000);
