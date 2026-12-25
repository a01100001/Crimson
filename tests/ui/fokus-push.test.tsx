import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Root } from '@/components/Root';
import { addDays, todayLocal } from '@/lib/dates';
import talk from '@/fokus/data/talk.json';

afterEach(() => { cleanup(); history.replaceState(null, '', '/'); });
const click = (el: Element) => act(async () => void fireEvent.click(el));
const door = talk.yarns.find((y) => y.id === 'door')!;

describe('the notification about the door', () => {
  it('opens the chat on that story, once, and she can go on with it', async () => {
    history.replaceState(null, '', '/?tab=fokus&story=door');
    render(<Root />);
    await click(await screen.findByRole('button', { name: 'Let’s go' }));
    await click(screen.getByRole('button', { name: 'I’m tracking my cycle' }));
    for (const p of screen.getAllByLabelText(/passphrase/i)) fireEvent.change(p, { target: { value: 'our secret moon 2026' } });
    await click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(await screen.findByLabelText('First day of last period', {}, { timeout: 10000 }), { target: { value: addDays(todayLocal(), -12) } });
    await click(screen.getByRole('button', { name: 'Finish' }));
    // the first time he is still outside; after that he keeps his word
    await click(await screen.findByRole('button', { name: 'Open the door' }, { timeout: 10000 }));
    await click(screen.getByRole('button', { name: 'Foküs?!' }));
    await click(screen.getByRole('button', { name: 'Where have you BEEN?' }));
    await click(screen.getByRole('button', { name: 'Come in. Get warm first.' }));
    const log = await screen.findByRole('log', {}, { timeout: 10000 });
    await waitFor(() => expect(log.textContent).toContain(door.parts[0][1]), { timeout: 10000 });
    expect(log.textContent!.startsWith(door.in)).toBe(true);
    expect(log.textContent!.split(door.in).length).toBe(2);
    expect(location.search).toBe('?tab=fokus');
    // closing the chat and opening it again is not another tap
    await click(screen.getByRole('button', { name: 'Talk' }));
    await click(screen.getByRole('button', { name: 'Talk' }));
    expect(screen.getByRole('log').textContent!.split(door.in).length).toBe(2);
    await click(await screen.findByRole('button', { name: 'And then?' }, { timeout: 10000 }));
    await waitFor(() => expect(screen.getByRole('log').textContent).toContain(door.parts[1][0]), { timeout: 10000 });
  }, 60000);
});
