import { play, type Sfx } from './sound';

// Small, dependency-free effects: particle bursts, haptics, theme wipe.
// Everything is transform/opacity only (compositor-friendly on mid-range
// Android), capped in particle count, and skipped when the user asks for
// reduced motion. Nothing here is ever used on the missed-pill screen.

export type BurstKind = 'confetti' | 'blood' | 'hearts' | 'kisses' | 'sparkle';

export function reducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const HAPTICS = {
  tap: 12,
  pop: [18, 40, 28],
  success: [20, 60, 20, 60, 40],
  heartbeat: [60, 120, 60],
  soft: 8,
} as const;

export function haptic(kind: keyof typeof HAPTICS) {
  try {
    navigator.vibrate?.(HAPTICS[kind] as number | number[]);
  } catch {
    /* some browsers throw without a user gesture */
  }
}

type Point = { x: number; y: number };

function centerOf(target: Element | Point | null | undefined): Point {
  if (!target) return { x: window.innerWidth / 2, y: window.innerHeight / 3 };
  if ('x' in target && 'y' in target && !(target instanceof Element)) return target;
  const r = (target as Element).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

let layer: HTMLDivElement | null = null;
function getLayer(): HTMLDivElement {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  return layer;
}

const COLORS = ['var(--period)', 'var(--pms)', 'var(--fertile)', 'var(--ovul)'];
const GLYPH: Partial<Record<BurstKind, string[]>> = {
  hearts: ['♥', '♥', '❤'],
  kisses: ['💋', '♥', '💋'],
  sparkle: ['✦', '✧', '✦'],
};

/** A one-shot particle burst at an element or point. Returns the particle count. */
const SOUND: Record<BurstKind, Sfx[]> = { confetti: ['pop', 'chime'], blood: ['drip'], hearts: ['heart'], kisses: ['kiss'], sparkle: ['chime'] };

export function burst(target: Element | Point | null | undefined, kind: BurstKind = 'confetti', count?: number): number {
  if (typeof document === 'undefined') return 0;
  SOUND[kind].forEach(play);
  if (reducedMotion()) return 0;
  const n = Math.min(count ?? (kind === 'confetti' ? 26 : kind === 'blood' ? 14 : 12), 36);
  const { x, y } = centerOf(target);
  const host = getLayer();
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span');
    p.className = `fx-p fx-${kind}`;
    const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.6;
    const up = kind === 'hearts' || kind === 'kisses';
    const dist = (up ? 50 : 70) + Math.random() * (up ? 70 : 90);
    const dx = Math.cos(ang) * dist;
    const dy = up ? -60 - Math.random() * 120 : Math.sin(ang) * dist + (kind === 'blood' ? 40 : 0);
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty('--dx', `${dx.toFixed(0)}px`);
    p.style.setProperty('--dy', `${dy.toFixed(0)}px`);
    p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 720)}deg`);
    p.style.setProperty('--d', `${(0.7 + Math.random() * 0.5).toFixed(2)}s`);
    p.style.setProperty('--c', COLORS[i % COLORS.length]);
    const g = GLYPH[kind];
    if (g) p.textContent = g[i % g.length];
    frag.appendChild(p);
    const kill = () => p.remove();
    p.addEventListener('animationend', kill, { once: true });
    setTimeout(kill, 1600);
  }
  host.appendChild(frag);
  return n;
}

/**
 * Theme change with a circular wipe from the button (View Transitions where
 * the browser has them), otherwise an instant change plus a small bounce.
 */
export function themeWipe(from: Element | Point | null | undefined, apply: () => void) {
  play('whoosh');
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (reducedMotion() || typeof doc.startViewTransition !== 'function') {
    apply();
    return;
  }
  const { x, y } = centerOf(from);
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const vt = doc.startViewTransition(apply);
  void vt.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' } as KeyframeAnimationOptions,
      );
    })
    .catch(() => undefined);
}
