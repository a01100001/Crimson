// She taps a notification: he stands there with the thing, then the right screen.
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Came } from '@/components/fokus/Came';

let box: Record<string, unknown> = {};
const opened: string[] = [], sw = new EventTarget();
sw.addEventListener('message', (e) => { const d = (e as MessageEvent).data; if (d?.type === 'open') opened.push(d.url); });
Object.defineProperty(document, 'hidden', { value: false, configurable: true });
beforeEach(() => {
  box = {}; opened.length = 0;
  vi.stubGlobal('caches', { open: async () => ({ match: async (k: string) => { const v = box[k]; return k in box ? { json: async () => v } : undefined; }, delete: async (k: string) => delete box[k] }) });
  Object.defineProperty(navigator, 'serviceWorker', { value: sw, configurable: true });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const show = async () => { await act(async () => { render(<Came />); await new Promise((r) => setTimeout(r, 20)); }); };

it('brings him in with the words of the notification, goes to the screen, and does it once', async () => {
  box = { '/__sw-came': { url: '/?tab=us', pic: 'gift', line: 'I sat on it.', at: Date.now() }, '/__sw-unread': 3 };
  await show();
  expect(screen.getByRole('dialog').textContent).toContain('I sat on it.');
  expect(document.querySelector('.came img')!.getAttribute('src')).toBe('/fokus/notes/gift-1b.webp');
  expect(opened).toEqual(['/?tab=us']);
  expect(box).toEqual({});
  fireEvent.click(screen.getByRole('button', { name: 'Show me' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  cleanup();
  await show();
  expect(screen.queryByRole('dialog')).toBeNull();
});
it('stays away for the pill, for an old tap and for nonsense', async () => {
  for (const x of [{ url: '/', at: Date.now() }, { url: '/?tab=us', pic: 'gift', line: 'x', at: Date.now() - 6 * 60_000 }, { url: '/', pic: '../x', line: 'x', at: Date.now() }, { pic: 'gift' }]) {
    box = { '/__sw-came': x };
    await show();
    expect(screen.queryByRole('dialog')).toBeNull();
    cleanup();
  }
});
