// He asks whether she's free, as if it were nothing, and only then does the story begin.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
// he is at home on the rug, whatever the clock says: his day has trips out, and a test at the wrong minute found him gone
vi.mock('@/fokus/life', async (real) => ({ ...(await real<object>()), doing: () => ({ spot: 'rug', clip: 'sit', key: 'life.idle' }) }));
vi.mock('@/components/fokus/room', () => ({ webgl: () => false, loadModel: async () => { throw new Error('no 3D in a test'); }, openRoom: async () => { throw new Error('no 3D in a test'); } }));
import { AppProvider } from '@/components/AppContext';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { freshFokus } from '@/fokus/brain';
import { WEEK } from '@/fokus/week';
import { freshWalk } from '@/fokus/walk/save';
import { addDays, todayLocal } from '@/lib/dates';
import { pair } from '../fake-server';

afterEach(cleanup);
const today = todayLocal(), old = addDays(today, -20), T = { timeout: 15_000 };
const maps = `== case pie | The Pie\ngoal Find it.\nchapter a | One\nasks Are you doing anything? | Not really // Good. | I am // Then it can wait.\nstep garden talk fox | Talk to him\n> There was a pie.\n`;
async function hers(more = {}) {
  const { her } = await pair('none');
  await her.put('fokusPack', { maps, at: '' }, { naturalKey: 'pack' });
  await her.put('fokusState', { ...freshFokus(), met: `${old}T10:00:00`, arrived: `${old}T10:00:00`, intro: `${old}T10:00:00`, week: Object.fromEntries(WEEK.map((k) => [k, old])), walk: freshWalk(old), found: { talk: old, garden: old }, ...more } as never, { naturalKey: 'state' });
  render(<AppProvider vault={her} prefsId={await her.idFor('prefs', 'shared')} meta={{ v: 1, role: 'tracker', mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as never}><FokusScreen /></AppProvider>);
  return () => her.list('fokusState')[0]!.data.walk?.cases?.pie;
}
it('takes no for an answer', async () => {
  const pie = await hers();
  await screen.findByText('Are you doing anything?', {}, T);
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'I am' })));
  await screen.findByText('Then it can wait.');
  await vi.waitFor(() => expect(pie()).toMatchObject({ no: 1, asked: today }));
}, 30_000);
it('goes out with her when she has time', async () => {
  await hers();
  await screen.findByText('Are you doing anything?', {}, T);
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Not really' })));
  await screen.findByText('Talk to him', {}, T);
}, 30_000);
