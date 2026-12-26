'use client';
// Every game in the app, on one screen. A new one is one more tile.
import { Suspense, useEffect, useState } from 'react';
import '@/games/cards/cards.css';
import './games.css';
import { WORDS } from '@/game/words';
import { countIn } from '@/games/cards/cards';
import { Portrait } from '@/games/cards/ui/Portrait';
import { AR, EN, say } from '@/games/cards/words';
import { readProgress } from '@/lib/castle';
import { boxFor, waiting } from '@/lib/cards';
import { useApp } from '../AppContext';
import { Castle, warmCastle } from '../castle';
import { TopBar } from '../Chrome';
import { CardGame } from './CardGame';
import { markFound, useStir } from '../fokus/found';
import { PillLine } from './PillLine';

export function GamesScreen() {
  const { vault, meta, lang, prefs, today } = useApp(), w = lang === 'ar' ? AR : EN, c = WORDS[lang];
  const [open, setOpen] = useState<'cards' | 'castle' | undefined>();
  const stir = useStir(), start = (g: 'cards' | 'castle') => { setOpen(g); markFound(vault, meta.role, g); };
  useEffect(() => warmCastle(), []);
  const them = meta.role === 'tracker' ? prefs.hisName || 'Ata' : prefs.herName || 'Rima', turn = waiting(vault, meta.role);
  const stars = Object.values(readProgress(vault, meta.role).stars).reduce((a, b) => a + b, 0);
  const news = turn === 'moved' ? say(w.theyMoved, { name: them }) : turn === 'mine' ? w.yourTurn : turn === 'theirs' ? say(w.theirTurn, { name: them }) : '';
  return (
    <main className="screen games" aria-hidden={!!open} inert={!!open}>
      <TopBar title={w.games} />
      <PillLine>{(line) => line}</PillLine>
      <div><h1 className="games-title">{w.games}</h1><p className="sub">{w.gamesSub}</p></div>
      <button type="button" className={`card games-tile${stir.includes('cards') ? ' fk-glint' : ''}`} onClick={() => start('cards')}>
        <span className="games-pic games-cards" aria-hidden="true"><Portrait id="fokus" tint="tower" live every={5} className="games-in" /></span>
        <span className="grow"><b>{w.title}</b><span className="sub">{say(w.sub, { n: countIn(boxFor(vault, meta.role, today)) })}</span>{news && <span className={`games-news${turn === 'theirs' ? '' : ' games-hot'}`}>{news}</span>}</span>
      </button>
      <button type="button" className={`card games-tile${stir.includes('castle') ? ' fk-glint' : ''}`} onClick={() => start('castle')}>
        <span className="games-pic games-castle" aria-hidden="true"><img src="/fokus/faces/brag.webp" alt="" className="games-in" /></span>
        <span className="grow"><b>{c.title}</b><span className="sub">{c.sub}</span>{stars > 0 && <span className="games-news">{stars} {c.stars}</span>}</span>
      </button>
      {open === 'cards' && <CardGame onExit={() => setOpen(undefined)} />}
      {open === 'castle' && <Suspense fallback={null}><Castle onExit={() => setOpen(undefined)} /></Suspense>}
    </main>
  );
}
