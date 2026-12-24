// The tortoise's voice: a very long "oh", and then two words. Where it comes
// from is in public/fokus/tortoise/CREDITS.txt. The files are fetched when the
// screen that he's on opens, so they're ready by the time that he is.
export type Clip = 'oh' | 'off';
/** new recordings get new names: the phone keeps the old ones for good */
export const CLIPS: Record<Clip, string | ArrayBuffer> = { oh: '/fokus/tortoise/oh-1.mp3', off: '/fokus/tortoise/off-1.mp3' };

const files = new Map<Clip, Promise<ArrayBuffer>>(), ready = new Map<string, Promise<AudioBuffer>>();
const file = (c: Clip) => {
  const src = CLIPS[c]; if (typeof src !== 'string') return Promise.resolve(src);
  let f = files.get(c); if (!f) { f = fetch(src).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('voice')))); f.catch(() => files.delete(c)); files.set(c, f); }
  return f;
};
export function warmVoice(): void { if (typeof fetch === 'function') for (const c of ['oh', 'off'] as const) void file(c).catch(() => undefined); }
/** when somebody picks another take */
export function changeVoice(oh: ArrayBuffer, off: ArrayBuffer): void { CLIPS.oh = oh; CLIPS.off = off; ready.clear(); }

let now: { a: AudioContext; g: GainNode; s: AudioBufferSourceNode } | null = null;
/** Says it. `late` is for when the file took its time: after that he'd be talking to nobody. */
export async function speak(a: AudioContext, c: Clip, to: AudioNode = a.destination, late = 0.6): Promise<void> {
  const asked = performance.now(), id = `${c}${a.sampleRate}`;
  try {
    let b = ready.get(id); if (!b) { b = file(c).then((f) => a.decodeAudioData(f.slice(0))); b.catch(() => ready.delete(id)); ready.set(id, b); }
    const buf = await b; if ((performance.now() - asked) / 1000 > late) return;
    hush(0.05); const g = a.createGain(), s = a.createBufferSource(); s.buffer = buf; s.connect(g).connect(to); s.start(); now = { a, g, s };
  } catch { /* the words are on the screen as well */ }
}
/** the door shuts, and he's still talking */
export function hush(sec = 0.07): void { if (!now) return; const { a, g, s } = now; now = null; try { g.gain.setTargetAtTime(0, a.currentTime, sec / 3); s.stop(a.currentTime + sec * 2); } catch { /* he'd finished */ } }
