'use client';
// A page out of a book with a few lines on it, and one of them is the one.
// He has an answer to each; the right one brings what's written under it.
import '@/fokus/papers.css';
import { useState } from 'react';
import type { Sheet as Page } from '@/fokus/stories';
import { haptic } from '@/lib/fx';
import { NAV_ICONS } from '@/lib/content';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';
import { useDialog } from './Sheet';

/** He isn't pointing. He's standing. */
const Bird = () => (
  <svg className="pp-bird" viewBox="0 0 64 60" aria-hidden="true">
    <path d="M25 50v7M38 50v7M21 58h8M34 58h8" fill="none" stroke="#8a4a1c" strokeWidth="3" strokeLinecap="round" />
    <path d="M8 34C8 16 19 6 33 6s25 11 25 27-11 20-26 20S8 48 8 34Z" fill="#ef8a34" />
    <path d="M20 40c0-9 6-14 14-14s15 6 15 14-7 11-15 11-14-3-14-11Z" fill="#fbdca6" />
    <circle cx="22" cy="21" r="7" fill="#fff" /><circle cx="40" cy="20" r="8" fill="#fff" />
    <circle cx="19" cy="23" r="3" fill="#1b141c" /><circle cx="43" cy="17" r="3" fill="#1b141c" />
    <path d="M27 27l12 1-7 8Z" fill="#c8501e" />
  </svg>
);

export function Choosing({ sheet, found, lift, over, onFound, onClose }: { sheet: Page; found: boolean; /** somebody has come to stand on the right line, and says so */ lift?: string; over?: string; onFound: () => void; onClose: () => void }) {
  const { s } = useApp();
  const box = useDialog(onClose);
  const [at, setAt] = useState<number | null>(null);
  const [done, setDone] = useState(found);
  const [head, ...rest] = sheet.front;
  const says = at === null ? lift ?? '' : (sheet.picks![at].right && over) || sheet.picks![at].says;
  const pick = (i: number) => {
    setAt(i);
    haptic(sheet.picks![i].right ? 'pop' : 'soft');
    if (!sheet.picks![i].right || done) return;
    setDone(true);
    onFound();
  };
  return (
    <div ref={box} tabIndex={-1} className="pp" role="dialog" aria-modal="true" aria-label={sheet.front.join(' ')} onClick={onClose}>
      <div className="pp-page" lang="en" dir="ltr" onClick={(e) => e.stopPropagation()}>
        <b>{head}</b>
        {rest.map((x) => <span key={x}>{x}</span>)}
        <ol>
          {sheet.picks!.map((x, i) => (
            <li key={x.words}>
              <button type="button" className={done && x.right ? 'pp-this' : at === i ? 'pp-not' : undefined} aria-pressed={at === i} onClick={() => pick(i)}>{x.words}</button>
              {lift && x.right && !done && <Bird />}
            </li>
          ))}
        </ol>
        <p className="pp-new" aria-live="polite">{done && sheet.back.map((x) => <span key={x}>{x}</span>)}</p>
      </div>
      <p className="pp-says" lang="en" dir="ltr" aria-live="polite" hidden={!says}>{says}</p>
      <button type="button" className="icon-btn pp-x" onClick={onClose} aria-label={s.common.close}><Icon d={NAV_ICONS.close} /></button>
    </div>
  );
}
