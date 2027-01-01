'use client';
import { lazy, Suspense, useCallback, useEffect, useRef, useState, useMemo } from 'react';
import '@/fokus/teller.css';
import '../blanket/blanket.css';
import { fmt } from '@/i18n';
import type { Scene as Listed } from '@/lib/backstage';
import { factFor, fill, lineId, LOW, subjects, type FokusState } from '@/fokus/brain';
import type { Act } from '@/fokus/chat';
import { FIRST_TALE, oldTale } from '@/fokus/pace';
import { clock, doing, minutesOf, staysUp, type Doing } from '@/fokus/life';
import { hum } from '@/fokus/hum';
import type { Clip } from '@/fokus/stage/anim';
import type { FoodId } from '@/fokus/stage/den';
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
import { Backstage } from './Backstage';
import { InviteCard } from './Invite';
import { HotSheet } from './HotSheet';
import { Paper, type PaperId } from './Paper';
import { useRage } from './Rage';
import { openRoom, webgl, type Room } from './room';
import { Sheet } from './Sheet';
import { TaleSheet } from './TaleSheet';
import { alarmFor, alarmOn, calling, hintsFor, HIDDEN, introFor, LATER, turnOf, wordsFor, type Find, type Intro, type Turn } from '@/fokus/week';
import { quietClip, satWith, sceneFor, type Scene } from '@/fokus/evening';
import { eveningNow, loadScenes } from './useEvening';
import { foundIn, markFound, mayFind } from './found';
import { useFokus } from './useFokus';
import { useErrand } from './useErrand';
import { useSeason } from './useSeason';
import { known, touched, traces } from '@/fokus/season';
import { useRing } from './Ring';
import { TripCard } from './TripCard';
import { busyDays, festToday } from '@/fokus/yard/fest';
import { waitingTrip } from '@/lib/trips';
import { addCare, canEat, canTrain, coat, daysBetween, grow, MEAL_LIMIT, SPORT_LIMIT } from '@/fokus/growth';
import { GROW } from './grow-words';

const Doorstep = lazy(() => import('./Arrival').then((m) => ({ default: m.Doorstep })));
const Yard = lazy(() => import('./Yard').then((m) => ({ default: m.Yard })));
const OnFoot = lazy(() => import('./OnFoot').then((m) => ({ default: m.OnFoot })));
const Announcement = lazy(() => import('./Announcement').then((m) => ({ default: m.Announcement })));
const BlanketSheet = lazy(() => import('../blanket/BlanketSheet').then((m) => ({ default: m.BlanketSheet })));

export const OFFICIAL_SONG = 'https://music.apple.com/us/album/into-the-unknown-feat-jack-jones/1549975894?i=1549976249';
/** what he is up to, on this minute */
const upTo = (arrived?: string) => { const at = new Date(); return staysUp(doing(todayLocal(at), minutesOf(at)), at, arrived); };
const FOODS: FoodId[] = ['ramen', 'sushi', 'dumplings', 'mochi', 'date', 'chocolate', 'cheese', 'cookie', 'tea', 'wrap', 'berries', 'cereal'];

/** A still picture for phones that can't do 3D. */
const face = (d: Doing) => (d.asleep ? 'sleep' : d.clip === 'eat' ? 'listen' : d.spot === 'window' ? 'think' : 'peek');

export function FokusScreen({ first }: { first?: string }) {
  const f = useFokus();
  const { s, theme, today, vault, go, toast, data, her, names, state, tales, offer, say, update, moment, meta } = f;
  const [bubble, setBubble] = useState('');
  const [now, setNow] = useState(() => upTo(state.arrived));
  const [awake, setAwake] = useState(false); // she woke him, or called him in
  const [sent, setSent] = useState(0); // she showed him the door, at this moment
  const [yard, setYard] = useState(false); // and went after him
  const [only, setOnly] = useState<string>(); // his phone, from the list behind the scenes
  const [onlyNews, setOnlyNews] = useState<string>();
  const [foot, setFoot] = useState<boolean | string>(false); // on her own feet; a name: he picked that place from his list
  const [paper, setPaper] = useState<PaperId | null>(null); // something of his that she is reading
  const [flat, setFlat] = useState(false);
  const [ready, setReady] = useState(false);
  const [sheet, setSheet] = useState<null | 'food' | 'memories' | 'more' | 'hot' | 'book' | 'invite' | 'blanket' | 'films' | 'records' | 'backstage' | 'care'>(null);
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
  /** he is showing her something, and she can answer */
  const [turn, setTurn] = useState<Turn | null>(null);
  /** his phone: one of her first days, played again for him. Nothing is written down. */
  const [replay, setReplay] = useState<{ of: Intro; n: number } | null>(null);
  const [door, setDoor] = useState(false);
  const fromList = useRef(false);
  /** he came from the list, so that's where he goes back to */
  const backToList = () => { if (fromList.current) setSheet('backstage'); fromList.current = false; };
  const [press, setPress] = useState<{ month: string; after: string } | null>(null);
  const [hello, setHello] = useState<string | undefined>();
  const low = her && moment().moods.some((k) => LOW.includes(k));
  // out there: a tournament on the first Saturday of the month unless the day is taken; a trip he added, never on a hard day
  const cup = festToday(today, busyDays(tales, f.days));
  const cupNow = cup ? { look: cup.look, id: cup.fest.id } : undefined;
  const tripNow = her && !low ? waitingTrip(vault, state.outside?.trips) : undefined;
  const seenOut = (x: { fest?: string; trip?: string }) => {
    if (!her) return;
    void update((st) => ({ ...st, outside: { ...st.outside, ...(x.fest ? { fests: { ...st.outside?.fests, [x.fest]: st.outside?.fests?.[x.fest] ?? today } } : {}), ...(x.trip ? { trips: { ...st.outside?.trips, [x.trip]: st.outside?.trips?.[x.trip] ?? today } } : {}) } }));
  };
  const found = foundIn(vault, state);
  const hints = her ? hintsFor(state, found, today, Date.now(), (x) => mayFind(vault, today, x)) : { stir: [] as Find[] };
  const [sound, setSound] = useState<null | 'hum'>(null);
  const stopSound = useRef<() => void>(() => undefined);
  const canvas = useRef<HTMLCanvasElement>(null);
  const room = useRef<Room | null>(null);
  const busyUntil = useRef(0);
  const mounted = useRef(true);
  const rain = useRef(false);
  // what she has done for his body, and what it has done to him
  const care = state.care;
  const todayCare = care?.find((d) => d.date === today);
  const body = useMemo(() => grow(care ?? [], today), [care, today]);
  const [minute, setMinute] = useState(0);
  useEffect(() => { const t = window.setInterval(() => setMinute((x) => x + 1), 60_000); return () => clearInterval(t); }, []);
  const combed = care?.filter((d) => d.comb).at(-1)?.date;
  const wetNow = coat(state.rainAt ? Date.parse(state.rainAt) : null, Date.now());
  const shine = combed ? Math.max(0, 1 - daysBetween(combed, today) / 3) : 0;
  const coatKey = `${wetNow.wet.toFixed(2)},${wetNow.frizz.toFixed(2)},${shine.toFixed(2)}`;
  void minute;
  const careFor = (k: 'meals' | 'yard' | 'wheel' | 'lift' | 'comb', more?: Partial<FokusState>) => void update((x) => ({ ...x, ...more, care: addCare(x.care, today, k) }));

  const call = her ? calling(state, today, found) : replay?.of === 'garden';
  // some evenings he comes and sits with her
  const sits = eveningNow(vault, her, state);
  const [scene, setScene] = useState<Scene | null>(null);
  /** on his phone only while he watches one from the list */
  /** the story has taken him somewhere; on a hard day he's here all the same */
  const inside = !low && traces(tales, state, f.season).includes('away');
  const evening = call || inside ? undefined : her ? sits.evening : scene ? today : undefined;
  const cur: Doing = inside ? { spot: 'out', clip: 'idle', key: 'life.idle' }
    : !awake && (sent || call) ? { spot: 'out', clip: 'idle', key: 'life.note' }
    : evening ? { spot: sits.dozing && !awake ? 'doze' : 'near', clip: sits.dozing && !awake ? 'sleep' : !scene ? 'sit' : turn?.say === scene.id ? scene.clip : quietClip(scene.clip), key: 'life.idle', asleep: sits.dozing && !awake }
      : (awake && (now.asleep || now.spot === 'out')) || (sits.stays && now.spot === 'out') ? { spot: 'rug', clip: 'sit', key: 'life.idle' } : now;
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
  useEffect(() => {
    if (ready) room.current?.shape?.(body, { wet: wetNow.wet, frizz: wetNow.frizz, shine });
    // the coat is compared by its numbers, the body by its day
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, body, coatKey]);
  // when he notices that his shape has changed, he says so, once
  useEffect(() => {
    if (!ready || !her || state.shapeSaid === body.stage) return;
    if (state.shapeSaid !== undefined && !bubble) {
      const l = say([[`grow.stage.${body.stage}`, 1]]);
      if (l) setBubble(l.text);
    }
    void update((x) => ({ ...x, shapeSaid: body.stage }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, her, body.stage]);
  // the blanket on his bed is hers
  const blanket = useBlankets().at(-1);
  const wool = (blanket?.rows ?? []).slice(-14).map((r) => YARNS[r.yarn]).join();
  useEffect(() => {
    if (ready && wool) room.current?.wool(wool.split(','));
  }, [ready, wool]);
  useEffect(() => {
    if (ready && (!evening || settled.current)) room.current?.go(cur.spot, cur.clip);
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
  // he sits down with her once, however often she looks away; he is already there when she comes back
  const settled = useRef(false);
  const clip = useRef<Clip>('sit');
  clip.current = cur.clip;
  useEffect(() => {
    if (!ready || !!scene === settled.current) return;
    settled.current = !!scene;
    room.current?.settle(!!scene, clip.current, scene?.things, (her && state.sat?.on === evening) || sits.dozing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, scene]);
  useEffect(() => {
    if (!her) return;
    if (!evening) return setScene(null);
    let on = true;
    void loadScenes().then((x) => on && setScene(sceneFor(x, state, evening, low).scene)).catch(() => undefined);
    return () => { on = false; };
    // the scene is chosen once an evening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evening]);
  // his day goes on while she watches
  useEffect(() => {
    const id = setInterval(() => {
      if (Date.now() < busyUntil.current) return;
      setNow(upTo(state.arrived));
      dress();
      if (settled.current && room.current?.spot() !== 'out') room.current?.go(clip.current === 'sleep' ? 'doze' : 'near', clip.current); // back to his cushion
    }, 30_000);
    return () => clearInterval(id);
  }, [dress, state.arrived]);
  useEffect(() => room.current?.pause(!!tale || !!sheet || yard || !!press || !!paper || door), [tale, sheet, yard, press, paper, door]);
  const called = useRef(false);
  useEffect(() => {
    if (!ready) return;
    room.current?.invite(call && !awake, call && !called.current && !turn);
    called.current = true;
  }, [ready, call, awake, turn]);
  const lampDay = her ? state.week?.lamp === today && !found.things : replay?.of === 'lamp';
  const stirring = [...new Set([...(lampDay ? ['lamp' as const] : []), ...hints.stir.flatMap((x) => HIDDEN.find((h) => h.id === x)?.thing ?? [])])].join();
  useEffect(() => {
    if (ready) room.current?.glow(stirring ? (stirring.split(',') as NonNullable<(typeof HIDDEN)[number]['thing']>[]) : []);
  }, [ready, stirring]);

  // ---- hello
  const greeted = useRef(false);
  const allGifts = vault.list('fokusGift');
  const dinner = allGifts.filter((g) => g.data.dinner && g.data.dinner.arrives <= today && !isOver(g.data.dinner, today, minutesOf(new Date()))).sort((a, b) => a.data.dinner!.date.localeCompare(b.data.dinner!.date))[0];
  // Sir Dent hears about it when she has opened the envelope; on Ata's side he has known all along
  const coming = her ? (dinner && (state.gifts ?? []).includes(dinner.id) ? dinner : undefined) : allGifts.filter((g) => g.data.dinner && !isOver(g.data.dinner, today, minutesOf(new Date())) && diffDays(today, g.data.dinner.date) <= 14).sort((a, b) => a.data.dinner!.date.localeCompare(b.data.dinner!.date))[0];
  const gifts = allGifts.filter((g) => !g.data.dinner && !g.data.dish && !g.data.page && !g.data.iou && !g.data.castle && !g.data.cards && !g.data.letter && !g.data.cupboard && !g.data.comfort && !g.data.evening && !g.data.trip && g.data.stopped === undefined && !(state.gifts ?? []).includes(g.id));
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
    if (evening && (sits.dozing || state.sat?.on === evening)) text = say([[sits.dozing ? 'evening.asleep' : 'evening.again', 1]])?.text;
    else if (inside) text = fill(touched(tales, state, 'parcel') ?? '', names.her, names.him);
    else if (evening) text = ''; // he'll speak for himself, once he sits
    else if (cur.asleep || cur.spot === 'out') text = say([[cur.key, 1]])?.text;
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
    // one entry, not two: they would get in each other's way
    if (her && !state.told[next.id]) void update((x) => ({ ...x, ...(next.id === offer?.id ? { offer: { date: today, id: next.id } } : {}), begun: x.begun?.id === next.id ? x.begun : { id: next.id, at: new Date().toISOString() } }));
    setSheet(null);
    setTale(known(next, state));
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
    if (!state.told[t.id]) setTale(known(t, state));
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

  // ---- one new thing a day in her first week, and later a word about what she hasn't found
  const lines = data?.lines ?? {};
  const ring = useRing();
  const rung = useRef(false);
  const take = (to: string, wait = 0) => {
    // the house comes last: first whether he may knock, and no word about a pill she doesn't take
    const id = to !== 'home.house' ? to : (ring.ask || !her) && !rung.current ? 'home.ring' : f.prefs.pill?.enabled || !her ? to : 'home.log';
    if (id === 'home.ring') rung.current = true;
    const x = turnOf(id);
    if (!x) return;
    const words = fill(wordsFor(lines, x.say), names.her, names.him);
    setTurn(x);
    busy(180_000);
    if (x.clip) room.current?.play(x.clip);
    if (!wait) return setBubble(words);
    setBubble('');
    setTimeout(() => mounted.current && setBubble(words), wait);
  };
  const openYard = () => {
    if (call) setHello(wordsFor(lines, 'week.garden.in'));
    markFound(vault, meta.role, 'garden');
    setTurn(null);
    setBubble('');
    setSent(Date.now());
    setYard(true);
  };
  const openFind = (x: Find) => {
    setTurn(null);
    if (x === 'garden') return openYard();
    if (x === 'talk') return setTalking(true);
    if (x === 'blanket') { markFound(vault, meta.role, 'blanket'); return setSheet('blanket'); }
    if (x === 'kiss') return go('us');
    if (x === 'letters') return go('letters');
    if (x !== 'things') return go('games');
    setAwake(true);
    room.current?.play('point');
  };
  const reply = (c: Turn['chips'][number]) => {
    haptic('soft');
    if (c.ring && !her) return take(c.ring === 'yes' ? 'home.rang' : 'home.unrung');
    if (c.ring) return void ring.answer(c.ring === 'yes').then((on) => mounted.current && take(on ? 'home.rang' : 'home.unrung'));
    if (c.to) return take(c.to);
    if (turn?.say === 'errand' && her) {
      setTurn(null);
      if (c.then !== '~errand') { errand?.refuse(); return setBubble(c.then ?? ''); }
      setBubble(''); setGo_(true); setFoot(true); setSent(Date.now()); return setYard(true);
    }
    if (c.then?.startsWith('~')) { setTurn(null); setBubble(''); return chapters.whisper(c.then); }
    if (c.then) {
      setTurn(null);
      setQuietly(scene?.later ?? '');
      return setBubble(fill(c.then, names.her, names.him));
    }
    if (!her && c.find !== 'garden' && (c.find || c.go)) { setTurn(null); setBubble(''); return toast(s.backstage.takes); }
    if (!her && !c.find) setReplay(null); // the garden doesn't call for ever
    if (c.find) return openFind(c.find);
    setTurn(null);
    if (c.go) return go(c.go);
    setBubble('');
  };
  const announce = (month: string) => {
    setTurn(null);
    setBubble('');
    setPress({ month, after: say([['alarm.after', 1]])?.text ?? '' });
    void update((x) => ({ ...x, alarm: month }));
  };

  // a notification of his with a purpose
  const { show, shown } = f;
  useEffect(() => {
    if (!show || !data || !ready) return;
    shown();
    if (!her) return;
    introOver.current = true;
    if (show !== 'alarm') return HIDDEN.some((h) => h.id === show) ? openFind(show as Find) : undefined;
    if (!low) return announce(today.slice(0, 7));
    setAwake(true);
    setBubble(wordsFor(lines, 'alarm.low'));
    void update((x) => ({ ...x, alarm: today.slice(0, 7) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, data, ready]);

  // A story that is about to start, or one that a notification promised, goes
  // first; then this waits for her next visit.
  const next: Intro | undefined = her && data && ready ? introFor(state, today, low, found, sits.stays) : undefined;
  const taleComing = !!first && !begun.current && !state.told[first];
  useEffect(() => {
    if (!next || introOver.current) return;
    if (story || tapped || show) return void (introOver.current = true);
    if (tale || sheet || yard || press || paper || taleComing || (talking && next !== 'chat') || (sent && !awake)) return; // she has only just shown him the door
    const id = setTimeout(() => {
      if (rage.raging.current) return; // she has touched his jar; it can wait
      introOver.current = true;
      if (next === 'chat') { setIntro(true); setTalking(true); }
      else if (next === 'garden') take(found.garden ? 'garden.known' : 'garden', 3000);
      else {
        if (cur.asleep || cur.spot === 'out') setAwake(true);
        take(next);
      }
      void update((x) => ({ ...x, week: { ...x.week, [next]: today }, ...(next === 'chat' ? { intro: new Date().toISOString() } : {}) }));
    }, next === 'chat' && talking ? 0 : next === 'home' ? 3600 : 1800); // she may be quicker than he is
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next, talking, story, tapped, show, tale, sheet, yard, press, paper, taleComing, sent, awake, update]);

  // the evening's scene, once; then he keeps quiet, and later says one thing more
  const speaks = her && data && ready && evening && scene && !sits.dozing && state.sat?.on !== evening ? scene : undefined;
  useEffect(() => {
    if (!speaks || !evening || introOver.current) return;
    if (story || tapped || show || tale || sheet || yard || press || paper || taleComing || talking || turn || (sent && !awake)) return;
    const id = setTimeout(() => {
      if (rage.raging.current) return;
      introOver.current = true;
      setTurn({ say: speaks.id, chips: speaks.chips });
      setBubble(speaks.say);
      busy(120_000);
      void update((x) => satWith(x, evening, low));
    }, 4200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speaks, story, tapped, show, tale, sheet, yard, press, paper, taleComing, talking, turn, sent, awake]);
  const [quietly, setQuietly] = useState('');
  useEffect(() => {
    if (!quietly || talking || tale || sheet || yard || press || paper || turn) return;
    const id = setTimeout(() => { setQuietly(''); setBubble(quietly); }, 75_000);
    return () => clearTimeout(id);
  }, [quietly, talking, tale, sheet, yard, press, paper, turn, bubble]);

  // ---- he needs her outside, and he asks as if it were nothing
  const [go_, setGo_] = useState(false);
  const errand = useErrand(f, her && !!data && ready && !next && !low && !evening && !speaks && !story && !tapped && !show);
  useEffect(() => {
    if (!errand || introOver.current || talking || tale || sheet || yard || press || paper || turn || door || taleComing || (sent && !awake) || (call && !awake) || cur.asleep || cur.spot === 'out') return;
    const id = setTimeout(() => {
      if (rage.raging.current || introOver.current) return;
      introOver.current = true;
      setTurn({ say: 'errand', chips: [{ t: errand.yes, then: '~errand' }, { t: errand.no, then: errand.fine }] });
      setBubble(errand.say);
      busy(90_000);
    }, 7000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errand?.say, talking, tale, sheet, yard, press, paper, turn, door, taleComing, sent, awake, call, cur.asleep, cur.spot]);

  const hint = data && ready && !next && !low && !evening && !errand ? hints.say : undefined;
  useEffect(() => {
    if (!hint || introOver.current || talking || tale || sheet || yard || press || paper || turn || cur.asleep || cur.spot === 'out') return;
    const id = setTimeout(() => {
      if (rage.raging.current) return;
      introOver.current = true;
      setTurn({ say: `hint.${hint}`, chips: [{ t: 'Show me', find: hint }, { t: LATER }] });
      setBubble(fill(wordsFor(lines, `hint.${hint}`), names.her, names.him));
      busy(60_000);
      void update((x) => ({ ...x, hints: { ...x.hints, [hint]: { ...x.hints?.[hint], n: (x.hints?.[hint]?.n ?? 0) + 1, last: today } } }));
    }, 9000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hint, talking, tale, sheet, yard, press, paper, turn, cur.asleep, cur.spot]);

  // ---- the story that comes in chapters: her room shows how far it has got
  const chapters = useSeason({
    f, room, ready: ready && !flat && !!data,
    free: !next && !story && !tapped && !show && !tale && !sheet && !yard && !press && !paper && !door && !taleComing && !talking && !turn && !(call && !awake) && !cur.asleep && cur.spot !== 'out',
    begin: (anyway) => { if (rage.raging.current || (introOver.current && !anyway)) return false; introOver.current = true; return true; },
    tell: setBubble,
    ask: (say, chips, then) => { setTurn({ say, chips: chips.map((t, i) => ({ t, then: Array.isArray(then) ? then[i] : then })) }); setBubble(say); busy(60_000); },
    start: tell,
    busy,
    back: () => room.current?.go(cur.spot, cur.clip),
  });

  const alarm = her ? alarmFor(state, today, f.prefs.pill?.enabled ? f.prefs.pill.time : undefined, Object.values(vault.list('fokusPack')[0]?.data.days ?? {})) : undefined;
  const alarmed = alarm && !low && alarmOn(alarm, today, minutesOf(new Date())) ? alarm.date.slice(0, 7) : undefined;

  // ---- the record shelf
  const records = discs(vault);
  const turning = usePlaying();
  const ids = records.map((d) => d.id).join();
  useEffect(() => {
    if (ready) room.current?.records(ids ? ids.split(',') : [], turning.disc?.id, turning.on, !her);
  }, [ready, ids, turning.disc?.id, turning.on, her]);
  // the music is in his room: it waits when she leaves, while he's telling something,
  // when he has an announcement to make, and on the evening the garden calls
  useEffect(() => () => liftNeedle(), []);
  const quiet = !!tale || yard || !!press || (call && !awake) || sheet === 'hot' || sheet === 'films';
  useEffect(() => hold(quiet), [quiet]);
  const listen = (d: Disc, key: string, then?: () => void) => {
    stopSound.current();
    setSound(null);
    if (putOn(vault, d, then)) return void toast(s.fokus.humOff);
    // in the middle of showing her something he only puts it on
    if (turn || cur.asleep || cur.spot === 'out' || rage.raging.current) return;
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
    // what the story has put in here comes first, unless he's in front of it
    if (!talking && !(call && !awake) && !(cur.spot !== 'out' && room.current?.hit(x, y)) && chapters.touch(x, y)) return setTurn(null);
    // on the evening the garden calls, a tap up there means the door
    if (!talking && !(call && !awake) && room.current?.shelf(x, y)) {
      if (records.length && !playing().disc) forMood();
      haptic('soft');
      return setSheet('records');
    }
    if (inside) return;
    if (cur.spot === 'out') {
      const read = call ? null : (room.current?.paper(x, y) as PaperId | null | undefined);
      if (read) return setPaper(read);
      const thing = room.current?.poke(x, y);
      if (thing === 'door' || !room.current) return openYard();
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
      const read = room.current?.paper(x, y) as PaperId | null | undefined;
      if (read) {
        // he has an opinion on that too, and it may be the last straw
        if (thing) { markFound(vault, meta.role, 'things'); setTurn(null); rage.touch(thing); }
        if (!rage.raging.current) setPaper(read);
        return;
      }
      if (thing && thing !== 'door') {
        const said = lampDay && thing === 'lamp';
        markFound(vault, meta.role, 'things');
        if (said) { haptic('pop'); setReplay(null); return take('lamp.did'); }
        setTurn(null);
        return rage.touch(thing);
      }
      if (!thing) return;
      // out, then
      const l = say([['poke.door', 1]]);
      if (l) setBubble(l.text);
      haptic('soft');
      setTurn(null);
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
    setTurn(null);
    if (rage.raging.current) room.current?.calm();
    setAwake(true);
    busy(60_000);
    if (!canEat(todayCare)) {
      // he says no, and it is about his figure, never hers
      busy(8_000);
      room.current?.play('shrug');
      const no = say([['grow.full', 1]]);
      if (no) setBubble(no.text);
      return;
    }
    const meals = state.fed && todayLocal(new Date(state.fed.at)) === today ? (state.meals ?? 0) + 1 : 1;
    room.current?.feed(food);
    const l = say(meals > 4 ? [['full', 1]] : [[`food.${food}`, 1]]);
    if (l) setBubble(l.text);
    haptic('pop');
    void update((x) => ({ ...x, fed: { at: new Date().toISOString(), food }, meals, care: addCare(x.care, today, 'meals') }));
  };
  /** the wheel or the bar; past two a day he has done enough */
  const train = (kind: 'wheel' | 'lift') => {
    setSheet(null);
    setTurn(null);
    if (rage.raging.current) room.current?.calm();
    setAwake(true);
    if (!canTrain(todayCare)) {
      busy(8_000);
      room.current?.play('stretch');
      const l = say([['grow.done', 1]]);
      if (l) setBubble(l.text);
      return;
    }
    busy(25_000);
    room.current?.train?.(kind);
    const l = say([[`grow.${kind}`, 1]]);
    if (l) setBubble(l.text);
    haptic('pop');
    careFor(kind);
  };
  const brush = () => {
    setSheet(null);
    setTurn(null);
    if (rage.raging.current) room.current?.calm();
    setAwake(true);
    busy(15_000);
    room.current?.comb?.();
    const l = say([['grow.comb', 1]]);
    if (l) setBubble(l.text);
    haptic('pop');
    careFor('comb');
  };
  /** back from the garden: a walk counts, and in the rain he comes in soaked */
  const cameIn = () => {
    const wet = rain.current;
    careFor('yard', wet ? { rainAt: new Date().toISOString() } : undefined);
    if (!wet) return;
    window.setTimeout(() => {
      room.current?.shake?.();
      const l = say([['grow.wet', 1]]);
      if (l) setBubble(l.text);
    }, 1200);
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
  /** once, after a tale, when nothing else is waiting: she ought to know who's in the back row */
  const backRow = () => {
    if (!her || state.row || !heardOut.current || Object.keys(state.told).length < 2 || low || next || evening || talking || turn) return;
    void update((x) => ({ ...x, row: today }));
    take('row', 1200);
  };
  const soon = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** From his list: the scene as it is on her phone, on his. */
  const watch = (x: Listed) => {
    fromList.current = !['intro', 'evening', 'window', 'paper'].includes(x.play); // those play in the room, so he stays there
    setSheet(null);
    setTurn(null);
    setTalking(false);
    setIntro(false);
    setReplay(null);
    setQuietly('');
    setScene(null);
    clearTimeout(soon.current);
    if (x.play === 'door') return setDoor(true);
    if (x.play === 'walk') { setFoot(x.of!); return setYard(true); }
    if (x.play === 'garden') { setOnly(x.of); setOnlyNews(x.title?.match(/“(.*)”/)?.[1]); return setYard(true); }
    if (x.play === 'alarm') return announce(x.of!);
    if (x.play === 'tale') return tell(tales.find((t) => t.id === x.of));
    if (x.play === 'paper') return chapters.watch.sheet(x.of!);
    setSent(0);
    if (x.play === 'window') {
      fromList.current = false;
      setAwake(true);
      document.querySelector('.fk-room')?.scrollIntoView?.({ block: 'center' });
      soon.current = setTimeout(() => mounted.current && chapters.watch.night(x.of!, () => undefined), 600);
      return;
    }
    if (x.play === 'evening') {
      setBubble('');
      setAwake(true);
      document.querySelector('.fk-room')?.scrollIntoView?.({ block: 'center' });
      // the one before has to be cleared away first
      soon.current = setTimeout(() => void loadScenes().then((all) => {
        const e = [...all.all, ...all.low].find((y) => y.id === x.of);
        if (!e || !mounted.current) return;
        setScene(e);
        busy(180_000);
        soon.current = setTimeout(() => { if (!mounted.current) return; setTurn({ say: e.id, chips: e.chips }); setBubble(e.say); }, 4200);
      }).catch(() => undefined), 80);
      return;
    }
    const of = x.of as Intro;
    rung.current = false;
    setReplay({ of, n: Date.now() });
    document.querySelector('.fk-room')?.scrollIntoView?.({ block: 'center' });
    if (of === 'chat') { setIntro(true); return setTalking(true); }
    if (of === 'garden') { setAwake(false); return take('garden', 3000); }
    if (cur.asleep || cur.spot === 'out') setAwake(true);
    take(of);
  };
  const told = tales.filter((t) => state.told[t.id]);
  const gift = her ? gifts[0] : undefined;

  return (
    <main className={`screen fk-screen-page${talking ? ' fk-talking' : ''}`}>
      <TopBar title={s.fokus.title} />
      <section className={`fk-room${call && !awake ? ' fk-night' : ''}`} aria-label={s.fokus.room}>
        {flat ? (
          // eslint-disable-next-line @next/next/no-img-element
          <button type="button" className="fk-flat" aria-label={s.fokus.title} onClick={() => touch(0, 0)}>{cur.spot !== 'out' && <img src={`/fokus/faces/${face(cur)}.webp`} alt="" />}</button>
        ) : (
          <canvas ref={canvas} role="img" aria-label={s.fokus.room} onClick={(e) => touch(e.clientX, e.clientY)} />
        )}
        {rage.glass}
        {!ready && <span className="fk-wait small">{s.fokus.loading}</span>}
        {chapters.visitor}
        {bubble && !talking && !chapters.visitor && (
          <button type="button" className="fk-bubble" lang="en" dir="ltr" onClick={() => (turn?.chips.length ? undefined : setBubble(''))}>
            <span aria-live="polite">{bubble}</span>
          </button>
        )}
      </section>

      <NowPlaying />
      {cur.spot === 'out' && !inside && !turn && (
        <div className="row between">
          <span className="sub">{now.back ? fmt(s.fokus.out, { time: clock(now.back) }) : s.fokus.outNow}</span>
          <span className="row">
            <button type="button" className="btn btn-small" onClick={openYard}>{s.fokus.follow}</button>
            <button type="button" className="btn btn-small btn-ghost" onClick={callBack}>{s.fokus.call}</button>
          </span>
        </div>
      )}
      {yard && foot && <Suspense fallback={null}><OnFoot rain={rain.current} at={foot === true ? undefined : foot} begin={go_} onClose={() => { backToList(); setGo_(false); setFoot(false); setYard(false); setHello(undefined); setReplay(null); cameIn(); }} /></Suspense>}
      {yard && !foot && <Suspense fallback={null}><Yard onWalk={() => setFoot(true)} cup={cupNow} trip={tripNow ?? (onlyNews ? { id: 'preview', kind: 'news', what: onlyNews } : undefined)} onSeen={seenOut} only={only} scene={only === 'the-tournament' ? { fest: 'day' } : undefined} hello={hello} fresh={Date.now() - sent < 40_000} rain={rain.current} say={say} onClose={() => { setYard(false); setOnly(undefined); setHello(undefined); setReplay(null); cameIn(); }} onCall={() => { setYard(false); setReplay(null); callBack(); cameIn(); }} /></Suspense>}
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

      {turn && !talking && turn.chips.length > 0 && bubble && (
        <div className="fk-turn" lang="en" dir="ltr">
          {turn.chips.map((c, i) => <button key={c.t} type="button" className={`btn btn-small${i && c.t === LATER ? ' btn-ghost' : ''}`} onClick={() => reply(c)}>{c.t}</button>)}
        </div>
      )}
      {alarmed && !evening && !turn && !talking && !press && (
        <button type="button" className="fk-ask-him" lang="en" dir="ltr" onClick={() => announce(alarmed)}>{wordsFor(lines, 'alarm.ask')}</button>
      )}
      {paper && <Paper id={paper} says={talking || cur.spot === 'out' ? '' : bubble} onClose={() => setPaper(null)} onFollow={paper === 'note' ? () => { setPaper(null); openYard(); } : undefined} />}
      {chapters.reading}
      {press && <Suspense fallback={null}><Announcement month={press.month} line={wordsFor(lines, 'alarm.say')} after={press.after} onClose={() => { setPress(null); backToList(); }} /></Suspense>}

      {offer && !talking && !turn && (
        <button type="button" className="fk-ask-him" lang="en" dir="ltr" onClick={() => tell(offer)}>
          {offer.ask}
        </button>
      )}

      {talking && (
        <Chat
          key={replay?.n}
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
        {!her && <button type="button" className="chip" onClick={() => setSheet('backstage')}>{s.backstage.title}</button>}
        <button type="button" className="chip" disabled={inside} onClick={() => setSheet('food')}>{s.fokus.feed}</button>
        <button type="button" className="chip" disabled={inside} onClick={() => setSheet('care')}>{GROW[f.lang].open}</button>
        <button type="button" className={`chip${hints.stir.includes('talk') ? ' fk-glint' : ''}`} aria-pressed={talking} onClick={() => { setTurn(null); if (!her) { setIntro(false); setReplay(null); } setTalking(!talking); }}>{s.fokus.talk}</button>
        <button type="button" className="chip" onClick={() => setSheet('memories')}>{s.fokus.memories}</button>
        <button type="button" className="chip" onClick={() => { setPage(undefined); setSheet('book'); }}>{s.fokus.book}</button>
        {(f.sees !== 'none' || pictureFor(f.vault, 1)) && <button type="button" className={`chip${isNews(blanket) ? ' bl-news' : ''}${hints.stir.includes('blanket') ? ' fk-glint' : ''}`} onClick={() => openFind('blanket')}>{WOOL[f.lang].open}{isNews(blanket) && <span className="sr-only">. {WOOL[f.lang].news}</span>}</button>}
        {hasFilms && <button type="button" className="chip" onClick={() => setSheet('films')}>{s.film.shelf}</button>}
        {(records.length > 0 || !her) && <button type="button" className="chip" onClick={() => setSheet('records')}>{SHELF[f.lang].open}</button>}
        <button type="button" className="chip" onClick={() => setSheet('more')}>{s.fokus.more}</button>
        {her && <button type="button" className="chip" onClick={() => setSheet('hot')}>{s.log.moods.hot}</button>}
      </div>

      {!her && <TripCard />}
      {!her && <FokusTools />}

      {sheet === 'care' && (
        <Sheet title={GROW[f.lang].title} onClose={() => setSheet(null)}>
          <p className="sub">{her ? GROW[f.lang].lead : fill(GROW[f.lang].hisOwn, names.her, names.him)}</p>
          <p className="small">{fmt(GROW[f.lang].shape, { stage: GROW[f.lang].stages[body.stage] })} · {fmt(GROW[f.lang].today, { meals: todayCare?.meals ?? 0, limit: MEAL_LIMIT, sport: (todayCare?.wheel ?? 0) + (todayCare?.lift ?? 0), sportMax: SPORT_LIMIT })}</p>
          <div className="wrap">
            <button type="button" className="chip" onClick={() => train('wheel')}>{GROW[f.lang].wheel}</button>
            <button type="button" className="chip" onClick={() => train('lift')}>{GROW[f.lang].lift}</button>
            <button type="button" className="chip" onClick={brush}>{GROW[f.lang].comb}</button>
          </div>
        </Sheet>
      )}
      {sheet === 'food' && (
        <Sheet title={s.fokus.feedTitle} onClose={() => setSheet(null)}>
          <div className="wrap">{FOODS.map((x) => <button key={x} type="button" className="chip" onClick={() => feed(x)}>{s.fokus.foods[x]}</button>)}</div>
        </Sheet>
      )}
      {sheet === 'memories' && (
        <Sheet title={s.fokus.memories} onClose={() => setSheet(null)}>
          <p className="sub">{told.length ? s.fokus.memoriesSub : s.fokus.memoriesEmpty}</p>
          {her && told.length > 0 && <span className="small">{fmt(s.fokus.memoriesHim, names)}</span>}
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
      {sheet === 'backstage' && <Backstage f={f} onScene={watch} onClose={() => setSheet(null)} />}
      {door && <Suspense fallback={null}><Doorstep onLater={() => { setDoor(false); backToList(); }} onIn={(on) => { setDoor(false); const t = on && tales.find((x) => x.id === FIRST_TALE); if (t) tell(t); else backToList(); }} /></Suspense>}
      {sheet === 'hot' && <HotSheet onClose={() => setSheet(null)} />}
      {tale && <TaleSheet key={tale.id} tale={tale} onClose={() => { if (heardOut.current) setClosed((x) => ({ id: tale.id, n: (x?.n ?? 0) + 1 })); setTale(null); backToList(); backRow(); heardOut.current = false; }} onDone={(i) => { heardOut.current = true; finished(i); }} />}
    </main>
  );
}
