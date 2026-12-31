// The letter with the seal, the letterbox and a hungry lamp, the way she'd do it with a thumb.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Walk } from '@/components/fokus/Walk';
import { landsOf } from '@/fokus/walk/place';
import { postOf } from '@/fokus/walk/post';
import { casesOf } from '@/fokus/walk/saga';
import { freshWalk, type WalkSave } from '@/fokus/walk/save';

vi.mock('@/components/AppContext', async () => { const { en: s } = await import('@/i18n/en'); return { useApp: () => ({ s }) }; });
const GARDEN = '== garden | A garden | garden\nstart 86,142\nbus 272,566\npost 98,150\nitem stick | a stick | sticks\nitem flower | a flower | flowers';
const FAMILY = `== hill | A hill | sand | 320x300
needs 0
lamp one
start 60,220
bus 60,120

== case pie | Who Ate the Pie?
goal Find out.
lamp one garden 98,160 | The lamp here
lamp two garden 208,472 | The lamp there
burns two last
fuel one stick 2, flower 1 | It's hungry.
feed one stick | Crackle.
crew one | {Moth} Good evening. // fox: Hello.
fuel two flower 2 | It'll want two.
chapter dark | Dark
step garden fill one | Feed it
> It's full.
step garden look 98,160 | Look | the lamp
> It's on.
lamp one
chapter last | Last
from 2099-01-01
step garden fill two | Feed it
> Full.
lamp two

== post
mail hello | The fox | Hello. // It's me.
gets stick 1`;
const lands = landsOf(GARDEN, FAMILY), cases = casesOf(FAMILY), post = postOf(FAMILY), day = '2031-01-10';
let tick: FrameRequestCallback[] = [], at = 0;
const frames = (n: number, dt = 40) => act(() => { for (let i = 0; i < n; i++) { const t = tick; tick = []; at += dt; t.forEach((f) => f(at)); } });
const later = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { tick.push(f); return tick.length; });
  vi.stubGlobal('cancelAnimationFrame', () => { tick = []; });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
function start(more: Partial<WalkSave> = {}, props: Partial<Parameters<typeof Walk>[0]> = {}) {
  const box = { save: { ...freshWalk(day), ...more } as WalkSave };
  render(<Walk lands={lands} cases={cases} her="" save={box.save} onSave={(s) => { box.save = s; }} day={day} onClose={() => undefined} scene={{ season: 'summer', hour: 12 }} {...props} />);
  return box;
}

describe('out there, with post', () => {
  it('begins with his letter, once, and it stays in her book', () => {
    const b = start({}, { letter: 'Dear you,\n\nmind the goat.\n\nMe' });
    fireEvent.click(screen.getByRole('button', { name: 'Break the seal' }));
    expect(screen.queryByText('mind the goat.')).toBeNull();
    later(1000);
    expect(screen.getByText('mind the goat.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Go outside' }));
    expect(b.save.notes).toContain('letter');
    fireEvent.click(screen.getByRole('button', { name: 'Your book' }));
    fireEvent.click(screen.getByRole('button', { name: 'The letter with the seal' }));
    expect(screen.getByText('Dear you,')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    cleanup();
    start(b.save, { letter: 'Dear you,' });
    expect(screen.queryByRole('button', { name: 'Break the seal' })).toBeNull();
  });
  it('has a letter in the box, with something in it', () => {
    const b = start({ folk: {} }, { post });
    frames(3);
    fireEvent.click(screen.getByRole('button', { name: 'Open the post' }));
    expect(screen.getByRole('dialog', { name: 'Open the post' }).textContent).toMatch(/Hello\.It's me\.The foxa stick/);
    fireEvent.click(screen.getByRole('button', { name: 'Put it in the book' }));
    expect([b.save.post, b.save.bag.stick]).toEqual([{ read: ['hello'], day }, 1]);
    frames(8);
    expect(screen.queryByRole('button', { name: 'Open the post' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Your book' }));
    expect(screen.getByText('The fox: Hello.')).toBeTruthy();
  });
  it('feeds a lamp, lights it, and the road is mended', () => {
    const b = start({ bag: { stick: 3 }, cases: { pie: { ch: 0, at: 0, flags: [], lamps: [], pages: [] } } });
    frames(3);
    fireEvent.click(screen.getByRole('button', { name: 'Feed the lamp' }));
    expect(screen.getByText("It's hungry.")).toBeTruthy();
    expect((screen.getByRole('button', { name: 'None yet' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Put in' }));
    expect(screen.getByText('Crackle.')).toBeTruthy();
    expect([b.save.bag.stick, b.save.cases!.pie.fed]).toEqual([1, { one: { stick: 2 } }]);
    // she goes and gets the rest
    cleanup();
    const c = start({ ...b.save, bag: { flower: 1 } });
    frames(3);
    fireEvent.click(screen.getByRole('button', { name: 'Feed the lamp' }));
    fireEvent.click(screen.getByRole('button', { name: 'Put in' }));
    later(800);
    expect(document.querySelector('.wk-box')?.textContent).toMatch(/It's full/);
    fireEvent.click(document.querySelector('button.wk-talk')!);
    frames(8);
    fireEvent.click(screen.getByRole('button', { name: 'Look at the lamp' }));
    fireEvent.click(document.querySelector('button.wk-talk')!);
    expect(c.save.cases!.pie.lamps).toEqual(['one']);
    later(2600); frames(200);
    expect(document.querySelector('.wk-box')?.textContent).toMatch(/MothGood evening/);
    fireEvent.click(document.querySelector('button.wk-talk')!);
    fireEvent.click(document.querySelector('button.wk-talk')!);
    expect(c.save.notes).toContain('crew:one');
    later(1600);
    expect(c.save.open).toEqual(['garden', 'hill']);
    // and the next lamp is already in her book
    later(3000); frames(60);
    fireEvent.click(screen.getByRole('button', { name: 'Your book' }));
    const list = within(document.querySelector('.wk-book') as HTMLElement);
    expect(list.getByText('What the next lamp would like')).toBeTruthy();
    expect(list.getByText(/The lamp there/)).toBeTruthy();
    expect(list.queryByRole('button', { name: 'Put in' })).toBeNull();
  });
});
