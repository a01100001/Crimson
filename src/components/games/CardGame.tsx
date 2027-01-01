'use client';
// The card game inside the app: whose turn it is, what has opened, and whose
// name is on the cup. It covers the screen while it's open.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useHold } from '@/lib/fresh';
import { createPortal } from 'react-dom';
import '@/games/cards/cards.css';
import { CARD } from '@/games/cards/cards';
import { replay, type Move, type Sky, type War } from '@/games/cards/engine';
import { Album } from '@/games/cards/ui/Album';
import { Board, type Match } from '@/games/cards/ui/Board';
import { uiWords, type Look } from '@/games/cards/ui/CardFace';
import { Cup } from '@/games/cards/ui/Cup';
import { Lobby } from '@/games/cards/ui/Lobby';
import { Choose, nameOf, Pack } from '@/games/cards/ui/Pack';
import { say } from '@/games/cards/words';
import { boxFor, dropPair, foundDuo, foxWar, meetCard, movePair, openBox, openFavours, readBot, readClaim, readCup, readDeck, readDuos, readHave, readHostage, readMeet, readMet, readPair, saveBot, saveDeck, seenMoves, setSeenMoves, SIDE, startPair, takeCard, waiting, type BotMatch } from '@/lib/cards';
import { setSound, soundOn } from '@/lib/sound';
import { warmVoice } from '@/lib/voice';
import { getCity, getWeather, skyOf } from '@/lib/weather';
import { findFilm } from '@/lib/films';
import { useApp } from '../AppContext';
import { isOutside } from '../fokus/outside';
import { startFilm, warmFilm } from '../film/play';
import { PillLine } from './PillLine';

type Page = 'lobby' | 'bot' | 'pair' | 'album' | 'deck';
const over = (m: { seed: number; first: 0 | 1; ed?: number; war?: War; moves: Move[] }) => replay(m.seed, m.first, m.moves, m.ed ?? 1, m.war).over !== undefined;

export function CardGame({ onExit }: { onExit: () => void }) {
  const { vault, meta, lang, prefs, today, version } = useApp(), me = SIDE[meta.role], s = uiWords(lang);
  const names: [string, string] = [prefs.herName || 'Rima', prefs.hisName || 'Ata'], them = names[me === 0 ? 1 : 0];
  /* eslint-disable react-hooks/exhaustive-deps -- `version` is how the vault says that something came in */
  const pack = useMemo(() => vault.list('fokusPack')[0]?.data, [vault, version]);
  const look = useMemo<Look>(() => ({ lang, names: pack?.names, words: pack?.cards }), [lang, pack]);
  const pair = useMemo(() => readPair(vault), [vault, version]), favours = useMemo(() => openFavours(vault), [vault, version]);
  const us = pack?.days?.us, cup = useMemo(() => readCup(vault, today, us), [vault, version, today, us]), box = useMemo(() => boxFor(vault, meta.role, today), [vault, version, meta.role, today]);
  const have = useMemo(() => readHave(vault, meta.role, today, box), [vault, version, meta.role, today, box]), met = useMemo(() => readMet(vault, meta.role, today, box), [vault, version, meta.role, today, box]), deck = useMemo(() => readDeck(vault, meta.role, today, box), [vault, version, meta.role, today, box]);
  const early = useMemo(() => { const out = openBox(vault, today); return have.filter((c) => (CARD[c].since ?? 1) > out); }, [vault, version, today, have]);
  const duos = useMemo(() => readDuos(vault), [vault, version]), kept = useMemo(() => readHostage(vault), [vault, version]), claim = useMemo(() => readClaim(vault), [vault, version]), meet = useMemo(() => readMeet(vault, meta.role, today), [vault, version, meta.role, today]);
  /* eslint-enable react-hooks/exhaustive-deps */
  const [page, setPage] = useState<Page>('lobby'), [bot, setBot] = useState<BotMatch | undefined>(readBot), [botSeen, setBotSeen] = useState(0), [seen, setSeen] = useState(0), [sound, setOn] = useState(soundOn), [clear, setClear] = useState(false);
  useHold(page === 'bot' || page === 'pair'); // a match is never cut off by a new version

  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o; }; }, []);

  useEffect(() => warmVoice(), []);

  // What it's like outside. Only the kind of sky goes into a match, and nothing about where it is; with no city, or no answer, there isn't any.
  const [sky, setSky] = useState<Sky | undefined>();
  useEffect(() => { const c = getCity(); let on = true; if (c) getWeather(c).then((w) => { if (on) setSky(skyOf(w)); }).catch(() => undefined); return () => { on = false; }; }, []);

  // against the fox: only on this phone
  const newBot = () => { const seed = crypto.getRandomValues(new Int32Array(1))[0], first = bot?.first === me ? (me === 0 ? 1 : 0) : me, m: BotMatch = { id: `fox${Date.now()}`, seed, first, war: foxWar(vault, meta.role, today, seed, sky), world: ((bot?.world ?? -1) + 1) % 3, at: '', bot: true, ed: box, moves: [] }; setBotSeen(0); setBot(m); saveBot(m); setPage('bot'); };
  const moveBot = useCallback((m: Move, n: number) => setBot((b) => { if (!b || b.moves.length !== n) return b; const next = { ...b, moves: [...b.moves, m] }; saveBot(next); return next; }), []);

  // against each other: every move is a record, and the other phone rings when it's their turn
  const pairId = pair?.id;
  const ring = useCallback(async () => {
    const id = await vault.put('signal', { code: 'cards', at: new Date().toISOString(), from: meta.role }, { naturalKey: `cards:${meta.role}` });
    if (vault.online) await vault.notifyPartner(id, 'signal').catch(() => undefined); // the turn is saved either way
  }, [vault, meta.role]);
  const move = useCallback((m: Move, n: number) => void movePair(vault, meta.role, n, m, today).then((passed) => (passed ? ring() : undefined)), [vault, meta.role, today, ring]);
  const watched = useCallback((n: number) => { if (!pairId) return; setSeenMoves(pairId, n); setSeen((o) => Math.max(o, n)); }, [pairId]);
  const openPair = async () => {
    const p = readPair(vault), done = p?.table.over !== undefined && seenMoves(p.id) >= p.moves.length;
    if (!p || done) { await startPair(vault, meta.role, today, us, undefined, sky); if (readPair(vault)?.first !== me) void ring(); }
    const now = readPair(vault); if (!now) return; setSeen(seenMoves(now.id)); setPage('pair');
  };
  // the score's on the screen, so the ending has been seen, even if the fireworks are still going
  const onward = () => { if (pair) watched(pair.moves.length); if (readClaim(vault)?.by === meta.role || readMeet(vault, meta.role, today)) setPage('lobby'); else void openPair(); };
  const match = useMemo<Match | undefined>(() => (pair ? { id: pair.id, seed: pair.seed, first: pair.first, world: pair.world, at: '', final: pair.final !== undefined, ed: pair.ed, war: pair.war, moves: pair.moves } : undefined), [pair]);
  const onSound = (v: boolean) => { setSound(v); setOn(v); };

  // Whoever has won comes on and gloats, once the score is up. The fox has no film.
  const [film, setFilm] = useState(false), gloat = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(gloat.current), [page, bot?.id, pairId]);
  const onOver = (won: 0 | 1) => {
    const name = won === 0 ? 'her' : 'him';
    if ((page === 'bot' && won !== me) || !findFilm(vault, name)) return;
    warmFilm(vault, name); clearTimeout(gloat.current);
    gloat.current = setTimeout(() => { setFilm(true); void startFilm(vault, name, 'stage', me === 0 ? { rule: 'quiet' } : {}).then(() => setFilm(false)); }, 1800);
  };

  const found = useCallback((id: string) => void foundDuo(vault, id), [vault]);
  // an ending that hasn't been watched yet mustn't be given away by what comes after it
  const told = !pair || pair.table.over === undefined || seenMoves(pair.id) >= pair.moves.length, hers = told && claim?.by === meta.role ? claim : undefined, fresh = told && !hers ? meet : undefined, held = told ? kept : undefined;
  const about = held ? say(held.of === meta.role ? s.gone : s.held, { name: them, card: nameOf(held.card, look) }) : say(s.deckSub, { n: have.length });
  const state = waiting(vault, meta.role), live = pair && pair.table.over === undefined;
  const body = page === 'album' ? <Album look={look} box={box} favours={favours} met={met} duos={duos} onBack={() => setPage('lobby')} />
    : page === 'deck' ? <Pack look={look} have={have} hostage={kept && kept.of !== meta.role ? kept.card : undefined} deck={deck.cards} early={early} sky={sky} onBack={() => setPage('lobby')} onSave={(c) => void saveDeck(vault, meta.role, c, today).then(() => setPage('lobby'))} />
    : page === 'bot' && bot ? <Board key={bot.id} match={bot} me={me} names={me === 0 ? [names[0], 'Foküs'] : ['Foküs', names[1]]} look={look} seen={botSeen} onMove={moveBot} onBack={() => setPage('lobby')} onAgain={newBot} favours={favours} onDuo={found} onOver={onOver} sound={sound && !film} onSound={onSound} />
    : page === 'pair' && match ? <Board key={match.id} match={match} me={me} names={names} look={look} seen={seen} onSeen={watched} onMove={move} onBack={() => setPage('lobby')} onAgain={onward} favours={favours} onDuo={found} onOver={onOver} sound={sound && !film} onSound={onSound} />
    : (
      <Lobby look={look} box={box} them={them} face={me === 0 ? 'knight' : 'mage'} onBack={onExit} bot={!!bot && !over(bot)} pair={state} onAlbum={() => setPage('album')} onDeck={() => setPage('deck')} about={about} onPair={() => void openPair()} onBot={isOutside(vault, meta.role) ? undefined : () => { if (bot && !over(bot)) { setBotSeen(bot.moves.length); setPage('bot'); } else newBot(); }}>
        <Cup lang={lang} names={names} days={cup.days} played={cup.played} score={[cup.score.tracker, cup.score.partner]} won={cup.names.map((n) => ({ year: n.year, name: n.won === 'draw' ? null : names[SIDE[n.won]] }))} />
        {live && (clear
          ? <div className="kg-stale" role="group" aria-label={s.giveUp}><p>{s.giveUpSure}</p><div className="kg-btns"><button type="button" className="kg-btn" onClick={() => { setClear(false); void dropPair(vault, today); }}>{s.giveUp}</button><button type="button" className="kg-btn kg-thin" onClick={() => setClear(false)}>{s.cancel}</button></div></div>
          : <button type="button" className="kg-link" onClick={() => setClear(true)}>{s.giveUp}</button>)}
        {hers ? <Choose key={`t${hers.no}`} look={look} title={s.claimTitle} body={say(s.claimBody, { name: them })} go={s.claimGo} from={hers.from} onPick={(c) => void takeCard(vault, meta.role, c)} />
          : fresh ? <Choose key={`m${fresh.no}`} look={look} title={s.meetTitle} body={s.meetBody} go={s.meetGo} from={fresh.from} onPick={(c) => void meetCard(vault, meta.role, c, today)} /> : null}
      </Lobby>
    );
  // straight under <body>: a screen that is still sliding in would trap it
  return createPortal(<PillLine leave={onExit}>{(line, due) => <div key={page} className={`kg-over-all${due ? ' kg-due' : ''}`}>{line}{body}</div>}</PillLine>, document.body);
}
