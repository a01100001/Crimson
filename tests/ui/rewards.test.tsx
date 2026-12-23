import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Root } from '@/components/Root';
import { wipeLocal } from '@/lib/kv-idb';

afterEach(() => cleanup());
const click = (el: Element) => act(async () => void fireEvent.click(el));

describe('silhouette rewards', () => {
  it('fills after 30 kisses, lets her pick a category, re-roll 3 times and keep', async () => {
    await wipeLocal();
    localStorage.clear();
    render(<Root />);
    await click(await screen.findByRole('button', { name: 'Let’s go' }));
    await click(screen.getByRole('button', { name: 'I’m tracking my cycle' }));
    const [p1, p2] = screen.getAllByLabelText(/passphrase/i);
    fireEvent.change(p1, { target: { value: 'another secret 2026' } });
    fireEvent.change(p2, { target: { value: 'another secret 2026' } });
    await click(screen.getByRole('button', { name: 'Next' }));
    await click(await screen.findByRole('button', { name: 'I don’t know yet' }, { timeout: 10000 }));
    await click(await screen.findByRole('button', { name: 'Us' }, { timeout: 10000 }));

    for (let i = 0; i < 30; i++) await click(screen.getByRole('button', { name: 'Send a kiss' }));
    await screen.findByText(/Pick what kind of debt/);
    expect(screen.getAllByRole('button', { name: /Snacks|Comfort|Pampering|Words|Time together|Small gifts|Silly|Spicy/ }).length).toBe(8); // chores category removed
    await click(screen.getByRole('button', { name: 'Snacks & treats' }));
    for (const n of [3, 2, 1]) await click(await screen.findByRole('button', { name: `Re-roll (${n} left)` }));
    await waitFor(() => expect(screen.queryByRole('button', { name: /Re-roll/ })).toBeNull());
    await click(screen.getByRole('button', { name: 'Keep this one' }));
    await click(await screen.findByRole('button', { name: 'Cash it in' }));
    await screen.findAllByText(/Ata has been informed|Only on this phone/);
  }, 60000);
});
