import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/components/AppContext';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { LogScreen } from '@/components/screens/LogScreen';
import { freshFokus } from '@/fokus/brain';
import { yearsLater } from '@/lib/blanket';
import { b64 } from '@/lib/crypto';
import { addDays, diffDays, todayLocal } from '@/lib/dates';
import { savePictures } from '@/lib/stitch';
import type { Meta } from '@/lib/session';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

beforeEach(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; localStorage.clear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const click = (el: Element) => act(async () => void fireEvent.click(el));
const meta = (role: Role) => ({ v: 1, role, mode: 'local', salt: '', check: { iv: '', ct: '' } }) as Meta;
const today = todayLocal();
const iso = (d: string) => new Date(`${d}T12:00:00`).toISOString();
function Where() { const a = useApp(); return <output data-testid="tab">{a.tab} {a.logDate}</output>; }
async function show(vault: Vault, role: Role, what: React.ReactNode = <><FokusScreen /><Where /></>) {
  render(<AppProvider vault={vault} meta={meta(role)} prefsId={await vault.idFor('prefs', 'shared')}>{what}</AppProvider>);
}
/** she moved in `n` days ago */
async function moved(v: Vault, n: number) {
  await v.put('fokusState', { ...freshFokus(), arrived: iso(addDays(today, -n)), met: iso(addDays(today, -n)) }, { id: await v.idFor('fokusState', 'state') });
}
const mood = (v: Vault, d: string, ...moods: string[]) => v.put('log', { date: d, moods }, { naturalKey: d });

describe('the blanket on the screen', () => {
  it('has a row for every day, says which is which, and lets her colour one in', async () => {
    const { her } = await pair();
    await moved(her, 3);
    await mood(her, addDays(today, -3), 'mutlu', 'silly');
    await mood(her, addDays(today, -1), 'lonely');
    await show(her, 'tracker');
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    const box = await screen.findByRole('dialog', { name: 'The blanket' });
    expect(within(box).getAllByText(/Row 3 of 36[56]/).length).toBeGreaterThan(0);
    expect(within(box).getByText('Today’s row is waiting for its colour')).toBeTruthy();
    await click(within(box).getByRole('button', { name: 'The day before' }));
    expect(within(box).getByText('Sea · Lonely')).toBeTruthy();
    await click(within(box).getByRole('button', { name: 'The day before' }));
    expect(within(box).getByText('Cream · no mood logged')).toBeTruthy();
    await click(within(box).getByRole('button', { name: 'Give this day a colour' }));
    expect(screen.getByTestId('tab').textContent).toBe(`log ${addDays(today, -2)}`);
  });

  it('shows all of it with its colours, and a pattern that adds up', async () => {
    const { her } = await pair();
    await moved(her, 2);
    await mood(her, addDays(today, -2), 'mutlu'); await mood(her, addDays(today, -1), 'mutlu'); await mood(her, today, 'sakin');
    await show(her, 'tracker');
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    const box = await screen.findByRole('dialog', { name: 'The blanket' });
    await click(within(box).getByRole('button', { name: 'All of it' }));
    expect(within(box).getByText('2 rows')).toBeTruthy();
    expect(within(box).getByText('1 row')).toBeTruthy();
    await click(within(box).getByRole('button', { name: 'The pattern' }));
    expect(within(box).getByText('Rima’s year, in wool')).toBeTruthy();
    expect(within(box).getByText(/cast on 220 stitches/)).toBeTruthy();
    await click(within(box).getByRole('button', { name: 'Thick (aran)' }));
    expect(within(box).getByText(/cast on 200 stitches/)).toBeTruthy();
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await click(within(box).getByRole('button', { name: /Print it/ }));
    await waitFor(() => expect(print).toHaveBeenCalled());
    expect(document.querySelector('.bl-paper .bl-pattern')).toBeTruthy();
    act(() => void window.dispatchEvent(new Event('afterprint')));
    expect(document.querySelector('.bl-paper')).toBeNull();
    expect(document.body.classList.contains('bl-printing')).toBe(false);
  });

  it('is empty for him until she’s there, and then keeps “hot” to itself', async () => {
    const { him } = await pair('all');
    await show(him, 'partner');
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    expect(await screen.findByText('Nothing on the needles yet')).toBeTruthy();
    cleanup();
    await moved(him, 1);
    await mood(him, addDays(today, -1), 'hot');
    await show(him, 'partner');
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    const box = await screen.findByRole('dialog', { name: 'The blanket' });
    await click(within(box).getByRole('button', { name: 'The day before' }));
    expect(within(box).getByText('Cream · no mood logged')).toBeTruthy();
    expect(within(box).queryByText(/Hot|Crimson/)).toBeNull();
    expect(within(box).queryByRole('button', { name: 'Give this day a colour' })).toBeNull();
  });

  it('tells her in the log which wool the day gets', async () => {
    const { her } = await pair();
    await moved(her, 1);
    await show(her, 'tracker', <LogScreen />);
    expect(screen.getByText(/The first mood you tap/)).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Bored' }));
    expect(screen.getByText('Foküs is knitting this day in Fog.')).toBeTruthy();
  });
});

describe('the film on the screen', () => {
  it('turns up on their day and plays, and isn’t there a day too early', async () => {
    const { her } = await pair();
    await moved(her, 364);
    await show(her, 'tracker');
    expect(screen.queryByText('The film of your year is ready')).toBeNull();
    cleanup();
    await moved(her, 366);
    await her.put('signal', { code: 'kiss', at: iso(addDays(today, -200)), from: 'tracker' });
    vi.stubGlobal('Image', class { onerror?: () => void; set src(_: string) { setTimeout(() => this.onerror?.(), 0); } });
    await show(her, 'tracker');
    await click(await screen.findByRole('button', { name: 'Play the film' }));
    const film = await screen.findByRole('dialog', { name: /The film of/ });
    expect(film.textContent).toContain('Directed by Foküs');
    await click(within(film).getByRole('button', { name: 'Next' }));
    expect(film.textContent).toContain('One kiss. It was a good one');
    await click(within(film).getByRole('button', { name: 'Pause' }));
    await click(within(film).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe('the back of it', () => {
  const plain = { w: 40, h: 40, dots: b64(new Uint8Array(800).fill(0x7a)) };
  it('isn’t there without a picture', async () => {
    const { her } = await pair();
    await moved(her, 3);
    await show(her, 'tracker');
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    const box = await screen.findByRole('dialog', { name: 'The blanket' });
    expect(within(box).queryByRole('button', { name: 'The back' })).toBeNull();
  });
  it('grows with the days, says nothing about what it is, and reads a day out', async () => {
    const { her, him } = await pair();
    await savePictures(him, [plain], 'partner');
    await him.sync(); await her.sync();
    await moved(her, 3);
    await mood(her, addDays(today, -1), 'lonely');
    await show(her, 'tracker');
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    const box = await screen.findByRole('dialog', { name: 'The blanket' });
    await click(within(box).getByRole('button', { name: 'The back' }));
    expect(within(box).getByRole('img', { name: /^The back of the blanket\. 13 stitches out of 1,600/ })).toBeTruthy();
    expect(within(box).queryByText(/two of you/)).toBeNull();
    await click(within(box).getByRole('button', { name: 'The day before' }));
    expect(within(box).getByText('Sea · Lonely')).toBeTruthy();
  });
  it('lies there finished on the last evening', async () => {
    const { her } = await pair();
    await savePictures(her, [plain], 'partner');
    await moved(her, diffDays(yearsLater(today, -1), today) - 1);
    await mood(her, today, 'mutlu');
    await show(her, 'tracker');
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    const box = await screen.findByRole('dialog', { name: 'The blanket' });
    expect(within(box).getByRole('img', { name: /a picture of the two of you, in 1,600 stitches/ })).toBeTruthy();
    expect(within(box).getByText(/^It’s you two\./)).toBeTruthy();
  });
});
