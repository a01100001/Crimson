'use client';
import { useState } from 'react';
import { CARD, wordsOf, type CardNames, type CardWords } from '../cards';
import { skillWords } from '../skills';
import { AR, EN, say } from '../words';
import { Portrait } from './Portrait';

export interface Look { lang: 'en' | 'ar'; names?: CardNames; words?: CardWords }
export const uiWords = (lang: 'en' | 'ar') => (lang === 'ar' ? AR : EN);
const tintOf = (id: string) => (CARD[id].favour ? 'favour' : CARD[id].row);

export function RowMark({ row }: { row: string }) {
  const d = row === 'mud' ? 'M4 15Q1 9 8 9Q9 3 12 3T16 9Q23 9 20 15Q12 20 4 15Z' : row === 'tower' ? 'M5 21V9H3V3h4v3h3V3h4v3h3V3h4v6h-2v12Z' : row === 'court' ? 'M3 19L2 7l6 5l4-8l4 8l6-5l-1 12Z' : 'M12 2l3 7l7 1l-5 5l1 7l-6-4l-6 4l1-7l-5-5l7-1Z';
  return <svg viewBox="0 0 24 24" className={`kg-mark kg-${row}`} aria-hidden="true"><path d={d} /></svg>;
}

/** a card in a hand: a picture, a number, and what row it's for */
export function SmallCard({ id, look, onPick, onHold, state, still, i = 0 }: { /** only a picture of a card */ still?: boolean; id: string; look: Look; onPick?: () => void; onHold?: () => void; state?: 'up' | 'out' | 'dim'; i?: number }) {
  const c = CARD[id], w = wordsOf(id, look.names, look.words); let timer: ReturnType<typeof setTimeout> | undefined, held = false;
  if (still) return <span className={`kg-small${c.favour ? ' kg-gold' : ''}`}><Portrait id={id} tint={tintOf(id)} className="kg-pic" /><span className="kg-pow">{c.skill === 'dontshake' ? '?' : c.power}</span></span>;
  return (
    <button type="button" className={`kg-small${state ? ` kg-${state}` : ''}${c.favour ? ' kg-gold' : ''}`} style={{ '--i': i } as React.CSSProperties} aria-pressed={state === 'up' || state === 'out'} aria-label={`${w.name}, ${c.power}`}
      onPointerDown={() => { held = false; if (onHold) timer = setTimeout(() => { held = true; onHold(); }, 480); }} onPointerUp={() => clearTimeout(timer)} onPointerLeave={() => clearTimeout(timer)} onPointerCancel={() => clearTimeout(timer)} onContextMenu={(e) => e.preventDefault()} onClick={() => { if (!held) onPick?.(); }}>
      <Portrait id={id} tint={tintOf(id)} live={state === 'up'} className="kg-pic" />
      <span className="kg-pow">{c.skill === 'dontshake' ? '?' : c.power}</span>
      <RowMark row={c.row} />
    </button>
  );
}

/** the whole card, alive */
export function BigCard({ id, look, note, onOpen, children }: { onOpen?: () => void; id: string; look: Look; note?: string; children?: React.ReactNode }) {
  const c = CARD[id], w = wordsOf(id, look.names, look.words), s = uiWords(look.lang), k = c.skill && skillWords(c.skill, look.lang), [open, setOpen] = useState(false);
  return (
    <article className={`kg-big${c.favour ? ' kg-gold' : ''}`}>
      <div className="kg-window" onClick={onOpen}>
        {open ? <Portrait key="fox" id="fokus" tint="tower" live className="kg-pic" /> : <Portrait key={id} id={id} tint={tintOf(id)} live every={5} className="kg-pic" />}
        <span className="kg-pow">{c.skill === 'dontshake' ? '?' : c.power}</span>
        <span className="kg-rowtag"><RowMark row={c.row} /></span>
      </div>
      <h3 dir="auto">{w.name}</h3>
      {open ? <p className="kg-story" dir="ltr">{w.story}</p> : (
        <>
          <p className="kg-skill">{k ? <><b>{k.name}.</b> {k.text}</> : <b>{s.noSkill}.</b>}</p>
          <p className="kg-quote" dir="ltr">{w.quote}</p>
        </>
      )}
      {note && <p className="kg-note">{note}</p>}
      <button type="button" className="kg-link" onClick={() => setOpen(!open)}>{open ? s.back : s.story}</button>
      {children}
    </article>
  );
}
export const lockedNote = (id: string, open: boolean, lang: 'en' | 'ar') => { const f = CARD[id].favour, s = uiWords(lang); return f ? (open ? s.unlocked : say(s.locked, { what: s.favourOf[f] ?? f })) : undefined; };
