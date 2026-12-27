// @vitest-environment jsdom
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { FlashEngine } from '@/fokus/stage/flash';
import { parseShot } from '@/fokus/stage/shots';
import { SMALL, SMALL_NAMES, SMALL_WIDTH } from '@/fokus/stage/props-small';
import { isProp, makeActor, makeProp, moveActor } from '@/fokus/stage/world';
import { parseTales } from '@/fokus/stories';
import { Teller } from '@/fokus/teller';
import { filmTune } from '@/fokus/tune';

const TALE = (kind: string) => `=== t | ${kind} | A Test
from: 2030-01-01
open: den mid | - | - | small=dent@0
go: Come in
ask: Are you there?
lead: Nearly.
den mid/0.2 | - | dent:idle@0 | - | Grey. ~~ Not grey. ~~ Grey again.
under: den mid | - | dusty=dent@0 | -
den mid/0.2 | - | - | small=spud@0 | One.
press: Two
den mid/0.2 | - | - | small=spud@0,0,1>1,0.5,0%0.2>1 | Three.
music: chimes`;
const engine = () => ({ canvas: document.createElement('canvas'), dark: 0, size() {}, load() {}, step() {}, still() {} }) as unknown as FlashEngine;

describe('pictures that wait for her', () => {
  beforeAll(() => {
    HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'createPattern' ? () => null : () => undefined), set: () => true })) as never;
    HTMLElement.prototype.scrollIntoView = () => undefined;
  });
  it('reads where somebody is going, and how big he gets', () => {
    const s = parseShot('den wide>fox/4*0.5 | :wave@0,-1,0.4>1,0.5 | dent:cheer@0.4,0%0.02>1 | small=dent@0.4%1>0.01 says=HI | Hm. ~~ Ah. ~~ Oh.');
    expect(s).toMatchObject({ cam: 'wide', cam2: 'fox', secs: 4, speed: 0.5, cap: 'Hm.', wipe: 'Ah.', again: 'Oh.' });
    expect(s.fox).toMatchObject({ x: 0, z: -1, y: 0.4, to: { x: 1, z: 0.5 } });
    expect(s.cast[0]).toMatchObject({ x: 0.4, s: 0.02, to: { s: 1 } });
    expect(s.props[1].to).toBeUndefined();
    const t = parseTales(TALE('film'))[0];
    expect(t).toMatchObject({ go: 'Come in', moral: '' });
    expect(t.shots.map((x) => [x.press, x.music, !!x.under])).toEqual([[undefined, undefined, true], ['Two', undefined, false], [undefined, 'chimes', false]]);
  });
  it('can draw every small thing, and somebody who has been forgotten', () => {
    expect(SMALL_NAMES).toHaveLength(43);
    for (const k of Object.keys(SMALL)) {
      const b = new THREE.Box3().setFromObject(makeProp(k));
      expect(b.isEmpty(), k).toBe(false);
      expect(SMALL_WIDTH[k], k).toBeGreaterThan(0);
      expect(isProp(k), k).toBe(true);
    }
    const a = makeActor('dusty=dent');
    a.act = 'guard';
    moveActor(a, 1);
    const n = a.g.children.length;
    moveActor(a, 2);
    expect(a.g.children.length).toBe(n);
    expect(a.grey).toBe('done');
  });
  for (const kind of ['slides', 'film']) it(`waits in ${kind}`, async () => {
    const root = document.createElement('div');
    document.body.append(root);
    let done = 0;
    const t = new Teller(root, parseTales(TALE(kind))[0], { engine, reduced: kind === 'slides', onDone: () => done++ });
    const find = (w: string) => [...root.querySelectorAll('button')].find((x) => x.textContent === w && !x.disabled && !x.hidden);
    const words = () => root.querySelector('.fk-cap, .fk-sub')?.textContent;
    const until = async (f: () => unknown) => { for (let k = 0; k < 900 && !f(); k++) await new Promise((r) => setTimeout(r, 15)); expect(f()).toBeTruthy(); };
    find('Come in')!.click();
    await until(() => words() === 'Grey.');
    await new Promise((r) => setTimeout(r, 400));
    expect(find('Next')).toBeUndefined(); // it doesn't go on without her
    find('Blow on it')!.click();
    await until(() => words() === 'Grey again.');
    if (kind === 'slides') { await until(() => find('Next')); find('Next')!.click(); }
    await until(() => words() === 'One.' && find('Two'));
    expect(find('Next')).toBeUndefined();
    find('Two')!.click();
    await until(() => words() === 'Three.');
    expect(root.querySelector('.fk-hers')).toBeNull();
    if (kind === 'slides') find('Next')!.click();
    await until(() => done);
    expect(done).toBe(1);
    expect(root.querySelector('.fk-eyes')).toBeNull(); // he hasn't learnt anything yet
    t.dispose();
  }, 20000);
  it('can be wound up without any sound', () => {
    const t = filmTune('chimes');
    t.play(); t.shot('POP'); t.pause(true); t.pause(false); t.stop();
  });
});
