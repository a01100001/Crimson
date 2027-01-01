import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
    await screen.findByRole('grid', { name: 'Your pack' }, { timeout: 10000 });
    expect(screen.getByText(/ovulation and fertile days aren’t shown/)).toBeTruthy();
    expect(screen.queryByText('Ovulation')).toBeNull();
    expect(screen.getByTestId('pill-today').textContent).toBe('Today’s pill: not taken yet');
    // The pack map: rows of 7, 21 pills + a pill-free row, today's slot is pill 5
    const grid = screen.getByRole('grid', { name: 'Your pack' });
    expect(within(grid).getAllByRole('row')).toHaveLength(4);
    expect(within(grid).getAllByRole('gridcell')).toHaveLength(28);
    expect(within(grid).getByText('Pill-free days')).toBeTruthy();
    const todaySlot = within(grid).getByRole('gridcell', { name: /pill 5: .*\(today\)/ });
    await click(todaySlot); // tap today's pill on the map
    await waitFor(() => expect(screen.getByTestId('pill-today').textContent).toMatch(/^Today’s pill: taken at \d\d:\d\d$/));

    expect(within(screen.getByRole('grid', { name: 'Your pack' })).getByRole('gridcell', { name: /pill 5: taken \d\d:\d\d/ })).toBeTruthy();
    // Double-dose guard: a second tap on the map asks first, and "no" logs nothing
    await click(within(screen.getByRole('grid', { name: 'Your pack' })).getByRole('gridcell', { name: /pill 5:/ }));
    expect(screen.getByRole('alertdialog').textContent).toMatch(/already marked today’s pill/);
    await click(screen.getByRole('button', { name: 'No, keep it as it is' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    // Missed/late screen: plain, points to the leaflet, logs a missed day
    await click(screen.getByRole('button', { name: 'Missed or late pill?' }));
    const dialog = screen.getByRole('dialog', { name: 'Missed or late pill' });
    expect(dialog.textContent).toContain('Check your pill’s leaflet or ask a pharmacist');
    fireEvent.change(screen.getByLabelText('Day'), { target: { value: addDays(todayLocal(), -1) } });
    await click(screen.getByRole('button', { name: 'Log as missed' }));
    // on the 1st to the 5th the month line can say it as well
    expect((await screen.findAllByText(/1 missed/)).length).toBeGreaterThan(0);

    // Undo today's check-in: state goes back, the entry stays in the trail
    await click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(screen.getByTestId('pill-today').textContent).toBe('Today’s pill: not taken yet'));

    // History: month view with the missed day, problems filter, audit trail
    await click(screen.getByRole('button', { name: 'Pill history' }));
    const yesterday = addDays(todayLocal(), -1);
    const todayCell = await screen.findByRole('button', { name: new RegExp(`Pill 5 of 21, not logged`) });
    expect(todayCell).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Missed, late or not logged' }));
    expect(screen.getAllByText(/missed ·/).length).toBeGreaterThan(0);
    await click(screen.getByRole('button', { name: 'All days' }));
    // open today's day: trail shows taken then cleared
    await click(screen.getByRole('button', { name: /Pill 5 of 21, not logged/ }));
    const sheet = screen.getByRole('dialog');
    expect(within(sheet).getByText(/nothing is ever deleted/)).toBeTruthy();
    expect(within(sheet).getAllByText(/^(taken|cleared) ·/).map((e) => e.textContent!.split(' ')[0])).toEqual(['taken', 'cleared']);
    await click(within(sheet).getByRole('button', { name: 'Close' }));

    // Backfill: add an earlier pack and mark it all as taken
    fireEvent.change(screen.getByLabelText('First pill of that pack'), { target: { value: addDays(todayLocal(), -32) } });
    await click(screen.getByRole('button', { name: 'Add earlier pack' }));
    fireEvent.change(screen.getByLabelText('Any day in that pack'), { target: { value: addDays(todayLocal(), -20) } });
    await click(screen.getAllByRole('button', { name: 'Mark the whole pack as taken' }).at(-1)!);
    expect(screen.getByRole('alertdialog').textContent).toMatch(/Mark 21 days as taken at 09:00\?/);
    await click(screen.getByRole('button', { name: 'Done' }));
    await screen.findByText('21 days marked.');

    // Doctor report: summary counts and CSV
    await click(screen.getByRole('button', { name: 'Doctor report' }));
    const summary = await screen.findByTestId('report-summary');
    expect(summary.textContent).toMatch(/: 21 taken on time, 0 late, 1 missed, 3 not logged\./);
    void yesterday;

    // Settings has the pill section with the leaflet field
    await click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByLabelText(/Your leaflet’s missed-pill instructions/)).toBeTruthy();
  }, 60000);
});
