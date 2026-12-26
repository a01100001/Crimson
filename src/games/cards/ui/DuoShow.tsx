'use client';
// Two of them, the whole screen, and as much noise as a phone can make.
import { CARD } from '../cards';
import { DUOS } from '../duos';
import type { Look } from './CardFace';
import { nameOf } from './Pack';
import { Portrait } from './Portrait';

export function DuoShow({ id, look, onSkip }: { id: string; look: Look; onSkip: () => void }) {
  const d = DUOS.find((x) => x.id === id); if (!d) return null; const l = look.lang === 'ar' ? 1 : 0, tint = (c: string) => CARD[c].row;
  return (
    <div className="kg kg-duo" role="status" style={{ '--n1': d.col[0], '--n2': d.col[1] } as React.CSSProperties} onClick={onSkip}>
      <i className="kg-rays" aria-hidden="true" />
      <div className="kg-half kg-ha"><Portrait id={d.a} tint={tint(d.a)} live every={2.6} zoom={0.84} /><span dir="auto">{nameOf(d.a, look)}</span></div>
      <div className="kg-half kg-hb"><Portrait id={d.b} tint={tint(d.b)} live every={2.6} zoom={0.84} /><span dir="auto">{nameOf(d.b, look)}</span></div>
      <i className="kg-slash" aria-hidden="true" />
      <b className="kg-shout" dir="ltr">{d.word}</b>
      <p dir={l ? 'rtl' : 'ltr'}><strong>{d.name[l]}</strong>{d.text[l]}</p>
    </div>
  );
}
