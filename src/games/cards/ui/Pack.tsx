'use client';
// Who's coming to the war: twenty out of everybody that you know. And the two
// small sheets after a match: somebody new, and somebody who'd rather go home.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CARD, wordsOf } from '../cards';
import { DECK, mend, READY } from '../decks';
import type { Sky } from '../engine';
import { sfx } from '../stage/sound';
import { say } from '../words';
import { BigCard, SmallCard, uiWords, type Look } from './CardFace';
import { Deck } from './Deck';
import { SkyMark } from './SkyMark';

export interface PackProps { look: Look; /** everybody who could come; a hostage counts */ have: string[]; hostage?: string; /** out on this phone, and not between the two of them yet */ early?: string[]; deck: string[]; sky?: Sky; onSave: (cards: string[]) => void; onBack: () => void }
export function Pack({ look, have, hostage, early = [], deck, sky, onSave, onBack }: PackProps) {
  const s = uiWords(look.lang), [open, setOpen] = useState<string | null>(null), [note, setNote] = useState(''), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // two of somebody can be here at once, if one of them's a hostage, so it's places that are picked, and not names
  const taken = (cards: string[]) => { const left = [...cards], on = new Set<number>(); have.forEach((c, i) => { const j = left.indexOf(c); if (j >= 0) { left.splice(j, 1); on.add(i); } }); return on; };
  const [on, setOn] = useState(() => taken(deck)), held = hostage ? have.lastIndexOf(hostage) : -1;
  useEffect(() => () => clearTimeout(timer.current), []);
  const tell = (t: string) => { setNote(t); clearTimeout(timer.current); timer.current = setTimeout(() => setNote(''), 2600); };
  const flip = (i: number) => { const n = new Set(on); if (n.has(i)) n.delete(i); else if (n.size >= DECK) return tell(s.deckFull); else n.add(i); sfx('tap'); setOn(n); };
  const piles = useMemo(() => (['mud', 'tower', 'court'] as const).map((r) => [r, have.map((c, i) => [c, i] as const).filter(([c]) => CARD[c].row === r || (r === 'mud' && CARD[c].row === 'any')).sort((a, b) => CARD[b[0]].power - CARD[a[0]].power)] as const), [have]);
  const cards = have.filter((_, i) => on.has(i)), full = cards.length === DECK;
  return (
    <div className="kg kg-page kg-packing" dir={look.lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="kg-head"><button type="button" className="kg-round" aria-label={s.back} onClick={onBack}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7l7 7" /></svg></button><div><h1>{s.deck}</h1><p>{say(s.deckSub, { n: have.length })}</p></div></header>
      {sky && <p className="kg-sky"><SkyMark sky={sky} /><span>{s.sky[sky]}</span></p>}
      <p>{s.deckHint}</p>
      {piles.map(([r, l]) => <section key={r}><h2 className="kg-cap">{s.layers[r]} <small>{l.filter(([, i]) => on.has(i)).length}</small></h2><div className="kg-grid">{l.map(([c, i]) => <span key={i} className={`kg-pick${on.has(i) ? ' kg-in' : ''}${i === held ? ' kg-tied' : ''}`}><SmallCard id={c} look={look} onPick={() => flip(i)} onHold={() => setOpen(c)} />{i === held ? <small>{s.hostage}</small> : early.includes(c) && <small>{s.foxOnly}</small>}</span>)}</div></section>)}
      <footer className="kg-cart" role="status"><b>{note || say(s.deckCount, { n: cards.length, m: DECK })}</b>
        <span className="kg-btns">{on.size > 0 && <button type="button" className="kg-btn kg-thin" onClick={() => setOn(new Set())}>{s.deckAgain}</button>}{full ? <button type="button" className="kg-btn" onClick={() => { sfx('yay'); onSave(cards); }}>{s.deckSave}</button> : <button type="button" className="kg-btn" onClick={() => { sfx('card'); setOn(taken(cards.length ? mend(cards, have) : mend(READY, have))); }}>{s.deckFill}</button>}</span>
      </footer>
      {open && <Deck ids={[...new Set(piles.flatMap(([, l]) => l.map(([c]) => c)))]} at={open} look={look} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** one of three. Used for whoever's new, and for whoever isn't going home */
export function Choose({ look, title, body, go, from, onPick }: { look: Look; title: string; body: string; go: string; from: string[]; onPick: (card: string) => void }) {
  const [at, setAt] = useState<string | undefined>();
  return (
    <div className="kg-cover"><div className="kg-sheet kg-swap" role="dialog" aria-modal="true" aria-label={title} dir={look.lang === 'ar' ? 'rtl' : 'ltr'}>
      <h2>{title}</h2><p>{body}</p>
      <div className="kg-grid kg-three">{from.map((c, i) => <SmallCard key={c} id={c} look={look} i={i} state={at === c ? 'up' : undefined} onPick={() => { sfx('tap'); setAt(c); }} />)}</div>
      {at ? <><BigCard key={at} id={at} look={look} /><button type="button" className="kg-btn kg-wide" onClick={() => { sfx('yay'); onPick(at); }}>{go}</button></> : null}
    </div></div>
  );
}
export const nameOf = (id: string, look: Look) => wordsOf(id, look.names, look.words).name;
