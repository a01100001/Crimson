'use client';
// One of his papers, held up to her face: the poster, the note on his door or
// the label on the empty jar. Real text, so it is sharp on every phone.
import '@/fokus/papers.css';
import { TAIL, TIP, type PaperId as Any } from '@/fokus/stage/papers';
import { NAV_ICONS } from '@/lib/content';
import { useApp } from '../AppContext';
import { Icon } from '../Icon';
import { useDialog } from './Sheet';

/** the others have a back (Turning.tsx) */
export type PaperId = Exclude<Any, 'lost' | 'slip' | 'found'>;
const NAME: Record<PaperId, string> = { poster: 'MISSING', note: 'Gone hunting.', tail: 'TAIL' };

export function Paper({ id, says, onClose, onFollow }: { id: PaperId; says?: string; onClose: () => void; onFollow?: () => void }) {
  const { s } = useApp();
  const box = useDialog(onClose);
  return (
    <div ref={box} tabIndex={-1} className="pp" role="dialog" aria-modal="true" aria-label={NAME[id]} onClick={onClose}>
      <div className={`pp-sheet pp-${id}`} lang="en" dir="ltr">
        <div>
          {id === 'poster' && <svg viewBox="0 0 100 100" aria-hidden="true"><path d={TAIL} /><path d={TIP} /></svg>}
          <h2>{NAME[id]}</h2>
          {id === 'poster' && (
            <>
              <p>one tail, white</p>
              <p>answers to nobody</p>
              <p className="pp-fine">Last seen: behind me.</p>
            </>
          )}
          {id === 'note' && (
            <>
              <p>Back soon. Or late.</p>
              <p>Mostly late.</p>
              <p className="pp-sign">F.</p>
            </>
          )}
          {id === 'tail' && <p>(borrowed)</p>}
        </div>
      </div>
      {says && <p className="pp-says" lang="en" dir="ltr">{says}</p>}
      {onFollow && <button type="button" className="btn" onClick={(e) => { e.stopPropagation(); onFollow(); }}>{s.fokus.follow}</button>}
      <button type="button" className="icon-btn pp-x" onClick={onClose} aria-label={s.common.close}><Icon d={NAV_ICONS.close} /></button>
    </div>
  );
}
