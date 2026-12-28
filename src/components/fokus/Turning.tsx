'use client';
// A paper with two sides. Each touch gets a word from him, and one of them
// turns it over. What it says comes from the family file.
import '@/fokus/papers.css';
import { useState } from 'react';
import { BACK } from '@/fokus/stage/papers';
import type { Sheet as Side } from '@/fokus/stories';
import { haptic } from '@/lib/fx';
import { NAV_ICONS } from '@/lib/content';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';
import { useDialog } from './Sheet';

/** Which side is up at the i-th touch, counted from 0. After his last word it just turns. */
export function sideAt(x: Side, i: number): { back: boolean; says: string } {
  const last = Math.max(x.says.length, x.turn) - 1;
  return { back: i < x.turn - 1 ? false : i <= last || (i - last) % 2 === 0, says: i <= last ? x.says[i] ?? '' : '' };
}
/** She goes on where she stopped. A paper that she has turned before starts at the front again. */
export const startAt = (x: Side, touched: number) => (touched >= x.turn ? Math.max(0, x.turn - 2) : touched);

export function Turning({ sheet, touched, lift, over, onTouch, onClose }: { sheet: Side; touched: number; /** somebody has knocked against a corner */ lift?: string; /** what somebody else says to that */ over?: string; onTouch: (n: number, back: boolean) => void; onClose: () => void }) {
  const { s } = useApp();
  const box = useDialog(onClose);
  const [i, setI] = useState(() => (lift ? Math.max(0, sheet.turn - 2) : startAt(sheet, touched)));
  const [from, setFrom] = useState(true); // nobody has touched it since it was opened
  const at = sideAt(sheet, i), says = lift && from ? lift : at.says, found = sheet.id === 'found', lost = found || sheet.id === 'lost';
  const touch = () => {
    const n = i + 1, next = sideAt(sheet, n);
    setI(n);
    setFrom(false);
    haptic(next.back !== at.back ? 'pop' : 'soft');
    onTouch(n + 1, next.back);
  };
  return (
    <div ref={box} tabIndex={-1} className="pp" role="dialog" aria-modal="true" aria-label={sheet.front.join(' ')} onClick={onClose}>
      <button type="button" className={`pp-turn pp-${lost ? 'lost' : sheet.id}${found ? ' pp-found' : ''}${at.back ? ' pp-over' : ''}${lift && from ? ' pp-lift' : ''}`} lang="en" dir="ltr" onClick={(e) => { e.stopPropagation(); touch(); }}>
        <span className="pp-front" aria-hidden={at.back}>
          {lost && <svg viewBox="0 0 100 100" aria-hidden="true"><path d={BACK.leg} /><path d={BACK.heel} /><path d={BACK.ribs} /><path d={BACK.thread} /></svg>}
          {lost && <b>{found && <s>MISSING</s>}{found ? 'LOST' : 'MISSING'}</b>}
          {sheet.front.map((x) => <span key={x}>{x}</span>)}
          {lift && <i aria-hidden="true"><em>{sheet.back.join(' ').split(' ').slice(-3).join(' ')}</em></i>}
        </span>
        <span className="pp-back" aria-hidden={!at.back}>{sheet.back.map((x) => <span key={x}>{x}</span>)}</span>
      </button>
      <p className="pp-says" lang="en" dir="ltr" aria-live="polite" hidden={!says && !(over && at.back)}>{over && at.back ? over : says}</p>
      <button type="button" className="icon-btn pp-x" onClick={onClose} aria-label={s.common.close}><Icon d={NAV_ICONS.close} /></button>
    </div>
  );
}
