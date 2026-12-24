import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AppProvider } from '@/components/AppContext';
import { FokusTools } from '@/components/fokus/FokusTools';
import { InviteCard } from '@/components/fokus/Invite';
import { addDays, todayLocal } from '@/lib/dates';
import type { Meta } from '@/lib/session';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

afterEach(() => cleanup());
const click = (el: Element) => act(async () => void fireEvent.click(el));
const phone = (vault: Vault, role: Role, children: React.ReactNode) =>
  render(<AppProvider vault={vault} meta={{ role } as Meta} prefsId="p">{children}</AppProvider>);

describe('the menu on both phones', () => {
  it('she sees nothing to edit while it is sealed, then changes it, and he sees that it was her', async () => {
    const { her, him } = await pair();
    const dinner = { date: addDays(todayLocal(), 2), time: '20:00', menu: ['Fish'], arrives: todayLocal() };
    const id = await him.put('fokusGift', { text: '', at: new Date().toISOString(), dinner });
    await him.sync();
    await her.sync();
    const card = (opened: boolean) => <AppProvider vault={her} meta={{ role: 'tracker' } as Meta} prefsId="p"><InviteCard inv={{ id, text: '', dinner }} opened={opened} onAccept={() => undefined} /></AppProvider>;
    const hers = render(card(false));
    expect(screen.queryByText('Fish')).toBeNull();
    await click(screen.getByRole('button', { name: /An envelope came/ }));
    expect(screen.queryByText('Fish')).toBeNull();
    await click(screen.getByRole('button', { name: 'Break the seal' }));
    expect(screen.getByText('Fish')).toBeTruthy();
    expect(screen.queryByLabelText('Another dish')).toBeNull();
    hers.rerender(card(true));
    fireEvent.change(screen.getByLabelText('Another dish'), { target: { value: 'Pumpkin soup' } });
    await click(within(screen.getByLabelText('Another dish').closest('form')!).getByRole('button', { name: 'Add' }));
    await click(await screen.findByRole('button', { name: 'Take Fish off the menu' }));
    await click(await screen.findByRole('button', { name: 'Change Pumpkin soup' }));
    fireEvent.change(screen.getByLabelText('The dish'), { target: { value: 'Pumpkin soup, big bowl' } });
    await click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByText('Pumpkin soup, big bowl')).toBeTruthy());
    await act(async () => { await her.sync(); await him.sync(); });
    cleanup();

    phone(him, 'partner', <FokusTools />);
    expect(await screen.findByText('Pumpkin soup, big bowl')).toBeTruthy();
    expect(screen.getByText(/^from /)).toBeTruthy();
    expect(screen.getByText(/took it off$/)).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Put Fish back' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Take Fish off the menu' })).toBeTruthy());
  }, 60000);
});
