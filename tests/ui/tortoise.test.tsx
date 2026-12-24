import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Root } from '@/components/Root';
import { HELLO, TO_HER_SEVERE, TO_HIM } from '@/lib/tortoise';

afterEach(() => { delete (globalThis as { __MOTION__?: boolean }).__MOTION__; vi.useRealTimers(); cleanup(); });
const click = (el: Element) => act(async () => void fireEvent.click(el));

it('comes only when she has cramps and calls him, and never says it to her', async () => {
  render(<Root />);
  await click(await screen.findByRole('button', { name: 'Let’s go' }));
  await click(screen.getByRole('button', { name: 'I’m tracking my cycle' }));
  for (const p of screen.getAllByLabelText(/passphrase/i)) fireEvent.change(p, { target: { value: 'our secret moon 2026' } });
  await click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByLabelText('First day of last period', {}, { timeout: 10000 });
  await click(screen.getByRole('button', { name: 'Finish' }));
  await click(await screen.findByRole('button', { name: 'Log today' }, { timeout: 10000 }));

  expect(screen.queryByText(/a word with your cramps/)).toBeNull();
  fireEvent.change(screen.getByLabelText(/Cramps/), { target: { value: '4' } });
  const call = await screen.findByRole('button', { name: /a word with your cramps/ });
  (globalThis as { __MOTION__?: boolean }).__MOTION__ = true;
  vi.useFakeTimers();
  await click(call);
  await act(async () => { await vi.advanceTimersByTimeAsync(50); });
  expect(screen.getByRole('dialog', { name: 'The Tortoise Who Owns Everything' })).toBeTruthy();
  expect(screen.getByText('Ooooooh…')).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(6500); });
  expect(screen.getByText(HELLO[0].body)).toBeTruthy(); expect(screen.getByText('Fuck off.')).toBeTruthy();
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(screen.queryByText('Fuck off.')).toBeNull(); expect(screen.getByText(TO_HER_SEVERE)).toBeTruthy();

  await click(screen.getByRole('button', { name: /^Now / }));
  await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
  expect(screen.getByText(TO_HIM[0].body)).toBeTruthy();
});
