import type { FlashEngine } from './stage/flash';
import { Film, paintStill } from './stage/player';
import type { Shot } from './stage/shots';
import type { Tale } from './stories';

// Tells one tale from start to finish inside any element: she asks, he says
// what it reminds him of, the memory plays as a comic page, slides or a film,
// she decides something halfway, and he looks her in the eye and says what he
// learnt. No framework in here, so the page and the app share it.

export interface TellerWords { tell: string; next: string; back: string; pause: string; play: string; again: string; other: string; kept: string; close: string }
export const TELLER_WORDS: TellerWords = { tell: 'Tell me', next: 'Next', back: 'Back', pause: 'Pause', play: 'Play', again: 'Tell it again', other: 'What if I had said the other thing?', kept: 'He kept a souvenir', close: 'Close' };

interface Opts {
  engine: () => FlashEngine;
  reduced: boolean;
  her?: string;
  words?: Partial<TellerWords>;
  onChoice?: (tale: Tale, i: number) => void;
  onDone?: (tale: Tale, choice: number) => void;
  onClose?: () => void;
}

const scene = (o: Partial<Shot> & Pick<Shot, 'cam'>, clip: string, cap = ''): Shot => ({ set: 'den', fox: { x: 0, clip: clip as never, armor: false, sword: false, shield: false }, cast: [], props: [], cap, ...o }) as Shot;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class Teller {
  private film: Film | null = null;
  private dead = false;
  private run = 0;
  private w: TellerWords;
  private ratio = Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
  /** pictures that are painted once can afford more pixels than moving ones */
  private fine = Math.min(3, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);

  constructor(private root: HTMLElement, private tale: Tale, private o: Opts) {
    this.w = { ...TELLER_WORDS, ...o.words };
    root.classList.add('fk-tale', `fk-${tale.format}`);
    this.open();
  }

  private stop() {
    this.film?.stop();
    this.film = null;
  }
  private button(text: string, on: () => void, cls = '') {
    const b = el('button', `fk-b ${cls}`, text);
    b.type = 'button';
    b.onclick = on;
    return b;
  }
  private canvas(parent: HTMLElement, label: string) {
    const c = el('canvas');
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', label);
    parent.append(c);
    return c;
  }
  private bring(e: HTMLElement) {
    e.scrollIntoView({ block: 'nearest', behavior: this.o.reduced ? 'auto' : 'smooth' });
  }
  /** a live picture that keeps moving */
  private live(c: HTMLCanvasElement, shots: Shot[], more: { clean?: boolean; hold?: boolean; onShot?: (i: number) => void; onEnd?: () => void }) {
    this.stop();
    const w = c.clientWidth || 340;
    const h = c.clientHeight || 260;
    if (this.o.reduced && more.hold) {
      const e = this.o.engine();
      const k = Math.min(1.5, this.ratio);
      c.width = w * k;
      c.height = h * k;
      e.size(c.width, c.height);
      e.load(shots[0]);
      e.step(0.016, 1, 1);
      c.getContext('2d')?.drawImage(e.canvas, 0, 0, c.width, c.height);
      more.onShot?.(0);
      more.onEnd?.();
      return null;
    }
    const f = new Film(this.o.engine(), c, shots, { width: w, height: h, ratio: Math.min(1.5, this.ratio), ...more });
    this.film = f;
    f.start();
    return f;
  }

  // ---------------------------------------------------------------- she asks
  private open() {
    this.run++;
    this.stop();
    this.root.replaceChildren();
    const box = el('div', 'fk-stage fk-open');
    const c = this.canvas(box, 'Foküs sitting at home, listening');
    const talk = el('div', 'fk-talk');
    const her = el('p', 'fk-her', this.tale.ask);
    const his = el('p', 'fk-his', this.tale.lead);
    talk.append(her, his);
    box.append(talk);
    const go = this.button(this.w.tell, () => this.memory(), 'fk-main');
    const row = el('div', 'fk-row');
    row.append(go);
    this.root.append(box, row);
    const listen = [scene({ cam: 'fox' }, 'listen')];
    this.live(c, listen, { clean: true, hold: true });
  }

  // ---------------------------------------------------------------- what he remembers
  private async memory() {
    const run = ++this.run;
    const ok = () => !this.dead && run === this.run;
    this.stop();
    this.root.replaceChildren();
    const title = el('h3', 'fk-title', this.tale.title);
    const body = el('div', 'fk-body');
    this.root.append(title, body);
    this.bring(title);
    const show = this.tale.format === 'comic' ? this.comic : this.tale.format === 'film' && !this.o.reduced ? this.movie : this.slides;
    await show.call(this, body, this.tale.shots, ok);
    if (!ok()) return;
    let pick = 0;
    if (this.tale.question) {
      pick = await this.decide(body);
      if (!ok()) return;
      this.o.onChoice?.(this.tale, pick);
    }
    const rest = [...(this.tale.choices[pick]?.shots ?? []), ...this.tale.end];
    if (rest.length) await show.call(this, body, rest, ok);
    if (ok()) this.eyes(body, pick);
  }

  private decide(body: HTMLElement): Promise<number> {
    return new Promise((done) => {
      const q = el('div', 'fk-ask');
      q.append(el('p', '', this.tale.question));
      const row = el('div', 'fk-row');
      this.tale.choices.forEach((c, i) =>
        row.append(this.button(c.label, () => {
          q.replaceChildren(el('p', 'fk-picked', c.label));
          done(i);
        }, 'fk-main')),
      );
      q.append(row);
      body.append(q);
      this.bring(q);
    });
  }

  private async comic(body: HTMLElement, shots: Shot[], ok: () => boolean) {
    const page = el('div', 'fk-page');
    body.append(page);
    const wide: Record<number, number[]> = { 3: [3, 2, 1], 4: [2, 1, 1, 2], 5: [2, 1, 1, 2, 3], 6: [2, 1, 1, 2, 2, 1], 7: [3, 1, 2, 2, 1, 1, 2] };
    const pat = wide[shots.length] ?? shots.map((_, i) => (i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1));
    for (let i = 0; i < shots.length; i++) {
      const f = el('figure', `fk-w${pat[i]}`);
      const c = this.canvas(f, shots[i].cap);
      f.append(el('figcaption', '', shots[i].cap));
      page.append(f);
      paintStill(this.o.engine(), c, shots[i], 'comic', c.clientWidth || 300, c.clientHeight || 250, this.fine);
      f.classList.add('fk-in');
      if (i === 0) this.bring(page);
      await pause(this.o.reduced ? 0 : 90);
      if (!ok()) return;
    }
  }

  private slides(body: HTMLElement, shots: Shot[], ok: () => boolean): Promise<void> {
    return new Promise((done) => {
      // the last picture stays up while she decides, then makes room
      body.querySelectorAll('.fk-card').forEach((c) => c.classList.add('fk-old'));
      const card = el('div', 'fk-card');
      const holder = el('div', 'fk-photo');
      const cap = el('p', 'fk-cap');
      cap.setAttribute('aria-live', 'polite');
      card.append(holder, cap);
      const row = el('div', 'fk-row fk-nav');
      const back = this.button(this.w.back, () => go(at - 1));
      const next = this.button(this.w.next, () => go(at + 1), 'fk-main');
      const count = el('span', 'fk-count');
      row.append(back, count, next);
      body.append(card, row);
      let at = -1;
      const go = (i: number) => {
        if (!ok() || i < 0) return;
        if (i >= shots.length) {
          row.remove();
          done();
          return;
        }
        const on = i > at;
        at = i;
        const c = this.canvas(holder, shots[i].cap);
        c.className = on ? 'fk-from-r' : 'fk-from-l';
        paintStill(this.o.engine(), c, shots[i], 'slides', holder.clientWidth || 340, holder.clientHeight || 260, this.fine);
        while (holder.children.length > 2) holder.firstElementChild!.remove();
        cap.textContent = shots[i].cap;
        count.textContent = `${i + 1} / ${shots.length}`;
        back.disabled = i === 0;
      };
      let x0: number | null = null;
      card.onpointerdown = (e) => (x0 = e.clientX);
      card.onpointerup = (e) => {
        if (x0 == null) return;
        const d = e.clientX - x0;
        x0 = null;
        if (Math.abs(d) > 40) go(at + (d < 0 ? 1 : -1));
      };
      go(0);
      this.bring(card);
    });
  }

  private movie(body: HTMLElement, shots: Shot[], ok: () => boolean): Promise<void> {
    return new Promise((done) => {
      const box = el('div', 'fk-stage fk-screen');
      const c = this.canvas(box, this.tale.title);
      const cap = el('p', 'fk-sub');
      cap.setAttribute('aria-live', 'polite');
      box.append(cap);
      const row = el('div', 'fk-row fk-nav');
      body.append(box, row);
      const rest = () => paintStill(this.o.engine(), c, shots[shots.length - 1], 'film', c.clientWidth, c.clientHeight, Math.min(1.5, this.ratio));
      const f = this.live(c, shots, {
        onShot: (i) => (cap.textContent = shots[i].cap),
        onEnd: () => {
          row.remove();
          rest();
          if (ok()) done();
        },
      })!;
      const jump = (d: number) => {
        const i = f.index + d;
        if (i >= shots.length) {
          f.stop();
          row.remove();
          rest();
          done();
        } else f.go(Math.max(0, i));
      };
      const hold = this.button(this.w.pause, () => {
        f.paused = !f.paused;
        hold.textContent = f.paused ? this.w.play : this.w.pause;
      });
      row.append(this.button(this.w.back, () => jump(-1)), hold, this.button(this.w.next, () => jump(1), 'fk-main'));
      this.bring(box);
    });
  }

  // ---------------------------------------------------------------- he looks at her
  private eyes(body: HTMLElement, pick: number) {
    const box = el('div', 'fk-stage fk-eyes');
    const c = this.canvas(box, 'Foküs looking straight at you');
    const line = el('p', 'fk-moral', this.tale.moral);
    line.setAttribute('aria-live', 'polite');
    box.append(line);
    body.append(box);
    this.bring(box);
    const at = { slow: 3.4, crash: 3.4, creep: 5.0, wrong: 4.6, late: 5.0, tilt: 4.4 }[this.tale.zoom];
    const f = this.live(c, [scene({ cam: 'eyes', zoom: this.tale.zoom }, 'stare')], { clean: true, hold: true });
    const run = this.run;
    // the words wait for the camera, however slow the phone is
    const wait = setInterval(() => {
      if (this.dead || run !== this.run) return clearInterval(wait);
      if (f && f.time < at) return;
      clearInterval(wait);
      line.classList.add('fk-in');
      const row = el('div', 'fk-row fk-last');
      const kept = el('p', 'fk-kept', `${this.w.kept}: “${this.tale.trophy.name}”`);
      row.append(this.button(this.w.again, () => this.memory()));
      if (this.o.onClose) row.append(this.button(this.w.close, () => this.o.onClose!()));
      setTimeout(() => {
        if (this.dead || run !== this.run) return;
        body.append(kept, row);
        this.o.onDone?.(this.tale, pick);
      }, this.o.reduced ? 0 : 1800);
    }, 120);
  }

  dispose() {
    this.dead = true;
    this.stop();
    this.root.replaceChildren();
    this.root.classList.remove('fk-tale', `fk-${this.tale.format}`);
  }
}
