// The long story, one step after another, the way she'd do it with a thumb.
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Walk } from '@/components/fokus/Walk';
import { landsOf } from '@/fokus/walk/place';
import { casesOf } from '@/fokus/walk/saga';
import { freshWalk, type WalkSave } from '@/fokus/walk/save';

vi.mock('@/components/AppContext', async () => { const { en: s } = await import('@/i18n/en'); return { useApp: () => ({ s }) }; });
const TEXT = `== hill | A hill | sand | 320x300
needs 1
start 60,220
bus 60,120
item pebble | a pebble | pebbles
folk hen | The other hen | spyhen | 84,216 l
> Hello.
~ Hm.
hear hen : What a day.
job hen pebble 1 | One, for the road. | It's a lovely road.
prize 1 pinwheel 40,40 | It goes round.

== case pie | Who Ate the Pie?
goal Find out.
closed It was you.
lamp one hill 200,220 | A lamp
page 1 | Dear pie,
chapter crumbs | Crumbs
asks Busy? | No // Good. | Yes // Fine.
recap There were crumbs.
idle hen | Not my turn.
step hill look 66,232 | Look at the plate | the plate
> It's empty. | How sad {sad} // It is. | How clean // It is. // Very.
> [#sad] You were sad.
> [!#sad] You were not.
page 1
step hill find 66,232 44,226 | Find two crumbs | a crumb | clue
+ A crumb.
+ Another.
> Two crumbs.
step hill talk hen | Ask the hen
> I saw nothing.
step hill guess hen | Who was it?
> Think.
? Who?
a: The goat // No.
b: * Me // Yes. // You.
step hill tune hen 1 4 | Whistle
> Listen.
~ No.
+ Lovely.
step hill order hen | In order
> Three things.
a: First
b: Second
c: Third
~ Not like that.
+ That's how it was.
step hill bring hen pebble 1 | A pebble, please
> Have you got one?
+ Thanks.
step hill sit 60,230 2 | Sit down
> Nice.
step hill carry 66,232 90,250 | Bring a light
+ Careful.
~ It's out.
> It burns.
lamp one
`;
const D = '2031-02-01', garden = readFileSync('content/fokus/walk/garden.txt', 'utf8');
const lands = landsOf(garden, TEXT), cases = casesOf(TEXT);
let tick: FrameRequestCallback[] = [], at = 0;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] }); vi.setSystemTime(new Date(2031, 1, 1, 12));
  tick = []; at = 0;
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => { tick.push(f); return tick.length; });
  vi.stubGlobal('cancelAnimationFrame', () => { tick = []; });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(844);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); localStorage.clear(); });
const frames = (n: number) => act(() => { for (let i = 0; i < n; i++) { const t = tick; tick = []; at += 40; t.forEach((f) => f(at)); } });
const later = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const press = (name: string | RegExp) => { fireEvent.click(screen.getByRole('button', { name })); frames(8); };
const base: WalkSave = { ...freshWalk(D), place: 'hill', open: ['garden', 'hill'], been: ['garden', 'hill'], folk: { 'hill.hen': { met: true, done: 0 } } };
const from = (step: number | undefined, more: Partial<WalkSave> = {}, begin = false) => {
  const saves: WalkSave[] = [];
  render(<Walk lands={lands} cases={cases} begin={begin} her="" save={{ ...base, ...(step === undefined ? {} : { cases: { pie: { ch: 0, at: step, flags: [], lamps: [], pages: [] } } }), ...more }} onSave={(s) => saves.push(s)} day={D} onClose={() => undefined} scene={{ season: 'summer', hour: 12 }} />);
  frames(8);
  return () => saves[saves.length - 1]?.cases?.pie;
};

describe('the long story', () => {
  it('waits until she says that she has time, and lets her say no', () => {
    const now = from(undefined);
    later(5300);
    expect(screen.getByText('Busy?')).toBeTruthy();
    press('Yes'); expect(screen.getByText('Fine.')).toBeTruthy(); press('Next');
    expect(now()).toMatchObject({ no: 1, asked: D });
    expect(now()?.at).toBeUndefined();
    cleanup();
    const again = from(undefined);
    later(5300);
    press('No'); press('Next');
    expect(again()).toMatchObject({ at: 0 });
    expect(screen.getAllByText('Look at the plate').length).toBe(2); // what to do, and the button for it
  });
  it('begins at once when she has said yes indoors', () => {
    from(undefined, {}, true);
    expect(screen.getByText('Good.')).toBeTruthy();
  });
  it('remembers what she said, and gives her the page', () => {
    const now = from(0);
    press('Look at the plate'); press('How sad');
    expect(screen.getByText('It is.')).toBeTruthy(); press('Next');
    expect(screen.getByText('You were sad.')).toBeTruthy(); press('Next');
    expect(now()).toMatchObject({ at: 1, flags: ['sad'], pages: ['1'] });
    press('Your book');
    const book = within(screen.getByRole('dialog'));
    expect(book.getByText('Dear pie,')).toBeTruthy();
    expect(book.getByText('Find two crumbs')).toBeTruthy();
  });
  it('says the other thing to the other answer', () => {
    from(0); press('Look at the plate'); press('How clean'); press('Next'); expect(screen.getByText('Very.')).toBeTruthy(); press('Next'); expect(screen.getByText('You were not.')).toBeTruthy();
  });
  it('has her look for all of them', () => {
    const now = from(1);
    press('Look at a crumb'); press('Next'); press('Look at a crumb');
    expect(screen.getByText('Another.')).toBeTruthy(); press('Next'); press('Next');
    expect(now()?.at).toBe(2);
  });
  it('asks again after a wrong answer', () => {
    const now = from(3);
    press('Talk to The other hen'); press('Next'); press('The goat'); expect(screen.getByText('No.')).toBeTruthy(); press('Next');
    press('Me'); press('Next'); expect(screen.getByText('You.')).toBeTruthy(); press('Next');
    expect(now()?.at).toBe(4);
  });
  it('plays a tune, and takes it back only when it is right', () => {
    const now = from(4);
    press('Talk to The other hen'); press('Next');
    press('Note 1'); press('Note 2'); press('Note 1'); press('Note 4');
    expect(screen.getByText('Lovely.')).toBeTruthy(); press('Next');
    expect(now()?.at).toBe(5);
  });
  it('puts things in order', () => {
    const now = from(5);
    press('Talk to The other hen'); press('Next');
    press('Second'); press('First'); press('Second'); press('Third');
    expect(screen.getByText("That's how it was.")).toBeTruthy(); press('Next');
    expect(now()?.at).toBe(6);
  });
  it('takes what was asked for', () => {
    const now = from(6, { bag: { pebble: 1 } });
    press('Talk to The other hen'); press('Give a pebble'); expect(screen.getByText('Thanks.')).toBeTruthy(); press('Next');
    expect(now()?.at).toBe(7);
  });
  it('sits down for a while, and then goes on by itself', () => {
    const now = from(7);
    press(/^Look at/); later(1000); expect(screen.getByText('Nice.')).toBeTruthy(); later(4000);
    expect(now()?.at).toBe(8);
  });
  it('carries a flame, and lights the lamp; the chapter is over, and the book has it', () => {
    const now = from(8);
    press('Take a light'); press('Next');
    frames(4);
    fireEvent.keyDown(document, { key: 'd' }); frames(10); fireEvent.keyUp(document, { key: 'd' });
    fireEvent.keyDown(document, { key: 's' }); frames(12); fireEvent.keyUp(document, { key: 's' });
    expect(screen.getByText('It burns.')).toBeTruthy(); press('Next');
    expect(now()).toMatchObject({ ch: 1, lamps: ['one'], last: D });
    expect(now()?.at).toBeUndefined();
    press('Your book'); expect(within(screen.getByRole('dialog')).getByText('It was you.')).toBeTruthy(); expect(screen.getByText(/There were crumbs/)).toBeTruthy();
  });
  it('lets others be until it is their turn, and has somebody say something as she goes by', () => {
    from(8, { cases: { pie: { ch: 0, at: 8, flags: [], lamps: [], pages: [] } } });
    fireEvent.keyDown(document, { key: 'w' }); frames(6); fireEvent.keyUp(document, { key: 'w' }); fireEvent.keyDown(document, { key: 'd' }); frames(3); fireEvent.keyUp(document, { key: 'd' }); frames(8);
    press('Talk to The other hen'); expect(screen.getByText('Not my turn.')).toBeTruthy(); press('Next');
    later(11_000); expect(screen.getByText('What a day.')).toBeTruthy();
  });
  it('has something small for her to do every day, and puts something up for it', () => {
    from(undefined, { bag: { pebble: 1 }, cases: { pie: { ch: 1, flags: [], lamps: ['one'], pages: [], last: D } } });
    press('Your book'); expect(screen.getByText('The other hen, A hill: a pebble')).toBeTruthy(); press('Close');
    press('Talk to The other hen'); press('Give a pebble'); expect(screen.getByText("It's a lovely road.")).toBeTruthy(); press('Next');
    expect(screen.getByText('It goes round.')).toBeTruthy(); press('Next');
    press('Talk to The other hen'); expect(screen.getByText('Hm.')).toBeTruthy();
  });
});
