import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AppProvider } from '@/components/AppContext';
import { SignInAgain } from '@/components/SignInAgain';
import { en } from '@/i18n/en';
import type { Meta } from '@/lib/session';
import { supabaseRemote } from '@/lib/supabase';
import { pair } from '../fake-server';

// The real session and remote code on a stand-in for the Supabase client.
const S = vi.hoisted(() => ({
  session: null as null | object, authError: null as unknown, user: 'u1', couple: 'c1', status: 200, error: null as null | { message: string },
  row: null as null | { updated_at: string }, sent: [] as object[], out: 0,
}));
vi.mock('@supabase/supabase-js', async (orig) => ({
  ...(await orig<typeof import('@supabase/supabase-js')>()),
  createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: S.session }, error: S.authError }),
      signInWithOtp: async (a: object) => (S.sent.push(a), { error: null }),
      verifyOtp: async ({ token }: { token: string }) => (token === '123456' ? ((S.session = {}), { data: { user: { id: S.user } }, error: null }) : { data: {}, error: { message: 'no' } }),
      signOut: async () => (S.out++, (S.session = null), { error: null }),
    },
    rpc: async () => ({ data: S.couple ? [{ couple_id: S.couple }] : [], error: S.error, status: S.status }),
    from: () => { const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: S.row, error: null }) }; return q; },
  }),
}));
vi.hoisted(() => { process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.example'; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'k'; });

const meta = { v: 1, role: 'tracker', mode: 'cloud', salt: '', check: { iv: '', ct: '' }, coupleId: 'c1', userId: 'u1', email: 'her@example.com' } as Meta;
beforeEach(() => Object.assign(S, { session: null, authError: null, user: 'u1', couple: 'c1', status: 200, error: null, row: null, sent: [], out: 0 }));
afterEach(() => cleanup());

async function shown() {
  const { server, her } = await pair('all');
  server.forgot = true;
  await her.welcomeBack();
  await her.put('note', { text: 'kept', when: 'any' });
  await her.sync();
  render(<AppProvider vault={her} meta={meta} prefsId={await her.idFor('prefs', 'shared')}><SignInAgain /></AppProvider>);
  return { server, her };
}
const press = (name: string) => act(async () => void fireEvent.submit(screen.getByRole('button', { name }).closest('form')!));

it('signs in again with a code, keeps everything and catches up', async () => {
  const { server, her } = await shown();
  await press(en.again.send);
  expect(S.sent).toEqual([{ email: 'her@example.com', options: { shouldCreateUser: false } }]);
  fireEvent.change(screen.getByLabelText(en.onboarding.code), { target: { value: '000000' } });
  await press(en.onboarding.verify);
  expect(screen.getByRole('alert').textContent).toBe(en.errors['err.code']);
  expect(await her.pending()).toBe(1);
  server.forgot = false;
  fireEvent.change(screen.getByLabelText(en.onboarding.code), { target: { value: '123456' } });
  await press(en.onboarding.verify);
  await act(async () => void (await her.sync()));
  expect(screen.queryByText(en.again.title)).toBeNull();
  expect(await her.pending()).toBe(0);
  expect(her.list('note')).toHaveLength(1);
});

it('a server without this space lets nobody in, and nothing on the phone changes', async () => {
  const { her } = await shown();
  S.user = 'somebody else';
  await press(en.again.send);
  fireEvent.change(screen.getByLabelText(en.onboarding.code), { target: { value: '123456' } });
  await press(en.onboarding.verify);
  expect(screen.getByRole('alert').textContent).toBe(en.errors['err.noCouple']);
  expect(S.out).toBe(1);
  expect(her.signedOut).toBe(true);
  expect(await her.pending()).toBe(1);
});

it('tells a lost sign-in from a lost connection, and an old server from the right one', async () => {
  const { AuthRetryableFetchError } = await import('@supabase/supabase-js');
  const r = supabaseRemote('c1', 'u1');
  const last = { id: 'a', at: '2026-12-25T10:00:00+00:00' };
  expect(await r.check!(last)).toBe('out');
  S.authError = new AuthRetryableFetchError('offline', 0);
  await expect(r.check!(last)).rejects.toThrow('offline');
  Object.assign(S, { session: {}, authError: null, error: { message: 'JWT expired' }, status: 401 });
  expect(await r.check!(last)).toBe('out');
  S.status = 0;
  await expect(r.check!(last)).rejects.toThrow();
  Object.assign(S, { error: null, status: 200, couple: '' });
  expect(await r.check!(last)).toBe('out');
  S.couple = 'c1';
  expect(await r.check!(null)).toBe('ok');
  expect(await r.check!(last)).toBe('back');
  S.row = { updated_at: '2026-12-24T10:00:00+00:00' };
  expect(await r.check!(last)).toBe('back');
  S.row = { updated_at: last.at };
  expect(await r.check!(last)).toBe('ok');
});
