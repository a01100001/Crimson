'use client';
import { useEffect, useRef, useState } from 'react';
import { countIn } from '../cards';
import { Stage } from '../stage/stage';
import { WORLDS } from '../stage/worlds';
import { say } from '../words';
import { KindMark, uiWords, type Look } from './CardFace';
import { KIND_HOW, KIND_WORDS, KINDS, RULES } from '../lanes';
import { Portrait } from './Portrait';

export interface LobbyProps {
  look: Look; /** the newest edition that's out */ box: number; them: string; /** the card that stands for them */ face?: string; onBack?: () => void;
  /** a match that's already going, and whose turn it is */
  bot?: boolean; pair?: 'mine' | 'theirs' | 'moved';
  onBot?: () => void; onPair?: () => void; onAlbum: () => void; /** your twenty, and what there is to say about whoever isn't at home */ onDeck?: () => void; about?: string; children?: React.ReactNode;
}

/** a bit of the war that you can watch before you join it */
function Window() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = cv.current; if (!el?.getContext?.('2d') || typeof Path2D === 'undefined') return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, st = new Stage(el, { calm }); st.world = WORLDS[0]; st.resize();
    ([['fokus', 3, 10], ['cheeks', 3, 4], ['mage', 4, 6], ['dj', 4, 5], ['father', 5, 6], ['pfft', 2, 5], ['dragon', 1, 3], ['bird', 1, 5], ['duke', 0, 6]] as const).forEach(([id, r, p]) => st.add(id, r, p)); st.start();
    let i = 0; const t = calm ? undefined : setInterval(() => { const a = st.actors[(i += 4) % st.actors.length]; if (a) { st.focus(a.row); st.act(a, 'skill', 2.6); } if (i % 20 === 0) st.setWorld(WORLDS[(i / 20) % 3]); }, 2900);
    return () => { clearInterval(t); st.stop(); };
  }, []);
  return <div className="kg-stagebox"><canvas ref={cv} aria-hidden="true" /></div>;
}

export function Lobby({ look, box, them, face = 'mage', onBack, bot, pair, onBot, onPair, onAlbum, onDeck, about, children }: LobbyProps) {
  const s = uiWords(look.lang), [how, setHow] = useState(false);
  return (
    <div className="kg kg-page" dir={look.lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="kg-head">{onBack && <button type="button" className="kg-round" aria-label={s.back} onClick={onBack}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7l7 7" /></svg></button>}<div><h1>{s.title}</h1><p>{say(s.sub, { n: countIn(box) })}</p></div></header>
      <Window />
      <div className="kg-list">
        {onPair && <button type="button" className={`kg-tile${pair === 'moved' || pair === 'mine' ? ' kg-hot' : ''}`} onClick={onPair}><Portrait id={face} tint="tower" live className="kg-tilepic" /><span><b>{say(s.playThem, { name: them })}</b><small>{pair === 'moved' ? say(s.theyMoved, { name: them }) : pair === 'mine' ? s.yourTurn : pair === 'theirs' ? say(s.theirTurn, { name: them }) : ''}</small></span></button>}
        {onBot && <button type="button" className="kg-tile" onClick={onBot}><Portrait id="fokus" tint="mud" live className="kg-tilepic" /><span><b>{s.playFokus}</b><small>{bot ? s.goOn : ''}</small></span></button>}
        {onDeck && <button type="button" className="kg-tile" onClick={onDeck}><Portrait id="dent" tint="mud" live className="kg-tilepic" /><span><b>{s.deck}</b><small>{about}</small></span></button>}
        <button type="button" className="kg-tile" onClick={onAlbum}><Portrait id="mother" tint="court" live className="kg-tilepic" /><span><b>{s.album}</b></span></button>
        <button type="button" className="kg-tile" aria-expanded={how} onClick={() => setHow(!how)}><Portrait id="bird" tint="any" live className="kg-tilepic" /><span><b>{s.how}</b></span></button>
        {how && <ol className="kg-rules">{(RULES ? s.rulesLanes : s.rules).map((r) => <li key={r}>{r}</li>)}</ol>}{how && RULES && <><h3>{s.kindsTitle}</h3><ul className="kg-kinds">{KINDS.map((k) => <li key={k}><KindMark kind={k} /><span><b>{KIND_WORDS[k][look.lang === 'ar' ? 1 : 0]}.</b> {KIND_HOW[k][look.lang === 'ar' ? 1 : 0]}</span></li>)}</ul></>}
      </div>
      {children}
    </div>
  );
}
