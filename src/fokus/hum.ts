// A little tune of his own, hummed with the mouth closed. Written for this app:
// a slow waltz in D minor, the kind that you hum while drying a cup.
import { forEffects, wake } from '@/lib/audio-session';
const N: Record<string, number> = { A3: 220, Bb3: 233.08, C4: 261.63, Cs4: 277.18, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, Bb4: 466.16 };
const TUNE: [string, number][] = [
  ['D4', 2], ['F4', 1], ['E4', 2], ['Cs4', 1], ['D4', 3], ['A3', 3],
  ['Bb3', 2], ['D4', 1], ['G4', 1.5], ['F4', 0.5], ['E4', 1], ['F4', 3], ['', 1.5],
  ['A4', 1.5], ['G4', 1], ['F4', 2], ['D4', 1], ['E4', 1], ['F4', 1], ['G4', 1], ['A4', 3], ['', 0.5],
  ['Bb4', 1.5], ['A4', 1], ['G4', 2], ['E4', 1], ['F4', 1], ['E4', 1], ['Cs4', 1], ['D4', 4.5],
];
let stopNow: (() => void) | null = null;
export const humming = () => !!stopNow;

/** Starts him humming; resolves when he is done or stopped. */
export function hum(done: () => void): () => void {
  stopNow?.();
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) {
    done();
    return () => undefined;
  }
  forEffects();
  const a = new AC();
  wake(a);
  const out = a.createGain();
  out.gain.value = 0.5;
  const nose = a.createBiquadFilter(); // lips shut: only the low part gets out
  nose.type = 'lowpass';
  nose.frequency.value = 620;
  nose.Q.value = 1.4;
  nose.connect(out).connect(a.destination);
  const beat = 0.46;
  let t = a.currentTime + 0.12;
  const wob = a.createOscillator();
  const wobG = a.createGain();
  wob.frequency.value = 5.1;
  wobG.gain.value = 7; // cents
  wob.connect(wobG);
  wob.start();
  TUNE.forEach(([n, len], i) => {
    const d = len * beat;
    if (n) {
      const f = N[n] / 2;
      const g = a.createGain();
      const late = 0.02 * Math.sin(i * 2.3); // nobody hums like a machine
      g.gain.setValueAtTime(0.0001, t + late);
      g.gain.linearRampToValueAtTime(0.2, t + late + 0.09);
      g.gain.linearRampToValueAtTime(0.14, t + d * 0.6);
      g.gain.linearRampToValueAtTime(0.0001, t + d + 0.03);
      for (const [type, m, v] of [['triangle', 1, 1], ['sine', 2, 0.35], ['sawtooth', 1, 0.13]] as [OscillatorType, number, number][]) {
        const o = a.createOscillator();
        const og = a.createGain();
        o.type = type;
        og.gain.value = v;
        o.frequency.setValueAtTime(f * m * 0.975, t + late);
        o.frequency.linearRampToValueAtTime(f * m, t + late + 0.08);
        wobG.connect(o.detune);
        o.connect(og).connect(g);
        o.start(t + late);
        o.stop(t + d + 0.08);
      }
      g.connect(nose);
    }
    t += d;
  });
  const end = () => {
    if (!stopNow) return;
    stopNow = null;
    clearTimeout(timer);
    out.gain.linearRampToValueAtTime(0, a.currentTime + 0.15);
    setTimeout(() => void a.close().catch(() => undefined), 220);
    done();
  };
  const timer = setTimeout(end, (t - a.currentTime + 0.3) * 1000);
  stopNow = end;
  return end;
}
