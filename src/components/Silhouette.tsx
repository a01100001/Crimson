'use client';
import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '@/lib/fx';
import type { Theme } from '@/lib/themes';

/** Eases a number toward its new value with requestAnimationFrame (paint-like reveal). */
function useEased(target: number, ms = 900): number {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      from.current = target;
      setV(target);
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const x = a + (target - a) * e;
      from.current = x;
      setV(x);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

// Silhouette meter. With a photo: the photo is shown as a flat, colourless
// silhouette (its dark shapes in the theme's track colour), and the real photo
// is revealed from the bottom up, with a light "illustrated" posterise filter,
// as kisses and notes come in. Each filled round can use the next photo.
// Without a photo, a drawn placeholder figure is used.

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h.slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const BODY = 'M150 50a40 40 0 1 1 0 80a40 40 0 1 1 0-80z M78 400c0-90 30-235 72-235s72 145 72 235z';

function Placeholder({ theme }: { theme: Theme }) {
  return (
    <g>
      <rect width="300" height="400" fill={theme.pms} opacity="0.35" />
      <circle cx="150" cy="90" r="40" fill={theme.ovul} />
      <rect x="120" y="80" width="24" height="12" rx="4" fill={theme.text} />
      <rect x="156" y="80" width="24" height="12" rx="4" fill={theme.text} />
      <path d="M132 106q18 14 36 0" stroke={theme.text} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M78 400c0-90 30-235 72-235s72 145 72 235z" fill={theme.period} />
      <path d="M150 300s-22-14-22-30a12 12 0 0 1 22-7a12 12 0 0 1 22 7c0 16-22 30-22 30z" fill={theme.screen} />
    </g>
  );
}

export function Silhouette({ theme, pct, round, label, photo }: { theme: Theme; pct: number; round: number; label: string; photo?: string }) {
  const p = useEased(Math.max(0, Math.min(100, pct)));
  const h = 400 * (p / 100);
  const id = `sil-${round}-${theme.id}`;
  const [r, g, b] = rgb(theme.muted);
  const [lr, lg, lb] = rgb(theme.text);

  return (
    <svg viewBox="0 0 300 400" width="180" height="240" role="img" aria-label={label} style={{ alignSelf: 'center', borderRadius: theme.radius, overflow: 'hidden', background: theme.surface }}>
      <defs>
        <clipPath id={`${id}-fill`}>
          <rect x="0" y={400 - h} width="300" height={h} />
        </clipPath>
        <clipPath id={`${id}-body`}>
          <path d={BODY} />
        </clipPath>
        {/* dark parts of the photo -> flat, colourless shape */}
        <filter id={`${id}-ghost`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={`0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  -0.9 -1.8 -0.3 0 2.05`} />
          <feComponentTransfer>
            <feFuncA type="discrete" tableValues="0 0 0.55 1 1" />
          </feComponentTransfer>
        </filter>
        <filter id={`${id}-edge`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={`0 0 0 0 ${lr}  0 0 0 0 ${lg}  0 0 0 0 ${lb}  -0.9 -1.8 -0.3 0 2.05`} />
          <feComponentTransfer>
            <feFuncA type="discrete" tableValues="0 1 1 1 1" />
          </feComponentTransfer>
        </filter>
        {/* light posterise for an illustrated look */}
        <filter id={`${id}-poster`} colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="discrete" tableValues="0 0.2 0.4 0.6 0.8 1" />
            <feFuncG type="discrete" tableValues="0 0.2 0.4 0.6 0.8 1" />
            <feFuncB type="discrete" tableValues="0 0.2 0.4 0.6 0.8 1" />
          </feComponentTransfer>
          <feColorMatrix type="saturate" values="1.1" />
        </filter>
      </defs>

      {photo ? (
        <>
          <image href={photo} x="0" y="0" width="300" height="400" preserveAspectRatio="xMidYMid slice" filter={`url(#${id}-edge)`} opacity="0.18" />
          <image href={photo} x="0" y="0" width="300" height="400" preserveAspectRatio="xMidYMid slice" filter={`url(#${id}-ghost)`} opacity="0.45" />
          <g clipPath={`url(#${id}-fill)`}>
            <image href={photo} x="0" y="0" width="300" height="400" preserveAspectRatio="xMidYMid slice" filter={`url(#${id}-poster)`} />
          </g>
        </>
      ) : (
        <>
          <path d={BODY} fill={theme.track} />
          <g clipPath={`url(#${id}-body)`}>
            <g clipPath={`url(#${id}-fill)`}>
              <Placeholder theme={theme} />
            </g>
          </g>
          <path d={BODY} fill="none" stroke={theme.line} strokeWidth="3" />
        </>
      )}
      {p > 0 && p < 100 && (
        <g transform={`translate(0 ${400 - h})`}>
          {/* a wet paint edge that wobbles while she fills him in */}
          <path className="sil-wave" d="M-40 0q15-8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" stroke={theme.period} strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
