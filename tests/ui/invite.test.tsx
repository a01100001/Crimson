import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Root } from '@/components/Root';
import { addDays, todayLocal } from '@/lib/dates';

afterEach(() => cleanup());
const click = (el: Element) => act(async () => void fireEvent.click(el));

describe('an invitation to dinner', () => {
  it('Ata sends an invitation and he can see that it is still sealed', async () => {
    render(<Root />);
    await click(await screen.findByRole('button', { name: 'Let’s go' }));
    await click(screen.getByRole('button', { name: 'I’m the partner' }));
    for (const p of screen.getAllByLabelText(/passphrase/i)) fireEvent.change(p, { target: { value: 'our secret moon 2026' } });
    await click(screen.getByRole('button', { name: 'Next' }));
    await click(await screen.findByRole('button', { name: 'Foküs' }, { timeout: 10000 }));
    await screen.findByText('Invite her to dinner', {}, { timeout: 10000 });
    fireEvent.change(screen.getByLabelText('The evening'), { target: { value: addDays(todayLocal(), 3) } });
    fireEvent.change(screen.getByLabelText('On the menu'), { target: { value: 'Ramen\n\nPancakes' } });
    await click(screen.getAllByRole('button', { name: 'Add' }).at(-1)!);
    expect(await screen.findByText(/envelope still sealed/)).toBeTruthy();
  }, 60000);
});
