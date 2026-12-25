import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '@/components/AppContext';
import { Today } from '@/components/screens/Today';
import { answer, answerHim } from '@/fokus/chat';
import { ar } from '@/i18n/ar';
import { en } from '@/i18n/en';
import { addDays, todayLocal } from '@/lib/dates';
import type { Meta } from '@/lib/session';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { setCity, type Weather } from '@/lib/weather';
import { pair } from '../fake-server';

const W = vi.hoisted(() => ({ now: {} as Weather }));
vi.mock('@/lib/weather', async (orig) => ({ ...(await orig<typeof import('@/lib/weather')>()), getWeather: async () => W.now }));

// Anything that tells the reader the cycle, the body or the wardrobe is theirs.
const TO_HER = /your (last |own )?(period|cycles?|pill|pack|logs|husband)|tell me when|you’re already bleeding|\bskirt|log a cycle/i;

beforeEach(() => {
  localStorage.clear();
  setCity({ name: 'Here', lat: 1, lon: 1 });
  W.now = { temp: 12, min: 9, max: 14, rain: 80, wind: 40, uv: 1, code: 61 } as Weather;
});
afterEach(() => cleanup());

async function today(vault: Vault, role: Role) {
  const { container } = render(<AppProvider vault={vault} meta={{ role } as Meta} prefsId="p"><Today /></AppProvider>);
  await screen.findByText(/Rain 80% likely/);
  return container.textContent ?? '';
}
async function log(her: Vault, him: Vault, starts: number[]) {
  for (const n of starts) {
    const start = addDays(todayLocal(), -n);
    await her.put('period', { start, end: addDays(start, 4) }, { naturalKey: start });
  }
  await act(async () => { await her.sync(); await him.sync(); });
}

describe('his phone never talks to him about "your period"', () => {
  it('with nothing logged, the ring and the card under it say two different things', async () => {
    const { her, him } = await pair('all');
    const text = await today(him, 'partner');
    expect(text).toContain(en.partnerWords.ringNone);
    expect(text).toContain(en.today.partnerNoData);
    expect(text).toContain(en.partnerWords.bulletin.unknown);
    expect(text).not.toMatch(TO_HER);
    expect(text).not.toContain(en.partnerWords.tipsTitle);
    cleanup();
    const hers = await today(her, 'tracker');
    expect(hers).toContain(en.ring.subNone);
    expect(hers).not.toContain(en.partnerWords.ringNone);
  });

  it('with irregular cycles, every phase he can land on is worded for him', async () => {
    for (const day of [2, 9, 14, 24, 50]) {
      const { her, him } = await pair('all');
      await log(her, him, [day, day + 24, day + 60, day + 85, day + 122]);
      const text = await today(him, 'partner');
      expect(text, `day ${day}`).not.toMatch(TO_HER);
      expect(text).toContain(en.partnerWords.tipsTitle);
      expect(text).toContain(en.partnerWords.irregular);
      cleanup();
      expect(await today(her, 'tracker')).toContain(en.today.irregular);
      cleanup();
    }
  }, 60000);

  it('Foküs does not send him to his own pill pack, a page he has not got, or himself', () => {
    const say = (t: string) => answerHim(t, 'Ata', 'Rima');
    for (const t of ['where is my pill', 'show me the pill history', 'she forgot her pill', 'how do I log a mood', 'I have a fever', 'how do I start my period', 'where are the kisses']) {
      const r = say(t);
      expect(r.text, t).not.toMatch(TO_HER);
      expect(r.acts?.some((a) => ['log', 'pill', 'report'].includes(a.act.go ?? '')) ?? false, t).toBe(false);
      expect(!!r.serious, t).toBe(!!answer(t, 'Ata').serious);
    }
    const bad = say('I want to die');
    expect(bad.serious).toBe(true);
    expect(bad.text).toMatch(/112/);
    expect(bad.text).toContain('Rima');
    expect(bad.text).not.toContain('Ata');
    expect(say('I had an awful day').key).toBe('chat.sad');
    expect(say('he hits me').text).toMatch(/112/);
  });

  it('both languages have the whole set, with the same blanks to fill in', () => {
    const flat = (o: object): [string, string][] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v] as [string, string]] : flat(v)));
    const blanks = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join();
    const a = flat(ar.partnerWords);
    flat(en.partnerWords).forEach(([k, v], i) => {
      expect(a[i][0]).toBe(k);
      expect(blanks(a[i][1]), k).toBe(blanks(v));
      expect(v).not.toMatch(TO_HER);
    });
    expect(Object.keys(en.partnerWords.advice).sort()).toEqual(Object.keys(en.weather.advice).sort());
    expect(Object.keys(en.partnerWords.bulletin).sort()).toEqual(Object.keys(en.bulletin.phase).sort());
  });
});
