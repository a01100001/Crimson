import { describe, expect, it } from 'vitest';
import { todayLocal } from '@/lib/dates';
import { added, answer, toAsk, waitingTrip } from '@/lib/trips';
import type { Vault } from '@/lib/vault';
import { pair } from './fake-server';

const swap = async (...v: Vault[]) => { for (const x of [...v, ...v]) await x.sync(); };
const today = todayLocal(new Date());

describe('trips that something set off', () => {
  it('asks him about a card match she won, once, and she finds it after his yes', async () => {
    const { her, him } = await pair();
    expect(toAsk(him, today)).toBeNull();
    await her.put('fokusGift', { text: '', at: new Date().toISOString(), cards: { k: 'result', no: 3, won: 'tracker', day: today } });
    await swap(her, him);
    const ask = toAsk(him, today)!;
    expect(ask).toEqual({ id: 'cards-3', kind: 'cards' });
    await answer(him, ask.id, ask.kind, true);
    expect(toAsk(him, today)).toBeNull(); // asked once, and not again this week
    await swap(him, her);
    expect(waitingTrip(her)?.kind).toBe('cards');
    expect(waitingTrip(her, { 'cards-3': today })).toBeUndefined();
  });

  it('never asks about a match he won, and his no is kept', async () => {
    const { her, him } = await pair();
    await her.put('fokusGift', { text: '', at: new Date().toISOString(), cards: { k: 'result', no: 1, won: 'partner', day: today } });
    await her.put('signal', { code: 'note', text: 'hi', at: new Date().toISOString(), from: 'tracker' });
    await swap(her, him);
    const ask = toAsk(him, today)!;
    expect(ask.kind).toBe('note');
    await answer(him, ask.id, ask.kind, false);
    await swap(him, her);
    expect(waitingTrip(her)).toBeUndefined();
  });

  it('keeps his news short, and gives it to her', async () => {
    const { her, him } = await pair();
    await answer(him, 'news-1', 'news', true, 'x'.repeat(200));
    await swap(him, her);
    expect(added(her)[0].what).toHaveLength(60);
  });
});
