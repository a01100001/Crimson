'use client';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import '@/fokus/teller.css';
import '../blanket/blanket.css';
import { fmt } from '@/i18n';
import { factFor, lineId, LOW, subjects } from '@/fokus/brain';
import type { Act } from '@/fokus/chat';
import { oldTale } from '@/fokus/pace';
import { clock, doing, minutesOf, type Doing } from '@/fokus/life';
import { hum } from '@/fokus/hum';
import type { Clip } from '@/fokus/stage/anim';
import type { FoodId } from '@/fokus/stage/den';
import type { PaperId } from '@/fokus/stage/papers';
import type { Tale } from '@/fokus/stories';
import { burst, haptic, reducedMotion } from '@/lib/fx';
import { isOver } from '@/lib/book';
import { diffDays, todayLocal } from '@/lib/dates';
import { soundOn } from '@/lib/sound';
import { getCity, getWeather, skyOf } from '@/lib/weather';
import { NAV_ICONS } from '@/lib/content';
import { TopBar } from '../Chrome';
import { CapsuleDay } from '../letters/LettersCard';
import { YARNS } from '@/lib/blanket';
import { pictureFor } from '@/lib/stitch';
import { FilmCard, usePremieres } from '../blanket/FilmCard';
import { FilmsSheet } from '../film/Films';
import { shelf } from '@/lib/filmWeek';
import { isNews, useBlankets } from '../blanket/useBlankets';
import { WORDS as WOOL } from '../blanket/words';
import { discs, pickDisc, type Disc } from '@/lib/vinyl';
import { hold, heard as played, pause as liftNeedle, play as putOn, playing, resume, stop as recordOff, usePlaying } from '../records/player';
import { NowPlaying, RecordsSheet } from '../records/Records';
import { WORDS as SHELF } from '../records/words';
import { FokusTools } from './FokusTools';
import { BookPrompt, BookSheet } from './Book';
import { Chat } from './Chat';
import { DentAtTheDoor } from './Dent';
import { InviteCard } from './Invite';
import { HotSheet } from './HotSheet';
import { Paper } from './Paper';
import { useRage } from './Rage';
import { openRoom, webgl, type Room } from './room';
import { Sheet } from './Sheet';
import { TaleSheet } from './TaleSheet';
import { useFokus } from './useFokus';

const Yard = lazy(() => import('./Yard').then((m) => ({ default: m.Yard })));
const BlanketSheet = lazy(() => import('../blanket/BlanketSheet').then((m) => ({ default: m.BlanketSheet })));

export const OFFICIAL_SONG = 'https://music.apple.com/us/album/into-the-unknown-feat-jack-jones/1549975894?i=1549976249';
const FOODS: FoodId[] = ['ramen', 'sushi', 'dumplings', 'mochi', 'date', 'chocolate', 'cheese', 'cookie', 'tea', 'wrap', 'berries', 'cereal'];

/** A still picture for phones that can't do 3D. */
const face = (d: Doing) => (d.asleep ? 'sleep' : d.clip === 'eat' ? 'listen' : d.spot === 'window' ? 'think' : 'peek');

export function FokusScreen({ first }: { first?: string }) {
  const f = useFokus();
  const { s, theme, today, vault, go, toast, data, her, names, state, tales, offer, say, update, moment, meta } = f;
  const [bubble, setBubble] = useState('');
  const [now, setNow] = useState(() => doing(todayLocal(), minutesOf(new Date())));
  const [awake, setAwake] = useState(false); // she woke him, or called him in
  const [sent, setSent] = useState(0); // she showed him the door, at this moment
  const [yard, setYard] = useState(false); // and went after him
  const [paper, setPaper] = useState<PaperId | null>(null); // something of his that she is reading
  const [flat, setFlat] = useState(false);
  const [ready, setReady] = useState(false);
  const [sheet, setSheet] = useState<null | 'food' | 'memories' | 'more' | 'hot' | 'book' | 'invite' | 'blanket' | 'films' | 'records'>(null);
  const hasFilms = usePremieres().length > 0 || shelf(vault, her).found.length > 0;
  const [page, setPage] = useState<string | undefined>();
  const [tale, setTale] = useState<Tale | null>(null);
  const [talking, setTalking] = useState(false);
  /** the last tale that she has heard to the end, for the chat */
  const [closed, setClosed] = useState<{ id: string; n: number }>();
  const heardOut = useRef(false);
  /** the story that belongs to the notification she came in through */
  const [tapped, setTapped] = useState<{ id: string }>();
  /** the first evening: he sits down with her and says what the chat is for */
  const [intro, setIntro] = useState(false);
  const introOver = useRef(false);
  const [sound, setSound] = useState<null | 'hum'>(null);
  const stopSound = useRef<() => void>(() => undefined);
  const canvas = useRef<HTMLCanvasElement>(null);
  const room = useRef<Room | null>(null);
  const busyUntil = useRef(0);
  const mounted = useRef(true);
  const rain = useRef(false);

  const cur: Doing = !awake && sent ? { spot: 'out', clip: 'idle', key: 'life.note' }
    : awake && (now.asleep || now.spot === 'out') ? { spot: 'rug', clip: 'sit', key: 'life.idle' } : now;
  const busy = (ms: number) => (busyUntil.current = Date.now() + ms);

  // ---- the room
  const trophies = tales.filter((t) => state.told[t.id]).sort((a, b) => state.told[a.id].at.localeCompare(state.told[b.id].at)).map((t) => t.trophy.prop);
  const trophyKey = trophies.join();
  useEffect(() => {
    mounted.current = true;
    if (!canvas.current || !webgl()) {
      setFlat(true);
      setReady(true);
      return;
    }
    let gone = false;
    void openRoom(canvas.current, theme.id, theme.screen, reducedMotion())
      .then((r) => {
        if (gone) return r.dispose();
        room.current = r;
        setReady(true);
      })
      .catch(() => {
        if (gone) return;
        setFlat(true);
        setReady(true);
      });
    return () => {
      gone = true;
      mounted.current = false;
      stopSound.current();
      room.current?.dispose();
      room.current = null;
    };
    // the room is built once; looks and movements are orders to it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dress = useCallback(() => room.current?.look(theme.id, theme.screen, new Date().getHours() + new Date().getMinutes() / 60, rain.current, trophyKey ? trophyKey.split(',') : []), [theme.id, theme.screen, trophyKey]);
  useEffect(() => {
    if (ready) dress();
  }, [ready, dress]);
  // the blanket on his bed is hers
  const blanket = useBlankets().at(-1);
  const wool = (blanket?.rows ?? []).slice(-14).map((r) => YARNS[r.yarn]).join();
  useEffect(() => {
    if (ready && wool) room.current?.wool(wool.split(','));
  }, [ready, wool]);
  useEffect(() => {
    if (ready) room.current?.go(cur.spot, cur.clip);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, cur.spot, cur.clip]);
  useEffect(() => {
    const c = getCity();
    if (!c) return;
    void getWeather(c).then((w) => {
      rain.current = ['rain', 'storm'].includes(skyOf(w));
      if (mounted.current) dress();
    }).catch(() => undefined);
  }, [dress]);
  // his day goes on while she watches
  useEffect(() => {
    const id = setInterval(() => {
      if (Date.now() < busyUntil.current) return;
      setNow(doing(todayLocal(), minutesOf(new Date())));
      dress();
    }, 30_000);
    return () => clearInterval(id);
  }, [dress]);
  useEffect(() => room.current?.pause(!!tale || !!sheet || yard || !!paper), [tale, sheet, yard, paper]);

  // ---- hello
  const greeted = useRef(false);
  const allGifts = vault.list('fokusGift');
  const dinner = allGifts.filter((g) => g.data.dinner && g.data.dinner.arrives <= today && !isOver(g.data.dinner, today, minutesOf(new Date()))).sort((a, b) => a.data.dinner!.date.localeCompare(b.data.dinner!.date))[0];
  // Sir Dent hears about it when she has opened the envelope; on Ata's side he has known all along
  const coming = her ? (dinner && (state.gifts ?? []).includes(dinner.id) ? dinner : undefined) : allGifts.filter((g) => g.data.dinner && !isOver(g.data.dinner, today, minutesOf(new Date())) && diffDays(today, g.data.dinner.date) <= 14).sort((a, b) => a.data.dinner!.date.localeCompare(b.data.dinner!.date))[0];
  const gifts = allGifts.filter((g) => !g.data.dinner && !g.data.dish && !g.data.page && !g.data.iou && !g.data.castle && !g.data.cards && !g.data.letter && !(state.gifts ?? []).includes(g.id));
  useEffect(() => {
    if (!data || !ready || greeted.current) return;
    greeted.current = true;
    const m = moment();
    if (!her) {
      setBubble(say([['partner.any', 1]])?.text ?? '');
      return;
    }
    const away = state.visit ? diffDays(state.visit, today) : 0;
    const follow = tales.find((t) => state.told[t.id] && !state.after.includes(t.id) && Date.now() - Date.parse(state.told[t.id].at) > 3 * 864e5);
    const fact = factFor(data.facts, state, today);
    let text: string | undefined;
    let extra: Partial<typeof state> = {};
    if (cur.asleep || cur.spot === 'out') text = say([[cur.key, 1]])?.text;
    else if (!state.met) text = say([['hello.new', 1]])?.text;
    else if (away >= 7) text = say([['hello.long', 1]])?.text;
    else if (follow && Math.random() < 0.5) {
      text = follow.choices[state.told[follow.id].c]?.later;
      extra = { after: [...state.after, follow.id] };
    } else if (fact && Math.random() < 0.55) {
      text = fact.text;
      extra = { fact: today, factsSeen: [...(state.factsSeen ?? []), lineId(fact.text)] };
    } else {
      const hungry = !state.fed || Date.now() - Date.parse(state.fed.at) > 20 * 3600e3;
      text = say([...subjects(m), [cur.key, 2.5], ...(hungry ? ([['hungry', 1.5]] as [string, number][]) : [])])?.text;
    }
    setBubble(text ?? '');
    void update((x) => ({ ...x, met: x.met ?? new Date().toISOString(), visit: today, ...extra }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, ready]);

  // ---- a new tale when it is time for one; any other day he tells one she knows
  const lastTold = useRef<string | undefined>(undefined);
  const tell = (t?: Tale) => {
    const next = t ?? offer ?? (her ? oldTale(tales, state, lastTold.current) : undefined) ?? tales[her ? 0 : Math.floor(Math.random() * tales.length)];
    if (!next) return;
    lastTold.current = next.id;
    setSheet(null);
    setTale(next);
  };
  const finished = (choice: number) => {
    if (!tale || !her) return;
    void update((x) => ({ ...x, told: { ...x.told, [tale.id]: { ...x.told[tale.id], c: choice, at: x.told[tale.id]?.at ?? new Date().toISOString() } }, after: x.told[tale.id] && x.told[tale.id].c !== choice ? x.after.filter((i) => i !== tale.id) : x.after }));
  };

  // straight from the doorstep into the story she asked for
  const begun = useRef(false);
  useEffect(() => {
    const t = first && !begun.current && data && ready ? tales.find((x) => x.id === first) : undefined;
    if (!t) return;
    begun.current = true;
    if (!state.told[t.id]) setTale(t);
  }, [first, data, ready, tales, state.told]);

  // she tapped a notification that promised a story, so he sits down and tells it
  const { story, storyBegun } = f;
  useEffect(() => {
    if (!story || !data || !ready) return;
    storyBegun();
    setSheet(null);
    setTale(null);
    setTapped({ id: story });
    setTalking(true);
  }, [story, storyBegun, data, ready]);

  // Her first time in here, and once only. A story that is about to start, or one
  // that a notification promised, goes first; then this waits for her next visit.
  const due = her && !!data && ready && !!(state.arrived ?? state.met) && !state.intro;
  const taleComing = !!first && !begun.current && !state.told[first];
  useEffect(() => {
    if (!due || introOver.current) return;
    if (story || tapped) return void (introOver.current = true);
    if (tale || sheet || yard || paper || taleComing) return;
    const id = setTimeout(() => {
      if (rage.raging.current) return; // she has touched his jar; it can wait
      introOver.current = true;
      setIntro(true);
      setTalking(true);
      void update((x) => ({ ...x, intro: new Date().toISOString() }));
    }, talking ? 0 : 1600); // she may be quicker than he is
    return () => clearTimeout(id);
  }, [due, talking, story, tapped, tale, sheet, yard, paper, taleComing, update]);

  // ---- the record shelf
  const records = discs(vault);
  const turning = usePlaying();
  const ids = records.map((d) => d.id).join();
  useEffect(() => {
    if (ready) room.current?.records(ids ? ids.split(',') : [], turning.disc?.id, turning.on, !her);
  }, [ready, ids, turning.disc?.id, turning.on, her]);
  // the music is in his room: it waits when she leaves, and while he's telling something
  useEffect(() => () => liftNeedle(), []);
  const quiet = !!tale || yard || sheet === 'hot' || sheet === 'films';
  useEffect(() => hold(quiet), [quiet]);
  const listen = (d: Disc, key: string, then?: () => void) => {
    stopSound.current();
    setSound(null);
    if (putOn(vault, d, then)) return void toast(s.fokus.humOff);
    if (cur.asleep || cur.spot === 'out' || rage.raging.current) return;
    busy(240_000);
    room.current?.play('dance');
    const l = say([[key, 1]]);
    if (l) setBubble(l.text);
  };
  const choose = (d: Disc) => {
    const p = playing();
    if (p.disc?.id === d.id && !p.missing) return p.on ? liftNeedle() : void (resume() && toast(s.fokus.humOff));
    listen(d, 'record.one');
  };
  /** one that suits her day, and then another; on his phone, any */
  const latest = useRef<() => void>(() => undefined);
  const forMood = () => {
    const moods = her ? moment().moods : [];
    const d = pickDisc(discs(vault), moods, played());
    if (d) listen(d, moods.some((k) => LOW.includes(k)) ? 'record.low' : 'record.mood', () => latest.current());
    else recordOff();
  };
  latest.current = forMood;

  // ---- hands on
  const react = (clip: Clip, key: string) => {
    busy(20_000);
    room.current?.play(clip);
    const x = say([[key, 1]]);
    if (x) setBubble(x.text);
    haptic('soft');
  };
  const rage = useRage({
    room, say, busy, s,
    tell: setBubble,
    back: () => room.current?.go(cur.spot, cur.clip),
    // not on a day when she is low: then she may touch whatever she likes
    gentle: () => her && moment().moods.some((k) => LOW.includes(k)),
  });
  const touch = (x: number, y: number) => {
    if (rage.raging.current) return;
    if (!talking && room.current?.shelf(x, y)) {
      if (records.length && !playing().disc) forMood();
      haptic('soft');
      return setSheet('records');
    }
    if (cur.spot === 'out') {
      const read = room.current?.paper(x, y);
      if (read) return setPaper(read);
      const thing = room.current?.poke(x, y);
      if (thing === 'door' || !room.current) return setYard(true);
      const l = thing && say([['poke.away', 1]]);
      if (l) { setBubble(l.text); haptic('soft'); }
      return;
    }
    if (cur.asleep) {
      setAwake(true);
      busy(180_000);
      const l = say([['life.woken', 1]]);
      if (l) setBubble(l.text);
      return;
    }
    const part = room.current ? room.current.hit(x, y) : 'head';
    if (!part) {
      const thing = talking ? null : room.current?.poke(x, y);
      const read = room.current?.paper(x, y);
      if (read) {
        // he has an opinion on that too, and it may be the last straw
        if (thing) rage.touch(thing);
        if (!rage.raging.current) setPaper(read);
        return;
      }
      if (thing !== 'door') return thing ? rage.touch(thing) : undefined;
      // out, then
      const l = say([['poke.door', 1]]);
      if (l) setBubble(l.text);
      haptic('soft');
      setAwake(false);
      return setSent(Date.now());
    }
    if (part === 'metal') react('shake', 'life.metal');
    else react(Math.random() < 0.2 ? 'laugh' : 'pet', Math.random() < 0.12 ? 'life.tail' : 'life.pet');
  };
  const callBack = () => {
    setAwake(true);
    busy(240_000);
    const l = say([['life.back', 1]]);
    if (l) setBubble(l.text);
  };
  const feed = (food: FoodId) => {
    setSheet(null);
    if (rage.raging.current) room.current?.calm();
    setAwake(true);
    busy(60_000);
    const meals = state.fed && todayLocal(new Date(state.fed.at)) === today ? (state.meals ?? 0) + 1 : 1;
    room.current?.feed(food);
    const l = say(meals > 4 ? [['full', 1]] : [[`food.${food}`, 1]]);
    if (l) setBubble(l.text);
    haptic('pop');
    void update((x) => ({ ...x, fed: { at: new Date().toISOString(), food }, meals }));
  };

  // ---- sounds
  const play = () => {
    stopSound.current();
    if (sound) return setSound(null);
    if (!soundOn()) return toast(s.fokus.humOff);
    liftNeedle(); // he can't hum over that
    stopSound.current = hum(() => mounted.current && setSound(null));
    room.current?.play('dance');
    busy(25_000);
    setSound('hum');
  };

  // ---- talking
  const act = async (a: Act) => {
    if (a.go) return go(a.go);
    if (a.feed) return setSheet('food');
    if (a.tale) return tell();
    if (a.hum) return play();
    if (a.hot) return setSheet('hot');
    if (a.sos) {
      const id = await vault.put('signal', { code: 'sos', at: new Date().toISOString(), from: meta.role });
      if (!vault.online) return toast(s.us.localOnly);
      await vault.notifyPartner(id, 'sos').catch(() => undefined);
      toast(s.us.sosSent);
    }
  };
  /** the one thing that he takes to the other phone: her words, after her yes */
  const carry = async (text: string) => {
    const id = await vault.put('signal', { code: 'wish', text, at: new Date().toISOString(), from: 'tracker' });
    if (vault.online) await vault.notifyPartner(id, 'gift').catch(() => undefined); // it is saved either way
  };
  const told = tales.filter((t) => state.told[t.id]);
  const gift = her ? gifts[0] : undefined;

  return (
    <main className={`screen fk-screen-page${talking ? ' fk-talking' : ''}`}>
      <TopBar title={s.fokus.title} />
      <section className="fk-room" aria-label={s.fokus.room}>
        {flat ? (
          // eslint-disable-next-line @next/next/no-img-element
          <button type="button" className="fk-flat" aria-label={s.fokus.title} onClick={() => touch(0, 0)}>{cur.spot !== 'out' && <img src={`/fokus/faces/${face(cur)}.webp`} alt="" />}</button>
        ) : (
          <canvas ref={canvas} role="img" aria-label={s.fokus.room} onClick={(e) => touch(e.clientX, e.clientY)} />
        )}
        {rage.glass}
        {!ready && <span className="fk-wait small">{s.fokus.loading}</span>}
        {bubble && !talking && (
          <button type="button" className="fk-bubble" lang="en" dir="ltr" onClick={() => setBubble('')}>
            <span aria-live="polite">{bubble}</span>
          </button>
        )}
      </section>

      <NowPlaying />
      {cur.spot === 'out' && (
        <div className="row between">
          <span className="sub">{now.back ? fmt(s.fokus.out, { time: clock(now.back) }) : s.fokus.outNow}</span>
          <span className="row">
            <button type="button" className="btn btn-small" onClick={() => setYard(true)}>{s.fokus.follow}</button>
            <button type="button" className="btn btn-small btn-ghost" onClick={callBack}>{s.fokus.call}</button>
          </span>
        </div>
      )}
      {yard && <Suspense fallback={null}><Yard fresh={Date.now() - sent < 40_000} rain={rain.current} say={say} onClose={() => setYard(false)} onCall={() => { setYard(false); callBack(); }} /></Suspense>}
      {paper && <Paper id={paper} says={talking || cur.spot === 'out' ? '' : bubble} onClose={() => setPaper(null)} onFollow={paper === 'note' ? () => { setPaper(null); setYard(true); } : undefined} />}
      {cur.asleep && <span className="sub">{s.fokus.asleep}</span>}

      {her && dinner?.data.dinner && (
        <InviteCard key={dinner.id} inv={{ id: dinner.id, text: dinner.data.text, dinner: dinner.data.dinner }} opened={(state.gifts ?? []).includes(dinner.id)} onAccept={() => void update((x) => ({ ...x, gifts: [...(x.gifts ?? []), dinner.id] }))} onSheet={(on) => setSheet(on ? 'invite' : null)} />
      )}
      {coming?.data.dinner && <DentAtTheDoor key={`${coming.id}${today}`} id={coming.id} dinner={coming.data.dinner} before={allGifts.filter((g) => g.data.dinner && g.data.at < coming.data.at).length} />}
      <CapsuleDay />
      <FilmCard />
      <BookPrompt onOpen={(id) => { setPage(id); setSheet('book'); }} />

      {gift && (
        <section className="note-card" aria-label={s.fokus.gift}>
          <span className="note-from">{s.fokus.gift}</span>
          <span className="note-text">{gift.data.text}</span>
          <div className="row between">
            <span className="small">{fmt(s.fokus.giftFrom, names)}</span>
            <button type="button" className="btn btn-small" onClick={(e) => { burst(e.currentTarget, 'hearts', 12); void update((x) => ({ ...x, gifts: [...(x.gifts ?? []), gift.id] })); }}>{s.common.done}</button>
          </div>
        </section>
      )}

      {offer && !talking && (
        <button type="button" className="fk-ask-him" lang="en" dir="ltr" onClick={() => { void update((x) => ({ ...x, offer: { date: today, id: offer.id } })); tell(offer); }}>
          {offer.ask}
        </button>
      )}

      {talking && (
        <Chat
          f={f}
          opening={tapped ? '' : bubble}
          tapped={tapped}
          doing={cur.key}
          closed={closed}
          intro={intro}
          onWish={(text) => void carry(text)}
          onAct={(a) => void act(a)}
          onTale={(id) => tell(tales.find((t) => t.id === id))}
          onClip={(clip) => {
            busy(90_000);
            if (cur.asleep || cur.spot === 'out') setAwake(true);
            room.current?.play(clip);
          }}
        />
      )}

      <div className="fk-actions">
        <button type="button" className="chip" onClick={() => setSheet('food')}>{s.fokus.feed}</button>
        <button type="button" className="chip" aria-pressed={talking} onClick={() => setTalking(!talking)}>{s.fokus.talk}</button>
        <button type="button" className="chip" onClick={() => setSheet('memories')}>{s.fokus.memories}</button>
        <button type="button" className="chip" onClick={() => { setPage(undefined); setSheet('book'); }}>{s.fokus.book}</button>
        {(f.sees !== 'none' || pictureFor(f.vault, 1)) && <button type="button" className={`chip${isNews(blanket) ? ' bl-news' : ''}`} onClick={() => setSheet('blanket')}>{WOOL[f.lang].open}{isNews(blanket) && <span className="sr-only">. {WOOL[f.lang].news}</span>}</button>}
        {hasFilms && <button type="button" className="chip" onClick={() => setSheet('films')}>{s.film.shelf}</button>}
        {(records.length > 0 || !her) && <button type="button" className="chip" onClick={() => setSheet('records')}>{SHELF[f.lang].open}</button>}
        <button type="button" className="chip" onClick={() => setSheet('more')}>{s.fokus.more}</button>
        {her && <button type="button" className="chip" onClick={() => setSheet('hot')}>{s.log.moods.hot}</button>}
      </div>

      {!her && <FokusTools />}

      {sheet === 'food' && (
        <Sheet title={s.fokus.feedTitle} onClose={() => setSheet(null)}>
          <div className="wrap">{FOODS.map((x) => <button key={x} type="button" className="chip" onClick={() => feed(x)}>{s.fokus.foods[x]}</button>)}</div>
        </Sheet>
      )}
      {sheet === 'memories' && (
        <Sheet title={s.fokus.memories} onClose={() => setSheet(null)}>
          <p className="sub">{told.length ? s.fokus.memoriesSub : s.fokus.memoriesEmpty}</p>
          <div className="stack" lang="en" dir="ltr">
            {told.sort((a, b) => Number(!!state.told[b.id].fav) - Number(!!state.told[a.id].fav)).map((t) => (
              <div key={t.id} className="list-item">
                <button type="button" className="fk-memory grow" onClick={() => tell(t)}>
                  <b>{t.title}</b>
                  <span className="small">{t.trophy.name}</span>
                </button>
                <button type="button" className="icon-btn" aria-label={`${s.fokus.favourite}: ${t.title}`} aria-pressed={!!state.told[t.id].fav} onClick={() => void update((x) => ({ ...x, told: { ...x.told, [t.id]: { ...x.told[t.id], fav: !x.told[t.id].fav } } }))}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill={state.told[t.id].fav ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={theme.iconW} strokeLinejoin="round" aria-hidden="true"><path d={NAV_ICONS.us} /></svg>
                </button>
              </div>
            ))}
          </div>
        </Sheet>
      )}
      {sheet === 'more' && (
        <Sheet title={s.fokus.more} onClose={() => setSheet(null)}>
          <button type="button" className="btn" onClick={play}>{sound ? s.fokus.stop : s.fokus.hum}</button>
          <a className="btn btn-ghost" href={OFFICIAL_SONG} target="_blank" rel="noopener noreferrer">{s.fokus.songLink}</a>
        </Sheet>
      )}
      {sheet === 'records' && <RecordsSheet names={names} onDisc={choose} onMood={forMood} onClose={() => setSheet(null)} />}
      {sheet === 'book' && <BookSheet first={page} onClose={() => setSheet(null)} />}
      {sheet === 'blanket' && <Suspense fallback={null}><BlanketSheet onClose={() => setSheet(null)} /></Suspense>}
      {sheet === 'films' && <FilmsSheet onClose={() => setSheet(null)} />}
      {sheet === 'hot' && <HotSheet onClose={() => setSheet(null)} />}
      {tale && <TaleSheet key={tale.id} tale={tale} onClose={() => { if (heardOut.current) setClosed((x) => ({ id: tale.id, n: (x?.n ?? 0) + 1 })); heardOut.current = false; setTale(null); }} onDone={(i) => { heardOut.current = true; finished(i); }} />}
    </main>
  );
}
