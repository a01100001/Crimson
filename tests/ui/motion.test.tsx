import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { burst, reducedMotion } from '@/lib/fx';
import { play, setSound, soundOn, soundSetting } from '@/lib/sound';

const g = globalThis as { __MOTION__?: boolean };

describe('motion effects', () => {
  beforeEach(() => (g.__MOTION__ = true));
  afterEach(() => {
    g.__MOTION__ = false;
    document.querySelector('.fx-layer')?.remove();
  });

  it('bursts particles and cleans them up', async () => {
    const el = document.createElement('button');
    document.body.appendChild(el);
    expect(reducedMotion()).toBe(false);
    expect(burst(el, 'confetti', 20)).toBe(20);
    expect(document.querySelectorAll('.fx-layer .fx-p').length).toBe(20);
    expect(burst(el, 'blood', 99)).toBe(36); // capped for slow phones
    await new Promise((r) => setTimeout(r, 1700));
    expect(document.querySelectorAll('.fx-layer .fx-p').length).toBe(0);
  });

  it('does nothing when the phone asks for reduced motion', () => {
    g.__MOTION__ = false;
    expect(reducedMotion()).toBe(true);
    expect(burst(document.body, 'hearts')).toBe(0);
    expect(document.querySelectorAll('.fx-p').length).toBe(0);
  });

  it('has one switch for every sound, and never throws without audio', () => {
    localStorage.removeItem('dg-sound');
    expect(soundSetting()).toBe('auto');
    expect(soundOn()).toBe(true);
    setSound(false);
    expect(soundOn()).toBe(false);
    expect(() => play('pop')).not.toThrow();
    setSound(true);
    expect(soundOn()).toBe(true);
    expect(() => play('noir')).not.toThrow(); // jsdom has no AudioContext
  });

  it('keeps the missed-pill sheet still: no bursts, no haptics, motion switched off', () => {
    const src = readFileSync('src/components/Pill.tsx', 'utf8');
    const body = src.slice(src.indexOf('function MissedSheet'), src.indexOf('/** The heart of the home screen'));
    expect(body).toContain('sheet calm noir-sheet');
    expect(body).not.toMatch(/burst\(|haptic\(/);
    const css = readFileSync('src/app/globals.css', 'utf8');
    expect(css).toMatch(/\.calm,\s*\.calm \*,\s*\.calm::after \{\s*animation: none !important;\s*transition: none !important;/);
    // every motion rule sits behind the reduced-motion guard
    const motion = css.slice(css.indexOf('/* ------------------------------------------------------------------ motion'));
    const outside = motion.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}\n/g, '');
    expect(outside).not.toMatch(/^\s+animation: (?!none|fx-)/m);
  });
});
