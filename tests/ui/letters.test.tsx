import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/components/AppContext';
import { Nav } from '@/components/Chrome';
import { FokusTools } from '@/components/fokus/FokusTools';
import { CapsuleDay } from '@/components/letters/LettersCard';
import { LettersScreen } from '@/components/letters/LettersScreen';
import { AR, EN } from '@/components/letters/words';
import { UsScreen } from '@/components/screens/UsScreen';
import { randomId } from '@/lib/crypto';
import { addDays, todayLocal } from '@/lib/dates';
import { capsules, openedBy, saveNote, sealedFor, sealLetter, setCapsule, written } from '@/lib/letters';
import { meter } from '@/lib/meter';
import type { Meta } from '@/lib/session';
import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { pair } from '../fake-server';

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.useRealTimers(); });
const click = (el: Element) => act(async () => void fireEvent.click(el));
const button = (name: RegExp | string) => screen.getByRole('button', { name });
const meta = (role: Role) => ({ v: 1, role, mode: 'cloud', salt: '', check: { iv: '', ct: '' } }) as Meta;
function Where() { return <output data-testid="tab">{useApp().tab}</output>; }
async function show(vault: Vault, role: Role, what: React.ReactNode = <><LettersScreen /><Nav /><Where /></>) {
  cleanup();
  const prefsId = await vault.idFor('prefs', 'shared');
  render(<AppProvider vault={vault} meta={meta(role)} prefsId={prefsId}>{what}</AppProvider>);
}
const today = todayLocal();

describe('letters', () => {
  it('he writes one, it saves itself, he seals it, and her phone rings without saying why', async () => {
    const { him, her, server } = await pair();
    await show(him, 'partner');
    await click(button('Write a letter'));
    await click(button(EN.ideas.sleep));
    const box = screen.getByRole('textbox', { name: 'The letter' });
    await act(async () => void fireEvent.change(box, { target: { value: 'half a' } }));
    await waitFor(() => expect(written(him)[0]?.text).toBe('half a'));
    expect(written(him)[0].sealed).toBeUndefined();
    await act(async () => void fireEvent.change(box, { target: { value: 'half a thought, finished' } }));
    await click(button('Seal it'));
    await waitFor(() => expect(written(him)[0].sealed).toBeTruthy());
    expect(written(him)[0].text).toBe('half a thought, finished');
    await waitFor(() => expect(server.notified).toHaveLength(1));
    const ring = him.list('signal')[0].data;
    expect(ring).toEqual({ code: 'letters', at: ring.at, from: 'partner' });
    await him.sync(); await her.sync();
    expect(sealedFor(her)).toHaveLength(1);
    // five in one evening ring once
    const n = server.notified.length;
    await click(await screen.findByRole('button', { name: 'Skip' }));
    await click(button('Write a letter'));
    await act(async () => { fireEvent.change(screen.getByRole('textbox', { name: 'On the envelope' }), { target: { value: 'Open on a Tuesday' } }); fireEvent.change(screen.getByRole('textbox', { name: 'The letter' }), { target: { value: 'two' } }); });
    await click(button('Seal it'));
    await waitFor(() => expect(written(him).filter((l) => l.sealed)).toHaveLength(2));
    expect(server.notified).toHaveLength(n);
  });

  it('leaving the desk in the middle of a word keeps the word', async () => {
    const { him } = await pair();
    await show(him, 'partner');
    await click(button('Write a letter'));
    await act(async () => void fireEvent.change(screen.getByRole('textbox', { name: 'The letter' }), { target: { value: 'unfinis' } }));
    await click(button('Close'));
    await waitFor(() => expect(written(him)[0]?.text).toBe('unfinis'));
    await click(button(/No envelope yet/));
    expect((screen.getByRole('textbox', { name: 'The letter' }) as HTMLTextAreaElement).value).toBe('unfinis');
  });

  it('she needs six taps, knows what they mean before the first one, and then he knows too', async () => {
    const { him, her, server } = await pair();
    await sealLetter(him, randomId(), { idea: 'angry', label: EN.ideas.angry, text: 'a word nobody has seen' });
    await him.sync(); await her.sync();
    await show(her, 'tracker', <><UsScreen /><Nav /><Where /></>);
    expect(screen.getAllByText('Something new').length).toBeGreaterThan(0);
    await click(button(/Letters from Ata/));
    expect(screen.getByTestId('tab').textContent).toBe('letters');
    await show(her, 'tracker');
    await show(her, 'tracker', <Nav />);
    expect(screen.queryByText('Something new')).toBeNull(); // she has looked in the drawer
    await show(her, 'tracker');
    await click(button(`${EN.ideas.angry}. Sealed`));
    expect(screen.getByText(/can’t be sealed again, and Ata will know/)).toBeTruthy();
    for (const n of [1, 2, 3, 4, 5]) await click(button(`Break the seal, ${n} of 6`));
    await click(button('Not yet')); // changed her mind
    expect(openedBy(her)).toHaveLength(0);
    await click(button(`${EN.ideas.angry}. Sealed`));
    for (const n of [1, 2, 3, 4, 5]) { await click(button(`Break the seal, ${n} of 6`)); expect(document.querySelectorAll('.lt-stage .lt-crack')).toHaveLength(n); }
    expect(document.body.innerHTML).not.toContain('nobody has seen');
    expect(server.notified).toHaveLength(0);
    await click(button('Break the seal, 6 of 6'));
    expect(await screen.findByText('a word nobody has seen')).toBeTruthy();
    expect(screen.getByText(/Ata knows you’ve read this/)).toBeTruthy();
    await waitFor(() => expect(server.notified).toHaveLength(1));
    const rings = her.list('signal');
    expect(rings).toHaveLength(1);
    expect(Object.keys(rings[0].data).sort()).toEqual(['at', 'code', 'from']);
    expect(meter(rings.map((x) => x.data), 10).points).toBe(0);
    await click(button('Put it away'));
    await click(button(`Read again: ${EN.ideas.angry}`));
    expect(screen.getByText('a word nobody has seen')).toBeTruthy();
    expect(server.notified).toHaveLength(1);
    await her.sync(); await him.sync();
    await show(him, 'partner', <UsScreen />);
    expect(screen.getByText('She opened one of your letters.')).toBeTruthy();
    await show(him, 'partner');
    await click(button(/She read it on/));
    expect(screen.queryByText('Take it back and rewrite')).toBeNull();
  });

  it('he puts a day on one: it holds until then, and that day it opens without being touched', async () => {
    const { him, her, server } = await pair(), on = addDays(today, 20);
    await show(him, 'partner');
    await click(button('Write a letter'));
    await act(async () => { fireEvent.change(screen.getByRole('textbox', { name: 'On the envelope' }), { target: { value: 'For a Friday' } }); fireEvent.change(screen.getByRole('textbox', { name: 'The letter' }), { target: { value: 'hello from before' } }); });
    const day = screen.getByLabelText(EN.onDay);
    await act(async () => void fireEvent.change(day, { target: { value: today } }));
    expect(screen.getByText('Pick a day after today.')).toBeTruthy();
    expect((button('Seal it') as HTMLButtonElement).disabled).toBe(true);
    await act(async () => void fireEvent.change(day, { target: { value: on } }));
    await click(button('Seal it'));
    await waitFor(() => expect(written(him)[0]).toMatchObject({ on }));
    await him.sync(); await her.sync();
    await show(her, 'tracker');
    await click(button(/For a Friday\. Sealed\. Opens by itself on/));
    for (let i = 0; i < 9; i++) await click(button('Try the seal'));
    expect(EN.wait).toContain(document.querySelector('.lt-say p')!.textContent);
    expect(openedBy(her)).toHaveLength(0);
    cleanup();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${on}T09:00:00`) });
    const n = server.notified.length;
    await show(her, 'tracker', <><CapsuleDay /><Nav /></>);
    expect(screen.getByText(EN.letterDayText)).toBeTruthy();
    await show(him, 'partner');
    expect(screen.getByText(/The seal broke by itself on .*Not read yet/)).toBeTruthy();
    await click(button(/The seal broke by itself/));
    expect(screen.queryByText('Take it back and rewrite')).toBeNull();
    await show(her, 'tracker');
    expect(await screen.findByText('Its day came, and the seal broke by itself.')).toBeTruthy(); // nobody tapped
    expect(document.body.innerHTML).not.toContain('hello from before');
    expect(openedBy(her)).toHaveLength(0);
    await click(button('Read it'));
    expect(await screen.findByText('hello from before')).toBeTruthy();
    await waitFor(() => expect(server.notified).toHaveLength(n + 1));
    await show(her, 'tracker', <CapsuleDay />);
    expect(screen.queryByText(EN.letterDayText)).toBeNull();
  });

  it('nothing of it turns up among the notes that Foküs finds', async () => {
    const { him } = await pair();
    await sealLetter(him, randomId(), { label: 'Open me', text: 'private words' });
    await setCapsule(him, 'partner', today);
    await saveNote(him, capsules(him)[0].id, 'partner', 'capsule words', true);
    await show(him, 'partner', <FokusTools />);
    expect(document.body.textContent).not.toMatch(/private words|capsule words/);
  });

  it('she doesn’t see an empty drawer before there is anything in it', async () => {
    const { her } = await pair();
    await show(her, 'tracker', <UsScreen />);
    expect(screen.queryByText('Letters from Ata')).toBeNull();
  });
});

describe('the capsule', () => {
  it('goes from an empty hole to two notes, shut', async () => {
    const { him, her } = await pair();
    await show(him, 'partner');
    await click(button('Get the shovel'));
    await waitFor(() => expect(capsules(him)).toHaveLength(1));
    await click(await screen.findByRole('button', { name: 'Write your note' }));
    await act(async () => void fireEvent.change(screen.getByRole('textbox'), { target: { value: 'from him' } }));
    await click(button('Put it in'));
    await waitFor(() => expect(capsules(him)[0].notes.partner?.sealed).toBeTruthy());
    await him.sync(); await her.sync();
    await show(her, 'tracker');
    expect(screen.getByText('Ata has put a note in. There’s room for yours.')).toBeTruthy();
    expect(document.body.innerHTML).not.toContain('from him');
    await click(button('Write your note'));
    await act(async () => void fireEvent.change(screen.getByRole('textbox'), { target: { value: 'from her' } }));
    await click(button('Put it in'));
    expect(await screen.findByText(/36[56] days to go/)).toBeTruthy();
    await click(button('Knock on it'));
    expect(document.querySelector('.lt-line')!.textContent).toBe('No.');
    expect(document.body.innerHTML).not.toMatch(/from her|from him/);
    expect(await screen.findByText('Your note is stored on both sides.')).toBeTruthy();
  });

  it('opens a year later, his note first for her, and stays readable', async () => {
    const { him, her } = await pair();
    const y = Number(today.slice(0, 4)) - 1, then = today.endsWith('02-29') ? `${y}-02-28` : `${y}${today.slice(4)}`;
    await setCapsule(him, 'partner', then);
    const id = capsules(him)[0].id;
    await saveNote(him, id, 'partner', 'from him', true); await saveNote(him, id, 'tracker', 'from her', true);
    await him.sync(); await her.sync();
    await show(her, 'tracker', <><CapsuleDay /><Nav /><Where /></>);
    expect(screen.getByText('Something new')).toBeTruthy();
    await click(button('Take me there')); expect(screen.getByTestId('tab').textContent).toBe('letters');
    await show(her, 'tracker');
    expect(screen.getByText('It came up by itself')).toBeTruthy();
    expect(document.body.innerHTML).not.toMatch(/from her|from him/);
    await click(button('Read the notes'));
    const papers = within(screen.getByRole('dialog')).getAllByRole('article');
    expect(papers.map((p) => p.textContent)).toEqual(['Ata, a year agofrom him', 'Rima, a year agofrom her']);
    await click(button('Put it away'));
    expect(button('Read the notes again')).toBeTruthy();
    await click(button('Bury the next one')); await click(button('Get the shovel'));
    await waitFor(() => expect(capsules(her)).toHaveLength(2));
    expect(screen.getByRole('button', { name: `Capsule of ${then.slice(0, 4)}` })).toBeTruthy();
  });
});

it('says everything in both languages', () => {
  const shape = (x: object): unknown => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Array.isArray(v) ? v.length : typeof v === 'object' ? shape(v) : (String(v).match(/\{\w+\}/g) ?? []).sort().join()]));
  expect(shape(AR)).toEqual(shape(EN));
});
