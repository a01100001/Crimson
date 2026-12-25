import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { AppProvider } from '@/components/AppContext';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { UsScreen } from '@/components/screens/UsScreen';
import { freshFokus } from '@/fokus/brain';
import { defaultPrefs } from '@/lib/content';
import { deriveKeys, newSalt } from '@/lib/crypto';
import { MemoryKV, Vault, type Remote } from '@/lib/vault';

afterEach(cleanup);
const click = (el: Element) => act(async () => void fireEvent.click(el));

it('takes a request from her chat to his phone, on her yes, and to nowhere else', async () => {
  const rings: string[] = [];
  const remote: Remote = { pull: async () => [], push: async (rows) => rows, notifyPartner: async (_id, kind) => void rings.push(kind!) };
  const vault = new Vault(new MemoryKV(), await deriveKeys('our secret moon 2026', newSalt(), 1000), remote);
  const prefsId = await vault.idFor('prefs', 'shared');
  await vault.put('prefs', { ...defaultPrefs(), herName: 'Rima', hisName: 'Ata' }, { id: prefsId });
  // she has been here before, so he doesn't explain himself again
  await vault.put('fokusState', { ...freshFokus(), arrived: '2026-01-01T10:00:00Z', met: '2026-01-01T10:00:00Z', intro: '2026-01-01T10:00:00Z' }, { naturalKey: 'state' });
  const on = (role: 'tracker' | 'partner', el: React.ReactNode) => render(<AppProvider vault={vault} prefsId={prefsId} meta={{ v: 1, role, mode: 'cloud', salt: '', check: { iv: '', ct: '' } }}>{el}</AppProvider>);
  const wishes = () => vault.list('signal').filter((x) => x.data.code === 'wish');

  on('tracker', <FokusScreen />);
  await waitFor(() => expect(document.querySelector('.fk-bubble')).toBeTruthy(), { timeout: 10000 }); // his words have loaded
  await click(screen.getByRole('button', { name: 'Talk' }));
  const send = async (value: string) => { fireEvent.change(screen.getByLabelText('Say something to him'), { target: { value } }); await click(screen.getByRole('button', { name: 'Send' })); };
  await send('you should wear a hat');
  await click(await screen.findByRole('button', { name: 'I was only joking' }, { timeout: 8000 }));
  expect(wishes()).toEqual([]);
  await send('can we have a cat in your room?');
  await click(await screen.findByRole('button', { name: 'Take it to Ata' }, { timeout: 8000 }));
  await waitFor(() => expect(rings).toEqual(['gift']));
  expect(wishes().map((x) => x.data.text)).toEqual(['can we have a cat in your room?']);
  expect(screen.queryByText('What she’d like changed')).toBeNull();
  cleanup();

  on('partner', <UsScreen />);
  expect(screen.getByText(/She’d like this changed.*can we have a cat in your room\?/)).toBeTruthy();
  cleanup();
  on('partner', <FokusScreen />);
  expect(await screen.findByText('What she’d like changed')).toBeTruthy();
  await click(screen.getByRole('button', { name: 'Done' }));
  await waitFor(() => expect(screen.queryByText('What she’d like changed')).toBeNull());
  expect(wishes()[0].data.doneAt).toBeTruthy();
}, 30000);
