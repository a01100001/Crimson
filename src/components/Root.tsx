'use client';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { applyLang, LANGS, readLang, type Lang } from '@/i18n';
import { buildShareEvents, getCalShare, publishEvents } from '@/lib/calendarShare';
import { visible, startOf, yarnFor } from '@/lib/blanket';
import { writeColours, writeOwn, splitPrefs } from '@/lib/sharing';
import { chooseSees, settleSees } from '@/lib/sharingSync';
import { DISGUISES, defaultPrefs, isDisguise, pickForDay } from '@/lib/content';
import { checkOf, notesFor, things } from '@/lib/cupboard';
import { addDays } from '@/lib/dates';
import { getLock } from '@/lib/lock';
import { voiceFor } from '@/lib/notices';
import { isStopped } from '@/lib/stopped';
import { keepSoundAwake } from '@/lib/sound';
import { isIos, registerServiceWorker, writeSwConfig } from '@/lib/push';
import { started } from '@/lib/fresh';
import { pillSyncedToday, settleCheck, syncPillReminders } from '@/lib/pillSync';
import { askToKeep } from '@/lib/keep';
import { loadKeys, loadMeta, openVault, type Meta } from '@/lib/session';
import { moment, planHellos, planHis, readSpecials, storyUntil, type Plan } from '@/lib/fokusSync';
import { nextOpening } from '@/lib/letters';
import { alarmFor, hintsFor, type Find } from '@/fokus/week';
import { LOW } from '@/fokus/brain';
import { foundIn, mayFind } from './fokus/found';
import { FOKUS_PREFS, type SharedPrefs, type ThemeId } from '@/lib/types';
import { loadFokus, pushStories, readState, writeState } from './fokus/useFokus';
import type { Vault } from '@/lib/vault';
import { AppProvider, useApp } from './AppContext';
import { Nav } from './Chrome';
import { FilmStage } from './film/Film';
import { LockScreen } from './LockScreen';
import { Onboarding, type Initial } from './Onboarding';
import { Fresh } from './Fresh';
import { SignInAgain } from './SignInAgain';
import { CalendarScreen } from './screens/CalendarScreen';
import { LogScreen } from './screens/LogScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { PlainDay } from './screens/PlainDay';
import { Today } from './screens/Today';
import { UsScreen } from './screens/UsScreen';
import { PillHistory } from './screens/PillHistory';
import { ReportScreen } from './screens/ReportScreen';
import { Games, warmGames } from './games';
import { Letters, warmLetters } from './letters';
import { Came } from './fokus/Came';
import { FokusPeek } from './fokus/FokusPeek';
import { FokusTab, Knock } from './fokus/Arrival';
import { applyTheme, readTheme } from './theme';

type Phase = { k: 'boot' } | { k: 'onboard' } | { k: 'locked'; meta: Meta } | { k: 'ready'; meta: Meta; vault: Vault; prefsId: string };

export function Screens() {
  const { tab, lang, vault, meta, pred, s, prefs, today, sees, choice, logs, version } = useApp();
  const capsule = nextOpening(vault, meta.role, today);
  const fokus = { ...FOKUS_PREFS, ...prefs.fokus };
  // a stranger doesn't write to her: his voice starts once she has let him in
  const him = meta.role === 'tracker' ? readState(vault) : undefined;
  const known = !him || !!(him.arrived ?? him.met);
  // her switches are about her own phone
  const hello = meta.role === 'partner' || (known && fokus.hello);
  const pillVoice = known && fokus.pillVoice;
  // The shelf that has to be counted before her period; nobody lives here yet until she has given her first answer.
  const shelf = meta.role === 'partner' && choice ? JSON.stringify(notesFor(things(vault), checkOf({ today, shares: sees === 'all', pred, pill: prefs.pill }))) : '';
  // Pill reminders: refresh the server's pill-free days once a day.
  useEffect(() => {
    if (meta.mode !== 'cloud' || meta.role !== 'tracker' || !meta.userId || !prefs.pill || pillSyncedToday()) return;
    void syncPillReminders(meta.userId, prefs.pill, s.pill.reminderLabel).catch(() => undefined);
  }, [meta, prefs.pill, s.pill.reminderLabel]);
  // Her log stays on this phone for years: ask the phone not to clear it when space runs low.
  useEffect(() => void askToKeep(), []);
  // A pill tapped with no internet: the server learns of it as soon as it can.
  useEffect(() => {
    if (meta.mode !== 'cloud' || meta.role !== 'tracker') return;
    const go = () => void settleCheck().catch(() => undefined);
    go();
    const seen = () => document.visibilityState === 'visible' && go();
    window.addEventListener('online', go);
    document.addEventListener('visibilitychange', seen);
    return () => {
      window.removeEventListener('online', go);
      document.removeEventListener('visibilitychange', seen);
    };
  }, [meta]);
  // Keep the service worker's neutral texts and icon in step with language/disguise.
  useEffect(() => {
    const update = () => {
      const m = document.cookie.match(/(?:^|; )dg=([^;]+)/);
      const dg = m && isDisguise(m[1]) ? m[1] : 'none';
      const d = DISGUISES[dg];
      const base = { name: d.name, icon: `/icons/${d.icon}-192.png`, texts: s.push, ios: isIos() };
      // His lines reach the lock screen only if she wants them there, and never
      // while the app is dressed up as something else.
      if (dg !== 'none' || (!hello && !pillVoice)) return void writeSwConfig(base);
      void loadFokus().then(async (f) => {
        const voice = hello ? await voiceFor(vault, meta.role, f.lines) : undefined;
        if (meta.role !== 'tracker') return writeSwConfig({ ...base, voice, special: readSpecials() }); // on his phone he only announces what comes from hers, and that shelf
        const say = (k: string, on: boolean) => (on ? (f.lines[k] ?? []).filter((t) => !/\{/.test(t)) : []);
        return writeSwConfig({ ...base, pillLines: say('pill.push', pillVoice), nudgeLines: say('pill.nudge', pillVoice), helloLines: say('push.hello', hello), storyLines: say('push.story', hello), storyUntil: storyUntil(), stories: hello ? pushStories(f) : {}, special: hello ? readSpecials() : [], voice });
      }).catch(() => writeSwConfig(base));
    };
    update();
    window.addEventListener('dongu:disguise', update);
    window.addEventListener('fokus:sw', update);
    return () => {
      window.removeEventListener('dongu:disguise', update);
      window.removeEventListener('fokus:sw', update);
    };
  }, [lang, s.push, vault, meta.role, hello, pillVoice]);

  useEffect(() => {
    if (meta.mode !== 'cloud') return;
    if (meta.role === 'partner') {
      const his = async () => {
        const { lines } = await loadFokus();
        await planHis(capsule, shelf ? (JSON.parse(shelf) as ReturnType<typeof notesFor>).map((x) => ({ at: moment(x.date, 660), show: 'cupboard', line: pickForDay(lines[x.again ? 'push.stock.again' : 'push.stock'] ?? [], x.date) ?? '' })).filter((x) => x.line) : []);
      };
      return void his().catch(() => undefined);
    }
    const pill = prefs.pill?.enabled ? prefs.pill.time : undefined;
    const go = async (force: boolean) => {
      const st = readState(vault), own: Plan['own'] = [];
      if (hello) {
        const { lines } = await loadFokus(), line = (k: string) => lines[k]?.[0] ?? '';
        const a = alarmFor(st, today, pill, Object.values(vault.list('fokusPack')[0]?.data.days ?? {}));
        // no jokes on a hard day
        const low = !!logs.find((l) => l.date === today)?.moods?.some((m) => LOW.includes(m));
        if (a && !(low && a.date === today)) own.push({ at: moment(a.date, a.minutes), why: 'alarm', line: line('push.alarm'), show: 'alarm' });
        const words = vault.list('fokusPack')[0]?.data, book = words?.tales;
        if (book?.includes('\nbell:')) {
          const [{ parseTales }, { bell }] = await Promise.all([import('@/fokus/stories'), import('@/fokus/season')]);
          const b = bell(parseTales(book, words?.names), st, { today, hour: new Date().getHours(), low, off: isStopped(vault) });
          // the server keeps ten days
          if (b && b.day <= addDays(today, 9)) own.push({ at: moment(b.day, b.hour * 60), why: 'story', line: b.line, show: 'chapter' });
        }
        const h = hintsFor(st, foundIn(vault, st), today, Date.now(), (f) => mayFind(vault, today, f)).push;
        if (h) {
          const old = st.hints?.[h.id]?.push, d = h.from > today ? h.from : addDays(today, 1), t = old && Date.parse(old) > Date.now() ? new Date(old) : moment(d, pill && Math.abs(Number(pill.split(':')[0]) * 60 - 1020) < 90 ? 800 : 1020);
          own.push({ at: t, why: 'find', line: line(`push.find.${h.id}`), show: h.id });
        }
      }
      const kept = await planHellos({ on: hello, pillTime: pill, capsule, own }, force), p = kept?.find((x) => x.why === 'find');
      if (!p?.show) return;
      const id = p.show as Find, when = new Date(p.at).toISOString();
      if (readState(vault).hints?.[id]?.push !== when) await writeState(vault, (x) => ({ ...x, hints: { ...x.hints, [id]: { n: 0, ...x.hints?.[id], push: when } } }));
    };
    void go(false).catch(() => undefined);
    const again = () => void go(true).catch(() => undefined);
    window.addEventListener('fokus:plan', again);
    return () => window.removeEventListener('fokus:plan', again);
  }, [meta, vault, hello, prefs.pill, capsule, shelf, today, logs, him?.hints, him?.found, him?.week, him?.alarm, him?.told]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { warmGames(); warmLetters(); }, []);

  // Her answer about what he sees, in case the database missed it.
  useEffect(() => {
    if (meta.mode === 'cloud' && meta.role === 'tracker' && choice) void settleSees(vault).catch(() => undefined);
  }, [meta, vault, choice?.sees]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Only the blanket": the colours are all that leaves her log.
  const wool = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    if (meta.role !== 'tracker') return;
    const only = choice?.sees === 'colours';
    const day = (moods: string[] = []) => yarnFor(visible(moods, { role: 'partner', shareHot: fokus.shareHot }));
    const days = Object.fromEntries(logs.map((l) => [l.date, day(l.moods)] as const).filter(([, y]) => y !== 'cream'));
    wool.current = wool.current.then(() => writeColours(vault, only ? { start: startOf(vault), days } : undefined)).catch(() => undefined);
  }, [meta, vault, choice?.sees, logs, version, fokus.shareHot]); // eslint-disable-line react-hooks/exhaustive-deps

  // Calendar sharing: republish predicted days when the prediction moves.
  const published = useRef('');
  useEffect(() => {
    const c = getCalShare();
    if (!c.on || meta.mode !== 'cloud' || meta.role !== 'tracker' || !meta.coupleId) return;
    const events = buildShareEvents(pred, c);
    const key = JSON.stringify(events);
    if (key === published.current) return;
    published.current = key;
    void publishEvents(meta.coupleId, events).catch(() => (published.current = ''));
  }, [pred, meta]);

  return (
    <div className="app">
      <Fresh />
      <SignInAgain />
      {/* keyed by tab so every screen change plays the enter animation */}
      <div key={tab} className="page-enter">
        {tab === 'today' && (sees === 'all' ? <Today /> : <PlainDay />)}
        {tab === 'calendar' && <CalendarScreen />}
        {tab === 'log' && meta.role === 'tracker' && <LogScreen />}
        {tab === 'us' && <UsScreen />}
        {tab === 'fokus' && <FokusTab />}
        {tab === 'games' && <Suspense fallback={null}><Games /></Suspense>}
        {tab === 'letters' && <Suspense fallback={null}><Letters /></Suspense>}
        {tab === 'settings' && <SettingsScreen />}
        {tab === 'pill' && <PillHistory />}
        {tab === 'report' && <ReportScreen />}
      </div>
      <FokusPeek />
      <Knock />
      <Nav />
      <FilmStage />
      <Came />
      <span className="sr-only" aria-live="polite">{vault.lastSyncError ?? ''}</span>
    </div>
  );
}

export function Root() {
  const [phase, setPhase] = useState<Phase>({ k: 'boot' });
  const [lang, setLangState] = useState<Lang>('en');
  const [theme, setThemeState] = useState<ThemeId>('ay');
  const hiddenAt = useRef<number | null>(null);
  useEffect(() => keepSoundAwake(), []);

  const setLang = (l: Lang) => {
    applyLang(l);
    setLangState(l);
  };
  const setTheme = (t: ThemeId) => {
    applyTheme(t);
    setThemeState(t);
  };

  const open = useCallback(async (meta: Meta, initial?: Initial) => {
    const keys = await loadKeys();
    if (!keys) return setPhase({ k: 'onboard' });
    const vault = await openVault(meta, keys);
    const prefsId = await vault.idFor('prefs', 'shared');
    if (initial) {
      await vault.sync();
      if (meta.role === 'tracker') {
        const existing = vault.get('prefs', prefsId);
        await vault.put('prefs', splitPrefs({ ...defaultPrefs(), ...(existing ?? {}) }).shared as SharedPrefs, { id: prefsId });
        await writeOwn(vault, { defaultCycle: initial.cycle, defaultPeriod: initial.period, ...(initial.pill ? { pill: initial.pill } : {}) });
        // If this doesn't get through, nothing is shared, and Today asks her again.
        if (initial.sees) await chooseSees(vault, initial.sees, meta.mode === 'cloud').catch(() => undefined);
        if (initial.lastStart) {
          await vault.put('period', { start: initial.lastStart, end: addDays(initial.lastStart, initial.period - 1) }, { naturalKey: initial.lastStart });
        }
      }
    }
    setPhase({ k: 'ready', meta, vault, prefsId });
  }, []);

  useEffect(() => {
    const l = readLang();
    applyLang(l);
    setLangState(l);
    const t = readTheme();
    applyTheme(t);
    setThemeState(t);
    void registerServiceWorker();
    started(); // this version runs here: it is the one to come back to
    void (async () => {
      const meta = await loadMeta();
      if (!meta) return setPhase({ k: 'onboard' });
      if (getLock().kind !== 'none') return setPhase({ k: 'locked', meta });
      await open(meta);
    })();
  }, [open]);

  // Lock again after time in the background.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now();
      else if (hiddenAt.current !== null) {
        const away = Date.now() - hiddenAt.current;
        hiddenAt.current = null;
        const cfg = getLock();
        if (cfg.kind !== 'none' && away > cfg.afterMs && phase.k === 'ready') {
          phase.vault.stop();
          setPhase({ k: 'locked', meta: phase.meta });
        }
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [phase]);

  const s = LANGS[lang];
  if (phase.k === 'boot') return <main className="center-screen" aria-busy="true"><p className="sub" style={{ textAlign: 'center' }}>{s.common.loading}</p></main>;
  if (phase.k === 'onboard') return <Onboarding s={s} lang={lang} setLang={setLang} theme={theme} setTheme={setTheme} onDone={(m, i) => void open(m, i)} />;
  if (phase.k === 'locked') return <LockScreen s={s} onUnlock={() => void open(phase.meta)} />;
  return (
    <AppProvider vault={phase.vault} meta={phase.meta} prefsId={phase.prefsId}>
      <Screens />
    </AppProvider>
  );
}
