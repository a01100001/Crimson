// All of it is made on the spot, with nothing to download, except for one old voice.
import { hush, speak } from '@/lib/voice';
import type { World } from './worlds';
let ctx: AudioContext | null = null, out: GainNode | null = null, on = false, timer: ReturnType<typeof setInterval> | undefined, next = 0, step = 0, world: World | null = null;
export const soundIsOn = () => on;
export function setSound(v: boolean) {
  on = v;
  if (v && !ctx) { const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!AC) return; const nav = navigator as Navigator & { audioSession?: { type: string } }; if (nav.audioSession) nav.audioSession.type = 'ambient'; ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.9; const lim = ctx.createDynamicsCompressor(); out.connect(lim).connect(ctx.destination); }
  if (ctx) void (v ? ctx.resume() : ctx.suspend()).catch(() => undefined);
  if (v) play(); else stopTune();
}
const T = (f: number, dur: number, o: { type?: OscillatorType; to?: number; vol?: number; at?: number; atk?: number; vib?: number } = {}) => {
  const a = ctx!, t0 = a.currentTime + (o.at ?? 0), s = a.createOscillator(), g = a.createGain(); s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(f, t0); if (o.to) s.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
  if (o.vib) { const v = a.createOscillator(), vg = a.createGain(); v.frequency.value = o.vib; vg.gain.value = f * 0.12; v.connect(vg).connect(s.frequency); v.start(t0); v.stop(t0 + dur + 0.1); }
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(o.vol ?? 0.12, t0 + (o.atk ?? 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(g).connect(out!); s.start(t0); s.stop(t0 + dur + 0.05);
};
const N = (dur: number, freq: number, o: { q?: number; vol?: number; at?: number; to?: number } = {}) => {
  const a = ctx!, t0 = a.currentTime + (o.at ?? 0), len = Math.ceil(a.sampleRate * dur), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t0); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur); f.Q.value = o.q ?? 1; g.gain.value = o.vol ?? 0.2; s.connect(f).connect(g).connect(out!); s.start(t0);
};
/** the instrument that this whole game was built around */
function fart(size: number, at = 0) {
  const a = ctx!, t0 = a.currentTime + at, dur = 0.16 + size * 0.75, s = a.createOscillator(), am = a.createOscillator(), amg = a.createGain(), g = a.createGain(), f = a.createBiquadFilter();
  s.type = 'sawtooth'; const base = 150 - size * 62; s.frequency.setValueAtTime(base * 1.1, t0); for (let i = 1; i <= 7; i++) s.frequency.linearRampToValueAtTime(base * (0.78 + Math.random() * 0.5), t0 + (dur * i) / 7); s.frequency.linearRampToValueAtTime(base * 1.9, t0 + dur + 0.05);
  am.type = 'square'; am.frequency.setValueAtTime(34, t0); am.frequency.linearRampToValueAtTime(19, t0 + dur); amg.gain.value = 0.5; f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 5; const v = a.createGain(); v.gain.value = 0.5; am.connect(amg).connect(v.gain);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.1 + size * 0.22, t0 + 0.02); g.gain.setValueAtTime(0.1 + size * 0.2, t0 + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.08);
  s.connect(f).connect(v).connect(g).connect(out!); s.start(t0); am.start(t0); s.stop(t0 + dur + 0.1); am.stop(t0 + dur + 0.1);
}
export type Fx = 'duo' | 'snap' | 'eep' | 'oh' | 'off' | 'slam' | 'beat' | 'squawk' | 'fart' | 'toot' | 'inflate' | 'whistle' | 'swing' | 'clang' | 'boing' | 'cry' | 'rain' | 'plop' | 'chair' | 'tink' | 'card' | 'hop' | 'spoons' | 'tap' | 'minus' | 'yay' | 'burp' | 'vacuum' | 'coin' | 'sneeze' | 'spell' | 'boilup' | 'owl' | 'boom' | 'echo' | 'snip' | 'thunder' | 'trombone' | 'lock' | 'crack' | 'whistle2' | 'kazoo' | 'door' | 'chime';
export function sfx(k: Fx) {
  if (!on || !ctx) return;
  try {
    if (k === 'fart') fart(1); else if (k === 'toot') fart(0.12);
    else if (k === 'oh' || k === 'off') void speak(ctx, k, out!);
    else if (k === 'slam') { hush(); N(0.14, 900, { q: 0.7, vol: 1.1 }); T(420, 0.2, { to: 130, type: 'triangle', vol: 0.4 }); T(1480, 0.8, { vol: 0.09, at: 0.03 }); }
    else if (k === 'inflate') { T(180, 0.9, { to: 520, type: 'triangle', vol: 0.07, atk: 0.2, vib: 9 }); N(0.9, 700, { to: 1800, vol: 0.05 }); }
    else if (k === 'whistle') [880, 988, 1175, 988].forEach((f, i) => T(f, 0.22, { at: i * 0.18, vol: 0.05, vib: 6 }));
    else if (k === 'eep') { T(1150, 0.09, { to: 1900, type: 'triangle', vol: 0.09 }); T(1700, 0.16, { to: 1250, type: 'triangle', vol: 0.06, at: 0.1, vib: 22 }); }
    // two of them at once: a drum roll, a brass band that was waiting in the cupboard, and something falling down the stairs
    else if (k === 'duo') {
      for (let i = 0; i < 9; i++) N(0.07, 240 + i * 60, { q: 0.6, vol: 0.25 + i * 0.06, at: i * 0.06 }); N(1.3, 150, { q: 0.3, vol: 1.1, at: 0.6 }); T(110, 1.1, { to: 32, vol: 0.45, at: 0.6 }); N(1.6, 5200, { q: 0.4, vol: 0.35, at: 0.6 });
      [[392, 0.66, 0.16], [392, 0.84, 0.1], [392, 0.96, 0.1], [523, 1.08, 0.34], [659, 1.42, 0.3], [784, 1.74, 0.9]].forEach(([f, at, dur]) => [1, 1.26, 1.5, 2].forEach((q) => T(f * q, dur, { type: 'sawtooth', vol: 0.045, at, atk: 0.02, vib: dur > 0.5 ? 6 : undefined })));
      [1047, 1319, 1568, 2093, 2637].forEach((f, i) => T(f, 0.6, { type: 'triangle', vol: 0.06, at: 1.8 + i * 0.07 })); N(0.5, 180, { q: 0.4, vol: 0.9, at: 1.74 });
    }
    else if (k === 'snap') { N(0.05, 3600, { q: 1.4, vol: 1 }); T(190, 0.16, { to: 60, type: 'square', vol: 0.16 }); T(2300, 0.5, { type: 'triangle', vol: 0.06, at: 0.02, vib: 28 }); }
    else if (k === 'swing') N(0.5, 400, { to: 2400, q: 0.8, vol: 0.3 });
    else if (k === 'clang') { [523, 784, 1307, 1863].forEach((f, i) => T(f, 0.9 - i * 0.12, { type: 'triangle', vol: 0.09 })); N(0.08, 3000, { vol: 0.3 }); T(80, 0.3, { to: 45, vol: 0.3 }); }
    else if (k === 'beat') { [0, 0.24, 0.48, 0.6, 0.72].forEach((q) => T(130, 0.2, { to: 42, type: 'sine', vol: 0.3, at: q })); [0.12, 0.36, 0.66].forEach((q) => T(900, 0.05, { to: 500, type: 'square', vol: 0.05, at: q })); }
    else if (k === 'squawk') [0, 0.17, 0.3, 0.5].forEach((q, i) => T(620 + i * 90, 0.13, { to: 380, type: 'sawtooth', vol: 0.08, vib: 30, at: q }));
    else if (k === 'boing') T(130, 0.45, { to: 420, type: 'triangle', vol: 0.14, vib: 16 });
    else if (k === 'cry') for (let i = 0; i < 4; i++) T(620 - i * 30, 0.34, { to: 400, type: 'triangle', vol: 0.07, at: i * 0.42, vib: 8, atk: 0.05 });
    else if (k === 'rain') N(2.2, 2600, { q: 0.4, vol: 0.12 });
    else if (k === 'plop') T(500, 0.12, { to: 140, vol: 0.16 });
    else if (k === 'chair') { N(0.06, 900, { vol: 0.35 }); N(0.06, 700, { vol: 0.35, at: 0.12 }); T(150, 0.12, { to: 90, vol: 0.2, at: 0.12 }); }
    else if (k === 'tink') [2100, 2600].forEach((f, i) => T(f, 0.3, { vol: 0.05, at: i * 0.14 }));
    else if (k === 'card') N(0.12, 2400, { to: 900, vol: 0.18 });
    else if (k === 'hop') T(240, 0.13, { to: 520, type: 'triangle', vol: 0.1 });
    else if (k === 'spoons') for (let i = 0; i < 7; i++) T(1500 + (i % 3) * 420, 0.09, { type: 'triangle', vol: 0.05, at: i * 0.17 });
    else if (k === 'tap') T(700, 0.06, { vol: 0.06 });
    else if (k === 'minus') T(330, 0.22, { to: 190, type: 'triangle', vol: 0.12 });
    else if (k === 'burp') { fart(0.5); T(190, 0.5, { to: 90, type: 'sawtooth', vol: 0.06, vib: 24 }); }
    else if (k === 'vacuum') { N(1.1, 500, { to: 1500, q: 2, vol: 0.3 }); T(110, 1.1, { to: 170, type: 'sawtooth', vol: 0.05 }); }
    else if (k === 'coin') { T(1400, 0.12, { type: 'triangle', vol: 0.08 }); T(1870, 0.35, { type: 'triangle', vol: 0.08, at: 0.08 }); }
    else if (k === 'sneeze') { T(420, 0.16, { to: 700, type: 'triangle', vol: 0.12 }); N(0.5, 1400, { to: 300, q: 0.5, vol: 0.5, at: 0.17 }); T(90, 0.5, { to: 40, vol: 0.3, at: 0.17 }); }
    else if (k === 'spell') [220, 311, 440, 622].forEach((f, i) => T(f, 0.7, { type: 'sawtooth', vol: 0.03, at: i * 0.05, vib: 7 }));
    else if (k === 'boilup') { T(900, 0.9, { to: 1900, vol: 0.05, vib: 18, atk: 0.3 }); N(0.8, 4000, { vol: 0.08 }); }
    else if (k === 'owl') [392, 330].forEach((f, i) => T(f, 0.3, { vol: 0.12, at: i * 0.34, vib: 5, atk: 0.05 }));
    else if (k === 'boom') { N(0.8, 160, { q: 0.4, vol: 0.9 }); T(95, 0.7, { to: 30, vol: 0.4 }); }
    else if (k === 'echo') [0, 1, 2, 3].forEach((i) => T(587, 0.25, { type: 'triangle', vol: 0.11 / (i * 1.4 + 1), at: i * 0.26 }));
    else if (k === 'snip') [0, 0.16].forEach((at) => { N(0.05, 5200, { q: 2, vol: 0.4, at }); T(2400, 0.05, { type: 'square', vol: 0.02, at: at + 0.03 }); });
    else if (k === 'thunder') { N(1.1, 120, { q: 0.3, vol: 0.9 }); N(0.1, 2400, { vol: 0.3 }); }
    else if (k === 'trombone') [311, 294, 277, 233].forEach((f, i) => T(f, i === 3 ? 0.9 : 0.28, { type: 'sawtooth', vol: 0.05, at: i * 0.3, vib: i === 3 ? 6 : undefined, atk: 0.04 }));
    else if (k === 'lock') { N(0.04, 2600, { vol: 0.4 }); N(0.05, 900, { vol: 0.5, at: 0.13 }); T(180, 0.1, { to: 120, type: 'square', vol: 0.04, at: 0.13 }); }
    else if (k === 'crack') for (let i = 0; i < 5; i++) N(0.03, 1800 + i * 420, { q: 3, vol: 0.5, at: i * 0.07 });
    else if (k === 'whistle2') [784, 988].forEach((f) => T(f, 0.7, { type: 'triangle', vol: 0.05, atk: 0.06 }));
    else if (k === 'kazoo') [392, 392, 523, 392, 659, 523].forEach((f, i) => T(f, 0.2, { type: 'sawtooth', vol: 0.05, at: i * 0.17, vib: 30 }));
    else if (k === 'door') { T(240, 0.35, { to: 330, type: 'sawtooth', vol: 0.025, vib: 14 }); N(0.09, 220, { vol: 0.9, at: 0.36 }); }
    else if (k === 'chime') [1047, 1319, 1568].forEach((f, i) => T(f, 0.5, { vol: 0.06, at: i * 0.09 }));
    else if (k === 'yay') [523, 659, 784, 1047].forEach((f, i) => T(f, 0.25, { type: 'triangle', vol: 0.08, at: i * 0.07 }));
  } catch { /* it's only decoration */ }
}
// ---- a little tune that never quite repeats
const MOTIF = [0, 2, 4, 3, 1, 4, 5, 3, 0, 4, 6, 5, 2, 3, 1, 0];
export function setTune(w: World) { world = w; step = 0; }
function play() { stopTune(); if (!ctx || !world) return; next = ctx.currentTime + 0.1; timer = setInterval(tick, 90); }
function stopTune() { clearInterval(timer); timer = undefined; }
function tick() {
  if (!ctx || !world || !on || document.visibilityState === 'hidden') { if (ctx) next = ctx.currentTime + 0.2; return; }
  while (next < ctx.currentTime + 0.25) {
    const { root, scale, tempo, voice } = world.tune, at = next - ctx.currentTime, bar = Math.floor(step / 16), i = step % 16, note = MOTIF[(i + (bar % 3) * 5) % 16], f = root * 2 ** (scale[note] / 12);
    if (i % 2 === 0 || (bar + i) % 5 === 0) { if (voice === 'pluck') T(f, 0.38, { type: 'triangle', vol: 0.05, at }); else if (voice === 'bell') { T(f * 2, 1.3, { vol: 0.028, at }); T(f * 5.4, 0.3, { vol: 0.008, at }); } else T(f, 0.42, { type: 'triangle', vol: 0.042, at, atk: 0.05, vib: 5 }); }
    if (i % 8 === 0) T(root / 2 * 2 ** (scale[[0, 3, 4, 2][bar % 4]] / 12 - (bar % 4 ? 1 : 0) + (bar % 4 ? 1 : 0)), 1.1, { type: 'triangle', vol: 0.06, at, atk: 0.02 });
    if (voice === 'pluck' && i % 4 === 2) T(root * 2 ** (scale[4] / 12), 0.12, { type: 'triangle', vol: 0.02, at });
    step++; next += tempo * (i % 2 ? 0.92 : 1.08);
  }
}
