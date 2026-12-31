import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '@/components/AppContext';
import { Screens } from '@/components/Root';
import { defaultPrefs } from '@/lib/content';
import { deriveKeys } from '@/lib/crypto';
import { addDays, todayLocal } from '@/lib/dates';
import { setReader } from '@/lib/pillRead';
import { ownOf } from '@/lib/sharing';
import { MemoryKV, Vault } from '@/lib/vault';

vi.mock('@/lib/image', () => ({ photoForBook: async () => 'data:image/jpeg;base64,/9j/AAAA', photoToDataUrl: async () => 'data:image/jpeg;base64,/9j/AAAA' }));

afterEach(() => {
  cleanup();
  setReader(undefined);
});
const click = (el: Element) => act(async () => void fireEvent.click(el));

async function phone(dayOfPack: number, logged: (n: number) => boolean) {
  const today = todayLocal();
  const start = addDays(today, -(dayOfPack - 1));
  const v = new Vault(new MemoryKV(), await deriveKeys('test parola', 'AAAAAAAAAAAAAAAAAAAAAA==', 1000));
  const prefsId = await v.idFor('prefs', 'shared');
  await v.put('prefs', { ...defaultPrefs(), herName: 'Rima', hisName: 'Ata', pill: { enabled: true, type: '24-4', packStart: start, time: '09:00', leaflet: 'Leaflet words.' } }, { id: prefsId });
  for (let n = 1; n < dayOfPack; n++) {
    const d = addDays(start, n - 1);
    if (logged(n)) await v.put('doseEvent', { date: d, status: 'taken', takenAt: new Date(`${d}T09:05:00`).toISOString(), loggedAt: new Date(`${d}T09:05:00`).toISOString(), source: 'tap' });
  }
  render(
    <AppProvider vault={v} prefsId={prefsId} meta={{ v: 1, role: 'tracker', mode: 'local', salt: '', check: { iv: '', ct: '' } }}>
      <Screens />
    </AppProvider>,
  );
  return { v, start, today };
}

describe('pill at one glance', () => {
  it('puts the warnings first and keeps empty days visible', async () => {
    await phone(28, (n) => n !== 27 && n !== 10);
    expect(await screen.findByText('Yesterday has no entry')).toBeTruthy();
    expect(screen.getByText('1 day of this pack has no entry')).toBeTruthy();
    expect(screen.getByText('Today is a placebo pill')).toBeTruthy();
    expect(screen.getByText('New pack tomorrow')).toBeTruthy();
    expect(screen.getByTestId('pill-today').textContent).toBe('Today’s pill: not taken yet');
    await click(screen.getByRole('button', { name: 'What should I do?' }));
    expect(screen.getByText('Leaflet words.')).toBeTruthy();
    expect(screen.getByTestId('what-today').textContent).toMatch(/nothing in the log yet · pill 28 of the pack/);
  });

  it('reads a new pack photo only after she says yes, and changes the pack only when she says so', async () => {
    const read = vi.fn(async () => ({ ok: true as const, read: { brand: 'Test Brand', active: 24, placebo: 4, empty: [], sure: 'high' as const } }));
    setReader(read);
    const { v, today } = await phone(29 - 28 + 28, () => true); // pill 29 = day 1 of the next pack
    await click(await screen.findByRole('button', { name: 'Photograph the new pack' }));
    const input = screen.getByTestId('pill-photo-input') as HTMLInputElement;
    await act(async () => void fireEvent.change(input, { target: { files: [new File(['x'], 'p.jpg', { type: 'image/jpeg' })] } }));
    await click(await screen.findByRole('button', { name: 'Yes, read my photos' }));
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Test Brand')).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Use this for my pack' }));
    await waitFor(async () => {
      const p = (ownOf(v).pill ?? v.list('prefs')[0].data.pill)!;
      expect(p.packStart).toBe(today);
      expect(p.packs?.find((x) => x.start === today)?.brand).toBe('Test Brand');
      expect(p.photos?.[0]).toMatchObject({ kind: 'pack', used: 'yes' });
      expect(p.readPhotos).toBe(true);
    });
    // nothing was written to the log
    expect(v.list('doseEvent').some((d) => d.data.date === today)).toBe(false);
  });

  it('keeps the photo and says plainly that reading is off', async () => {
    await phone(5, () => true);
    await click(await screen.findByRole('button', { name: 'Check my pack' }));
    const input = screen.getByTestId('pill-photo-input') as HTMLInputElement;
    await act(async () => void fireEvent.change(input, { target: { files: [new File(['x'], 'p.jpg', { type: 'image/jpeg' })] } }));
    expect(await screen.findByText(/Reading photos is off for now/)).toBeTruthy();
  });
});
