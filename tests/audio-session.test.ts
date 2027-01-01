import { afterEach, describe, expect, it, vi } from 'vitest';
import { forEffects, forSong, wake } from '@/lib/audio-session';

type Nav = Navigator & { audioSession?: { type: string } };

describe('iPhone sound session', () => {
  afterEach(() => {
    forSong(false);
    delete (navigator as Nav).audioSession;
  });

  it('keeps effects ambient, but a record plays like music until it stops', () => {
    (navigator as Nav).audioSession = { type: 'auto' };
    forEffects();
    expect((navigator as Nav).audioSession!.type).toBe('ambient');
    forSong(true);
    expect((navigator as Nav).audioSession!.type).toBe('playback');
    forEffects(); // a pop while the record is on doesn't cut the song
    expect((navigator as Nav).audioSession!.type).toBe('playback');
    forSong(false);
    expect((navigator as Nav).audioSession!.type).toBe('ambient');
  });

  it('does nothing on a phone without audioSession', () => {
    expect(() => { forEffects(); forSong(true); }).not.toThrow();
  });

  it('wakes a context that an iPhone left interrupted or suspended, not a running or closed one', () => {
    for (const [state, calls] of [['interrupted', 1], ['suspended', 1], ['running', 0], ['closed', 0]] as const) {
      const resume = vi.fn(() => Promise.resolve());
      wake({ state, resume } as unknown as AudioContext);
      expect(resume).toHaveBeenCalledTimes(calls);
    }
    expect(() => wake(null)).not.toThrow();
  });
});
