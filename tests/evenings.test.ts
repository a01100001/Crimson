// Evenings on which he comes and sits with her.
import { describe, expect, it } from 'vitest';
import { freshFokus, type FokusState } from '@/fokus/brain';
import { eveningOf, nodsOff, satWith, sceneFor, stays, type Scenes } from '@/fokus/evening';
import { introFor } from '@/fokus/week';
import raw from '@/fokus/data/evenings.json';
import lines from '@/fokus/data/lines.json';
import { CLIP_NAMES } from '@/fokus/stage/anim';
import { addDays, weekdayMon0 } from '@/lib/dates';
import { eveningsOf, flip, isEvening, nextEvening, saveEvenings, type EveningEntry } from '@/lib/evenings';
import { pair } from './fake-server';

const scenes = raw as unknown as Scenes, D = '2030-05-10', day = weekdayMon0(D);
const at = (d: string, h: number, m = 0) => { const [y, mo, dd] = d.split('-').map(Number); return new Date(y, mo - 1, dd, h, m); };
const st = (x: Partial<FokusState> = {}): FokusState => ({ ...freshFokus(), arrived: '2030-04-01T18:00:00', ...x });

describe('which evenings', () => {
  it('follows the week, and a single date can be added or taken away', () => {
    let e: EveningEntry = { day };
    expect([0, 1, 7, 14].map((n) => isEvening(e, addDays(D, n)))).toEqual([true, false, true, true]);
    e = flip(flip(e, D), addDays(D, 2)); // moved by two days
    expect([0, 2, 7].map((n) => isEvening(e, addDays(D, n)))).toEqual([false, true, true]);
    expect(nextEvening(e, D)).toBe(addDays(D, 2));
    expect(flip(flip(e, D), addDays(D, 2)).dates).toEqual({}); // and back again, with nothing left behind
    expect(isEvening({}, D)).toBe(false);
    expect(nextEvening({}, D)).toBeUndefined();
  });
  it('reaches her phone as one record that says nothing on the server', async () => {
    const { server, him, her } = await pair();
    await saveEvenings(him, { day, dates: { [addDays(D, -9)]: true, [addDays(D, 1)]: true } }, D);
    await saveEvenings(him, { ...eveningsOf(him), day: (day + 1) % 7 }, D);
    await him.sync(); await her.sync();
    expect(eveningsOf(her)).toEqual({ day: (day + 1) % 7, dates: { [addDays(D, 1)]: true } });
    expect(her.list('fokusGift')).toHaveLength(1);
    expect(server.notified).toEqual([]);
    const wire = JSON.stringify([...server.rows.values()].filter((r) => r.kind === 'fokusGift'));
    expect(wire).not.toMatch(/evening|day|dates|2030-05/);
    // the readable backup on her phone doesn't show it at a glance
    expect(JSON.stringify(await her.exportPlain())).not.toMatch(/"evening"|"dates"/);
  });
});

describe('when he comes', () => {
  const on = (d: string) => d === D;
  it('stays in all day, sits with her from six until three, and nods off', () => {
    expect(stays(st(), at(D, 10), on)).toBe('day');
    expect(stays(st(), at(D, 18), on)).toBe('now');
    expect(stays(st(), at(addDays(D, 1), 2, 50), on)).toBe('now');
    expect(stays(st(), at(addDays(D, 1), 3), on)).toBeUndefined();
    expect(stays(st(), at(D, 2), on)).toBeUndefined();
    expect(eveningOf(at(addDays(D, 1), 1))).toBe(D);
    expect([nodsOff(at(D, 23)), nodsOff(at(D, 23, 40)), nodsOff(at(D, 1))]).toEqual([false, true, true]);
  });
  it('not on the day she let him in, not before, and not when a table is laid', () => {
    expect(stays(freshFokus(), at(D, 20), on)).toBeUndefined();
    expect(stays(st({ arrived: `${D}T09:00:00` }), at(D, 20), on)).toBeUndefined();
    expect(stays(st(), at(D, 20), on, (d) => d === D)).toBeUndefined();
  });
  it('puts her first week off by a day, the garden for the whole day', () => {
    const w = st({ arrived: `${addDays(D, -4)}T18:00:00`, week: { home: addDays(D, -4), chat: addDays(D, -3), lamp: addDays(D, -2), us: addDays(D, -1) } });
    expect(introFor(w, D)).toBe('garden');
    expect(introFor(w, D, false, {}, 'day')).toBeUndefined();
    expect(introFor(w, D, false, {}, 'now')).toBeUndefined();
    expect(introFor(w, addDays(D, 1))).toBe('garden');
    const early = { ...w, week: { home: addDays(D, -4) } };
    expect(introFor(early, D, false, {}, 'day')).toBe('chat');
    expect(introFor({ ...w, week: {} }, D, false, {}, 'now')).toBe('home');
  });
});

describe('what he says', () => {
  it('never the same scene twice before all of them have been, and the same one all evening', () => {
    let s = st();
    const had: string[] = [];
    for (let i = 0; i < scenes.all.length; i++) {
      const d = addDays(D, i * 7), a = sceneFor(scenes, s, d, false);
      expect(a.again).toBe(false);
      s = satWith(s, d, false);
      expect(sceneFor(scenes, s, d, false)).toEqual({ scene: a.scene, again: true });
      expect(satWith(s, d, false).sat).toEqual(s.sat);
      had.push(a.scene.id);
    }
    expect(new Set(had).size).toBe(scenes.all.length);
    expect(had.length).toBeGreaterThanOrEqual(20);
    expect(had[0]).toBe('cancelled');
  });
  it('a hard day has a quiet scene, and uses none up', () => {
    const s = satWith(st({ sat: { on: addDays(D, -7), n: 3 } }), D, true);
    expect(s.sat).toEqual({ on: D, n: 3 });
    expect(scenes.low).toContain(sceneFor(scenes, st(), D, true).scene);
  });
  it('is about the two of them, on any day, and every scene can be played', () => {
    const all = [...scenes.all, ...scenes.low], said = [...all.flatMap((x) => [x.say, x.later, ...x.chips.flatMap((c) => [c.t, c.then])]), ...Object.entries(lines as Record<string, string[]>).filter(([k]) => k.startsWith('evening.')).flatMap(([, v]) => v)];
    for (const t of said) expect(t).not.toMatch(/\{him\}|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|undefined/);
    for (const x of all) { expect(CLIP_NAMES).toContain(x.clip); expect(x.chips).toHaveLength(2); }
  });
});
