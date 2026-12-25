import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Root } from '@/components/Root';
import { addDays, todayLocal } from '@/lib/dates';

afterEach(() => cleanup());
const click = (el: Element) => act(async () => void fireEvent.click(el));

describe('Foküs at home (words only, as on a phone without 3D)', () => {
  it('greets her, tells a tale with a choice, keeps it, talks, eats and stays serious when it matters', async () => {
    render(<Root />);
    await click(await screen.findByRole('button', { name: 'Let’s go' }));
    await click(screen.getByRole('button', { name: 'I’m tracking my cycle' }));
    for (const p of screen.getAllByLabelText(/passphrase/i)) fireEvent.change(p, { target: { value: 'our secret moon 2026' } });
    await click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(await screen.findByLabelText('First day of last period', {}, { timeout: 10000 }), { target: { value: addDays(todayLocal(), -12) } });
    await click(screen.getByRole('button', { name: 'Finish' }));
    await screen.findByText('Day 13', {}, { timeout: 10000 });

    await click(screen.getByRole('button', { name: 'The door' }));
    // the first time, he is still outside
    await click(await screen.findByRole('button', { name: 'Open the door' }, { timeout: 10000 }));
    await click(screen.getByRole('button', { name: 'Foküs?!' }));
    await click(screen.getByRole('button', { name: 'Where have you BEEN?' }));
    await click(screen.getByRole('button', { name: 'Come in. Get warm first.' }));
    // today's question is hers to ask, and the first one is where he has been
    const ask = await screen.findByRole('button', { name: 'Where did you go, when I lost you?' }, { timeout: 10000 });
    await click(ask);
    await screen.findByText(/I lost HER/);
    await click(screen.getByRole('button', { name: 'Look by the sea' }));
    expect(screen.getByText(/you should stand still/)).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Close' }));
    // the first day, he wants to know where she has been, and says what matters in this house
    await click(await screen.findByRole('button', { name: 'Looking for you.' }, { timeout: 10000 }));
    expect(screen.getByText(/This arm leaks/)).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Don’t get used to it.' }));
    expect(screen.getByText(/One thing matters in this house/)).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Later' }));
    expect(screen.queryByRole('log')).toBeNull(); // the chat is for tomorrow
    // one new tale a day
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Where did you go, when I lost you?' })).toBeNull());
    await click(screen.getByRole('button', { name: 'Memories' }));
    expect(await screen.findByText('On a Mission')).toBeTruthy();
    await click(screen.getByRole('button', { name: /Keep as favourite: On a Mission/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Keep as favourite: On a Mission/ }).getAttribute('aria-pressed')).toBe('true'));
    await click(screen.getByRole('button', { name: 'Close' }));

    await click(screen.getByRole('button', { name: 'Feed him' }));
    await click(screen.getByRole('button', { name: 'Dumplings' }));

    await click(screen.getByRole('button', { name: 'Talk' }));
    const box = screen.getByLabelText('Say something to him');
    fireEvent.change(box, { target: { value: 'I forgot my pill' } });
    await click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText(/a pharmacist will tell you/)).toBeTruthy();
    fireEvent.change(box, { target: { value: 'I want to die' } });
    await click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText(/call 112 now/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Call Ata home' })).toBeTruthy();

    // the hot button, from the log
    await click(screen.getByRole('button', { name: 'Log' }));
    await click(screen.getByRole('button', { name: 'Hot' }));
    expect(await screen.findByRole('dialog', { name: 'Right then' })).toBeTruthy();
    await waitFor(() => expect((screen.getByRole('button', { name: 'Another' }) as HTMLButtonElement).disabled).toBe(false));
    await click(screen.getByRole('button', { name: 'Close' }));

    // she can turn him down
    await click(screen.getByRole('button', { name: 'Settings' }));
    await click(screen.getByRole('button', { name: 'Only at home' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Only at home' }).getAttribute('aria-pressed')).toBe('true'));
  }, 60000);
});
