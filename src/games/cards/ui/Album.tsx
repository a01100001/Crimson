'use client';
import { useState } from 'react';
import { CARD, CARDS, dealtIn, FAVOURS, ROWS } from '../cards';
import { DUOS } from '../duos';
import { SmallCard, uiWords, type Look } from './CardFace';
import { nameOf } from './Pack';
import { Deck, NEON } from './Deck';

/** everybody, in four piles. Pick one up, and it takes the whole screen. */
export function Album({ look, box, favours, met, duos = [], onBack }: { look: Look; /** everybody that you know; none means everybody */ met?: string[]; /** pairs that have given themselves away */ duos?: string[]; /** the newest edition that's out */ box: number; favours: string[]; onBack: () => void }) {
  const s = uiWords(look.lang), [open, setOpen] = useState<{ ids: string[]; at: string } | null>(null);
  const piles: [string, string, string[]][] = [...ROWS.map((r): [string, string, string[]] => [r, s.layers[r], [...dealtIn(box), ...CARDS.filter((c) => c.foot)].filter((c) => (c.row === r || (c.row === 'any' && r === 'mud'))).map((c) => c.id)]), ['favour', s.favours, FAVOURS.map((c) => c.id)]];
  return (
    <div className="kg kg-page" dir={look.lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="kg-head"><button type="button" className="kg-round" aria-label={s.back} onClick={onBack}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7l7 7" /></svg></button><h1>{s.album}</h1></header>
      <div className="kg-piles">{piles.map(([k, name, ids]) => (
        <button key={k} type="button" className="kg-pile" style={{ '--n1': NEON[k][0], '--n2': NEON[k][1] } as React.CSSProperties} onClick={() => setOpen({ ids, at: ids[0] })}>
          <span className="kg-fan" aria-hidden="true">{ids.slice(0, 4).reverse().map((id, i) => <span key={id} style={{ '--i': i } as React.CSSProperties}><SmallCard id={id} look={look} still /></span>)}</span><b>{name}</b><small>{ids.length}</small>
        </button>))}</div>
      {piles.map(([k, name, ids]) => <section key={k}><h2 className="kg-cap">{name}</h2><div className="kg-grid">{ids.map((id, i) => <SmallCard key={id} id={id} look={look} i={i} state={(CARD[id].favour ? !favours.includes(id) : met && !met.includes(id)) ? 'dim' : undefined} onPick={() => setOpen({ ids, at: id })} />)}</div></section>)}
      {duos.length > 0 && <section><h2 className="kg-cap">{s.duos}</h2><ul className="kg-duos">{DUOS.filter((d) => duos.includes(d.id)).map((d) => <li key={d.id} style={{ '--n1': d.col[0], '--n2': d.col[1] } as React.CSSProperties}><SmallCard id={d.a} look={look} still /><SmallCard id={d.b} look={look} still /><span><b>{d.name[look.lang === 'ar' ? 1 : 0]}</b><small dir="auto">{nameOf(d.a, look)} + {nameOf(d.b, look)}</small>{d.text[look.lang === 'ar' ? 1 : 0]}</span></li>)}</ul></section>}
      {open && <Deck ids={open.ids} at={open.at} look={look} favours={favours} met={met} onClose={() => setOpen(null)} />}
    </div>
  );
}
