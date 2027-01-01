import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CARE } from '@/components/care/words';
import lines from '@/fokus/data/lines.json';
import { addComfort, comforts, fits, KINDS, oneFor, safeLink, WHENS } from '@/lib/comfort';
import { bought, checkOf, count, goneBasics, isOn, keep, notesFor, short, things, throwOut, toCount, type Thing } from '@/lib/cupboard';
import { predict, DEFAULT_SETTINGS } from '@/lib/cycle';
import { addDays, todayLocal } from '@/lib/dates';
import { hintOf } from '@/lib/notices';
import { defaultPill } from '@/lib/pill';
import { pair } from './fake-server';

const starts = (...d: string[]) => d.map((start) => ({ start, end: addDays(start, 4) }));
const regular = (today: string) => predict(starts('2027-01-20', '2027-02-17', '2027-03-17'), [], today, DEFAULT_SETTINGS);

describe('the day of the check', () => {
  it('comes five days before her period while she shares it', () => {
    const pred = regular('2027-04-01');
    expect(pred.nextStart).toBe('2027-04-13'); // one day early
    const c = checkOf({ today: '2027-04-01', shares: true, pred });
    expect(c).toEqual({ from: '2027-04-08', to: '2027-04-13', why: 'soon' });
    expect([isOn(c, '2027-04-07'), isOn(c, '2027-04-08'), isOn(c, '2027-04-13'), isOn(c, '2027-04-14')]).toEqual([false, true, true, false]);
  });
  it('is the first of the month while she doesn’t, whatever her dates are', () => {
    for (const today of ['2027-04-01', '2027-04-07']) expect(checkOf({ today, shares: false, pred: regular(today) })).toEqual({ from: '2027-04-01', to: '2027-04-07', why: 'month' });
    expect(checkOf({ today: '2027-04-08', shares: false, pred: regular('2027-04-08') }).from).toBe('2027-05-01');
    expect(checkOf({ today: '2027-12-30', shares: false }).from).toBe('2028-01-01');
    expect(checkOf({ today: '2027-01-31', shares: false }).from).toBe('2027-02-01');
    // the pill must not show through either
    expect(checkOf({ today: '2027-04-08', shares: false, pill: defaultPill('2027-04-01') }).from).toBe('2027-05-01');
  });
  it('without any data it is the first of the month as well', () => {
    expect(checkOf({ today: '2027-04-03', shares: true, pred: predict([], [], '2027-04-03', DEFAULT_SETTINGS) }).why).toBe('month');
  });
  it('goes by the pack on the pill, and by the month when the pack has no break', () => {
    const pill = defaultPill('2027-04-01'); // 21 days on, 7 off
    expect(checkOf({ today: '2027-04-10', shares: true, pill, pred: regular('2027-04-10') })).toEqual({ from: '2027-04-17', to: '2027-04-22', why: 'soon' });
    expect(checkOf({ today: '2027-04-22', shares: true, pill }).to).toBe('2027-04-22');
    expect(checkOf({ today: '2027-04-23', shares: true, pill }).to).toBe('2027-05-20');
    expect(checkOf({ today: '2027-04-10', shares: true, pill: { ...pill, type: '28' } }).why).toBe('month');
  });
  it('comes before the earliest day when her cycles vary', () => {
    const pred = predict(starts('2027-01-01', '2027-01-26', '2027-03-08', '2027-04-02'), [], '2027-04-10', DEFAULT_SETTINGS);
    expect(pred.irregular).toBe(true);
    const c = checkOf({ today: '2027-04-10', shares: true, pred });
    expect(c.from).toBe(addDays(pred.nextWindow!.start, -5)); expect(c.to).toBe(pred.nextStart);
    expect(c.from < addDays(pred.nextStart!, -5)).toBe(true);
  });
  it('says nothing when she is late', () => {
    const pred = regular('2027-04-18');
    for (const d of ['2027-04-15', '2027-04-18', '2027-04-25']) expect(isOn(checkOf({ today: d, shares: true, pred: regular(d) }), d), d).toBe(false);
    expect(checkOf({ today: '2027-04-18', shares: true, pred }).from).toBe('2027-04-08');
    // she has stopped logging altogether: then it's the first of the month
    expect(checkOf({ today: '2027-06-10', shares: true, pred: regular('2027-06-10') }).why).toBe('month');
  });
});

describe('the things', () => {
  it('one counts, the other buys, and both phones agree', async () => {
    const { her, him, server } = await pair('none');
    expect(things(her).map((t) => t.item)).toEqual(['pads', 'tampons', 'painkillers']);
    await count(her, { item: 'pads', name: '' }, 'out', 'tracker');
    await count(her, { item: 'painkillers', name: '' }, 'low', 'tracker');
    await her.sync(); await him.sync();
    expect(short(things(him)).map((t) => [t.item, t.state])).toEqual([['pads', 'out'], ['painkillers', 'low']]);
    await bought(him, { item: 'pads', name: '' }, 'partner');
    await him.sync(); await her.sync();
    expect(things(her).find((t) => t.item === 'pads')).toMatchObject({ state: 'ok', by: 'partner', bought: true });
    // the server sees records of a kind it knows, and nothing that can be read
    for (const r of server.rows.values()) expect(JSON.stringify(r)).not.toMatch(/pads|painkiller|cupboard/i);
    expect(new Set([...server.rows.values()].map((r) => r.kind))).toEqual(new Set(['prefs', 'fokusGift']));
  });
  it('takes what else they keep, once, and lets go of what they don’t', async () => {
    const { her, him } = await pair('none');
    expect(await keep(her, '  Heat   patches ', 'tracker')).toBe(true);
    await her.sync(); await him.sync();
    await keep(him, 'heat patches', 'partner');
    expect(things(him).filter((t) => t.item.startsWith('own:'))).toHaveLength(1);
    expect(await keep(her, '   ', 'tracker')).toBe(false);
    await throwOut(her, { item: 'tampons', name: '' }, 'tracker');
    expect(things(her).map((t) => t.item)).toEqual(['pads', 'painkillers', 'own:heat patches']);
    expect(goneBasics(her)).toEqual(['tampons']);
    for (let i = 0; i < 20; i++) await keep(her, `thing ${i}`, 'tracker');
    expect(things(her)).toHaveLength(12);
  });
  const c = { from: '2027-04-09', to: '2027-04-14', why: 'soon' } as const, on = (d: string) => new Date(`${d}T12:00:00`).toISOString();
  const T = (state?: Thing['state'], d = '2027-03-10'): Thing => ({ item: 'pads', name: '', state, at: state && on(d) });
  it('asks only for what nobody has counted lately', () => {
    expect(toCount([T()], c)).toHaveLength(1);
    expect(toCount([T('ok')], c)).toHaveLength(1);
    expect(toCount([T('ok', '2027-04-03')], c)).toHaveLength(0);
    expect(toCount([T('ok', '2027-04-10')], c)).toHaveLength(0);
    expect(toCount([T('low')], c)).toHaveLength(0);
  });
  it('rings his phone on the first day, and once more only if something is still missing', () => {
    expect(notesFor([T('ok')], c)).toEqual([{ date: '2027-04-09', again: false }, { date: '2027-04-12', again: true }]);
    expect(notesFor([T('out')], c)).toEqual([{ date: '2027-04-12', again: true }]);
    expect(notesFor([T('ok', '2027-04-09')], c)).toEqual([]);
  });
});

describe('the comfort guide', () => {
  it('keeps what both of them write, encrypted', async () => {
    const { her, him, server } = await pair('none');
    await addComfort(him, '  A series about boats ', { kind: 'watch', when: 'period', from: 'partner', link: 'https://example.com/boats' });
    await him.sync(); await her.sync();
    expect(comforts(her)).toMatchObject([{ text: 'A series about boats', kind: 'watch', when: 'period', from: 'partner', link: 'https://example.com/boats' }]);
    expect([...server.rows.values()].map((r) => JSON.stringify(r)).join()).not.toMatch(/boats/);
  });
  it('opens only plain https addresses', () => {
    expect(safeLink('open.spotify.com/playlist/abc?si=1')).toBe('https://open.spotify.com/playlist/abc?si=1');
    for (const bad of ['', 'javascript:alert(1)', 'http://example.com', 'data:text/html,x', 'https://a:b@example.com', 'two words.com', 'nothing', `https://example.com/${'a'.repeat(600)}`, 'spotify:playlist:abc']) expect(safeLink(bad), bad).toBeUndefined();
  });
  it('never shows an address from a record that isn’t one', async () => {
    const { her } = await pair('none');
    await her.put('fokusGift', { text: 'x', at: '2027-01-01', comfort: { kind: 'hear', when: 'any', from: 'partner', link: 'javascript:alert(1)' } });
    expect(comforts(her)[0].link).toBeUndefined();
  });
  it('puts what fits the day first, theirs before the app’s, and comes round again', () => {
    const l = [{ t: 1, when: 'any' as const }, { t: 2, when: 'period' as const }, { t: 3, when: 'pms' as const }];
    expect(fits(l, 'period').map((x) => x.t)).toEqual([2, 1]);
    expect(fits(l, 'any').map((x) => x.t)).toEqual([1]);
    expect([0, 1, 2, 3].map((n) => oneFor(['a'], ['b', 'c'], 0, n))).toEqual(['a', 'b', 'c', 'a']);
    expect(oneFor([], [], 3, 1)).toBeUndefined();
  });
  it('has something of its own for every kind of day, in both languages', () => {
    for (const w of Object.values(CARE)) for (const k of KINDS) for (const when of WHENS) expect(w.base[k].some(([x]) => x === when), `${k} ${when}`).toBe(true);
  });
});

describe('what a lock screen may say about it', () => {
  it('is nothing that a stranger would understand', () => {
    const L = lines as Record<string, string[]>, all = [...L['push.to.him.stock'], ...L['push.stock'], ...L['push.stock.again']];
    expect(all.length).toBeGreaterThan(8);
    for (const t of all) { expect(t).not.toMatch(/pad\b|pads|tampon|painkill|period|pms|cycle|blood|bathroom|\bpill|cramp/i); expect(t.length).toBeLessThan(120); }
    expect(hintOf({ code: 'stock' }, 'signal')).toBe('stock');
  });
});

describe('the plan of his phone', () => {
  const db = { rows: [] as string[], calls: 0 };
  beforeEach(() => {
    db.rows = []; db.calls = 0;
    const kv = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kv.get(k) ?? null, setItem: (k: string, v: string) => void kv.set(k, v), removeItem: (k: string) => void kv.delete(k) });
    vi.stubGlobal('window', { dispatchEvent: () => true });
    vi.doMock('@/lib/supabase', () => ({ sb: () => ({ from: () => ({
      delete: () => ({ gt: async (_: string, t: string) => { db.calls++; db.rows = db.rows.filter((x) => x <= t); return { error: null }; } }),
      insert: async (r: { due_at: string }[]) => { db.calls++; db.rows.push(...r.map((x) => x.due_at)); return { error: null }; },
    }) }) }));
  });
  it('leaves bare times with the server, keeps the words here, and moves both when the day moves', async () => {
    const { planHis, readSpecials } = await import('@/lib/fokusSync');
    const at = (d: number) => new Date(Date.now() + d * 864e5), note = (d: Date) => ({ at: d, line: 'Count.', show: 'cupboard' });
    const a = at(2), b = at(5);
    await planHis(undefined, [note(a), note(b), note(at(20)), note(at(-1))]);
    expect(db.rows).toEqual([a.toISOString(), b.toISOString()]);
    expect(readSpecials().map((x) => x.line)).toEqual(['Count.', 'Count.']);
    const n = db.calls;
    await planHis(undefined, [note(a), note(b)]);
    expect(db.calls).toBe(n);
    // counted: only the second one goes, or none
    await planHis(undefined, [note(b)]);
    expect(db.rows).toEqual([b.toISOString()]);
    await planHis(undefined, []);
    expect(db.rows).toEqual([]);
    expect(readSpecials()).toEqual([]);
    // the morning of a capsule stays in the plan
    await planHis(addDays(todayLocal(), 3), [note(b)]);
    expect(db.rows).toHaveLength(2);
  });
  it('asks the server for nothing when there is nothing to plan', async () => {
    const { planHis } = await import('@/lib/fokusSync');
    await planHis(undefined, []);
    expect(db.calls).toBe(0);
  });
});
