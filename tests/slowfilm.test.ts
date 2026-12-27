// @vitest-environment jsdom
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FlashEngine } from '@/fokus/stage/flash';
import { parseShot } from '@/fokus/stage/shots';
import { makeActor, makeProp, moveActor, ACTS } from '@/fokus/stage/world';
import { SLOW, SLOW_WIDTH } from '@/fokus/stage/props-slow';
import { parseTales } from '@/fokus/stories';
import { Teller } from '@/fokus/teller';
import { filmTune } from '@/fokus/tune';

const TALE = (kind: string) => `=== t | ${kind} | A Test
look: grey
tune: cello
ask: Why?
lead: Because.
hall wide/3*0.4 | :sit | king:sit | - | One.
hall mid/1 | - | heirlit:run | - | Two.
hall mid/1 | - | heirmid:run | - | Three.
hall wide/3 | :startle | king:startle | gust@0,-1 | Four. [ATCHOO!]
? Which?
a: This // You said this.
hall mid | :shrug | - | - | This.
b: That // You said that.
hall mid | :shrug | - | - | That.
=
den mid | :read | - | - | Five.
moral: And that is why. | slow
trophy: snowman, It`;
const engine = () => ({ canvas: document.createElement('canvas'), dark: 0, size() {}, load() {}, step() {}, still() {} }) as unknown as FlashEngine;

describe('films in slow motion', () => {
  it('reads how long a picture stays and how slowly it moves', () => {
    expect(parseShot('hall wide/7*0.35 | - | - | - | Hm.')).toMatchObject({ cam: 'wide', secs: 7, speed: 0.35 });
    expect(parseShot('hall mid/1 | - | - | - | Hm.')).toMatchObject({ cam: 'mid', secs: 1 });
    const s = parseShot('hall mid | - | - | - | Hm.');
    expect('secs' in s || 'speed' in s).toBe(false);
    expect(parseTales(TALE('film'))[0]).toMatchObject({ look: 'grey', tune: 'cello', format: 'film' });
  });
  it('can draw everybody and everything new, whatever they are doing', () => {
    for (const k of ['oldtortoise', 'heir', 'heirlit', 'heirmid', 'heirlow', 'heirout', 'youngtortoise', 'mayfly', 'mayflywhite']) {
      const a = makeActor(k, 1);
      for (const act of ACTS) { a.act = act; moveActor(a, 1.3); }
      a.g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(a.g);
      expect(Number.isFinite(b.max.y) && b.max.y > 0.3, k).toBe(true);
    }
    for (const p of Object.keys(SLOW)) { expect(SLOW_WIDTH[p], p).toBeGreaterThan(0); expect(makeProp(p)).toBeTruthy(); }
  });
  afterEach(() => { vi.useRealTimers(); });
  for (const kind of ['comic', 'slides', 'film']) it(`tells it as ${kind} to the end`, async () => {
    HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'createPattern' ? () => null : () => undefined), set: () => true })) as never;
    HTMLElement.prototype.scrollIntoView = () => undefined;
    const root = document.createElement('div'); document.body.append(root);
    let done = -1;
    const t = new Teller(root, parseTales(TALE(kind))[0], { engine, reduced: kind !== 'film', onDone: (_x, i) => (done = i) });
    const press = (w: string) => { const b = [...root.querySelectorAll('button')].find((x) => x.textContent === w && !x.disabled); b?.click(); return !!b; };
    press('Tell me');
    for (let k = 0; k < 400 && done < 0; k++) { if (!press('That')) press('Next'); await new Promise((r) => setTimeout(r, 25)); if (root.querySelector('.fk-eyes')) break; }
    expect(root.querySelector('.fk-moral')?.textContent).toBe('And that is why.');
    if (kind === 'comic') expect(root.querySelectorAll('.fk-quick')).toHaveLength(2);
    t.dispose();
    expect(root.childElementCount).toBe(0);
  });
  it('is quiet where there is no sound', () => {
    const t = filmTune('cello');
    t.shot(); t.pause(true); t.pause(false); t.shot('ATCHOO!'); t.stop();
  });
});
