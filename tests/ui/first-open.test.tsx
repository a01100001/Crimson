// The second phone, from the card in the envelope to the first evening.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const S = vi.hoisted(() => ({ salt: '', check: { iv: '', ct: '' }, member: false, spent: 0, sent: [] as string[], push: 'off', enabled: 0 }));
vi.mock('@/lib/supabase', async (orig) => {
  const row = () => ({ couple_id: 'c', salt: S.salt, check_iv: S.check.iv, check_ct: S.check.ct, my_role: 'tracker', members: 2 });
  return {
    ...(await orig<typeof import('@/lib/supabase')>()),
    cloudConfigured: true,
    coupleInfo: async () => (S.member ? row() : null),
    sb: () => ({
      auth: {
        signInWithOtp: async ({ email }: { email: string }) => { S.sent.push(email); return { error: null }; },
        verifyOtp: async () => ({ data: { user: { id: 'u' } }, error: null }),
        getUser: async () => ({ data: { user: { id: 'u' } } }),
      },
      rpc: async (name: string, a: { p_code: string }) => {
        if (name !== 'join_couple') return { data: null, error: null };
        if (a.p_code !== 'ABCDEF' || S.member) return { data: null, error: { message: S.member ? 'Bu hesap zaten bir çifte bağlı' : 'Davet kodu geçersiz ya da süresi dolmuş' } };
        S.member = true; S.spent++;
        return { data: [row()], error: null };
      },
      from: () => ({ select: async () => ({ data: [] }) }),
    }),
  };
});
vi.mock('@/lib/push', async (orig) => ({ ...(await orig<typeof import('@/lib/push')>()), pushReady: () => true, currentPushState: async () => S.push, enablePush: async () => void (S.enabled++, (S.push = 'on')) }));
vi.mock('@/fokus/life', async (real) => ({ ...(await real<object>()), doing: () => ({ spot: 'rug', clip: 'sit', key: 'life.idle' }) }));

import { AppProvider } from '@/components/AppContext';
import { Nav } from '@/components/Chrome';
import { Knock } from '@/components/fokus/Arrival';
import { FokusScreen } from '@/components/fokus/FokusScreen';
import { RingAsk } from '@/components/fokus/Ring';
import { Onboarding, type Initial } from '@/components/Onboarding';
import { SettingsScreen } from '@/components/screens/SettingsScreen';
import { freshFokus, type FokusState } from '@/fokus/brain';
import { en } from '@/i18n';
import { defaultPrefs } from '@/lib/content';
import { deriveKeys, makeCheck, newSalt } from '@/lib/crypto';
import { todayLocal } from '@/lib/dates';
import type { Meta } from '@/lib/session';
import { pair } from '../fake-server';

const click = (name: string | RegExp) => act(async () => void fireEvent.click(screen.getByRole('button', { name })));
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const T = { timeout: 9000 };
beforeEach(async () => {
  Object.assign(S, { member: false, spent: 0, sent: [], push: 'off', enabled: 0, salt: newSalt() });
  S.check = await makeCheck(await deriveKeys('our shared words', S.salt));
  localStorage.clear();
});
afterEach(() => { cleanup(); history.replaceState(null, '', '/'); });

describe('from the card', () => {
  const start = () => {
    const done = vi.fn<(m: Meta, i?: Initial) => void>();
    render(<Onboarding s={en} lang="en" setLang={() => undefined} theme="ay" setTheme={() => undefined} onDone={done} />);
    return done;
  };
  async function toCode() {
    type('Email', 'a@example.com');
    await click('Send me a code');
    fireEvent.change(await screen.findByLabelText('Code'), { target: { value: '123456' } });
    await click('Verify');
  }

  it('asks nothing the card already knows, and forgives a wrong passphrase after the code is spent', async () => {
    history.replaceState(null, '', '/?join');
    const done = start();
    await click('Let’s go');
    await toCode();
    await screen.findByRole('heading', { name: en.onboarding.passJoinTitle });
    type('Invite code', 'abcdex'); type(/^Passphrase/, 'our shared wrods');
    await click('Verify');
    expect(await screen.findByText(en.errors['err.invite'])).toBeTruthy();
    type('Invite code', 'abcdef');
    await click('Verify');
    expect(await screen.findByText(en.errors['err.passWrong'], {}, T)).toBeTruthy();
    expect(screen.queryByLabelText('Invite code')).toBeNull();
    expect(screen.getByText(en.onboarding.joinedSub)).toBeTruthy();
    await click(en.onboarding.show);
    expect((screen.getByLabelText(/^Passphrase/) as HTMLInputElement).type).toBe('text');
    type(/^Passphrase/, 'our shared words');
    await click('Verify');
    // and no invented period
    expect(((await screen.findByLabelText('First day of last period', {}, T)) as HTMLInputElement).value).toBe('');
    await click('Finish');
    await click(new RegExp(en.sees.colours));
    expect(S.spent).toBe(1);
    expect(done.mock.calls[0][0]).toMatchObject({ role: 'tracker', coupleId: 'c' });
    expect(done.mock.calls[0][1]!.lastStart).toBeUndefined();
  }, 40000);

  it('goes back one step, and doesn’t send a second code for nothing', async () => {
    history.replaceState(null, '', '/?join');
    start();
    await click('Let’s go');
    type('Email', 'a@example.com');
    await click('Send me a code');
    await screen.findByLabelText('Code');
    await click('Back');
    expect((screen.getByLabelText('Email') as HTMLInputElement).value).toBe('a@example.com');
    await click('Send me a code');
    await screen.findByLabelText('Code');
    expect(S.sent).toEqual(['a@example.com']);
    await click(en.onboarding.sendAgain);
    await waitFor(() => expect(S.sent).toHaveLength(2));
  });

  it('without the card, joining comes first and an empty space is asked about twice', async () => {
    start();
    for (const n of ['Let’s go', 'I’m tracking my cycle', 'Sync between our two phones']) await click(n);
    await toCode();
    await screen.findByRole('heading', { name: 'Start or join?' });
    const names = screen.getAllByRole('button').map((b) => b.textContent);
    expect(names.indexOf(en.onboarding.joinCouple)).toBeLessThan(names.indexOf(en.onboarding.createCouple));
    await click(en.onboarding.createCouple);
    expect(screen.getByRole('heading', { name: en.onboarding.aloneTitle })).toBeTruthy();
    expect(screen.queryByLabelText(/^Passphrase/)).toBeNull();
    await click(en.onboarding.joinCouple);
    expect(screen.getByLabelText('Invite code')).toBeTruthy();
  });

  it('starts on the home screen step when a phone is still in its browser', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    start();
    expect(screen.getByRole('heading', { name: en.home.title })).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((x) => x.textContent)).toEqual(en.home.ios);
    await click(en.home.here);
    expect(screen.getByRole('button', { name: 'Let’s go' })).toBeTruthy();
    vi.restoreAllMocks();
  });
});

async function show(what: React.ReactNode, st?: Partial<FokusState>, pill = false) {
  const { her } = await pair(), id = await her.idFor('prefs', 'shared');
  if (st) await her.put('fokusState', { ...freshFokus(), ...st }, { naturalKey: 'state' });
  if (pill) await her.put('prefs', { ...defaultPrefs(), pill: { enabled: true, type: '21-7', packStart: todayLocal(), time: '09:00', remind: true, nudgeAfter: 60, partnerAlert: false, partnerAfter: 180 } } as never, { id });
  render(<AppProvider vault={her} prefsId={id} meta={{ v: 1, role: 'tracker', mode: 'cloud', salt: '', check: { iv: '', ct: '' } } as never}>{what}</AppProvider>);
}

describe('whoever is at the door', () => {
  it('has no name yet, and knocks though she takes no pill', async () => {
    await show(<><SettingsScreen /><Nav /></>);
    const nav = within(screen.getByRole('navigation'));
    expect(nav.getByRole('button', { name: 'The door' })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Foküs/);
    cleanup();
    await show(<><Knock /><Nav /></>);
    expect((await screen.findAllByRole('button', { name: 'Open the door' }, T)).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/Foküs/);
    cleanup();
    await show(<Nav />, { arrived: '2030-01-01T10:00:00Z' });
    expect(screen.getByRole('button', { name: 'Foküs' })).toBeTruthy();
  }, 20000);
});

describe('may this phone make a sound', () => {
  const now = () => new Date().toISOString();
  it('he asks once, on the first evening, and says nothing about a pill she doesn’t take', async () => {
    HTMLCanvasElement.prototype.getContext = (() => null) as never;
    await show(<FokusScreen />, { arrived: now(), met: now(), visit: todayLocal() });
    fireEvent.click(await screen.findByText('Looking for you.', {}, T));
    await screen.findByText(/This arm leaks/);
    await click('Don’t get used to it.');
    expect(screen.getByText(/May I knock on your phone/)).toBeTruthy();
    await click('Go on, then.');
    await waitFor(() => expect(S.enabled).toBe(1));
    await act(async () => void fireEvent.click(await screen.findByRole('button', { name: 'Anything else?' })));
    expect(screen.getByText(/One thing matters in this house/)).toBeTruthy();
    expect(localStorage.getItem('dongu.ring')).toBe('yes');
  }, 20000);

  it('the card on Today waits until he has had his chance, and takes no for an answer', async () => {
    await show(<RingAsk />, { arrived: now() });
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
    expect(screen.queryByText(en.fokus.ringTitle)).toBeNull();
    cleanup();
    await show(<RingAsk />, { arrived: now(), week: { home: todayLocal() } });
    expect(await screen.findByText(en.fokus.ringTitle)).toBeTruthy();
    await click(en.fokus.ringNo);
    expect(screen.queryByText(en.fokus.ringTitle)).toBeNull();
    cleanup();
    await show(<RingAsk />, { arrived: now(), week: { home: todayLocal() } });
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
    expect(screen.queryByText(en.fokus.ringTitle)).toBeNull();
    expect(S.enabled).toBe(0);
  });
});
