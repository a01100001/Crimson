import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Root } from '@/components/Root';
import { wipeLocal } from '@/lib/kv-idb';
import { addDays, todayLocal } from '@/lib/dates';

afterEach(() => cleanup());
const click = (el: Element) => act(async () => void fireEvent.click(el));

describe('pill mode', () => {
  it('sets up a pack in onboarding, checks in with one tap, and keeps the missed-pill screen plain', async () => {
    await wipeLocal();
    localStorage.clear();
    render(<Root />);
    await click(await screen.findByRole('button', { name: 'Let’s go' }));
    await click(screen.getByRole('button', { name: 'I’m tracking my cycle' }));
    const [p1, p2] = screen.getAllByLabelText(/passphrase/i);
    fireEvent.change(p1, { target: { value: 'pill secret 2026' } });
    fireEvent.change(p2, { target: { value: 'pill secret 2026' } });
    await click(screen.getByRole('button', { name: 'Next' }));

    await click(await screen.findByRole('checkbox', { name: 'I take a birth control pill' }, { timeout: 10000 }));
    fireEvent.change(screen.getByLabelText('First pill of the current pack'), { target: { value: addDays(todayLocal(), -4) } });
    await click(screen.getByRole('button', { name: 'Finish' }));

    // Pill 5 of 21, big check-in button, no ovulation/fertile ring
    await screen.findByRole('img', { name: 'Pill pack: day 5 of 28' }, { timeout: 10000 });
    expect(screen.getByText(/ovulation and fertile days aren’t shown/)).toBeTruthy();
    expect(screen.queryByText('Ovulation')).toBeNull();
    await click(screen.getByRole('button', { name: 'I took it' }));
    await screen.findAllByText(/^Taken at \d\d:\d\d$/);
    expect(screen.queryByRole('button', { name: 'I took it' })).toBeNull();

    // Missed/late screen: plain, points to the leaflet, logs a missed day
    await click(screen.getByRole('button', { name: 'Missed or late pill?' }));
    const dialog = screen.getByRole('dialog', { name: 'Missed or late pill' });
    expect(dialog.textContent).toContain('Check your pill’s leaflet or ask a pharmacist');
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: addDays(todayLocal(), -1) } });
    await click(screen.getByRole('button', { name: 'Log as missed' }));
    await screen.findByText(/1 missed/);

    // Undo today's check-in
    await click(screen.getByRole('button', { name: 'Undo' }));
    await screen.findByRole('button', { name: 'I took it' });

    // Settings has the pill section with the leaflet field
    await click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByLabelText(/Your leaflet’s missed-pill instructions/)).toBeTruthy();
  }, 60000);
});
