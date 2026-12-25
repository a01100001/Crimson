'use client';
import { useEffect, useRef } from 'react';
import { NAV_ICONS } from '@/lib/content';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';

/** Focus, Escape and a page that stays put, for anything that covers it. */
export function useDialog(onClose: () => void) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    document.addEventListener('keydown', key);
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = o;
      before?.focus?.();
    };
  }, []);
  return box;
}

export function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: React.ReactNode; tall?: boolean }) {
  const { s } = useApp();
  const box = useDialog(onClose);
  return (
    <div className="backdrop" onClick={onClose}>
      <div ref={box} tabIndex={-1} className={`sheet fk-sheet${tall ? ' fk-tall' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={s.common.close}>
            <Icon d={NAV_ICONS.close} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
