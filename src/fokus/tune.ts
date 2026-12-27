import { soundOn, withAudio } from '@/lib/sound';

// What plays under a film. One cello, very slowly, made here from two strings
// and a wooden box; it stops the moment that anybody sneezes.

export interface Tune {
  /** a new picture: a written sound in it is the end of the music */
  shot(sfx?: string, slow?: boolean): void;
  /** don't wait for anything */
  play(): void;
  pause(on: boolean): void;
  stop(): void;
}
/** semitones from the open D, and how many beats: written for this, in D minor */
const LINE: [number, number][] = [[0, 3], [7, 2], [8, 1], [7, 3], [3, 3], [5, 2], [3, 1], [2, 4.5], [-2, 1.5], [0, 3], [10, 2], [8, 1], [7, 2], [5, 1], [3, 3], [2, 2], [-1, 1], [0, 6]];
const BEAT = 0.74;
/** what makes a sad tune stop being one */
const MAJOR: Record<number, number> = { 3: 4, 8: 9, 10: 11 };
const D = 73.42;

export function filmTune(kind: 'cello' | 'chimes'): Tune {
  const chimes = kind === 'chimes';
  const beat = chimes ? BEAT * 0.62 : BEAT;
  let a: AudioContext | null = null;
  let out: GainNode | null = null;
  let live: AudioScheduledSourceNode[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let gone = false;
  let at = 0;
  let next = 0;

  const note = (f: number, t: number, d: number) => {
    if (!a || !out) return;
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.5, t + Math.min(0.42, d * 0.3)); // a bow takes its time
    g.gain.linearRampToValueAtTime(0.34, t + d * 0.75);
    g.gain.linearRampToValueAtTime(0.0001, t + d + 0.18);
    const body = a.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.setValueAtTime(500, t);
    body.frequency.linearRampToValueAtTime(1500, t + d * 0.4);
    body.frequency.linearRampToValueAtTime(700, t + d);
    const box = a.createBiquadFilter();
    box.type = 'peaking';
    box.frequency.value = 260;
    box.gain.value = 7;
    const shake = a.createOscillator();
    const deep = a.createGain();
    shake.frequency.value = 5.3;
    deep.gain.setValueAtTime(0, t);
    deep.gain.linearRampToValueAtTime(11, t + Math.min(1, d * 0.6));
    shake.connect(deep);
    for (const [type, m, v, off] of [['sawtooth', 1, 0.3, -3], ['sawtooth', 1, 0.24, 4], ['triangle', 2, 0.2, 0]] as [OscillatorType, number, number, number][]) {
      const o = a.createOscillator();
      const og = a.createGain();
      o.type = type;
      o.frequency.value = f * m;
      o.detune.value = off;
      og.gain.value = v;
      deep.connect(o.detune);
      o.connect(og).connect(body);
      o.start(t);
      o.stop(t + d + 0.25);
      live.push(o);
    }
    shake.start(t);
    shake.stop(t + d + 0.25);
    live.push(shake);
    body.connect(box).connect(g).connect(out);
  };
  /** the same tune, wound up, and in a better mood */
  const chime = (n: number, t: number, v = 1) => {
    if (!a || !out) return;
    const f = D * 8 * 2 ** (n / 12);
    for (const [m, vol, d] of [[1, 0.34, 1.9], [2.01, 0.1, 1.1], [5.4, 0.05, 0.25]]) {
      const o = a.createOscillator();
      const g = a.createGain();
      o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + d + 0.05);
      live.push(o);
    }
  };
  const more = () => {
    if (gone || !a) return;
    if (!soundOn()) return hush();
    if (a.state === 'running') {
      next = Math.max(next, a.currentTime + 0.05);
      while (next < a.currentTime + 1.2) {
        const [n, b] = LINE[at++ % LINE.length];
        if (chimes) {
          const m = MAJOR[((n % 12) + 12) % 12] ?? n;
          const up = n - (((n % 12) + 12) % 12) + m;
          chime(up, next);
          // the comb goes round underneath
          for (let k = 0; k < b * 2; k++) chime([-12, -5, -8, -5][k % 4] + (at % 6 > 3 ? 5 : 0), next + (k * beat) / 2, 0.36);
          next += b * beat;
          continue;
        }
        // an octave up, where a phone can hear it too, with the low string under it
        note(D * 2 * 2 ** (n / 12), next, b * BEAT);
        if (b >= 3) note(D * 2 ** ((n > 4 ? n - 12 : n) / 12), next, b * BEAT);
        next += b * BEAT;
      }
      live = live.slice(-60);
    }
    timer = setTimeout(more, 300);
  };
  const hush = () => {
    clearTimeout(timer);
    timer = undefined;
    if (a && out) {
      const t = a.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + 0.09);
    }
    live.forEach((o) => { try { o.stop((a?.currentTime ?? 0) + 0.12); } catch { /* it had already finished */ } });
    live = [];
  };
  const begin = () => withAudio((ctx) => {
    a = ctx;
    out = ctx.createGain();
    out.gain.value = 0.32;
    out.connect(ctx.destination);
    more();
  });
  return {
    shot(sfx, slow) {
      if (chimes) return; // nobody stops this one
      if (slow && !sfx && !gone && !a) begin(); // it only plays when time goes slowly
      if (!sfx) return;
      if (a) { hush(); gone = true; }
      if (/^A+H*TCHOO/i.test(sfx)) setTimeout(sneeze, 350);
    },
    play() { if (!gone && !a) begin(); },
    pause(on) {
      if (gone) return;
      if (on) { hush(); return; }
      if (!out || !a) return;
      out.gain.cancelScheduledValues(a.currentTime);
      out.gain.setValueAtTime(0.32, a.currentTime);
      next = 0;
      more();
    },
    stop() { hush(); gone = true; },
  };
}

/** small, wet and very important */
export function sneeze() {
  withAudio((a, tone, noise) => {
    tone(a, { f: 640, to: 980, t: 0.24, dur: 0.28, type: 'triangle', vol: 0.06, atk: 0.12 });
    noise(a, { dur: 0.26, freq: 3400, q: 0.5, vol: 0.34, at: 0.3 });
    tone(a, { f: 900, to: 300, t: 0.2, dur: 0.24, type: 'triangle', vol: 0.12, at: 0.31 });
  });
}
