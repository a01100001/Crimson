// The garden's own noises, made on the spot. The one global switch decides
// whether any of them are heard.
import { soundOn } from '@/lib/sound';

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  if (!ctx) {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'ambient';
    ctx = new AudioContext();
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  return ctx;
}
type O = { to?: number; type?: OscillatorType; vol?: number; at?: number };
function tone(a: AudioContext, f: number, dur: number, o: O = {}) {
  const t = a.currentTime + (o.at ?? 0), osc = a.createOscillator(), g = a.createGain();
  osc.type = o.type ?? 'triangle';
  osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.85);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol ?? 0.09, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}
function hiss(a: AudioContext, dur: number, freq: number, vol: number, at = 0, to?: number, q = 0.9) {
  const t = a.currentTime + at, len = Math.ceil(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}
const N: Record<string, (a: AudioContext) => void> = {
  rustle: (a) => [0, 0.3, 0.7, 1.1].forEach((at) => hiss(a, 0.18, 3200, 0.05, at, 2200)),
  tense: (a) => { tone(a, 98, 0.9, { vol: 0.07, to: 104 }); tone(a, 147, 0.9, { vol: 0.04, at: 0.1 }); },
  whoosh: (a) => hiss(a, 0.32, 700, 0.12, 0, 2400),
  thud: (a) => { tone(a, 120, 0.2, { to: 52, vol: 0.28, type: 'sine' }); hiss(a, 0.08, 500, 0.18); },
  bonk: (a) => { tone(a, 420, 0.16, { to: 170, vol: 0.2 }); tone(a, 640, 0.3, { to: 300, vol: 0.06, at: 0.04, type: 'sine' }); },
  clash: (a) => [0, 0.38, 0.76].forEach((at) => { hiss(a, 0.06, 1500, 0.16, at); tone(a, 300, 0.08, { vol: 0.08, at }); }),
  pop: (a) => tone(a, 380, 0.1, { to: 880, vol: 0.12, type: 'sine' }),
  squeak: (a) => tone(a, 900, 0.22, { to: 1300, vol: 0.06, type: 'sine' }),
  snap: (a) => { hiss(a, 0.04, 2600, 0.3); hiss(a, 0.03, 1700, 0.2, 0.05); },
  creak: (a) => tone(a, 210, 0.34, { to: 290, vol: 0.05, type: 'sawtooth' }),
  pour: (a) => { hiss(a, 1.2, 1800, 0.06, 0, 1300, 2); for (let i = 0; i < 6; i++) tone(a, 700 + ((i * 337) % 500), 0.07, { vol: 0.02, at: 0.1 + i * 0.17, type: 'sine' }); },
  plop: (a) => tone(a, 260, 0.13, { to: 620, vol: 0.13, type: 'sine' }),
  splash: (a) => { hiss(a, 0.6, 1100, 0.24, 0, 500, 0.6); [0.1, 0.22, 0.36].forEach((at, i) => tone(a, 420 + i * 140, 0.09, { to: 800 + i * 90, vol: 0.05, at, type: 'sine' })); },
  rise: (a) => { hiss(a, 0.9, 500, 0.1, 0, 1000); tone(a, 65, 1.1, { to: 98, vol: 0.12 }); },
  flush: (a) => { hiss(a, 1.9, 1500, 0.2, 0, 320, 0.7); tone(a, 190, 1.7, { to: 60, vol: 0.05, type: 'sine', at: 0.2 }); hiss(a, 0.5, 420, 0.12, 1.7, 220, 3); },
  tada: (a) => [523, 659, 784, 1047].forEach((f, i) => tone(a, f, i === 3 ? 0.5 : 0.12, { vol: 0.06, at: i * 0.1 })),
  buzz: (a) => { for (let i = 0; i < 4; i++) tone(a, 190 + (i % 2) * 26, 0.3, { vol: 0.04, at: i * 0.28, type: 'sawtooth', to: 214 }); },
  clatter: (a) => [0, 0.09, 0.2, 0.28].forEach((at, i) => { tone(a, 520 - i * 60, 0.07, { vol: 0.1, at }); hiss(a, 0.03, 2100, 0.12, at); }),
  dig: (a) => [0, 0.36, 0.72].forEach((at) => hiss(a, 0.16, 620, 0.2, at, 380)),
  pat: (a) => [0, 0.36, 0.72, 1.08].forEach((at) => tone(a, 130, 0.09, { to: 82, vol: 0.14, at, type: 'sine' })),
  // three beats of a tune of our own
  waltz: (a) => { const n = [392, 494, 587, 659, 587, 494, 440, 523, 659]; n.forEach((f, i) => tone(a, f, 0.32, { vol: 0.045, at: i * 0.3, type: 'sine' })); [196, 220, 220].forEach((f, i) => tone(a, f, 0.5, { vol: 0.05, at: i * 0.9 })); },
  lullaby: (a) => [523, 440, 392, 440, 349].forEach((f, i) => tone(a, f, 0.5, { vol: 0.04, at: i * 0.42, type: 'sine' })),
  cluck: (a) => [0, 0.12, 0.3].forEach((at, i) => tone(a, 520 + (i === 2 ? 260 : 0), 0.08, { to: 400 + (i === 2 ? 300 : 0), vol: 0.07, at })),
  honk: (a) => [0, 0.26].forEach((at) => { tone(a, 330, 0.2, { to: 250, vol: 0.1, at, type: 'sawtooth' }); tone(a, 500, 0.18, { to: 390, vol: 0.05, at, type: 'square' }); }),
  sneeze: (a) => { tone(a, 300, 0.3, { to: 620, vol: 0.05 }); hiss(a, 0.36, 1800, 0.3, 0.36, 600); },
  stamp: (a) => { tone(a, 150, 0.12, { to: 70, vol: 0.24, type: 'sine' }); hiss(a, 0.05, 900, 0.18); },
  peep: (a) => [0, 0.13, 0.31, 0.4, 0.62].forEach((at, i) => tone(a, 1500 + (i % 3) * 180, 0.09, { to: 1950, vol: 0.035, at, type: 'sine' })),
  // indoors, when he has had enough
  servo: (a) => { [0, 0.22, 0.46, 0.74, 1.05].forEach((at, i) => { tone(a, 130 + i * 55, 0.2, { to: 210 + i * 80, vol: 0.055, at, type: 'sawtooth' }); hiss(a, 0.035, 2600, 0.16, at + 0.19); }); },
  charge: (a) => { tone(a, 90, 1.5, { to: 1100, vol: 0.06, type: 'sawtooth' }); tone(a, 180, 1.5, { to: 2200, vol: 0.03, type: 'sine' }); },
  boom: (a) => { tone(a, 110, 0.5, { to: 34, vol: 0.34, type: 'sine' }); hiss(a, 0.4, 420, 0.3, 0, 140); },
  toot: (a) => { tone(a, 620, 0.12, { to: 940, vol: 0.12, type: 'square' }); },
  splat: (a) => { hiss(a, 0.12, 700, 0.3); tone(a, 240, 0.14, { to: 90, vol: 0.18, type: 'sine' }); },
  shutter: (a) => { for (let i = 0; i < 12; i++) hiss(a, 0.05, 900 + (i % 2) * 500, 0.13, i * 0.055); tone(a, 80, 0.25, { to: 46, vol: 0.3, type: 'sine', at: 0.68 }); },
  click: (a) => { hiss(a, 0.02, 3000, 0.3); tone(a, 1400, 0.03, { vol: 0.06 }); },
  tape: (a) => [0, 0.4, 0.8].forEach((at) => hiss(a, 0.32, 2400, 0.13, at, 3400, 2)),
  rub: (a) => [0, 0.22, 0.42, 0.6].forEach((at, i) => tone(a, 1100 + (i % 2) * 260, 0.16, { to: 1500 - (i % 2) * 260, vol: 0.035, at, type: 'sine' })),
  muffled: (a) => { for (let i = 0; i < 5; i++) tone(a, 240 + (i % 2) * 40, 0.4, { to: 200, vol: 0.05, at: i * 0.3, type: 'sawtooth' }); hiss(a, 1.5, 320, 0.1, 0, 260); },
  gust: (a) => { hiss(a, 1.9, 380, 0.17, 0, 900, 1.6); hiss(a, 1.2, 1500, 0.05, 0.7, 700, 3); },
  one: (a) => tone(a, 392, 0.45, { vol: 0.08, type: 'sine' }), two: (a) => tone(a, 494, 0.45, { vol: 0.08, type: 'sine' }), three: (a) => tone(a, 587, 0.45, { vol: 0.08, type: 'sine' }), four: (a) => tone(a, 784, 0.45, { vol: 0.08, type: 'sine' }),
  till: (a) => { tone(a, 1568, 0.4, { vol: 0.07, type: 'sine' }); tone(a, 2093, 0.4, { vol: 0.05, at: 0.06, type: 'sine' }); hiss(a, 0.08, 1800, 0.14); },
};
export const NOISES = Object.keys(N);
export function hear(n: string) {
  if (!N[n] || !soundOn()) return;
  try {
    const a = audio();
    if (a) N[n](a);
  } catch {
    /* sound is decoration */
  }
}
