// The music under the film: a slow waltz for a music box, written for it.
// Same switch as every other sound; pausing the film pauses the box.
import { soundOn } from '@/lib/sound';

const f = (n: number) => 440 * 2 ** ((n - 69) / 12);
// D major: a bass note, two soft chords, and the tune on top. One entry per bar.
const BARS: [number, number[], [number, number][]][] = [
  [50, [66, 69], [[78, 0], [81, 2]]], [45, [64, 69], [[76, 0], [73, 2]]], [47, [62, 66], [[74, 0], [78, 1], [83, 2]]], [43, [62, 67], [[81, 0]]],
  [43, [59, 67], [[79, 0], [83, 2]]], [50, [62, 69], [[81, 0], [78, 2]]], [52, [64, 67], [[76, 0], [79, 1], [78, 2]]], [45, [64, 67], [[76, 0]]],
  [50, [66, 69], [[78, 0], [81, 2]]], [54, [66, 69], [[86, 0], [85, 2]]], [47, [62, 66], [[83, 0], [81, 1], [78, 2]]], [43, [62, 67], [[79, 0]]],
  [52, [64, 67], [[76, 0], [83, 2]]], [45, [64, 67], [[81, 0], [79, 1], [73, 2]]], [50, [62, 66], [[74, 0]]], [50, [62, 69], [[86, 1]]],
];
export interface Tune { pause(on: boolean): void; stop(): void }

/** `secs` is how long it has to last; it slows down and ends with the film. */
export function startTune(secs: number): Tune | null {
  if (!soundOn() || typeof window === 'undefined') return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    const a = new AC();
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'ambient';
    const out = a.createGain();
    out.gain.value = 0.9;
    out.connect(a.destination);
    const pluck = (n: number, t: number, vol: number, long: number) => {
      for (const [m, v, d] of [[1, 1, 1], [3.01, 0.22, 0.35], [5.4, 0.07, 0.16]] as const) {
        const o = a.createOscillator(), g = a.createGain();
        o.frequency.value = f(n) * m;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol * v, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + long * d);
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + long * d + 0.05);
      }
    };
    const beat = 0.56;
    // a few bars at a time, so that a long film doesn't start with thousands of notes
    let bar = 0, at = a.currentTime + 0.25;
    const end = at + secs;
    const more = () => {
      while (at < a.currentTime + 4 && at < end - 1) {
        const [low, mid, top] = BARS[bar % BARS.length];
        pluck(low, at, 0.1, 1.6);
        for (const k of [1, 2]) for (const n of mid) pluck(n, at + k * beat, 0.032, 0.9);
        // the first time round he only plays the chords
        if (bar >= 2) for (const [n, k] of top) pluck(n, at + k * beat, 0.085, 2.2);
        at += beat * 3 * (at > end - 8 ? 1.12 : 1);
        bar++;
      }
    };
    more();
    const id = setInterval(more, 1000);
    return {
      pause: (on) => void (on ? a.suspend() : a.resume()).catch(() => undefined),
      stop() {
        clearInterval(id);
        try {
          out.gain.setValueAtTime(out.gain.value, a.currentTime);
          out.gain.linearRampToValueAtTime(0.0001, a.currentTime + 0.5);
        } catch {
          /* it was closed already */
        }
        setTimeout(() => void a.close().catch(() => undefined), 650);
      },
    };
  } catch {
    return null;
  }
}
