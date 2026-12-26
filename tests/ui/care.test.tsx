import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '@/components/AppContext';
import { CARE } from '@/components/care/words';
import { PlainDay } from '@/components/screens/PlainDay';
import { Today } from '@/components/screens/Today';
import { UsScreen } from '@/components/screens/UsScreen';
import { addComfort, comforts } from '@/lib/comfort';
import { count, things } from '@/lib/cupboard';
import { addDays, todayLocal } from '@/lib/dates';
import type { Meta } from '@/lib/session';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

const w = CARE.en, today = todayLocal();
// what a tap writes is encrypted first, which takes a moment
const click = (el: Element) => act(async () => { fireEvent.click(el); await new Promise((r) => setTimeout(r, 25)); });
const type = (el: Element, value: string) => act(async () => void fireEvent.change(el, { target: { value } }));
const meta = (role: Role) => ({ v: 1, role, mode: 'local', salt: '', check: { iv: '', ct: '' } }) as Meta;
const show = async (v: Vault, role: Role, what: React.ReactNode) => render(<AppProvider vault={v} meta={meta(role)} prefsId={await v.idFor('prefs', 'shared')}>{what}</AppProvider>);
/** her next period is `n` days away */
const due = async (her: Vault, him: Vault, n: number) => {
  for (const k of [1, 2, 3]) await her.put('period', { start: addDays(today, n - 28 * k), end: addDays(today, n - 28 * k + 4) }, { naturalKey: `p${k}` });
  await act(async () => { await her.sync(); await him.sync(); });
};
beforeEach(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('before her period', () => {
  it('she counts, his phone rings once, he buys, and she sees that', async () => {
    const { her, him, server } = await pair('all');
    await due(her, him, 4);
    await show(her, 'tracker', <Today />);
    const card = screen.getByRole('region', { name: w.check }), pick = (thing: string, s: string) => click(within(within(card).getByRole('group', { name: thing })).getByText(s));
    expect(card.textContent).toContain(w.soon);
    expect((within(card).getByText(w.done) as HTMLButtonElement).disabled).toBe(true);
    await pick('Pads', 'None'); await pick('Tampons', 'Plenty'); await pick('Painkillers', 'Low');
    await click(within(card).getByText(w.done));
    expect(screen.queryByRole('region', { name: w.check })).toBeNull();
    expect(screen.getByRole('region', { name: /list/ }).textContent).toContain('Pads: none left');
    expect(server.notified).toHaveLength(1);
    cleanup();
    await act(async () => { await him.sync(); });
    await show(him, 'partner', <Today />);
    const list = screen.getByRole('region', { name: w.list });
    expect(screen.queryByRole('region', { name: w.check })).toBeNull();
    await click(within(list).getByRole('button', { name: 'Got it: Pads' }));
    await click(within(screen.getByRole('region', { name: w.list })).getByRole('button', { name: 'Got it: Painkillers' }));
    expect(screen.queryByRole('region', { name: w.list })).toBeNull();
    // buying rings nobody, and the sign that brought the list is answered
    expect(server.notified).toHaveLength(1);
    expect(him.list('signal').every((x) => x.data.seenAt)).toBe(true);
    cleanup();
    await act(async () => { await him.sync(); await her.sync(); });
    await show(her, 'tracker', <Today />);
    expect(screen.getByText('Ata has been shopping')).toBeTruthy();
  });
  it('he may count as well, and that rings nobody', async () => {
    const { her, him, server } = await pair('all');
    await due(her, him, 3);
    await show(him, 'partner', <Today />);
    const card = screen.getByRole('region', { name: w.check });
    for (const b of within(card).getAllByText('None')) await click(b);
    await click(within(card).getByText(w.done));
    expect(screen.getByRole('region', { name: w.list })).toBeTruthy();
    expect(server.notified).toHaveLength(0);
  });
  it('there is no card on other days', async () => {
    const { her, him } = await pair('all');
    await due(her, him, 15);
    await show(her, 'tracker', <Today />);
    expect(screen.queryByRole('region', { name: w.check })).toBeNull();
    expect(screen.getByText(w.cupboard)).toBeTruthy();
  });
});

describe('when she keeps her calendar to herself', () => {
  for (const sees of ['none', 'colours'] as const)
    it(`"${sees}": the check is on the first of the month, on both phones, however near her period is`, async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 3, 12, 12) });
      const at = async (d: number, near: number) => {
        vi.setSystemTime(new Date(2027, 3, d, 12));
        const { her, him } = await pair(sees), now = todayLocal();
        for (const k of [1, 2, 3]) await her.put('period', { start: addDays(now, near - 28 * k) }, { naturalKey: `p${k}` });
        await act(async () => { await her.sync(); await him.sync(); });
        const seen: boolean[] = [];
        for (const [v, role, el] of [[her, 'tracker', <Today key="t" />], [him, 'partner', <PlainDay key="p" />]] as const) { await show(v, role, el); seen.push(!!screen.queryByRole('region', { name: w.check })); if (role === 'partner') expect(document.body.textContent).not.toMatch(/period|cycle|few days to go/i); cleanup(); }
        return seen;
      };
      expect(await at(12, 3)).toEqual([false, false]);
      expect(await at(2, 20)).toEqual([true, true]);
    });
  it('and his phone waits until she has moved in', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 3, 2, 12) });
    const { him } = await pair();
    await show(him, 'partner', <PlainDay />);
    expect(screen.queryByRole('region', { name: w.check })).toBeNull();
  });
});

describe('the cupboard on an ordinary day', () => {
  it('lets her put something on his list', async () => {
    const { her, server } = await pair('none');
    for (const t of things(her)) await count(her, t, 'ok', 'tracker');
    await show(her, 'tracker', <Today />);
    await click(screen.getByText(w.cupboard));
    const box = screen.getByRole('dialog');
    await click(within(within(box).getByRole('group', { name: 'Tampons' })).getByText('Low'));
    expect(things(her).find((t) => t.item === 'tampons')!.state).toBe('low');
    expect(server.notified).toHaveLength(1);
    await click(within(within(box).getByRole('group', { name: 'Tampons' })).getByText('Low'));
    expect(server.notified).toHaveLength(1);
    await type(within(box).getByLabelText(w.add), 'Heat patches');
    await click(within(box).getByText('Add'));
    expect(within(box).getByRole('group', { name: 'Heat patches' })).toBeTruthy();
    await click(within(box).getByRole('button', { name: 'We don’t keep: Pads' }));
    expect(within(box).getByText('Put Pads back in')).toBeTruthy();
  });
  it('his Us page says it in words', async () => {
    const { her, him } = await pair('none');
    await her.put('signal', { code: 'stock', at: new Date().toISOString(), from: 'tracker' });
    await act(async () => { await her.sync(); await him.sync(); });
    await show(him, 'partner', <UsScreen />);
    expect(screen.getByText(/It’s on your list/)).toBeTruthy();
  });
});

describe('the comfort guide', () => {
  it('he suggests something, and on her bad day it comes first', async () => {
    const { her, him } = await pair('none');
    await show(him, 'partner', <PlainDay />);
    await click(screen.getByText(w.comfort));
    const box = screen.getByRole('dialog'), form = within(box).getByRole('form', { name: w.give });
    await click(within(form).getByText('Listen'));
    await click(within(form).getByText('Period days'));
    await type(within(form).getByLabelText(w.give), 'The slow playlist');
    await type(within(form).getByLabelText(w.link), 'javascript:alert(1)');
    await click(within(form).getByText('Add'));
    expect(within(form).getByRole('alert')).toBeTruthy();
    expect(comforts(him)).toHaveLength(0);
    await type(within(form).getByLabelText(w.link), 'https://open.spotify.com/playlist/xyz');
    await click(within(form).getByText('Add'));
    expect(comforts(him)).toHaveLength(1);
    cleanup();

    await her.put('period', { start: today }, { naturalKey: today });
    await act(async () => { await him.sync(); await her.sync(); });
    await show(her, 'tracker', <Today />);
    const card = screen.getByRole('region', { name: w.now });
    expect(card.textContent).toMatch(/The slow playlist.*From Ata/);
    expect(within(card).getByRole('link').getAttribute('href')).toBe('https://open.spotify.com/playlist/xyz');
    expect(within(card).getByRole('link').getAttribute('rel')).toContain('noreferrer');
    await click(within(card).getByText(w.another));
    expect(card.textContent).not.toContain('The slow playlist');
    expect(screen.getByText('New from Ata: 1')).toBeTruthy();
    await click(screen.getByText(w.comfort));
    // his can only be taken back by him
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: /Delete/ })).toBeNull();
    await click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('New from Ata: 1')).toBeNull();
  });
  it('no card on a good day, one on a rough one', async () => {
    const { her, him } = await pair('none');
    await due(her, him, 20);
    await show(her, 'tracker', <Today />);
    expect(screen.queryByRole('region', { name: w.now })).toBeNull();
    await act(async () => { await her.put('log', { date: today, moods: ['lonely'] }, { naturalKey: today }); });
    expect(screen.getByRole('region', { name: w.now })).toBeTruthy();
  });
  it('he can take back what he wrote, and Foküs doesn’t hand it over as a present', async () => {
    const { him } = await pair('none');
    await addComfort(him, 'A film', { kind: 'watch', when: 'any', from: 'partner' });
    await show(him, 'partner', <PlainDay />);
    await click(screen.getByText(w.comfort));
    await click(screen.getByRole('button', { name: 'Delete: A film' }));
    expect(comforts(him)).toHaveLength(0);
  });
});
