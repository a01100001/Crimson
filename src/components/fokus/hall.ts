'use client';
// The sound of a press conference that goes wrong. Made on the spot, like the
// others, and behind the same switch.
import { soundOn } from '@/lib/sound';

let ctx: AudioContext | null = null;
export type Noise = 'paper' | 'tap' | 'breath' | 'fart' | 'cough' | 'pen' | 'clap' | 'click';
/** Called from a tap, so that phones let the rest be heard. */
export function wakeHall(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext || !soundOn()) return null;
  try {
    if (!ctx) {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = 'ambient';
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return ctx;
  } catch {
    return null;
  }
}
/** a hall: everything comes back once, a little later and a little duller */
function hall(a: AudioContext): AudioNode {
  const i = a.createGain(), d = a.createDelay(0.5), f = a.createBiquadFilter(), g = a.createGain();
  d.delayTime.value = 0.16; f.type = 'lowpass'; f.frequency.value = 1100; g.gain.value = 0.32;
  i.connect(a.destination); i.connect(d).connect(f).connect(g).connect(a.destination); g.connect(d);
  setTimeout(() => { g.gain.value = 0; }, 4000);
  return i;
}
function hiss(a: AudioContext, to: AudioNode, at: number, dur: number, freq: number, vol: number, q = 1, end = freq, rise = 0) {
  const n = Math.ceil(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) { const k = i / n; d[i] = (Math.random() * 2 - 1) * (rise ? Math.min(1, k / rise) * (1 - Math.max(0, (k - rise) / (1 - rise))) : 1 - k); }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(end, at + dur);
  g.gain.value = vol; s.connect(f).connect(g).connect(to); s.start(at);
}
/** Air through something soft: short pulses, their pace sinking, and one last thought at the end. */
function fart(a: AudioContext, to: AudioNode, at: number) {
  const rate = a.sampleRate, n = Math.ceil(rate * 1.25), b = a.createBuffer(1, n, rate), d = b.getChannelData(0);
  let ph = 0, body = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, tail = t > 1.0;
    if (t > 0.9 && t < 1.0) continue; // he thought that was it
    const flap = tail ? 150 - 260 * (t - 1.0) : 82 - 34 * Math.min(1, t / 0.9) + 9 * Math.sin(t * 23) + 5 * Math.sin(t * 61);
    ph += flap / rate;
    const k = ph % 1, puff = Math.exp(-k * 5.5) * (0.75 + 0.25 * Math.sin(ph * 2.1)), env = tail ? Math.sin(Math.PI * (t - 1.0) / 0.25) * 0.4 : Math.min(1, t / 0.03) * (1 - 0.45 * t) * Math.min(1, (0.9 - t) / 0.06);
    body += (puff * (0.8 * Math.sin(k * Math.PI * 2 * 3.1) + 0.35 * (Math.random() * 2 - 1)) - body) * 0.32;
    d[i] = Math.tanh(body * 2.6) * env;
  }
  const s = a.createBufferSource(), g = a.createGain();
  s.buffer = b; g.gain.value = 0.85; s.connect(g).connect(to); s.start(at);
}
export function noise(n: Noise) {
  const a = wakeHall();
  if (!a) return;
  try {
    const t = a.currentTime + 0.01, dry = a.destination;
    switch (n) {
      case 'paper': hiss(a, dry, t, 0.16, 3800, 0.1, 0.7, 2600); hiss(a, dry, t + 0.22, 0.12, 4200, 0.08, 0.7, 3000); break;
      case 'tap': { const h = hall(a); for (const x of [0, 0.26]) { hiss(a, h, t + x, 0.05, 260, 0.9, 1.2, 140); } const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(1900, t + 0.5); o.frequency.linearRampToValueAtTime(2050, t + 0.85); g.gain.setValueAtTime(0.0001, t + 0.5); g.gain.exponentialRampToValueAtTime(0.022, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.connect(g).connect(h); o.start(t + 0.5); o.stop(t + 0.95); break; }
      case 'breath': hiss(a, dry, t, 1.75, 700, 0.17, 0.9, 1900, 0.86); break;
      case 'fart': fart(a, hall(a), t); break;
      case 'cough': { const h = hall(a); hiss(a, h, t, 0.1, 620, 0.4, 1.4, 420); hiss(a, h, t + 0.2, 0.15, 560, 0.34, 1.4, 340); break; }
      case 'pen': { const h = hall(a); [0, 0.14, 0.24, 0.3, 0.34].forEach((x, i) => hiss(a, h, t + x, 0.025, 3300 - i * 200, 0.4 - i * 0.07, 6)); break; }
      case 'clap': hiss(a, hall(a), t, 0.06, 1300, 0.7, 0.8, 900); break;
      case 'click': hiss(a, dry, t, 0.015, 3600, 0.16, 2); hiss(a, dry, t + 0.06, 0.02, 2700, 0.14, 2); break;
    }
  } catch {
    /* sound is decoration */
  }
}
