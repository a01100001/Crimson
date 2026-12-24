import { describe, expect, it } from 'vitest';
import { CARD, dealtIn } from '@/games/cards/cards';
import { apply, deal, replay, type Table, type Unit } from '@/games/cards/engine';
import { en } from '@/i18n/en';
import { HEAVY, HELLO, nextFor, NONE, SHORT, softFor, TO_CRAMPS, TO_HER, TO_HER_SEVERE, TO_HIM } from '@/lib/tortoise';

describe('the tortoise', () => {
  it('goes through everything before he says anything twice, and swears properly only now and then', () => {
    const said = Array.from({ length: 2 + 8 * 3 }, (_, i) => nextFor('cramps', { ...NONE, cramps: i }));
    const main = said.filter((x) => TO_CRAMPS.includes(x)); expect(main).toHaveLength(18); expect(new Set(main).size).toBe(18);
    expect(said.filter((x) => HEAVY.includes(x))).toHaveLength(3); expect(said.filter((x) => SHORT.includes(x))).toHaveLength(3);
    expect(said.slice(0, 2)).toEqual(HELLO);
    expect(new Set(Array.from({ length: TO_HIM.length }, (_, i) => nextFor('him', { ...NONE, him: i }))).size).toBe(TO_HIM.length);
    for (const x of [...HELLO, ...TO_CRAMPS, ...SHORT, ...HEAVY, ...TO_HIM]) expect(x.end.toLowerCase()).toBe('fuck off.');
  });
  it('never says it to her, and sends her to a doctor once a day when it’s severe', () => {
    for (const t of [...TO_HER, TO_HER_SEVERE]) expect(t).not.toMatch(/fuck|shit|cunt|bastard|arse|prick/i);
    expect(softFor({ ...NONE, cramps: 3 }, 4, '2030-01-01')).toEqual({ text: TO_HER_SEVERE, doctor: true });
    expect(softFor({ ...NONE, cramps: 3, doctor: '2030-01-01' }, 4, '2030-01-01')).toBeUndefined();
    expect(softFor({ ...NONE, cramps: 1 }, 1, '2030-01-01')?.text).toBeTruthy();
  });
  it('stays out of the words on the pill screens and in the notifications', () => {
    for (const k of ['pill', 'pillLog', 'push', 'notifications'] as const) expect(JSON.stringify((en as unknown as Record<string, unknown>)[k] ?? '')).not.toMatch(/fuck|tortoise/i);
  });
});

describe('his card', () => {
  const unit = (uid: number, card: string, side: 0 | 1, owner = side): Unit => ({ uid, card, side, owner, row: CARD[card].row === 'any' ? 'mud' : (CARD[card].row as 'mud'), base: CARD[card].power, mod: 2, round: 1 });
  const table = (field: Unit[]): Table => ({ ...deal(3), ready: [true, true], hands: [['tortoise', 'bear'], ['sword']], field, uid: 50 });
  const go = (t: Table) => apply(t, { t: 'play', card: 'tortoise', row: 'court' }).table;
  it('sends their strongest card back to its owner’s hand, and brings one for you', () => {
    const t = go(table([unit(1, 'sword', 1), unit(2, 'bear', 1), unit(3, 'dragon', 1)]));
    expect(t.field.map((u) => u.card).sort()).toEqual(['dragon', 'sword', 'tortoise']); expect(t.hands[1]).toEqual(['sword', 'bear']); expect(t.hands[0]).toHaveLength(2);
  });
  it('can’t move Foküs or a ghost, and gives a guest back to whoever sent him', () => {
    expect(go(table([unit(1, 'fokus', 1)])).field).toHaveLength(2);
    const g = go(table([unit(1, 'ghost', 1)])); expect(g.field.find((u) => u.card === 'ghost')?.mod).toBe(0);
    expect(go(table([unit(1, 'dent', 1, 0)])).hands[0]).toContain('dent');
  });
  it('isn’t slipped into a match that began before he came', () => {
    expect(dealtIn(1).some((c) => c.id === 'tortoise')).toBe(false); expect(dealtIn(2)).toHaveLength(dealtIn(1).length + 1);
    expect(replay(9, 0, [], 1).hands).not.toEqual(replay(9, 0, [], 2).hands);
  });
});
