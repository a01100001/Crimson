// How an iPhone treats this page's sound.
// 'ambient' (short effects): mixes with her music and follows the silent switch.
// 'playback' (a record she put on): plays like a music app, even on silent.
// Safari 17+ has navigator.audioSession; older phones ignore all of this.

type Kind = 'ambient' | 'playback';
type Nav = Navigator & { audioSession?: { type: string } };

let song = false;

function set(kind: Kind): void {
  if (typeof navigator === 'undefined') return;
  const s = (navigator as Nav).audioSession;
  if (!s) return;
  try {
    if (s.type !== kind) s.type = kind;
  } catch {
    /* an older phone */
  }
}

/** Before a sound effect: stays 'playback' while a record is on, so the song isn't cut. */
export function forEffects(): void {
  set(song ? 'playback' : 'ambient');
}

/** A record starts (true) or stops (false). */
export function forSong(on: boolean): void {
  song = on;
  set(on ? 'playback' : 'ambient');
}

/**
 * Wakes a Web Audio context. An iPhone leaves it 'interrupted' (not 'suspended')
 * after a call, Siri or a trip to another app, and it stays silent until resumed.
 */
export function wake(ctx: AudioContext | null | undefined): void {
  if (!ctx) return;
  const state = ctx.state as string;
  if (state !== 'running' && state !== 'closed') void ctx.resume().catch(() => undefined);
}
