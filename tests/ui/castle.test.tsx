import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '@/components/AppContext';
import { CastleGame } from '@/components/castle/CastleGame';
import { UsScreen } from '@/components/screens/UsScreen';
import type { Castle } from '@/game/castle';
import { choose } from '@/game/players';
import { packChest, readPrize, readProgress, saveProgress } from '@/lib/castle';
import { defaultPrefs } from '@/lib/content';
import { todayLocal } from '@/lib/dates';
import type { Meta } from '@/lib/session';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

beforeEach(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; });
afterEach(() => cleanup());
const click = (el: Element) => act(async () => void fireEvent.click(el));
const meta = (role: Role) => ({ v: 1, role, mode: 'local', salt: '', check: { iv: '', ct: '' } }) as Meta;

async function open(vault: Vault, role: Role, onExit = vi.fn()) {
  let castle: Castle | undefined;
  const prefsId = await vault.idFor('prefs', 'shared');
  render(<AppProvider vault={vault} meta={meta(role)} prefsId={prefsId}><CastleGame onExit={onExit} onReady={(c) => { castle = c; }} /></AppProvider>);
  await screen.findByRole('heading', { name: 'The castle next door' });
  return { castle: castle!, onExit, prefsId };
}
/** one real swap on the board that is open; `goal` and `left` make it a short round */
async function lastMove(castle: Castle, goal: number, left: number) {
  await waitFor(() => expect(castle.now()!.board.locked).toBe(false));
  const { game, board } = castle.now()!;
  game.goals = { c1: goal };
  game.left = left;
  const m = game.moves().find((x) => game.peek(x).goals.c1! < goal) ?? choose(game, 'careful', Math.random)!;
  await act(async () => { await board.play(m.a, m.b); });
}

describe('the castle, inside the app', () => {
  it('plays a level, keeps the stars and goes on to the next', async () => {
    const { her } = await pair();
    const { castle } = await open(her, 'tracker');
    expect((screen.getByRole('button', { name: /^Level 2: .*Locked/ }) as HTMLButtonElement).disabled).toBe(true);
    await click(screen.getByRole('button', { name: /Break in/ }));
    await click(screen.getByRole('button', { name: 'Go' }));
    await lastMove(castle, 999, 1);
    expect(await screen.findByRole('dialog', { name: 'Out of moves' })).toBeTruthy();
    expect(readProgress(her, 'tracker').stars).toEqual({});
    await click(screen.getByRole('button', { name: 'Again' })); // no lives, no waiting
    await click(screen.getByRole('button', { name: 'Go' }));
    for (let i = 0; i < 5 && !castle.now()!.game.won; i++) await lastMove(castle, 1, 1);
    await waitFor(() => expect(readProgress(her, 'tracker').stars[1]).toBeGreaterThan(0));
    await click(await screen.findByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('heading', { name: 'Level 2' })).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Map' }));
    // the map reads what was saved, and under a full run that can take a moment
    await waitFor(() => expect((screen.getByRole('button', { name: /^Level 2: / }) as HTMLButtonElement).disabled).toBe(false), { timeout: 10000 });
  }, 60000);

  it('lets nothing stand in front of the pill', async () => {
    const { her } = await pair();
    const id = await her.idFor('prefs', 'shared');
    await her.put('prefs', { ...defaultPrefs(), pill: { enabled: true, type: '21-7', packStart: todayLocal(), time: '00:00', remind: true, nudgeAfter: 60, partnerAlert: false, partnerAfter: 180 } } as never, { id });
    const { onExit } = await open(her, 'tracker');
    expect(screen.getByText('Pill time. The castle can wait.')).toBeTruthy();
    await click(screen.getByRole('button', { name: 'To my pill' }));
    expect(onExit).toHaveBeenCalled();
    await act(async () => { await her.put('doseEvent', { date: todayLocal(), status: 'taken', loggedAt: new Date().toISOString(), source: 'tap' }); });
    await waitFor(() => expect(screen.queryByText('Pill time. The castle can wait.')).toBeNull());
  }, 30000);

  it('he packs the chest, she opens it, and it turns up in the ledger', async () => {
    const { her, him } = await pair();
    await open(him, 'partner');
    await click(screen.getByRole('button', { name: 'Fill the chest behind level 100' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'A weekend by the sea' } });
    await click(screen.getByRole('button', { name: 'Lock it in' }));
    await waitFor(() => expect(readPrize(him)).toBe('A weekend by the sea'));
    cleanup();
    await him.sync(); await her.sync();
    await saveProgress(her, 'tracker', { stars: Object.fromEntries(Array.from({ length: 100 }, (_, i) => [i + 1, 1])) as never });
    const { castle, prefsId } = await open(her, 'tracker');
    expect(screen.queryByText('A weekend by the sea')).toBeNull(); // no peeking
    await act(async () => castle.chest());
    const box = screen.getByRole('button', { name: 'The chest' });
    for (let i = 0; i < 3; i++) await click(box);
    expect(await screen.findByText('A weekend by the sea', { selector: '.cg-gift' })).toBeTruthy();
    await waitFor(() => expect(her.list('reward')).toHaveLength(1));
    cleanup();
    render(<AppProvider vault={her} meta={meta('tracker')} prefsId={prefsId}><UsScreen /></AppProvider>);
    expect(await screen.findByText('A weekend by the sea')).toBeTruthy();
  }, 30000);

  it('an empty chest owes nobody anything yet', async () => {
    const { her } = await pair();
    const { castle } = await open(her, 'tracker');
    await act(async () => castle.chest());
    for (let i = 0; i < 3; i++) await click(screen.getByRole('button', { name: 'The chest' }));
    expect(await screen.findByText(/Still wrapping it/, { selector: '.cg-gift' })).toBeTruthy();
    expect(her.list('reward')).toHaveLength(0);
    await packChest(her, 'x');
  }, 30000);
});
