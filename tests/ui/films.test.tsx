import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/components/AppContext';
import { FilmStage } from '@/components/film/Film';
import { FilmsSheet } from '@/components/film/Films';
import { HotSheet } from '@/components/fokus/HotSheet';
import { UsScreen } from '@/components/screens/UsScreen';
import { CardGame } from '@/components/games/CardGame';
import { think } from '@/games/cards/bot';
import { movePair, readPair, startPair } from '@/lib/cards';
import { todayLocal } from '@/lib/dates';
import { filmsLeft, sawFilm, watched } from '@/lib/filmWeek';
import { FILMS, parseFilms, saveFilms } from '@/lib/films';
import { meter } from '@/lib/meter';
import type { Meta } from '@/lib/session';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

const g = globalThis as { __MOTION__?: boolean };
const click = (el: Element) => act(async () => void fireEvent.click(el));
const meta = (role: Role) => ({ v: 1, role, mode: 'local', salt: '', check: { iv: '', ct: '' } }) as Meta;
let go: ReturnType<typeof useApp>['go'];
function Go() { go = useApp().go; return null; }
async function show(vault: Vault, role: Role, what: React.ReactNode) {
  render(<AppProvider vault={vault} meta={meta(role)} prefsId={await vault.idFor('prefs', 'shared')}>{what}<Go /><FilmStage /></AppProvider>);
}
const pic = 'data:image/webp;base64,AAAA';
const films = () => parseFilms(Object.fromEntries(FILMS.map((n, i) => [n, { type: 'video/mp4', data: Buffer.from(`film ${i}`).toString('base64'), first: pic, still: pic, ...(n === 'full' ? {} : { short: [1, 2] }) }])));
async function phones(have = true) {
  const p = await pair();
  if (have) { await saveFilms(p.him, films(), 'partner'); await p.him.sync(); await p.him.sync(); await p.her.sync(); }
  return p;
}
const stage = () => document.querySelector('.film-stage'), frame = () => document.querySelector('.film-frame');
const video = () => document.querySelector('video');
const end = async () => { await act(async () => void fireEvent.ended(video()!)); await waitFor(() => expect(video()).toBeNull()); };
let played: number;

beforeEach(() => {
  g.__MOTION__ = true; played = 0; localStorage.clear(); history.replaceState(null, '', '/?tab=us');
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
  let n = 0; URL.createObjectURL = (() => `blob:x/${++n}`) as never; URL.revokeObjectURL = () => undefined;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) { played++; queueMicrotask(() => fireEvent.playing(this)); return Promise.resolve(); } as never;
  HTMLMediaElement.prototype.pause = () => undefined;
});
afterEach(async () => { cleanup(); await new Promise((r) => setTimeout(r, 300)); g.__MOTION__ = false; vi.useRealTimers(); });

describe('films on the silhouette', () => {
  it('plays the kiss inside the frame, whole once a day and short after that; fast kisses count but don’t queue', async () => {
    const { her } = await phones(); await show(her, 'tracker', <UsScreen />);
    const kiss = screen.getByRole('button', { name: 'Send a kiss' });
    await click(kiss); await waitFor(() => expect(frame()?.querySelector('video')).toBeTruthy());
    for (let i = 0; i < 4; i++) await click(kiss);
    await waitFor(() => expect(meter(her.list('signal').map((x) => x.data), 30).points).toBe(5));
    expect(played).toBe(1); expect(video()!.currentTime).toBe(0); expect(stage()).toBeNull();
    await end(); expect(played).toBe(1);
    await click(kiss); await waitFor(() => expect(video()).toBeTruthy()); expect(video()!.currentTime).toBe(1);
  });

  it('five quick pokes bring him out, one more tap doesn’t send him away, a later one does', async () => {
    const { her } = await phones(); await show(her, 'tracker', <UsScreen />);
    const poke = screen.getByRole('button', { name: 'Poke Ata' });
    for (let i = 0; i < 4; i++) await click(poke);
    expect(screen.getByText('Last warning.')).toBeTruthy(); expect(stage()).toBeNull();
    await click(poke); await waitFor(() => expect(stage()).toBeTruthy());
    await click(stage()!); await new Promise((r) => setTimeout(r, 300)); expect(stage()).toBeTruthy();
    await new Promise((r) => setTimeout(r, 700)); await click(stage()!); await waitFor(() => expect(stage()).toBeNull());
    expect(meter(her.list('signal').map((x) => x.data), 30).points).toBe(0);
  });

  it('writes the reward down before the film about it starts, and it isn’t him in costume', async () => {
    const { her } = await phones(); await her.put('prefs', { ...(await import('@/lib/content')).defaultPrefs(), meterTarget: 2 } as never, { id: await her.idFor('prefs', 'shared') });
    await show(her, 'tracker', <UsScreen />); const kiss = screen.getByRole('button', { name: 'Send a kiss' });
    await click(kiss); await waitFor(() => expect(video()).toBeTruthy()); await end();
    await click(kiss); await waitFor(() => expect(stage()).toBeTruthy());
    expect(her.list('reward')).toHaveLength(1); expect(played).toBe(2);
    await end(); expect(screen.getByText(/Pick what kind of debt/)).toBeTruthy();
  });

  it('without films every screen is as it was', async () => {
    const { her } = await phones(false); await show(her, 'tracker', <UsScreen />);
    expect(screen.queryByRole('button', { name: /Poke/ })).toBeNull();
    await click(screen.getByRole('button', { name: 'Send a kiss' })); await waitFor(() => expect(her.list('signal')).toHaveLength(1));
    expect(video()).toBeNull(); expect(played).toBe(0);
  });

  it('a film that won’t play goes away by itself', async () => {
    HTMLMediaElement.prototype.play = (() => Promise.reject(new Error('no'))) as never;
    const { her } = await phones(); await show(her, 'tracker', <UsScreen />);
    await click(screen.getByRole('button', { name: 'Send a kiss' })); await waitFor(() => expect(her.list('signal')).toHaveLength(1));
    await waitFor(() => expect(frame()).toBeNull());
    await click(screen.getByRole('button', { name: 'Send a kiss' })); await waitFor(() => expect(her.list('signal')).toHaveLength(2));
  });

  it('with less motion there are two pictures and no video', async () => {
    g.__MOTION__ = false; const { her } = await phones(); await show(her, 'tracker', <UsScreen />);
    await click(screen.getByRole('button', { name: 'Send a kiss' })); await waitFor(() => expect(frame()).toBeTruthy());
    expect(video()).toBeNull(); expect(frame()!.querySelectorAll('img')).toHaveLength(2);
    await waitFor(() => expect(frame()).toBeNull(), { timeout: 6000 });
  });
});

describe('the hot button', () => {
  it('her, then her on his phone when he opens it, then him on hers when he answers', async () => {
    const { her, him } = await phones(); await show(her, 'tracker', <HotSheet onClose={() => undefined} />);
    await click(screen.getByRole('button', { name: 'Let Ata know' })); await waitFor(() => expect(stage()).toBeTruthy());
    expect(her.list('signal')).toHaveLength(1); await end(); await her.sync(); cleanup();

    await him.sync(); await show(him, 'partner', <UsScreen />); expect(stage()).toBeNull(); // not before he asks for it
    expect(screen.queryByRole('button', { name: 'On it' })).toBeNull();
    await click(screen.getByRole('button', { name: 'Open' })); await waitFor(() => expect(stage()).toBeTruthy()); await end();
    await click(screen.getByRole('button', { name: 'On it' })); await waitFor(() => expect(him.list('signal')[0].data.seenAt).toBeTruthy());
    await him.sync(); cleanup(); played = 0;

    await her.sync(); history.replaceState(null, '', '/'); // she opens the app on the pill: nothing covers it
    await show(her, 'tracker', <UsScreen />); await new Promise((r) => setTimeout(r, 400)); expect(stage()).toBeNull();
    await act(async () => go('us')); await waitFor(() => expect(stage()).toBeTruthy()); await end(); expect(played).toBe(1);
    await act(async () => go('today')); await act(async () => go('us')); await new Promise((r) => setTimeout(r, 400)); expect(stage()).toBeNull(); // once
  });

  it('waits until she has finished typing', async () => {
    const { her } = await phones(); await show(her, 'tracker', <UsScreen />);
    screen.getByRole('textbox').focus();
    await act(async () => void (await her.put('signal', { code: 'hot', from: 'tracker', at: new Date().toISOString(), seenAt: new Date().toISOString() })));
    await new Promise((r) => setTimeout(r, 400)); expect(stage()).toBeNull();
    (document.activeElement as HTMLElement).blur(); await waitFor(() => expect(stage()).toBeTruthy());
  });
});

describe('the end of a match', () => {
  it('nothing for a match that was over before this phone looked', async () => {
    const { him } = await phones(), today = todayLocal(); await startPair(him, 'partner', today, undefined, 3);
    for (let i = 0; i < 300; i++) { const p = readPair(him)!; if (p.table.over !== undefined) break; await movePair(him, p.table.turn === 0 ? 'tracker' : 'partner', p.moves.length, think(p.table, { care: 0, rand: () => 0.5 }), today); }
    localStorage.setItem('x', '1'); await show(him, 'partner', <CardGame onExit={() => undefined} />);
    await new Promise((r) => setTimeout(r, 300)); expect(stage()).toBeNull();
  });
});

describe('three a week', () => {
  const use = async (v: Vault, n = 3) => { for (let i = 0; i < n; i++) await sawFilm(v, 'her', true); };
  const poke = async () => { for (let i = 0; i < 5; i++) await click(screen.getByRole('button', { name: 'Poke Ata' })); };
  const sheet = () => screen.queryByRole('dialog', { name: 'No film this time' });

  it('counts one she has seen, not the kiss, and keeps both', async () => {
    const { her } = await phones(); await show(her, 'tracker', <UsScreen />);
    await poke(); await waitFor(() => expect(stage()).toBeTruthy()); await end(); await waitFor(() => expect(filmsLeft(her)).toBe(2));
    await click(screen.getByRole('button', { name: 'Send a kiss' })); await waitFor(() => expect(video()).toBeTruthy()); await end();
    await waitFor(() => expect(Object.keys(watched(her).first).sort()).toEqual(['him', 'kiss'])); expect(filmsLeft(her)).toBe(2);
  });

  it('the fourth poke of the week gets an excuse, and the way to the old ones; those don’t count', async () => {
    const { her } = await phones(); await use(her); await show(her, 'tracker', <UsScreen />);
    await poke(); await waitFor(() => expect(sheet()).toBeTruthy()); expect(stage()).toBeNull(); expect(played).toBe(0);
    await waitFor(() => expect(sheet()!.querySelector('.fk-says')!.textContent).toMatch(/Ata can’t work that fast/));
    await click(screen.getByRole('button', { name: 'Watch an old one' }));
    const cans = document.querySelectorAll('.film-can'); expect(cans).toHaveLength(1); expect(screen.getByText('Still hiding somewhere in the app: 3.')).toBeTruthy();
    await click(cans[0]); await waitFor(() => expect(stage()).toBeTruthy()); expect(video()!.currentTime).toBe(0); await end();
    expect(document.querySelectorAll('.film-can')).toHaveLength(1); // back on the shelf
    await click(document.querySelector('.film-can')!); await waitFor(() => expect(video()).toBeTruthy()); expect(video()!.currentTime).toBe(0); await end(); // whole again
    expect(watched(her).n).toBe(3); expect(watched(her).said).toEqual([0]);
    await act(async () => void fireEvent.keyDown(document, { key: 'Escape' })); expect(document.querySelector('.film-shelf')).toBeNull();
  });

  it('a kiss still plays and the dance is never refused', async () => {
    const { her } = await phones(); await use(her); await her.put('prefs', { ...(await import('@/lib/content')).defaultPrefs(), meterTarget: 2 } as never, { id: await her.idFor('prefs', 'shared') });
    await show(her, 'tracker', <UsScreen />); const kiss = screen.getByRole('button', { name: 'Send a kiss' });
    await click(kiss); await waitFor(() => expect(frame()?.querySelector('video')).toBeTruthy()); await end();
    await click(kiss); await waitFor(() => expect(stage()).toBeTruthy()); await end(); expect(sheet()).toBeNull(); expect(screen.getByText(/Pick what kind of debt/)).toBeTruthy();
  });

  it('the hot button still tells him, and his answer still arrives, in words', async () => {
    const { her } = await phones(); await use(her); await show(her, 'tracker', <HotSheet onClose={() => undefined} />);
    await click(screen.getByRole('button', { name: 'Let Ata know' })); await waitFor(() => expect(sheet()).toBeTruthy()); expect(her.list('signal').filter((x) => x.data.code === 'hot')).toHaveLength(1);
    await act(async () => void fireEvent.keyDown(document, { key: 'Escape' })); expect(sheet()).toBeNull(); expect(screen.getByRole('button', { name: 'Let Ata know' })).toBeTruthy();
    cleanup(); await show(her, 'tracker', <UsScreen />); const hot = her.list('signal').find((x) => x.data.code === 'hot')!;
    await act(async () => void (await her.put('signal', { ...hot.data, seenAt: new Date().toISOString() }, { id: hot.id })));
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Ata is on it' })).toBeTruthy()); expect(stage()).toBeNull();
    await click(screen.getByRole('button', { name: 'Fine' })); expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('his phone has no limit, writes nothing down and has them all on the shelf', async () => {
    const { him, her } = await phones(); await use(her); await her.sync(); await him.sync(); const before = watched(him);
    await show(him, 'partner', <FilmsSheet onClose={() => undefined} />); expect(document.querySelectorAll('.film-can')).toHaveLength(4);
    await click(document.querySelector('.film-can')!); await waitFor(() => expect(stage()).toBeTruthy()); await end(); expect(watched(him)).toEqual(before);
  });
});
