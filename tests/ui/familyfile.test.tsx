import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '@/components/AppContext';
import { FokusTools } from '@/components/fokus/FokusTools';
import type { Meta } from '@/lib/session';
import { pair } from '../fake-server';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const meta = { v: 1, role: 'partner', mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as unknown as Meta;
const good = JSON.stringify({ names: { queen: 'x' }, lines: { any: ['hello'] } });
const shut = () => Promise.reject(new DOMException('no', 'NotReadableError'));
async function show() {
  const { him } = await pair();
  render(<AppProvider vault={him} meta={meta} prefsId={await him.idFor('prefs', 'shared')}><FokusTools /></AppProvider>);
  const input = document.querySelector<HTMLInputElement>('input[accept*="json"]')!;
  return { him, pick: (f: File) => act(async () => void fireEvent.change(input, { target: { files: [f] } })) };
}
const file = (text: string, broken: ('text' | 'arrayBuffer')[] = []) => { const f = new File([text], 'family.json'); f.text ??= async () => text; f.arrayBuffer ??= async () => new TextEncoder().encode(text).buffer as ArrayBuffer; for (const b of broken) f[b] = shut as never; return f; };

describe('loading the family file', () => {
  it('reads it another way when a phone refuses the first', async () => {
    const { him, pick } = await show(); await pick(file(good, ['text']));
    expect(await screen.findByText(/^Loaded: 1 lines/)).toBeTruthy(); expect(him.list('fokusPack')).toHaveLength(1);
  });
  it('says what it got when it isn’t a family file', async () => {
    const { pick } = await show(); await pick(file(good.slice(0, 20)));
    expect(await screen.findByText(/couldn’t read that file\. What I got is family\.json, 0 KB, from \{"names to/)).toBeTruthy();
  });
  it('tells a closed file from a full phone', async () => {
    const { him, pick } = await show(); vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function (this: FileReader) { Object.defineProperty(this, 'error', { value: new DOMException('no', 'NotReadableError') }); this.onerror?.(new ProgressEvent('error') as never); });
    await pick(file(good, ['text', 'arrayBuffer'])); expect(await screen.findByText(/wouldn’t open that file for me \(NotReadableError\)/)).toBeTruthy();
    vi.spyOn(him, 'put').mockRejectedValue(new DOMException('no', 'QuotaExceededError')); await pick(file(good));
    expect(await screen.findByText(/wouldn’t let me keep it \(QuotaExceededError\)/)).toBeTruthy();
  });
  it('takes a file with only pictures for the blanket, and leaves the rest alone', async () => {
    const { him, pick } = await show(); await pick(file(good));
    await pick(file(JSON.stringify({ pictures: [{ w: 40, h: 40, dots: btoa('\x12'.repeat(800)) }] })));
    expect(await screen.findByText('Pictures for the blanket: 1.')).toBeTruthy();
    expect(him.list('fokusPack')[0].data.lines).toEqual({ any: ['hello'] }); expect(him.list('fokusImage')).toHaveLength(1);
  });
  it('keeps counting down after a round in which nothing went out', async () => {
    const { him, server } = await pair(); server.down = true;
    render(<AppProvider vault={him} meta={meta} prefsId={await him.idFor('prefs', 'shared')}><FokusTools /></AppProvider>);
    await act(async () => void fireEvent.change(document.querySelector<HTMLInputElement>('input[accept*="json"]')!, { target: { files: [file(JSON.stringify({ pictures: [{ w: 40, h: 40, dots: btoa('\x12'.repeat(800)) }] }))] } }));
    expect(await screen.findByText(/^Sending: 1/)).toBeTruthy(); const n = vi.spyOn(him, 'sync');
    await new Promise((r) => setTimeout(r, 1800)); expect(n).toHaveBeenCalled(); expect(screen.getByText(/^Sending: 1/)).toBeTruthy();
    server.down = false; await vi.waitFor(() => expect(screen.queryByText(/^Sending/)).toBeNull(), { timeout: 5000 });
  }, 12_000);
});
