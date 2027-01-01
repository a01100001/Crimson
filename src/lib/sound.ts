// Tiny synthesized sound effects (Web Audio, no audio files to download).
// One global switch turns every sound off. Sounds are quiet, short, and never
// start before the first tap (browsers require a user gesture anyway).
// With "reduce motion" on, sounds default to off too; her switch wins.

import { hush, speak } from './voice';
import { forEffects, wake } from '@/lib/audio-session';

export type Sfx = 'pop' | 'chime' | 'drip' | 'heart' | 'kiss' | 'tick' | 'ding' | 'whoosh' | 'thump' | 'noir' | 'knock' | 'oh' | 'off' | 'slam' | 'sorry';

const KEY = 'dg-sound';

export function soundSetting(): 'on' | 'off' | 'auto' {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'on' || v === 'off' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

export function setSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
  if (!on) void ctx?.suspend().catch(() => undefined);
}

export function soundOn(): boolean {
  const v = soundSetting();
  if (v !== 'auto') return v === 'on';
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Call it from the tap itself: some phones only let sound begin there. */
export function wakeSound(): void {
  if (soundOn()) audio();
}

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    // On iPhone this makes the ring/silent switch mute us, like other app sounds.
    forEffects();
    ctx = new AC();
  }
  wake(ctx);
  return ctx;
}

function tone(a: AudioContext, o: { f: number; to?: number; t?: number; dur: number; type?: OscillatorType; vol?: number; at?: number; atk?: number }) {
  const t0 = a.currentTime + (o.at ?? 0);
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.f, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + (o.t ?? o.dur));
  const v = o.vol ?? 0.12;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(v, t0 + (o.atk ?? Math.min(0.02, o.dur / 4)));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + o.dur + 0.05);
}

function noise(a: AudioContext, o: { dur: number; freq: number; q?: number; vol?: number; at?: number }) {
  const t0 = a.currentTime + (o.at ?? 0);
  const len = Math.ceil(a.sampleRate * o.dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = o.freq;
  f.Q.value = o.q ?? 1;
  const g = a.createGain();
  g.gain.value = o.vol ?? 0.15;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t0);
}

/** For screens with sounds of their own: same switch, same volume, never throws. */
export function withAudio(fn: (a: AudioContext, t: typeof tone, n: typeof noise) => void) {
  if (!soundOn()) return;
  try {
    const a = audio();
    if (a) fn(a, tone, noise);
  } catch {
    /* audio is decoration */
  }
}

/** Play one effect, if sounds are on. Never throws. */
export function play(s: Sfx) {
  if (!soundOn()) return;
  try {
    const a = audio();
    if (!a) return;
    switch (s) {
      case 'pop': // the blister pop: a quick pitch drop plus a click
        tone(a, { f: 900, to: 180, t: 0.09, dur: 0.12, type: 'triangle', vol: 0.18 });
        noise(a, { dur: 0.04, freq: 3000, q: 0.8, vol: 0.12 });
        break;
      case 'chime':
        [1047, 1319, 1568].forEach((f, i) => tone(a, { f, dur: 0.35, vol: 0.06, at: i * 0.06 }));
        break;
      case 'drip': // a wet little bloop
        tone(a, { f: 420, to: 1100, t: 0.07, dur: 0.14, vol: 0.12 });
        break;
      case 'heart':
        tone(a, { f: 660, to: 990, t: 0.12, dur: 0.18, vol: 0.07 });
        break;
      case 'kiss': // smack
        noise(a, { dur: 0.07, freq: 1800, q: 2, vol: 0.2 });
        tone(a, { f: 1200, to: 500, t: 0.06, dur: 0.08, vol: 0.05 });
        break;
      case 'tick':
        noise(a, { dur: 0.015, freq: 4500, q: 3, vol: 0.08 });
        break;
      case 'ding':
        tone(a, { f: 1568, dur: 0.6, vol: 0.08 });
        tone(a, { f: 2093, dur: 0.5, vol: 0.04, at: 0.03 });
        break;
      case 'whoosh':
        noise(a, { dur: 0.45, freq: 900, q: 0.6, vol: 0.12 });
        break;
      case 'thump': // one heartbeat: lub-dub
        tone(a, { f: 70, to: 45, t: 0.12, dur: 0.16, vol: 0.35 });
        tone(a, { f: 65, to: 42, t: 0.1, dur: 0.14, vol: 0.25, at: 0.2 });
        break;
      case 'sorry': // two very small syllables, from inside a drawer
        tone(a, { f: 760, to: 1010, t: 0.1, dur: 0.15, type: 'triangle', vol: 0.07 });
        tone(a, { f: 930, to: 640, t: 0.16, dur: 0.22, type: 'triangle', vol: 0.06, at: 0.17 });
        break;
      case 'knock': // knuckles on a door, three times
        [0, 0.2, 0.4].forEach((at) => { tone(a, { f: 190, to: 90, t: 0.05, dur: 0.09, type: 'triangle', vol: 0.26, at }); noise(a, { dur: 0.03, freq: 700, q: 1.2, vol: 0.2, at }); });
        break;
      case 'oh': // somebody very old is about to say something
      case 'off':
        void speak(a, s);
        break;
      case 'slam': // a small door, made of gold. It shuts whether he's finished or not.
        hush();
        noise(a, { dur: 0.14, freq: 900, q: 0.7, vol: 1.1 });
        tone(a, { f: 420, to: 130, t: 0.08, dur: 0.2, type: 'triangle', vol: 0.4 });
        tone(a, { f: 1480, dur: 0.8, vol: 0.09, at: 0.03 });
        break;
      case 'noir': // missed-pill screen: one low, slow swell. No sting, no jump.
        tone(a, { f: 55, dur: 3.2, vol: 0.09, type: 'sine', atk: 1.4 });
        tone(a, { f: 82.4, dur: 3, vol: 0.035, type: 'triangle', at: 0.3, atk: 1.4 });
        break;
    }
  } catch {
    /* audio is decoration */
  }
}

/** A piece of music that goes with a picture. Decoded ahead of time, so that both start together. */
export async function decode(bytes: ArrayBuffer): Promise<AudioBuffer | undefined> {
  try {
    return await audio()?.decodeAudioData(bytes);
  } catch {
    return undefined;
  }
}

/** Plays it from a given second, if sounds are on. Returns the way to stop it. */
export function playMusic(buf: AudioBuffer, from = 0): () => void {
  if (!soundOn()) return () => undefined;
  try {
    const a = audio();
    if (!a) return () => undefined;
    const src = a.createBufferSource();
    const g = a.createGain();
    src.buffer = buf;
    g.gain.setValueAtTime(from ? 0.0001 : 1, a.currentTime);
    if (from) g.gain.exponentialRampToValueAtTime(1, a.currentTime + 0.15);
    src.connect(g).connect(a.destination);
    src.start(0, from);
    return () => {
      try {
        g.gain.cancelScheduledValues(a.currentTime);
        g.gain.setTargetAtTime(0, a.currentTime, 0.07);
        src.stop(a.currentTime + 0.4);
      } catch {
        /* it had already ended */
      }
    };
  } catch {
    return () => undefined;
  }
}

/**
 * iPhone: sound may only begin inside a tap, and it goes quiet after a call or
 * a trip to another app. So every tap wakes it, and so does coming back.
 * Returns the function that takes the listeners off again.
 */
export function keepSoundAwake(): () => void {
  if (typeof document === 'undefined') return () => undefined;
  const tap = () => { if (soundOn()) wake(audio()); };
  const back = () => { if (document.visibilityState === 'visible' && ctx) wake(ctx); };
  const opts = { capture: true, passive: true } as const;
  document.addEventListener('pointerdown', tap, opts);
  document.addEventListener('touchend', tap, opts);
  document.addEventListener('keydown', tap, opts);
  document.addEventListener('visibilitychange', back);
  return () => {
    document.removeEventListener('pointerdown', tap, opts);
    document.removeEventListener('touchend', tap, opts);
    document.removeEventListener('keydown', tap, opts);
    document.removeEventListener('visibilitychange', back);
  };
}
