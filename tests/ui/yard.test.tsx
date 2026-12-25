import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useRage } from '@/components/fokus/Rage';
import type { Room } from '@/components/fokus/room';
import { Yard } from '@/components/fokus/Yard';
import type { Cue } from '@/fokus/stage/rage';
import { RAGES, type RageId } from '@/fokus/temper';
import { en } from '@/i18n/en';

vi.mock('@/components/AppContext', async () => { const { en: s } = await import('@/i18n/en'); return { useApp: () => ({ s }) }; });
afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); });

let cues: (c: Cue) => void = () => undefined;
const calls: string[] = [];
const fake = { rage: (id: string, v: number, cue: (c: Cue) => void) => { calls.push(`${id}${v}`); cues = cue; }, calm: () => cues('end'), play: (c: string) => calls.push(c), go: () => undefined } as unknown as Room;
let api: ReturnType<typeof useRage>;
function House({ gentle = false }: { gentle?: boolean }) {
  const room = useRef<Room | null>(fake);
  api = useRage({ room, s: en, busy: () => undefined, back: () => calls.push('back'), gentle: () => gentle, tell: (t) => calls.push(`> ${t}`), say: ([[k]]) => ({ text: k }) });
  return <section>{api.glass}</section>;
}

describe('touching his things', () => {
  beforeEach(() => { calls.length = 0; });

  it('ends in the arm the first time, and in something else the next', () => {
    render(<House />);
    act(() => { for (let i = 0; i < 6; i++) api.touch('lamp'); });
    expect(calls).toContain('cannon0');
    expect(calls).toContain('> rage.cannon');
    const n = calls.length;
    act(() => api.touch('rug')); // he is busy being angry
    expect(calls.length).toBe(n);
    act(() => cues('end'));
    expect(calls).toContain('back');
    expect(calls).toContain('> poke.calm');
    act(() => { for (let i = 0; i < 6; i++) api.touch('rug'); });
    expect(calls.filter((c) => /^[a-z]+\d$/.test(c)).length).toBe(2);
  });

  it('is never angry on a day when she is low', () => {
    render(<House gentle />);
    act(() => { for (let i = 0; i < 20; i++) api.touch('lamp'); });
    expect(calls.some((c) => c.startsWith('> rage') || c.startsWith('> poke.cross'))).toBe(false);
    expect(calls).toContain('> poke.soft');
  });

  it('whatever lands on the glass can be taken off again', async () => {
    vi.useFakeTimers();
    render(<House />);
    const run = (id: RageId, ...c: Cue[]) => act(() => { api.start(id, 0); c.forEach((x) => cues(x)); });
    run('glass', 'fog');
    fireEvent.click(screen.getByRole('button', { name: 'Wipe it off' }));
    expect(screen.queryByRole('button', { name: 'Wipe it off' })).toBeNull();
    act(() => cues('end'));
    run('shutter', 'shutter');
    expect(screen.getByText('CLOSED')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Knock on the shutter' }));
    act(() => vi.advanceTimersByTime(700));
    expect(screen.queryByText('CLOSED')).toBeNull();
    run('lights', 'dark');
    fireEvent.click(screen.getByRole('button', { name: 'Turn the light on' }));
    expect(screen.queryByRole('button', { name: 'Turn the light on' })).toBeNull();
    run('tape', 'tape', 'tape', 'tape', 'tape');
    act(() => cues('end'));
    screen.getAllByRole('button', { name: 'Peel this tape off' }).forEach((b) => fireEvent.click(b));
    expect(screen.queryByRole('button', { name: 'Peel this tape off' })).toBeNull();
    run('bill', 'bill', 'end');
    fireEvent.click(screen.getByRole('button', { name: 'Say sorry' }));
    expect(screen.queryByText('Bill for touching')).toBeNull();
    for (const id of RAGES) { run(id, 'end'); act(() => vi.advanceTimersByTime(30_000)); expect(api.raging.current).toBe(false); }
  });
});

describe('following him out', () => {
  it('shows the garden, says what he says, and lets her back in or call him', async () => {
    const back = vi.fn(), call = vi.fn();
    render(<Yard fresh={false} rain={false} say={() => null} only="the-hunt" onClose={back} onCall={call} />);
    expect(await screen.findByText(/Nobody breathe/)).toBeTruthy();
    // further away and nearer, and this phone remembers it
    fireEvent.click(screen.getByRole('button', { name: 'Closer' }));
    expect(Number(localStorage.getItem('fk-yard-near'))).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole('button', { name: 'Further away' }));
    expect(Number(localStorage.getItem('fk-yard-near'))).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'Call him in' }));
    expect(call).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Back inside' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(back).toHaveBeenCalledTimes(2);
  });
});
