import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/manifest.webmanifest/route';
import { doing, staysUp, STAYS_UP } from '@/fokus/life';
import { introFor, turnOf, TURN_KEYS } from '@/fokus/week';
import { en, errorText } from '@/i18n';
import { canInstall, install, invited, wantsHome } from '@/lib/home';
import { homeBootScript } from '@/lib/homeBoot';
import lines from '@/fokus/data/lines.json';

const jar: Record<string, string> = {};
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (k: string) => (jar[k] ? { value: jar[k] } : undefined) }) }));
const ua = (x: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(x);
let standalone = false;
beforeEach(() => { standalone = false; window.matchMedia = ((q: string) => ({ matches: q.includes('standalone') && standalone })) as never; });
afterEach(() => { vi.restoreAllMocks(); history.replaceState(null, '', '/'); document.cookie = 'join=; path=/; max-age=0'; });

describe('the code on the card', () => {
  it('says whose phone it is, also inside the app that comes out of it', async () => {
    expect(invited()).toBe(false);
    history.replaceState(null, '', '/?join');
    expect(invited()).toBe(true);
    history.replaceState(null, '', '/');
    document.cookie = 'join=1; path=/';
    expect(invited()).toBe(true);
    const start = async () => ((await (await GET()).json()) as { start_url: string; id: string });
    expect(await start()).toMatchObject({ start_url: '/', id: '/' });
    jar.join = '1';
    expect(await start()).toMatchObject({ start_url: '/?join', id: '/' });
    delete jar.join;
  });
  it('isn’t mistaken for something else in the address', () => {
    history.replaceState(null, '', '/?tab=fokus&joiner=1');
    expect(invited()).toBe(false);
  });
});

describe('onto the home screen', () => {
  it('asks phones that are still in the browser, and nobody else', () => {
    ua('Mozilla/5.0 (Windows NT 10.0)'); expect(wantsHome()).toBe(false);
    ua('Mozilla/5.0 (Linux; Android 15; Pixel 9)'); expect(wantsHome()).toBe(true);
    ua('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)'); expect(wantsHome()).toBe(true);
    standalone = true; expect(wantsHome()).toBe(false);
  });
  it('keeps the browser’s offer until she taps, and uses it once', async () => {
    new Function(homeBootScript())();
    expect(canInstall()).toBe(false);
    const ready = vi.fn(); window.addEventListener('install-ready', ready);
    const prompt = vi.fn(async () => undefined);
    const e = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    window.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true); expect(ready).toHaveBeenCalledOnce(); expect(canInstall()).toBe(true);
    expect(await install()).toBe(true); expect(prompt).toHaveBeenCalledOnce();
    expect(await install()).toBe(false);
  });
});

it('puts what the server says into her language', () => {
  const say = (m: string) => errorText(en, new Error(m));
  expect(say('Davet kodu geçersiz ya da süresi dolmuş')).toBe(en.errors['err.invite']);
  expect(say('Bu hesap zaten bir çifte bağlı')).toBe(en.errors['err.member']);
  expect(say('Bu çift zaten iki kişi')).toBe(en.errors['err.full']);
  expect(say('For security purposes, you can only request this after 42 seconds.')).toContain('42 seconds');
  expect(say('Failed to fetch')).toBe(en.errors['err.offline']);
});

describe('his first evening', () => {
  it('neither goes out nor to bed for six hours, and then has a life again', () => {
    const night = new Date(2030, 0, 14, 23, 58), d = doing('2030-01-14', 23 * 60 + 58);
    expect(d.asleep).toBe(true);
    const ago = (ms: number) => new Date(night.getTime() - ms).toISOString();
    expect(staysUp(d, night, ago(3600e3)).asleep).toBeUndefined();
    expect(staysUp(d, night, ago(STAYS_UP + 1))).toBe(d);
    expect(staysUp(d, night)).toBe(d);
  });
  it('asks about the phone before the house, and has words for all of it', () => {
    for (const k of TURN_KEYS) expect((lines as unknown as Record<string, string[]>)[k]?.length ?? (lines as unknown as { lines: Record<string, string[]> }).lines[k].length).toBe(1);
    expect(turnOf('home.ring')!.chips.map((c) => c.ring)).toEqual(['yes', 'no']);
    for (const id of ['home.rang', 'home.unrung']) expect(turnOf(id)!.chips[0].to).toBe('home.house');
    expect(introFor({ told: {}, after: [], arrived: '2030-01-14T18:00:00' } as never, '2030-01-14')).toBe('home');
  });
});
