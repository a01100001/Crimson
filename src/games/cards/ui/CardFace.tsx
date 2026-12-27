'use client';
import { useState } from 'react';
import { CARD, wordsOf, type CardNames, type CardWords } from '../cards';
import { skillWords } from '../skills';
import { kitOf, kitWords, type Kind } from '../lanes';
import { AR, EN, say } from '../words';
import { Portrait } from './Portrait';

export interface Look { lang: 'en' | 'ar'; names?: CardNames; words?: CardWords; /** 1: a match from before the lanes, told the old way */ rules?: 1 | 2 }
/** What's printed on a card, under whichever rules are being played: its number, its mark, and what it does in words. */
export function faceOf(id: string, look: Look) {
  const c = CARD[id];
  if (look.rules === 1) { const k = c.skill && skillWords(c.skill, look.lang); return { pow: c.skill === 'dontshake' ? '?' : String(c.power), kind: undefined as Kind | undefined, name: k ? k.name : undefined, text: k ? k.text : undefined }; }
  const k = kitWords(id, look.lang), own = c.skill && skillWords(c.skill, look.lang);
  // the kind says what it does, and the card's own old name says how it does it
  return { pow: String(kitOf(id).p), kind: k.kind, name: k.kind && own ? `${k.name} · ${own.name}` : k.name, text: k.text };
}
const KIND_D: Record<Kind, string> = {
  strike: 'M5 19L15 9M13 5l6 6M4 20l3 0l-3-3ZM15 9l3-6l3 3l-6 3',
  rally: 'M6 21V3M6 4h11l-3 4l3 4H6',
  guard: 'M12 3l8 3v6q0 6-8 9q-8-3-8-9V6Z',
  revive: 'M5 12a7 7 0 1 0 2-5M5 3v5h5',
  steal: 'M7 20v-9M7 11V5q0-1.5 1.5-1.5T10 5v6M10 10V3.5q0-1.5 1.5-1.5T13 3.5V10M13 10V4.5q0-1.5 1.5-1.5T16 4.5V12M16 11q0-1.5 1.5-1.5T19 11v3q0 6-6 6H7',
  spy: 'M2 12Q12 3 22 12Q12 21 2 12ZM12 9.200a2.800 2.800 0 1 0 .01 0',
};
/** one mark for each of the six kinds; footsoldiers have none */
export function KindMark({ kind, className = 'kg-kind' }: { kind: Kind; className?: string }) {
  return <svg viewBox="0 0 24 24" className={`${className} kg-k-${kind}`} aria-hidden="true"><path d={KIND_D[kind]} /></svg>;
}
export const uiWords = (lang: 'en' | 'ar') => (lang === 'ar' ? AR : EN);
const tintOf = (id: string) => (CARD[id].favour ? 'favour' : CARD[id].row);

export function RowMark({ row }: { row: string }) {
  const d = row === 'mud' ? 'M4 15Q1 9 8 9Q9 3 12 3T16 9Q23 9 20 15Q12 20 4 15Z' : row === 'tower' ? 'M5 21V9H3V3h4v3h3V3h4v3h3V3h4v6h-2v12Z' : row === 'court' ? 'M3 19L2 7l6 5l4-8l4 8l6-5l-1 12Z' : 'M12 2l3 7l7 1l-5 5l1 7l-6-4l-6 4l1-7l-5-5l7-1Z';
  return <svg viewBox="0 0 24 24" className={`kg-mark kg-${row}`} aria-hidden="true"><path d={d} /></svg>;
}

/** a card in a hand: a picture, a number, and what row it's for */
export function SmallCard({ id, look, onPick, onHold, state, still, i = 0 }: { /** only a picture of a card */ still?: boolean; id: string; look: Look; onPick?: () => void; onHold?: () => void; state?: 'up' | 'out' | 'dim'; i?: number }) {
  const c = CARD[id], w = wordsOf(id, look.names, look.words), f = faceOf(id, look); let timer: ReturnType<typeof setTimeout> | undefined, held = false;
  if (still) return <span className={`kg-small${c.favour ? ' kg-gold' : ''}`}><Portrait id={id} tint={tintOf(id)} className="kg-pic" /><span className="kg-pow">{f.pow}</span>{f.kind && <KindMark kind={f.kind} />}</span>;
  return (
    <button type="button" className={`kg-small${state ? ` kg-${state}` : ''}${c.favour ? ' kg-gold' : ''}`} style={{ '--i': i } as React.CSSProperties} aria-pressed={state === 'up' || state === 'out'} aria-label={`${w.name}, ${f.pow}${f.name ? `, ${f.name}` : ''}`}
      onPointerDown={() => { held = false; if (onHold) timer = setTimeout(() => { held = true; onHold(); }, 480); }} onPointerUp={() => clearTimeout(timer)} onPointerLeave={() => clearTimeout(timer)} onPointerCancel={() => clearTimeout(timer)} onContextMenu={(e) => e.preventDefault()} onClick={() => { if (!held) onPick?.(); }}>
      <Portrait id={id} tint={tintOf(id)} live={state === 'up'} className="kg-pic" />
      <span className="kg-pow">{f.pow}</span>
      <RowMark row={c.row} />{f.kind && <KindMark kind={f.kind} />}
    </button>
  );
}

/** the whole card, alive */
export function BigCard({ id, look, note, onOpen, children }: { onOpen?: () => void; id: string; look: Look; note?: string; children?: React.ReactNode }) {
  const c = CARD[id], w = wordsOf(id, look.names, look.words), s = uiWords(look.lang), f = faceOf(id, look), [open, setOpen] = useState(false);
  return (
    <article className={`kg-big${c.favour ? ' kg-gold' : ''}`}>
      <div className="kg-window" onClick={onOpen}>
        {open ? <Portrait key="fox" id="fokus" tint="tower" live className="kg-pic" /> : <Portrait key={id} id={id} tint={tintOf(id)} live every={5} className="kg-pic" />}
        <span className="kg-pow">{f.pow}</span>
        <span className="kg-rowtag"><RowMark row={c.row} /></span>{f.kind && <KindMark kind={f.kind} className="kg-kind kg-kind-big" />}
      </div>
      <h3 dir="auto">{w.name}</h3>
      {open ? <p className="kg-story" dir="ltr">{w.story}</p> : (
        <>
          <p className="kg-skill">{f.name ? <><b>{f.name}.</b> {f.text}</> : <b>{s.noSkill}.</b>}</p>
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
