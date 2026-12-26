import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/components/AppContext';
import { Nav } from '@/components/Chrome';
import { FokusTools, parsePack } from '@/components/fokus/FokusTools';
import { GamesScreen } from '@/components/games/GamesScreen';
import { UsScreen } from '@/components/screens/UsScreen';
import { think } from '@/games/cards/bot';
import { CARDS, countIn, EDITION } from '@/games/cards/cards';
import { AR, EN, say } from '@/games/cards/words';
import { boxFor, movePair, openBox, readBot, readPair, readResults, startPair } from '@/lib/cards';
import { defaultPrefs } from '@/lib/content';
import { todayLocal } from '@/lib/dates';
import { freshFokus } from '@/fokus/brain';
import { meter } from '@/lib/meter';
import type { Meta } from '@/lib/session';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

beforeEach(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; localStorage.clear(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });
const click = (el: Element) => act(async () => void fireEvent.click(el));
const meta = (role: Role) => ({ v: 1, role, mode: 'local', salt: '', check: { iv: '', ct: '' } }) as Meta;
function Where() { return <output data-testid="tab">{useApp().tab}</output>; }
const letIn = (v: Vault) => v.put('fokusState', { ...freshFokus(), arrived: '2030-01-01T10:00:00Z' }, { naturalKey: 'state' });
async function show(vault: Vault, role: Role, what: React.ReactNode = <><GamesScreen /><Nav /><Where /></>) {
  const prefsId = await vault.idFor('prefs', 'shared');
  render(<AppProvider vault={vault} meta={meta(role)} prefsId={prefsId}>{what}</AppProvider>);
  return prefsId;
}
const today = todayLocal();

describe('the games screen', () => {
  for (const role of ['tracker', 'partner'] as const) it(`has both games on it, for the ${role}`, async () => {
    const { her } = await pair(); await show(her, role);
    expect(screen.getByRole('button', { name: /The War for the Good Chair/ })).toBeTruthy();
    await click(screen.getByRole('button', { name: /The castle next door/ }));
    expect(await screen.findByRole('heading', { name: 'The castle next door' })).toBeTruthy();
    expect(within(screen.getByRole('navigation')).getAllByRole('button')).toHaveLength(role === 'tracker' ? 6 : 4);
  });

  for (const lang of ['en', 'ar'] as const) for (const role of ['tracker', 'partner'] as const) it(`leaves no gap in its own words (${lang}, for the ${role})`, async () => {
    localStorage.setItem('dongu.lang', lang); const { her } = await pair(); await letIn(her); await show(her, role);
    const w = lang === 'ar' ? AR : EN, whole = () => expect(document.body.textContent).not.toMatch(/\{\w*\}|undefined|NaN/), n = countIn(boxFor(her, role, today));
    expect(screen.getByText(say(w.sub, { n }))).toBeTruthy(); whole();
    await click(screen.getByRole('button', { name: new RegExp(w.title) })); expect(screen.getAllByText(say(w.sub, { n }))).toHaveLength(2);
    await click(screen.getByRole('button', { name: w.how })); whole();
    await click(screen.getByRole('button', { name: w.album })); whole();
  });

  it('shows him the cards that are still in the box, and never her', async () => {
    const { her, him } = await pair(); await letIn(her); await her.sync(); await him.sync(); const late = CARDS.filter((c) => (c.since ?? 1) > 2).map((c) => c.name); expect(late).toHaveLength(6);
    for (const [v, role] of [[him, 'partner'], [her, 'tracker']] as const) {
      localStorage.clear(); await show(v, role); await click(screen.getByRole('button', { name: /The War/ }));
      await click(screen.getByRole('button', { name: /Play against Foküs/ })); expect(readBot()!.ed).toBe(role === 'partner' ? EDITION : 2);
      await click(screen.getAllByRole('button', { name: 'Back' }).at(-1)!); await click(screen.getByRole('button', { name: EN.album }));
      const page = document.body.innerHTML; for (const name of late) expect(page.includes(name)).toBe(role === 'partner'); cleanup();
    }
    // a table for two is dealt from what's out of the box, whoever lays it
    await startPair(him, 'partner', today); expect(readPair(him)!.ed).toBe(openBox(him, today)); expect(readPair(him)!.ed).toBe(2);
  });

  it('starts a match with the fox, and it’s still there afterwards', async () => {
    const { her } = await pair(); await letIn(her); await show(her, 'tracker');
    await click(screen.getByRole('button', { name: /The War/ })); await click(screen.getByRole('button', { name: /Play against Foküs/ }));
    await click(await screen.findByRole('button', { name: 'Begin' }));
    await click(screen.getAllByRole('button', { name: 'Back' }).at(-1)!);
    expect(await screen.findByText('Carry on')).toBeTruthy();
  });

  it('lays a table for two, passes the turn, and tells the other phone', async () => {
    const { her, him, server } = await pair(); await show(her, 'tracker');
    await click(screen.getByRole('button', { name: /The War/ })); await click(screen.getByRole('button', { name: /Play against Ata/ }));
    await click(await screen.findByRole('button', { name: 'Begin' }));
    await waitFor(() => expect(readPair(her)!.moves.length).toBe(1)); expect(server.notified.length).toBe(0); // still her turn
    await click(await screen.findByRole('button', { name: 'Leave the round' })); await click(screen.getByRole('button', { name: 'Leave' }));
    await waitFor(() => expect(server.notified.length).toBe(1)); await her.sync(); await him.sync();
    // it isn't a kiss, and it isn't a message
    expect(meter(him.list('signal').map((x) => x.data), 10).points).toBe(0);
    cleanup(); await show(him, 'partner', <><UsScreen /><Nav /><Where /></>);
    expect(screen.getByText('It’s your turn in the war for the good chair.')).toBeTruthy(); expect(screen.getByText('It’s your turn')).toBeTruthy();
    expect(screen.queryByText('cards')).toBeNull();
    await click(within(screen.getByRole('navigation')).getByRole('button', { name: /^Games/ })); expect(screen.getByTestId('tab').textContent).toBe('games');
  });

  it('shows the ending to whoever wasn’t there, and then lays a new table', async () => {
    const { her, him } = await pair(); await startPair(him, 'partner', today, undefined, 3); let i = 0;
    for (;;) { const p = readPair(him)!; if (p.table.over !== undefined || i++ > 300) break; await movePair(him, p.table.turn === 0 ? 'tracker' : 'partner', p.moves.length, think(p.table, { care: 0, rand: () => 0.5 }), today); }
    await him.sync(); await her.sync(); expect(readResults(her)).toHaveLength(1);
    await show(her, 'tracker'); await click(screen.getByRole('button', { name: /The War/ }));
    await click(screen.getByRole('button', { name: /Ata’s played/ }));
    await click(await screen.findByRole('button', { name: 'Again' }));
    // first there's somebody to keep, or somebody to meet, and only then another war
    for (let q = 0; q < 2; q++) { const box = screen.queryByRole('dialog', { name: /You may keep one|Somebody would like to meet you/ }); if (!box) break; await click(within(box).getAllByRole('button')[0]); await click(within(box).getByRole('button', { name: /^(This one|Hello)$/ })); await waitFor(() => expect(box.isConnected).toBe(false)); }
    await click(screen.getByRole('button', { name: /Play against Ata/ })); await waitFor(() => expect(readPair(her)!.no).toBe(2));
  });

  it('keeps the pill in front of every game, and never locks one', async () => {
    const { her } = await pair(), id = await her.idFor('prefs', 'shared');
    await her.put('prefs', { ...defaultPrefs(), pill: { enabled: true, type: '21-7', packStart: today, time: '00:00', remind: true, nudgeAfter: 60, partnerAlert: false, partnerAfter: 180 } } as never, { id });
    await letIn(her); await show(her, 'tracker'); const go = await screen.findAllByRole('button', { name: /pill|today/i });
    expect(go.length).toBeGreaterThan(0);
    await click(screen.getByRole('button', { name: /The War/ })); expect(document.querySelector('.kg-due > .games-pill')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Play against Foküs/ })).toBeTruthy();
    await click(document.querySelector('.kg-due > .games-pill button')!); expect(screen.getByTestId('tab').textContent).toBe('today');
  });

  it('never shows him her pill', async () => {
    const { her, him } = await pair(), id = await her.idFor('prefs', 'shared');
    await her.put('prefs', { ...defaultPrefs(), pill: { enabled: true, type: '21-7', packStart: today, time: '00:00', remind: true, nudgeAfter: 60, partnerAlert: false, partnerAfter: 180 } } as never, { id }); await her.sync(); await him.sync();
    await show(him, 'partner'); expect(document.querySelector('.games-pill')).toBeNull();
  });
});

describe('the family file', () => {
  it('names the cards, and drops whatever it doesn’t know', async () => {
    const p = parsePack(JSON.stringify({ cards: { cheeks: { name: ' Auntie Example, Duchess of Cheeks ', extra: 1, quote: 7 }, 'no way': { name: 'x' } } }));
    expect(p.cards).toEqual({ cheeks: { name: 'Auntie Example, Duchess of Cheeks' } });
    const { her } = await pair(); await her.put('fokusPack', { cards: p.cards, at: '' });
    await show(her, 'tracker'); await click(screen.getByRole('button', { name: /The War/ })); await click(screen.getByRole('button', { name: /All the cards/ }));
    await click(screen.getByRole('button', { name: /Tower/ })); cleanup();
  });
  it('doesn’t take the game’s records for his notes', async () => {
    const { him } = await pair(); await startPair(him, 'partner', today, undefined, 3);
    await show(him, 'partner', <FokusTools />); expect(him.list('fokusGift').length).toBe(1); expect(screen.queryByText(/undefined/)).toBeNull();
  });
});
