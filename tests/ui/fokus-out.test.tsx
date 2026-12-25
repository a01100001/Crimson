// His home with a room that answers taps: the door, the garden and the things.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ part: null as string | null, thing: null as string | null, went: [] as string[], raged: [] as string[] }));
vi.mock('@/fokus/life', async (real) => ({ ...(await real<object>()), doing: () => ({ spot: 'rug', clip: 'sit', key: 'life.idle' }) }));
vi.mock('@/components/fokus/room', () => ({
  webgl: () => true,
  openRoom: async () => ({ go: (s: string) => h.went.push(s), play() {}, feed() {}, look() {}, wool() {}, hit: () => h.part, spot: () => 'rug', poke: () => h.thing, rage: (id: string) => h.raged.push(id), calm() {}, pause() {}, dispose() {} }),
}));
import { AppProvider } from '@/components/AppContext';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { pair } from '../fake-server';

afterEach(cleanup);

it('the door sends him out, she can follow him or call him back, and his things have a limit', async () => {
  const { her } = await pair();
  render(<AppProvider vault={her} prefsId={await her.idFor('prefs', 'shared')} meta={{ v: 1, role: 'tracker', mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as never}><FokusScreen /></AppProvider>);
  const room = screen.getByRole('img', { name: /./ });
  await waitFor(() => expect(h.went).toContain('rug'));
  const tap = () => act(async () => void fireEvent.click(room));
  await waitFor(() => expect(document.querySelector('.fk-bubble')).toBeTruthy());

  h.thing = 'door';
  await tap();
  expect(h.went.at(-1)).toBe('out');
  expect(screen.getByText('He’s out in the garden.')).toBeTruthy();
  h.thing = 'lamp';
  await tap(); // shouting from the garden, not a scene
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Follow him' })));
  expect(await screen.findByRole('dialog', { name: 'His garden' })).toBeTruthy();
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Call him in' })));
  expect(screen.queryByRole('dialog', { name: 'His garden' })).toBeNull();
  expect(h.went.at(-1)).toBe('rug');
  expect(screen.queryByText('He’s out in the garden.')).toBeNull();
  expect(h.raged).toEqual([]);
  for (let i = 0; i < 6; i++) await tap();
  expect(h.raged).toEqual(['cannon']);
});
