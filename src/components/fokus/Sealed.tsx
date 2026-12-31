'use client';
// The letter with the seal: it lies there before anything else out there begins.
// The words are the sender's own. Without any there is no letter.
import { useEffect, useRef, useState } from 'react';
import { haptic, reducedMotion } from '@/lib/fx';
import { hear } from '@/fokus/yard/noises';
import { useApp } from '../AppContext';

export function Sealed({ text, open: shown = false, onClose }: { text: string; /** she has read it before */ open?: boolean; onClose: () => void }) {
  const { s } = useApp(), w = s.fokus.walk;
  const [open, setOpen] = useState(shown), [crack, setCrack] = useState(false), t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), first = useRef<HTMLButtonElement>(null);
  useEffect(() => { first.current?.focus({ preventScroll: true }); return () => clearTimeout(t.current); }, [open]);
  const go = () => { if (crack) return; setCrack(true); hear('snap'); haptic('success'); t.current = setTimeout(() => { hear('rise'); setOpen(true); }, reducedMotion() ? 0 : 900); };
  return (
    <div className="wk-post wk-first" role="dialog" aria-modal="true" aria-label={w.sealed}>
      {open ? (
        <article className="wk-letter" dir="auto">
          {text.trim().split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}
          <button ref={first} type="button" onClick={onClose}>{shown ? w.close : w.sealedGo}</button>
        </article>
      ) : (
        <div className="wk-env">
          <button ref={first} type="button" className={`wk-envelope${crack ? ' go' : ''}`} onClick={go} aria-label={w.sealedOpen}>
            <i className="flap" aria-hidden="true" />
            <svg className="seal" viewBox="0 0 64 64" aria-hidden="true">
              <g><path d="M32 4c6 0 8 4 13 6s9 3 11 8 0 8 2 14-1 9-4 13-3 8-9 10-8 1-13 3-9-1-13-3-8-2-10-8-1-8-4-13 0-9 2-14 0-9 5-12 9-1 20-4Z" fill="#a8323c" /><path d="M32 13a19 19 0 1 0 0 38 19 19 0 0 0 0-38Z" fill="none" stroke="#7c1f2a" strokeWidth="2.5" /><path d="M32 43 21 31.5a6.6 6.6 0 0 1 9.6-9l1.4 1.4 1.4-1.4a6.6 6.6 0 0 1 9.6 9Z" fill="#d96a6f" /></g>
            </svg>
          </button>
          <p>{w.sealedSub}</p>
          <span className="wk-open" aria-hidden="true">{w.sealedOpen}</span>
        </div>
      )}
    </div>
  );
}
