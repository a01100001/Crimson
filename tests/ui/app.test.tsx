import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Root } from '@/components/Root';
import { addDays, todayLocal } from '@/lib/dates';

afterEach(() => cleanup());

const click = (el: Element) => act(async () => void fireEvent.click(el));

describe('the app, end to end in a browser-like DOM (local mode)', () => {
  it('onboards, logs, switches theme and language, keeps data and locks', async () => {
    render(<Root />);
    await click(await screen.findByRole('button', { name: 'Let’s go' }));
    await click(screen.getByRole('button', { name: 'I’m tracking my cycle' }));

    const [p1, p2] = screen.getAllByLabelText(/passphrase/i);
    fireEvent.change(p1, { target: { value: 'our secret moon 2026' } });
    fireEvent.change(p2, { target: { value: 'our secret moon 2026' } });
    await click(screen.getByRole('button', { name: 'Next' }));

    const start = addDays(todayLocal(), -25);
    const date = await screen.findByLabelText('First day of last period', {}, { timeout: 10000 });
    fireEvent.change(date, { target: { value: start } });
    await click(screen.getByRole('button', { name: 'Finish' }));

    // Today: cycle day 26 of 28, PMS heads-up, weather card asks for a city
    await screen.findByText('Day 26', {}, { timeout: 10000 });
    expect(screen.getByRole('img', { name: /day 26 of a 28-day cycle/ })).toBeTruthy();
    expect(screen.getByText(/PMS window is open|PMS could start/)).toBeTruthy();
    expect(screen.getByText('Use my location')).toBeTruthy();

    // Theme button -> Candy
    await click(screen.getByRole('button', { name: /Theme: Moonlight/ }));
    await click(screen.getByRole('button', { name: /Candy/ }));
    expect(document.documentElement.dataset.theme).toBe('seker');
    expect(document.documentElement.style.getPropertyValue('--period')).toBe('#FF7E6E');

    // Log a headache
    await click(screen.getByRole('button', { name: 'Log today' }));
    await click(screen.getByRole('button', { name: 'Headache' }));
    expect(screen.getByRole('button', { name: 'Headache' }).getAttribute('aria-pressed')).toBe('true');
    await click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText(/I’ll remember so you don’t have to/);

    // Us: a kiss paints the silhouette; partner buttons exist
    await click(screen.getAllByRole('button', { name: 'Us' })[0]);
    expect(screen.getByRole('button', { name: /Need a hot water bottle/ })).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Send a kiss' }));
    await screen.findByText(/Only on this phone/);
    expect(screen.getAllByText('1 of 30').length).toBeGreaterThan(0);

    // Calendar shows the month and today's log
    await click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByRole('grid')).toBeTruthy();

    // Settings: Arabic flips the layout to RTL
    await click(screen.getByRole('button', { name: 'Settings' }));
    await click(screen.getByRole('button', { name: 'العربية الليبية' }));
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getAllByText('الإعدادات').length).toBeGreaterThan(0);
    await click(screen.getByRole('button', { name: 'English' }));

    // Set a PIN lock
    await click(screen.getByRole('button', { name: 'PIN' }));
    fireEvent.change(screen.getByPlaceholderText(/4 to 8 digit PIN/), { target: { value: '2468' } });
    await click(screen.getAllByRole('button', { name: 'Save' }).at(-1)!);
    await screen.findByText('App lock is on.');

    // "Reopen" the app: locked, then unlocked with the PIN, data still there
    cleanup();
    render(<Root />);
    await screen.findByText('Enter PIN', {}, { timeout: 10000 });
    for (const d of ['1', '1', '1', '1']) await click(screen.getByRole('button', { name: d }));
    await screen.findByText('Wrong PIN.');
    for (const d of ['2', '4', '6', '8']) await click(screen.getByRole('button', { name: d }));
    await screen.findByText('Day 26', {}, { timeout: 10000 });
    await click(screen.getByRole('button', { name: 'Calendar' }));
    await waitFor(() => expect(screen.getAllByRole('button', { name: /Logged/ }).length).toBeGreaterThan(0));
  }, 60000);
});
