// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANSWERS, Arrival, HELLO, KNOCK, WHO } from '@/fokus/arrival';
import { outside } from '@/components/fokus/Arrival';
import { freshFokus } from '@/fokus/brain';
import { parseTales } from '@/fokus/stories';
import { SET_NAMES, isProp } from '@/fokus/stage/world';
import { parseShot } from '@/fokus/stage/shots';
import tales from '@/fokus/data/tales.json';

const press = (root: HTMLElement, text: string) => {
  const b = [...root.querySelectorAll('button')].find((x) => x.textContent === text);
  if (!b) throw new Error(`no button "${text}"`);
  b.click();
};

describe('the evening he comes back', () => {
  let root: HTMLElement;
  beforeEach(() => {
    vi.useFakeTimers();
    root = document.createElement('div');
    document.body.append(root);
  });
  afterEach(() => {
    vi.useRealTimers();
    root.remove();
  });

  it('knocks until she opens, and lets her ask who it is first', () => {
    const knock = vi.fn();
    const a = new Arrival(root, { reduced: true, knock, still: (i) => `/${i}.webp`, onIn: () => undefined });
    expect(root.textContent).toContain(KNOCK);
    expect(knock).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(12_100);
    expect(knock).toHaveBeenCalledTimes(3);
    for (const w of WHO) {
      press(root, 'Who is it?');
      expect(root.textContent).toContain(w);
    }
    expect(root.textContent).not.toContain('Who is it?');
    press(root, 'Open the door');
    vi.advanceTimersByTime(30_000);
    expect(knock).toHaveBeenCalledTimes(3); // the door is open
    expect(root.querySelector('img')?.getAttribute('src')).toBe('/1.webp');
    a.dispose();
    expect(root.childElementCount).toBe(0);
  });

  it.each([[ANSWERS.tell, true], [ANSWERS.rest, false]] as const)('ends with him inside: %s', (answer, tell) => {
    const onIn = vi.fn();
    new Arrival(root, { reduced: true, onIn });
    press(root, 'Open the door');
    for (const x of HELLO) {
      expect(root.textContent).toContain(x.says);
      if (x.her) press(root, x.her);
    }
    press(root, answer);
    expect(onIn).toHaveBeenCalledExactlyOnceWith(tell);
  });

  it('is only for her, and only once', () => {
    const state = freshFokus();
    expect(outside({ her: true, state })).toBe(true);
    expect(outside({ her: false, state })).toBe(false);
    expect(outside({ her: true, state: { ...state, arrived: 'x' } })).toBe(false);
    expect(outside({ her: true, state: { ...state, met: 'x' } })).toBe(false);
  });

  it('can be staged, and leads to a story that exists', () => {
    for (const x of HELLO) {
      const s = parseShot(x.shot);
      expect(SET_NAMES).toContain(s.set);
      expect(s.fox?.dusty).toBe(true);
      for (const p of s.props) expect(isProp(p.name)).toBe(true);
    }
    const t = parseTales((tales as { src: string }).src).find((x) => x.id === 'on-a-mission')!;
    expect(t.shots.map((x) => x.cap).join(' ')).not.toMatch(/\b(19|20)\d\d\b|journey|airport|Libya/);
  });
});
