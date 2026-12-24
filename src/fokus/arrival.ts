import type { FlashEngine } from './stage/flash';
import { Film } from './stage/player';
import { parseShot } from './stage/shots';

// The evening he comes back. A knock, a door, a dusty fox with a suitcase.
// It plays once, before she has ever seen his home. Like the teller it knows
// nothing about the app around it, so a preview page can show the same thing.

/** what he says through the door, if she asks first */
export const WHO = [
  'It’s me.',
  'You know. ME. White. Four paws. One arm’s a bit complicated.',
  'It’s a very long story, and I’d like to tell it sitting down.',
];
export const KNOCK = 'Knock, knock.';
export const HELLO: { shot: string; says: string; her: string }[] = [
  { shot: 'doorstep mid | u:idle@0,0.35 | - | suitcase@0.62,0.55%0.72 |', says: 'I’m late. I know.', her: 'Foküs?!' },
  { shot: 'doorstep fox | u:sad@0,0.35 | - | suitcase@0.62,0.55%0.72 |', says: 'I’ve brought my things. It’s mostly one sock.', her: 'Where have you BEEN?' },
  { shot: 'doorstep eyes | u:stare@0,0.35 | - | - |', says: 'I’ve got a lot to tell you. May I come in?', her: '' },
];
export const ANSWERS = { tell: 'Come in. Start at the beginning.', rest: 'Come in. Get warm first.' };
const DOOR = 'doorstep mid | - | - | shutdoor@0,1.0 |';

interface Opts {
  /** absent on phones without 3D: the words still work */
  engine?: () => FlashEngine;
  /** a picture to show instead, by step */
  still?: (step: number) => string;
  reduced: boolean;
  knock?: () => void;
  open?: () => void;
  /** she let him in; true if she wants the story straight away */
  onIn: (tell: boolean) => void;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export class Arrival {
  private film: Film | null = null;
  private view = el('div', 'fk-door-view');
  private words = el('p', 'fk-door-says');
  private row = el('div', 'fk-row fk-door-row');
  private again: ReturnType<typeof setInterval> | undefined;
  private asked = 0;

  constructor(private root: HTMLElement, private o: Opts) {
    root.classList.add('fk-door');
    this.words.setAttribute('aria-live', 'polite');
    const foot = el('div', 'fk-door-foot');
    foot.append(this.words, this.row);
    root.replaceChildren(this.view, foot);
    this.knock();
  }

  private button(text: string, on: () => void, main = true) {
    const b = el('button', `fk-b${main ? ' fk-main' : ''}`, text);
    b.type = 'button';
    b.onclick = on;
    return b;
  }
  private show(line: string, step: number) {
    this.film?.stop();
    this.film = null;
    if (!this.o.engine) {
      const src = this.o.still?.(step);
      if (src) {
        const i = el('img');
        i.src = src;
        i.alt = '';
        this.view.replaceChildren(i);
      }
      return;
    }
    let c = this.view.querySelector('canvas');
    if (!c) {
      c = el('canvas');
      c.setAttribute('role', 'img');
      this.view.append(c);
    }
    c.setAttribute('aria-label', step ? 'Foküs, covered in dust, on the doorstep' : 'The front door, shut');
    const w = this.view.clientWidth || 360;
    const h = this.view.clientHeight || 520;
    const ratio = Math.min(1.5, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
    const shot = parseShot(line);
    // the door doesn't move, and some people don't want him to either
    if (!step || this.o.reduced) {
      const e = this.o.engine();
      c.width = Math.round(w * ratio);
      c.height = Math.round(h * ratio);
      e.size(c.width, c.height);
      e.load(shot);
      e.step(0.016, 1, step ? 0.5 : 0);
      c.getContext('2d')?.drawImage(e.canvas, 0, 0);
      return;
    }
    this.film = new Film(this.o.engine(), c, [shot], { width: w, height: h, ratio, clean: true, hold: true });
    this.film.start();
  }

  private rap() {
    if (typeof document !== 'undefined' && document.hidden) return;
    this.view.classList.remove('fk-rap');
    void this.view.offsetWidth; // so that the same shake can start again
    this.view.classList.add('fk-rap');
    this.o.knock?.();
  }
  private knock() {
    this.show(DOOR, 0);
    this.words.textContent = KNOCK;
    const ask = this.button('Who is it?', () => {
      this.words.textContent = `“${WHO[this.asked++]}”`;
      if (this.asked === WHO.length) ask.remove();
    }, false);
    const open = this.button('Open the door', () => {
      clearInterval(this.again);
      this.o.open?.();
      this.hello(0);
    });
    this.row.replaceChildren(open, ask);
    this.rap();
    this.again = setInterval(() => this.rap(), 6000);
  }

  private hello(i: number) {
    const x = HELLO[i];
    if (!i) this.view.classList.add('fk-opened');
    this.view.classList.remove('fk-rap');
    this.show(x.shot, i + 1);
    this.words.textContent = `“${x.says}”`;
    if (x.her) this.row.replaceChildren(this.button(x.her, () => this.hello(i + 1)));
    else this.row.replaceChildren(this.button(ANSWERS.tell, () => this.o.onIn(true)), this.button(ANSWERS.rest, () => this.o.onIn(false), false));
    this.row.querySelector('button')?.focus({ preventScroll: true });
  }

  dispose() {
    clearInterval(this.again);
    this.film?.stop();
    this.film = null;
    this.root.replaceChildren();
    this.root.classList.remove('fk-door');
  }
}
