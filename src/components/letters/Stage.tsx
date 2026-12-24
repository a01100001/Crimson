'use client';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/** Covers the whole screen. Straight under <body>: a screen that is still sliding in would trap it. */
export function Stage({ label, onClose, children, className = '' }: { label: string; onClose: () => void; children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, o = document.body.style.overflow;
    box.current?.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = o;
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return close.current();
    if (e.key !== 'Tab' || !box.current) return;
    const all = [...box.current.querySelectorAll<HTMLElement>('button, input, textarea, a[href]')].filter((x) => !(x as HTMLButtonElement).disabled);
    if (!all.length) return e.preventDefault();
    const at = document.activeElement, end = e.shiftKey ? all[0] : all[all.length - 1];
    if (at === end || at === box.current) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
  };
  return createPortal(<div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className={`lt-stage ${className}`} onKeyDown={key}><div className="lt-motes" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--n': i } as React.CSSProperties} />)}</div>{children}</div>, document.body);
}
