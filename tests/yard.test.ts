import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import data from '@/fokus/data/yard.json';
import lines from '@/fokus/data/lines.json';
import { CROSS_KEYS, RAGE_KEYS } from './yard-keys';
import { CAST_NAMES, FX, KIT_NAMES } from '@/fokus/yard/cast';
import { MAP, WORLD } from '@/fokus/yard/farm';
import { NOISES } from '@/fokus/yard/noises';
import { isNight, outdoors, SLOT } from '@/fokus/yard/plan';
import { POSE_NAMES } from '@/fokus/yard/poses';
import { fits, parseYard } from '@/fokus/yard/script';
import { SPAN, Yard } from '@/fokus/yard/yard';
import { RAGES, Temper } from '@/fokus/temper';
import { THINGS } from '@/fokus/stage/poke';

const acts = parseYard(data.src);

describe('the back garden', () => {
  it('is compiled from what is written', () => {
    const dir = 'content/fokus/yard/';
    const src = readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().map((f) => readFileSync(dir + f, 'utf8')).join('\n');
    expect(parseYard(src)).toEqual(acts);
    expect(new Set(acts.map((a) => a.id)).size).toBe(acts.length);
    expect(acts.length).toBeGreaterThanOrEqual(10);
  });

  it.each(acts.map((a) => [a.id, a] as const))('%s: knows everything it asks for', (_, a) => {
    const known = new Set<string>(['hen', 'SCARE']);
    const inside = ([x, y]: [number, number]) => x > WORLD.x0 && y > WORLD.y0 && x < WORLD.x1 && y < WORLD.y1;
    expect(a.loop).toBeGreaterThan(0);
    expect(a.loop).toBeLessThan(a.beats.length);
    expect(a.caught.length).toBeGreaterThanOrEqual(3);
    for (const l of Object.values(a.replies)) expect(l.length).toBeGreaterThan(0);
    for (const b of a.beats) { if (b.who) expect(a.names[b.who], b.who).toBeTruthy(); }
    for (const b of a.beats) for (const o of b.orders) {
      if (o.o === 'fox') expect(POSE_NAMES).toContain(o.pose);
      if (o.o === 'who') { if (o.kind) { expect(CAST_NAMES).toContain(o.kind); known.add(o.id); } expect(known).toContain(o.id); }
      if (o.o === 'hold') for (const h of o.things) { expect(KIT_NAMES).toContain(h.n); expect(['s', 'b', 'head', 'back', 'mouth', 'lap', 'feet']).toContain(h.at); }
      if (o.o === 'fx') expect(Object.keys(FX)).toContain(o.kind);
      if (o.o === 'sfx') expect(NOISES).toContain(o.n);
      if ((o.o === 'fox' || o.o === 'who') && o.to) expect(inside(o.to)).toBe(true);
    }
  });

  it('leaves time to read every line', () => {
    for (const a of acts) {
      a.beats.forEach((b, i) => {
        if (!b.say) return;
        let t = b.t;
        for (let j = i + 1; j < a.beats.length && !a.beats[j].say; j++) t += a.beats[j].t;
        // the last line stays: nothing in the round that follows talks over it
        if (a.beats.slice(i + 1).some((x) => x.say)) expect(t, `${a.id}: ${b.say}`).toBeGreaterThanOrEqual(0.7 + b.say.length * 0.04);
      });
      expect(a.beats.slice(a.loop).some((b) => b.say), `${a.id} repeats itself`).toBe(false);
    }
  });

  it('plays each one to the end and round again, and draws it in every light', () => {
    for (const [i, a] of acts.entries()) {
      const y = new Yard(80, 120, { season: (['spring', 'summer', 'autumn', 'winter'] as const)[i % 4], hour: [12, 19, 23][i % 3], rain: i % 2 === 0 });
      const said: string[] = [];
      let rounds = 0;
      y.onSay = (t) => said.push(t);
      y.onLoop = () => rounds++;
      y.start(a, true);
      let n = 0;
      while (rounds < 2 && n++ < 6000) { y.update(0.05); if (n % 60 === 0) y.draw(); }
      expect(rounds, a.id).toBe(2);
      expect(said).toEqual(a.beats.filter((b) => b.say).map((b) => b.say));
      expect(y.catch()).toBe(true);
    }
  });

  it('a tap finds him where he is', () => {
    const y = new Yard(186, 400, { season: 'winter', hour: 12, rain: false });
    y.start(acts[0], false);
    y.cam = [...acts[0].start];
    y.update(0.01);
    const f = (y as unknown as { fox: { x: number; y: number } }).fox;
    expect(y.tap(f.x - y.cam[0] + 93, f.y - y.cam[1] + 200 - 12)).toBe('fox');
  });

  it('can be looked at from nearer or further without starting again', () => {
    const y = new Yard(234, 506, { season: 'winter', hour: 12, rain: false });
    y.start(acts[0], false);
    for (let i = 0; i < 80; i++) y.update(0.05);
    const at = y.beat;
    for (const [w, h] of [[700, 680], [90, 180], [480, 300]] as const) { y.resize(w, h); y.pan(-900, 900); expect(y.draw().d.length).toBe(w * h); expect(y.draw().d.includes(0)).toBe(false); y.pan(9000, -9000); expect(y.draw().d.includes(0)).toBe(false); }
    expect(y.beat).toBe(at);
    expect(SPAN[0]).toBeGreaterThan(MAP.w);
  });

  it('the neighbours answer for themselves', () => {
    const talk = acts.filter((a) => Object.keys(a.replies).length);
    expect(talk.length).toBeGreaterThanOrEqual(10);
    for (const a of talk) {
      const y = new Yard(300, 300, { season: 'summer', hour: 12, rain: false });
      y.start(a, false);
      const who = (y as unknown as { who: Map<string, { x: number; y: number; state: string }> }).who;
      const met = new Set<string>();
      for (let i = 0; i < 1400; i++) {
        y.update(0.05);
        if (i % 7) continue;
        for (const id of Object.keys(a.replies)) { const w = who.get(id); if (!w || met.has(id)) continue; y.cam = [Math.max(-10, Math.min(380, w.x)), Math.max(70, Math.min(440, w.y))]; if (y.tap(w.x - y.cam[0] + 150, w.y - y.cam[1] + 150 - 6) === `who:${id}`) met.add(id); }
      }
      expect([...met].sort(), a.id).toEqual(Object.keys(a.replies).sort());
    }
  });

  it('both phones see the same, everything comes round, and nothing is out at the wrong hour', () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 6; d++) for (let m = 0; m < 1440; m += SLOT) {
      const date = `2027-04-0${d}`, a = outdoors(acts, date, m);
      expect(outdoors([...acts].reverse(), date, m + SLOT - 1).id).toBe(a.id);
      expect(fits(a, { season: 'spring', night: isNight(m) })).toBe(true);
      seen.add(a.id);
    }
    expect(seen.size).toBe(acts.filter((a) => a.kind !== 'fest' && a.kind !== 'trip').filter((a) => fits(a, { season: 'spring', night: false }) || fits(a, { season: 'spring', night: true })).length);
  });
});

describe('his temper', () => {
  const all = lines as unknown as Record<string, string[]>;
  it('has something to say about every thing, every scene and everything in the garden', () => {
    for (const k of [...Object.keys(THINGS).map((x) => `poke.${x}`), ...CROSS_KEYS, ...RAGE_KEYS]) expect(all[k]?.length, k).toBeGreaterThan(0);
  });
  it('grumbles, gets cross, and then something happens; peace helps', () => {
    const t = new Temper(['cannon'], () => 0.5);
    let now = 1000;
    const moods: string[] = [];
    for (let i = 0; i < 6; i++) moods.push(t.touch((now += 700)));
    expect(moods[0]).toBe('grumpy');
    expect(moods).toContain('cross');
    expect(moods).toContain('rage');
    // one touch every now and then never gets him there
    const calm = new Temper([], () => 0.5);
    for (let i = 0; i < 30; i++) expect(calm.touch((now += 10_000))).toBe('grumpy');
  });
  it('goes through all eleven scenes before one comes back, the arm first', () => {
    const t = new Temper(['cannon']);
    expect(t.next()).toBe('cannon');
    const round = Array.from({ length: 11 }, () => t.next());
    expect(new Set(round)).toEqual(new Set(RAGES));
  });
});
