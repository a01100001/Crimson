// The castle's own noises, made on the spot like the rest of the app's sounds.
// The one global switch decides whether any of them are heard.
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
function tone(a: AudioContext, f: number, dur: number, o: { to?: number; type?: OscillatorType; vol?: number; at?: number } = {}) {
  const t = a.currentTime + (o.at ?? 0);
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = o.type ?? 'triangle';
  osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.8);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol ?? 0.1, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}
function hiss(a: AudioContext, dur: number, freq: number, vol: number, at = 0, q = 0.9, to?: number) {
  const t = a.currentTime + at, len = Math.ceil(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}
// a minor scale going up: longer chains sound like more trouble
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5];

export type Noise = 'pick' | 'swap' | 'no' | 'match' | 'lance' | 'keg' | 'bat' | 'sun' | 'crate' | 'chain' | 'ink' | 'relic' | 'made' | 'land' | 'win' | 'lose' | 'star' | 'tick' | 'kick' | 'open' | 'shuffle' | 'step';
export function noise(n: Noise, k = 0) {
  if (!soundOn()) return;
  try {
    const a = audio();
    if (!a) return;
    switch (n) {
      case 'pick': tone(a, 520, 0.05, { vol: 0.035 }); break;
      case 'step': tone(a, 330 + k * 30, 0.09, { vol: 0.05 }); break;
      case 'swap': hiss(a, 0.09, 1400, 0.06, 0, 1, 2600); break;
      case 'no': tone(a, 170, 0.12, { to: 120, vol: 0.09 }); tone(a, 150, 0.12, { to: 100, vol: 0.08, at: 0.09 }); break;
      case 'match': {
        const f = SCALE[Math.min(SCALE.length - 1, 3 + k)];
        tone(a, f, 0.2, { vol: 0.1 }); tone(a, f * 1.5, 0.16, { vol: 0.045, at: 0.04, type: 'sine' });
        hiss(a, 0.05, 2600, 0.05);
        break;
      }
      case 'made': [0, 4, 7].forEach((s, i) => tone(a, 523 * 2 ** (s / 12), 0.22, { vol: 0.055, at: i * 0.045, type: 'sine' })); break;
      case 'lance': hiss(a, 0.26, 5200, 0.16, 0, 2.2, 1300); tone(a, 1760, 0.22, { to: 880, vol: 0.05, type: 'sine' }); break;
      case 'keg': tone(a, 110, 0.4, { to: 36, vol: 0.32, type: 'sine' }); hiss(a, 0.32, 420, 0.3, 0, 0.5, 120); break;
      case 'bat': for (let i = 0; i < 4; i++) hiss(a, 0.05, 900 + i * 160, 0.09, i * 0.07, 1.2); tone(a, 2100, 0.09, { to: 2900, vol: 0.03, type: 'sine', at: 0.05 }); break;
      case 'sun': [0, 3, 7, 10, 15].forEach((s, i) => tone(a, 330 * 2 ** (s / 12), 0.6, { vol: 0.05, at: i * 0.05, type: 'sine' })); break;
      case 'crate': hiss(a, 0.09, 700, 0.24, 0, 1.4); tone(a, 180, 0.09, { to: 90, vol: 0.14 }); break;
      case 'chain': [0, 0.04].forEach((at) => { tone(a, 2400, 0.09, { vol: 0.035, at, type: 'square' }); hiss(a, 0.04, 5200, 0.09, at, 3); }); break;
      case 'ink': tone(a, 140, 0.24, { to: 320, vol: 0.11, type: 'sine' }); break;
      case 'relic': [523, 659, 784, 1047].forEach((f, i) => tone(a, f, 0.26, { vol: 0.06, at: i * 0.07, type: 'sine' })); break;
      case 'land': tone(a, 150, 0.05, { to: 95, vol: 0.05, type: 'sine' }); break;
      case 'shuffle': hiss(a, 0.4, 700, 0.11, 0, 0.7, 2600); break;
      case 'tick': tone(a, 1000, 0.04, { vol: 0.05, type: 'square' }); break;
      case 'star': tone(a, 784 * 2 ** ((k * 4) / 12), 0.4, { vol: 0.09, type: 'sine' }); tone(a, 1568 * 2 ** ((k * 4) / 12), 0.3, { vol: 0.04, type: 'sine', at: 0.03 }); break;
      case 'win': [392, 523, 659, 784].forEach((f, i) => tone(a, f, i === 3 ? 0.6 : 0.18, { vol: 0.08, at: i * 0.11 })); break;
      case 'lose': [392, 370, 349, 262].forEach((f, i) => tone(a, f, i === 3 ? 0.7 : 0.24, { vol: 0.08, at: i * 0.21 })); break;
      case 'kick': tone(a, 120, 0.16, { to: 50, vol: 0.3, type: 'sine' }); hiss(a, 0.08, 500, 0.24); break;
      case 'open': hiss(a, 0.7, 300, 0.13, 0, 3, 900); [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(a, f, 0.9, { vol: 0.055, at: 0.35 + i * 0.08, type: 'sine' })); break;
    }
  } catch {
    /* noise is decoration */
  }
}
