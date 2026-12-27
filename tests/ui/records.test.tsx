// The shelf on his wall: a tap on it plays something, a tap on a record plays that one.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ shelf: false, sent: [] as unknown[][] }));
vi.mock('@/fokus/life', async (real) => ({ ...(await real<object>()), doing: () => ({ spot: 'rug', clip: 'sit', key: 'life.idle' }) }));
vi.mock('@/components/fokus/room', () => ({
  webgl: () => true,
  openRoom: async () => ({ go() {}, play() {}, feed() {}, look() {}, wool() {}, invite() {}, glow() {}, records: (...a: unknown[]) => h.sent.push(a), shelf: () => h.shelf, paper: () => null, furnish() {}, trace: () => null, hit: () => null, spot: () => 'rug', poke: () => null, rage() {}, calm() {}, pause() {}, dispose() {} }),
}));
import { AppProvider } from '@/components/AppContext';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { playing, stop } from '@/components/records/player';
import { setSound } from '@/lib/sound';
import { addDisc, discs } from '@/lib/vinyl';
import { pair } from '../fake-server';

beforeEach(() => {
  h.shelf = false; h.sent = []; localStorage.clear(); setSound(true);
  URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => undefined;
  // jsdom has no sound: just enough of a player
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) { this.dispatchEvent(new Event('playing')); });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) { this.dispatchEvent(new Event('pause')); });
});
afterEach(() => { stop(); cleanup(); });
const song = (name: string, k: number) => new File([Uint8Array.from({ length: 900 }, (_, i) => (i * k) % 251)], name);
const click = (e: HTMLElement) => act(async () => void fireEvent.click(e));
async function open(role: 'tracker' | 'partner', songs = true) {
  const { her, him } = await pair();
  const v = role === 'tracker' ? her : him;
  if (songs) { await addDisc(v, song('Band A - First.mp3', 3), ['party']); await addDisc(v, song('Band B - Second.mp3', 5), ['hug']); }
  const page = render(<AppProvider vault={v} prefsId={await v.idFor('prefs', 'shared')} meta={{ v: 1, role, mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as never}><FokusScreen /></AppProvider>);
  await waitFor(() => expect(h.sent.length).toBeGreaterThan(0));
  return { v, page };
}

it('plays, waits, goes on and stops, and waits in the room when she leaves', async () => {
  const { page } = await open('tracker');
  h.shelf = true;
  await click(document.querySelector('canvas')!);
  const sheet = await screen.findByRole('dialog', { name: 'The record shelf' });
  expect(playing().disc).toBeTruthy(); // the shelf itself plays something
  await click(within(sheet).getByRole('button', { name: 'Play Second, Band B' }));
  if (!playing().on) await click(within(sheet).getByRole('button', { name: 'Play Second, Band B' }));
  expect(playing()).toMatchObject({ on: true, disc: { title: 'Second' } });
  await waitFor(() => expect(playing().wait).toBe(false));
  await click(within(sheet).getByRole('button', { name: 'Pause' }));
  expect(playing().on).toBe(false);
  await click(within(sheet).getByRole('button', { name: 'Go on' }));
  expect(playing().on).toBe(true);
  expect(h.sent.at(-1)![2]).toBe(true); // the one on the wall turns as well
  page.unmount();
  expect(playing()).toMatchObject({ on: false, disc: { title: 'Second' } });
  await act(async () => stop());
  expect(playing().disc).toBeUndefined();
});

it('says so when her sounds are off, and plays nothing', async () => {
  await open('tracker');
  setSound(false);
  await click(screen.getByRole('button', { name: 'Records' }));
  await click(screen.getByRole('button', { name: 'Play First, Band A' }));
  expect(playing().disc).toBeUndefined();
  expect(await screen.findByText('Sounds are off in Settings.')).toBeTruthy();
});

it('an empty shelf is his to fill, several songs at once, and hers doesn’t show', async () => {
  const { v } = await open('partner', false);
  expect(h.sent.at(-1)![3]).toBe(true);
  await click(screen.getByRole('button', { name: 'A hug' }));
  await act(async () => void fireEvent.change(screen.getByText('Add songs').querySelector('input')!, { target: { files: [song('X - One.mp3', 2), song('Y - Two.m4a', 9), song('bad.ogg', 4)] } }));
  await screen.findByText(/Added: 2\. Left out: bad\.ogg \(not mp3/);
  expect(discs(v).map((d) => d.feels)).toEqual([['hug'], ['hug']]);
  cleanup();
  h.sent = [];
  await open('tracker', false);
  expect(h.sent.at(-1)).toEqual([[], undefined, false, false]);
  expect(screen.queryByRole('button', { name: 'Records' })).toBeNull();
});
