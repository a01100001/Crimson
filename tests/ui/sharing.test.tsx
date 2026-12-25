import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/components/AppContext';
import { Nav } from '@/components/Chrome';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { Onboarding, type Initial } from '@/components/Onboarding';
import { SeesAsk } from '@/components/SeesPicker';
import { PlainDay } from '@/components/screens/PlainDay';
import { SettingsScreen } from '@/components/screens/SettingsScreen';
import { Today } from '@/components/screens/Today';
import { freshFokus } from '@/fokus/brain';
import { answerHim } from '@/fokus/chat';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';
import { b64 } from '@/lib/crypto';
import { addDays, todayLocal } from '@/lib/dates';
import { savePictures } from '@/lib/stitch';
import type { Meta } from '@/lib/session';
import { choiceOf, ownOf, writeColours, writeOwn, type Sees } from '@/lib/sharing';
import { settleSees } from '@/lib/sharingSync';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { setCity, type Weather } from '@/lib/weather';
import { pair } from '../fake-server';

const S = vi.hoisted(() => ({ calls: [] as boolean[], error: null as null | { code?: string; message: string } }));
vi.mock('@/lib/supabase', async (orig) => ({
  ...(await orig<typeof import('@/lib/supabase')>()),
  cloudConfigured: true,
  coupleInfo: async () => null,
  sb: () => ({
    rpc: async (name: string, a: { p_on: boolean }) => { if (name === 'share_cycle' && !S.error) S.calls.push(a.p_on); return { data: null, error: S.error }; },
    from: () => ({ select: async () => ({ data: [] }) }),
  }),
}));
vi.mock('@/lib/session', async (orig) => ({
  ...(await orig<typeof import('@/lib/session')>()),
  sendLoginCode: async () => undefined,
  verifyLoginCode: async () => 'u',
  joinCouple: async () => ({ role: 'tracker', mode: 'cloud' }),
}));
vi.mock('@/lib/weather', async (orig) => ({ ...(await orig<typeof import('@/lib/weather')>()), getWeather: async () => ({ temp: 12, min: 9, max: 14, rain: 80, wind: 10, uv: 1, code: 61 }) as Weather }));

const click = (el: Element) => act(async () => void fireEvent.click(el));
const meta = (role: Role, mode: Meta['mode'] = 'cloud') => ({ v: 1, role, mode, salt: '', check: { iv: '', ct: '' } }) as Meta;
const today = todayLocal();
/** The words that would tell him. */
const HERS = /period|cycle|ovulat|fertile|\bPMS\b|hormone|calendar|\bpill\b|pack\b|moods?\b/i;

function Page() {
  const { tab, sees } = useApp();
  return tab === 'settings' ? <SettingsScreen /> : tab === 'fokus' ? <FokusScreen /> : sees === 'all' ? <Today /> : <PlainDay />;
}
async function show(vault: Vault, role: Role, what: React.ReactNode = <><Page /><Nav /></>, mode?: Meta['mode']) {
  return render(<AppProvider vault={vault} meta={meta(role, mode)} prefsId={await vault.idFor('prefs', 'shared')}>{what}</AppProvider>);
}
async function fill(her: Vault, him: Vault) {
  for (const n of [5, 33, 61]) await her.put('period', { start: addDays(today, -n), end: addDays(today, -n + 4) }, { naturalKey: addDays(today, -n) });
  await her.put('log', { date: today, moods: ['lonely'] }, { naturalKey: today });
  await act(async () => { await her.sync(); await him.sync(); });
}

beforeEach(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
  localStorage.clear();
  setCity({ name: 'Here', lat: 1, lon: 1 });
  S.calls = [];
  S.error = null;
});
afterEach(() => cleanup());

describe('his app, by her answer', () => {
  for (const sees of [undefined, 'none', 'colours'] as (Sees | undefined)[])
    it(`"${sees ?? 'not asked yet'}": no calendar, no ring, and not a word about it`, async () => {
      const { her, him } = await pair(sees);
      await fill(her, him);
      const { container } = await show(him, 'partner');
      await screen.findByText(/Rain 80% likely/);
      expect(container.textContent).not.toMatch(HERS);
      expect(within(screen.getByRole('navigation')).getAllByRole('button').map((b) => b.textContent)).toEqual(['Today', 'Foküs', 'Games', 'Us']);
      await click(screen.getByRole('button', { name: 'Settings' }));
      expect(screen.queryByText(en.settings.remindersTitle)).toBeNull();
      expect(screen.queryByText(en.sees.none)).toBeNull(); // nor what she answered
      expect(screen.queryByText(/What .* sees/)).toBeNull();
    });

  it('"everything" looks the way it did', async () => {
    const { her, him } = await pair('all');
    await fill(her, him);
    const { container } = await show(him, 'partner');
    await screen.findByText(/Rain 80% likely/);
    expect(container.textContent).toMatch(/Hormone forecast/);
    expect(screen.getByRole('button', { name: 'Calendar' })).toBeTruthy();
  });

  it('a no while he is looking takes him to a plain day, without a word', async () => {
    const { her, him } = await pair('all');
    await fill(her, him);
    let go!: (t: 'calendar') => void;
    const Grab = () => { const a = useApp(); go = a.go; return <output data-testid="tab">{a.tab}</output>; };
    await show(him, 'partner', <><Page /><Nav /><Grab /></>);
    await act(async () => go('calendar'));
    expect(screen.getByTestId('tab').textContent).toBe('calendar');
    await act(async () => { const { writeChoice } = await import('@/lib/sharing'); await writeChoice(her, 'none'); await her.sync(); await him.sync(); });
    expect(screen.getByTestId('tab').textContent).toBe('today');
    expect(screen.queryByRole('button', { name: 'Calendar' })).toBeNull();
    expect(document.querySelector('.toast')).toBeNull();
    await act(async () => go('calendar'));
    expect(screen.getByTestId('tab').textContent).toBe('today');
  });

  it('the blanket is there with its colours, or not at all', async () => {
    const a = await pair('none');
    await show(a.him, 'partner', <FokusScreen />);
    expect(screen.queryByRole('button', { name: /^The blanket/ })).toBeNull();
    cleanup();
    const { her, him } = await pair('colours');
    await writeColours(her, { start: addDays(today, -2), days: { [addDays(today, -1)]: 'sea' } });
    await her.sync(); await him.sync();
    await show(him, 'partner', <FokusScreen />);
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    const box = await screen.findByRole('dialog', { name: 'The blanket' });
    expect(within(box).getByText(/The colour is all you get/)).toBeTruthy();
    await click(within(box).getByRole('button', { name: 'The day before' }));
    expect(within(box).getByText('Sea')).toBeTruthy();
    expect(box.textContent).not.toMatch(/mood|Lonely/i);
  });

  it('if she keeps it to herself he has the picture on the back, in cream, and not a word about her', async () => {
    const { her, him } = await pair('none');
    await her.put('fokusState', { ...freshFokus(), arrived: `${addDays(today, -4)}T12:00:00`, met: `${addDays(today, -4)}T12:00:00` }, { id: await her.idFor('fokusState', 'state') });
    await her.put('log', { date: addDays(today, -1), moods: ['lonely'] }, { naturalKey: addDays(today, -1) });
    await savePictures(him, [{ w: 40, h: 40, dots: b64(new Uint8Array(800).fill(0x7a)) }], 'partner');
    await her.sync(); await him.sync();
    expect(him.list('log')).toHaveLength(0);
    await show(him, 'partner', <FokusScreen />);
    await click(await screen.findByRole('button', { name: /^The blanket/ }));
    const box = await screen.findByRole('dialog', { name: 'The blanket' });
    expect(within(box).getByRole('img', { name: /^The back of the blanket\. 17 stitches out of 1,600/ })).toBeTruthy();
    for (const name of ['Close up', 'All of it', 'The pattern']) expect(within(box).queryByRole('button', { name })).toBeNull();
    await click(within(box).getByRole('button', { name: 'The day before' }));
    expect(box.textContent).not.toMatch(/mood|colour|cream|sea|lonely/i);
  });

  it('Foküs doesn’t send him to a page he hasn’t got', () => {
    for (const t of ['where is my pill', 'show me the calendar', 'how do I log a mood', 'how do I start my period', 'open the calendar']) {
      const r = answerHim(t, 'A', 'R', false);
      expect(r.acts?.some((x) => ['calendar', 'log', 'pill', 'report'].includes(x.act.go ?? '')) ?? false, t).toBe(false);
      expect(r.text ?? '', t).not.toMatch(/in Calendar|on Today/);
    }
  });

  it('saving a name on his phone neither carries nor overwrites her settings', async () => {
    const { her, him } = await pair('all');
    await writeOwn(her, { defaultCycle: 33 }); await her.sync(); await him.sync();
    let save!: ReturnType<typeof useApp>['savePrefs'];
    const Grab = () => { const a = useApp(); save = a.savePrefs; return <i>{a.prefs.defaultCycle}</i>; };
    await show(him, 'partner', <Grab />);
    expect(screen.getByText('33')).toBeTruthy();
    await act(async () => { await save({ hisName: 'B', defaultCycle: 20 }); await him.sync(); await her.sync(); });
    expect(ownOf(her).defaultCycle).toBe(33);
    expect(JSON.stringify(him.list('prefs').map((x) => x.data))).not.toContain('defaultCycle');
  });
});

describe('her side of it', () => {
  it('is asked on the way in, once she has set up her cycle, with nothing picked for her', async () => {
    const done = vi.fn<(m: Meta, i?: Initial) => void>();
    render(<Onboarding s={en} lang="en" setLang={() => undefined} theme="ay" setTheme={() => undefined} onDone={done} />);
    for (const name of ['Let’s go', 'I’m tracking my cycle', 'Sync between our two phones']) await click(screen.getByRole('button', { name }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@example.com' } });
    await click(screen.getByRole('button', { name: 'Send me a code' }));
    fireEvent.change(await screen.findByLabelText('Code'), { target: { value: '123456' } });
    await click(screen.getByRole('button', { name: 'Verify' }));
    await click(await screen.findByRole('button', { name: 'Join with an invite code' }));
    fireEvent.change(screen.getByLabelText('Invite code'), { target: { value: 'ABCDEF' } });
    fireEvent.change(screen.getByLabelText(/^Passphrase/), { target: { value: 'our shared words' } });
    await click(screen.getByRole('button', { name: 'Verify' }));
    await click(await screen.findByRole('button', { name: 'Finish' }));
    expect(screen.getByRole('heading', { name: en.sees.title })).toBeTruthy();
    expect(done).not.toHaveBeenCalled();
    expect(document.querySelectorAll('.sees')).toHaveLength(3);
    expect(document.querySelector('.sees[aria-pressed="true"]')).toBeNull();
    await click(screen.getByRole('button', { name: new RegExp(en.sees.colours) }));
    expect(done.mock.calls[0][1]).toMatchObject({ cycle: 28, sees: 'colours' });
  });

  it('comes back on Today if it got lost, and goes once she has answered', async () => {
    const { her } = await pair();
    await show(her, 'tracker', <SeesAsk />);
    await click(screen.getByRole('button', { name: new RegExp(en.sees.none) }));
    await waitFor(() => expect(choiceOf(her)?.sees).toBe('none'));
    expect(screen.queryByRole('heading', { name: en.sees.title })).toBeNull();
    expect(S.calls).toEqual([false]);
    cleanup();
    const alone = await pair();
    await show(alone.her, 'tracker', <SeesAsk />, 'local');
    expect(screen.queryByRole('heading')).toBeNull(); // one phone: nobody to show it to
  });

  it('changes in Settings; a yes needs the internet, a no never does', async () => {
    const { her } = await pair('none');
    await show(her, 'tracker', <SettingsScreen />);
    const box = screen.getByRole('group', { name: en.sees.title });
    const button = (k: Sees) => within(box).getByRole('button', { name: new RegExp(en.sees[k]) });
    expect(button('none').getAttribute('aria-pressed')).toBe('true');
    S.error = { message: 'fetch failed' };
    await click(button('all'));
    expect(choiceOf(her)?.sees).toBe('none');
    expect(await screen.findByText(en.errors['err.offline'])).toBeTruthy();
    S.error = null;
    await click(button('all'));
    await waitFor(() => expect(choiceOf(her)?.sees).toBe('all'));
    expect(S.calls).toEqual([true]);
    S.error = { message: 'fetch failed' };
    await click(button('none'));
    await waitFor(() => expect(choiceOf(her)?.sees).toBe('none'));
    S.error = null;
    await settleSees(her); // the next start
    expect(S.calls).toEqual([true, false]);
    await settleSees(her);
    expect(S.calls).toEqual([true, false]);
  });

  it('works before the database has its update', async () => {
    S.error = { code: 'PGRST202', message: 'no such function' };
    const { her } = await pair('none');
    await show(her, 'tracker', <SettingsScreen />);
    await click(within(screen.getByRole('group', { name: en.sees.title })).getByRole('button', { name: new RegExp(en.sees.all) }));
    await waitFor(() => expect(choiceOf(her)?.sees).toBe('all'));
  });

  it('both languages say all of it', () => {
    expect(Object.keys(ar.sees)).toEqual(Object.keys(en.sees));
    for (const [k, v] of Object.entries(en.sees)) expect((ar.sees as Record<string, string>)[k].includes('{him}'), k).toBe(v.includes('{him}'));
  });
});
