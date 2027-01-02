import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Walk } from '@/components/fokus/Walk';
import { parseLands } from '@/fokus/walk/place';
import { freshWalk, type WalkSave } from '@/fokus/walk/save';
import { en } from '@/i18n/en';

vi.mock('@/components/AppContext', async () => { const { en: s } = await import('@/i18n/en'); return { useApp: () => ({ s }) }; });
const HILL = `== hill | A hill | sand | 320x300
needs 1
start 60,220
bus 60,190
item pebble | a pebble | pebbles
folk hen | The other hen | spyhen | 84,216 l
> Hello. | One // Then one. | Two // fox: Then two.
> Again.
hands pebble 1
want pebble 2 | Two, please.
thanks Thank you.
~ Hm.
`;
const lands = parseLands(`${readFileSync('content/fokus/walk/garden.txt', 'utf8')}\n${HILL}`), D = '2031-01-04';
let tick: FrameRequestCallback[] = [], at = 0;
beforeEach(() => {
  tick = []; at = 0;
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { tick.push(f); return tick.length; });
  vi.stubGlobal('cancelAnimationFrame', () => { tick = []; });
  vi.stubGlobal('PointerEvent', class extends MouseEvent { pointerId: number; constructor(t: string, o: PointerEventInit = {}) { super(t, o); this.pointerId = o.pointerId ?? 0; } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(844);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear(); });
const frames = (n: number) => act(() => { for (let i = 0; i < n; i++) { const t = tick; tick = []; at += 40; t.forEach((f) => f(at)); } });
const there: WalkSave = { ...freshWalk(D), place: 'hill', open: ['garden', 'hill'], been: ['garden', 'hill'] };
const setup = (save: WalkSave) => { const saves: WalkSave[] = []; render(<Walk lands={lands} her="hair:curls" save={save} onSave={(s) => saves.push(s)} day={D} onClose={() => undefined} scene={{ season: 'summer', hour: 12 }} />); frames(6); return saves; };
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('a walk', () => {
  it('talks, lets her choose, takes what was wished for and gives a stamp', () => {
    const saves = setup({ ...there, bag: { pebble: 1 } });
    press('Talk to The other hen');
    expect(screen.getByText('Hello.')).toBeTruthy();
    press('Two');
    expect(screen.getByText('Then two.')).toBeTruthy();
    press('Next'); expect(screen.getByText('Again.')).toBeTruthy();
    press('Next');
    expect(screen.getByText('Two, please.')).toBeTruthy(); // one in her bag, one that the hen has just given her
    press('Give 2 pebbles');
    expect(screen.getByText('Thank you.')).toBeTruthy();
    press('Next');
    const s = saves[saves.length - 1];
    expect(s.stamps.hill).toBe(1);
    expect(s.bag.pebble).toBeUndefined();
  });
  it('has something new to say after a story, once, and then goes on as before', () => {
    const [home, hill] = parseLands(`${readFileSync('content/fokus/walk/garden.txt', 'utf8')}\n${HILL}[tale] > So you've heard.\n`), saves: WalkSave[] = [];
    render(<Walk lands={[home, hill]} her="" save={{ ...there, folk: { 'hill.hen': { met: true, done: 1 } } }} onSave={(s) => saves.push(s)} day={D} onClose={() => undefined} scene={{ season: 'summer', hour: 12 }} />); frames(6);
    press('Talk to The other hen');
    expect(screen.getByText("So you've heard.")).toBeTruthy();
    press('Next');
    expect(saves[saves.length - 1].folk['hill.hen'].said).toEqual(['tale']);
    press('Talk to The other hen');
    expect(screen.getByText('Hm.')).toBeTruthy();
  });
  it('has something to say about things, lets others speak, and says when the story is over', () => {
    const [home, hill] = parseLands(`${readFileSync('content/fokus/walk/garden.txt', 'utf8')}\n${HILL.replace('needs 1', 'needs 1\nplot A Hen Too Many\nlook 60,240 | the hole | It is a hole.\n+ Still a hole.')}[@hen:1] end > {The hole} Hello. | Hello // Goodbye. | Goodbye // Hello.\n`), saves: WalkSave[] = [];
    render(<Walk lands={[home, hill]} her="" save={{ ...there, folk: { 'hill.hen': { met: true, done: 1 } } }} onSave={(s) => saves.push(s)} day={D} onClose={() => undefined} scene={{ season: 'summer', hour: 12 }} />); frames(6);
    press('Talk to The other hen');
    expect(screen.getByText('The hole')).toBeTruthy();
    press('Goodbye'); press('Next');
    expect(saves[saves.length - 1].been).toContain('end:hill');
    expect(screen.getByText('The end: A Hen Too Many')).toBeTruthy();
    press('Map');
    expect(screen.getByText('A Hen Too Many').textContent).toContain('(the end)');
  });
  it('will not take what she has not got', () => {
    setup({ ...there, folk: { 'hill.hen': { met: true, done: 0 } } });
    press('Talk to The other hen');
    expect((screen.getByRole('button', { name: 'Give 2 pebbles' }) as HTMLButtonElement).disabled).toBe(true);
    press('Later');
    expect(screen.queryByText('Two, please.')).toBeNull();
  });
  it('one finger is a stick, and lets go when the finger does', () => {
    setup(there);
    const c = screen.getByRole('img', { name: 'A hill' });
    fireEvent.pointerDown(c, { pointerId: 1, clientX: 200, clientY: 600 });
    expect(document.querySelector('.wk-stick')).toBeNull();
    fireEvent.pointerMove(c, { pointerId: 1, clientX: 240, clientY: 600 });
    expect(document.querySelector('.wk-stick')).toBeTruthy();
    frames(40);
    fireEvent.pointerUp(c, { pointerId: 1, clientX: 240, clientY: 600 });
    expect(document.querySelector('.wk-stick')).toBeNull();
    expect(screen.queryByRole('button', { name: /Talk to The other hen/ })).toBeNull(); // she has walked away
  });
  it('shows on the map what is missing, and goes where she may', async () => {
    vi.useFakeTimers();
    const saves = setup({ ...there, stamps: { hill: 0 } });
    press('Map');
    expect(screen.getByText("You're here")).toBeTruthy();
    press('Go');
    act(() => { vi.advanceTimersByTime(2000); });
    expect(saves[saves.length - 1].place).toBe('garden');
    vi.useRealTimers();
  });
  it('a place that is shut says how many stamps it takes', () => {
    setup(freshWalk(D));
    press('Map');
    expect(screen.getByText(/One more stamp from His garden/)).toBeTruthy();
    expect(screen.queryByText('A hill')).toBeNull();
  });
});

describe('her bed', () => {
  const w = () => en.fokus.walk;
  it('the bag says where seeds go, and takes her there from his garden', () => {
    const saves = setup({ ...freshWalk(D), bag: { 'seed:carrot': 2 } });
    press('Bag');
    expect(screen.getByText(w().seedBed)).toBeTruthy();
    press(w().toBed);
    expect(screen.queryByText(w().seedBed)).toBeNull(); // the bag has closed, and she's on her way
    frames(400);
    // one kind of seed: it goes in as soon as she gets there, and then it wants water
    expect(screen.getByRole('button', { name: 'Water' })).toBeTruthy();
    const s = saves[saves.length - 1];
    expect(s.plots.filter(Boolean)).toEqual([{ k: 'carrot', s: 0, wet: false }]);
    expect(s.bag['seed:carrot']).toBe(1);
  });
  it('away from his garden the bag says the bed is back there', () => {
    setup({ ...there, bag: { 'seed:carrot': 1 } });
    press('Bag');
    expect(screen.getByText(w().bedHome)).toBeTruthy();
    expect(screen.queryByRole('button', { name: w().toBed })).toBeNull();
  });
});
