'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, predict, type CycleSettings, type Prediction } from '@/lib/cycle';
import { defaultPrefs } from '@/lib/content';
import { todayLocal, type ISODate } from '@/lib/dates';
import type { Meta } from '@/lib/session';
import { choiceOf, ownOf, splitPrefs, writeOwn, type Choice, type Sees } from '@/lib/sharing';
import { THEMES, type Theme } from '@/lib/themes';
import type { DailyLog, PeriodRecord, SharedPrefs, ThemeId } from '@/lib/types';
import type { Item, Vault } from '@/lib/vault';
import { applyTheme, readTheme } from './theme';
import { applyLang, LANGS, readLang, type Lang, type Strings } from '@/i18n';

export type Tab = 'today' | 'calendar' | 'log' | 'us' | 'settings' | 'pill' | 'report' | 'fokus' | 'games' | 'letters';

interface Ctx {
  vault: Vault;
  meta: Meta;
  theme: Theme;
  setTheme: (id: ThemeId) => void;
  lang: Lang;
  s: Strings;
  setLang: (l: Lang) => void;
  signals: Item<'signal'>[];
  rewards: Item<'reward'>[];
  today: ISODate;
  periods: PeriodRecord[];
  periodItems: Item<'period'>[];
  logs: DailyLog[];
  logItems: Item<'log'>[];
  prefs: SharedPrefs;
  /** what this phone may show of her cycle; always 'all' on her own */
  sees: Sees;
  /** her answer, once she has given one */
  choice?: Choice;
  prefsId: string;
  savePrefs: (p: Partial<SharedPrefs>) => Promise<void>;
  settings: CycleSettings;
  pred: Prediction;
  tab: Tab;
  go: (t: Tab, opts?: { date?: ISODate }) => void;
  /** the story from a notification that she has just tapped, until he starts it */
  story?: string;
  storyBegun: () => void;
  /** what another notification of his was about, until he has shown it */
  show?: string;
  shown: () => void;
  /** straight to something of his, from any page */
  visit: (show: string) => void;
  logDate: ISODate;
  toast: (msg: string) => void;
  version: number;
}

const storyIn = (url: string) => /[?&]story=([a-z]+)\b/.exec(url)?.[1];
const showIn = (url: string) => /[?&]show=([a-z]+)\b/.exec(url)?.[1];
/** screens that are about her cycle and nothing else */
const HERS: ReadonlySet<Tab> = new Set<Tab>(['calendar', 'log', 'pill', 'report']);

const C = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const c = useContext(C);
  if (!c) throw new Error('no app context');
  return c;
}

export function AppProvider({ vault, meta, prefsId, children }: { vault: Vault; meta: Meta; prefsId: string; children: React.ReactNode }) {
  const [version, setVersion] = useState(0);
  const [themeId, setThemeId] = useState<ThemeId>(() => readTheme());
  const [lang, setLangState] = useState<Lang>(() => readLang());
  const [today, setToday] = useState(() => todayLocal());
  const [tab, setTab] = useState<Tab>(() => {
    const t = typeof window !== 'undefined' ? new URLSearchParams(location.search).get('tab') : null;
    // us, fokus, games: where a notification opens; the rest: where she was when a new version came in
    if (t === 'us' || t === 'fokus' || t === 'games' || t === 'calendar' || t === 'log' || t === 'letters' || t === 'settings' || t === 'pill' || t === 'report') return t;
    return 'today';
  });
  const [story, setStory] = useState<string | undefined>(() => (typeof window !== 'undefined' ? storyIn(location.search) : undefined));
  const [show, setShow] = useState<string | undefined>(() => (typeof window !== 'undefined' ? showIn(location.search) : undefined));
  const [logDate, setLogDate] = useState<ISODate>(() => todayLocal());
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => vault.on(() => setVersion((v) => v + 1)), [vault]);
  useEffect(() => {
    const tick = () => setToday(todayLocal());
    const id = setInterval(tick, 60_000);
    const vis = () => {
      if (document.visibilityState === 'visible') {
        tick();
        void vault.sync();
      }
    };
    document.addEventListener('visibilitychange', vis);
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type !== 'open') return;
      if (String(e.data.url).includes('tab=us')) setTab('us');
      if (String(e.data.url).includes('tab=today')) setTab('today');
      if (String(e.data.url).includes('pill=took')) {
        try {
          sessionStorage.setItem('crimson.pillTook', String(Date.now()));
        } catch {
          /* private window */
        }
        setTab('today');
        window.dispatchEvent(new Event('crimson-pill-took'));
      }
      if (String(e.data.url).includes('tab=fokus')) {
        setTab('fokus');
        setStory(storyIn(String(e.data.url)));
        setShow(showIn(String(e.data.url)));
      }
      if (String(e.data.url).includes('tab=games')) setTab('games');
    };
    navigator.serviceWorker?.addEventListener('message', onMsg);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
      navigator.serviceWorker?.removeEventListener('message', onMsg);
    };
  }, [vault]);

  const setTheme = useCallback((id: ThemeId) => {
    applyTheme(id);
    setThemeId(id);
  }, []);

  const setLang = useCallback((l: Lang) => {
    applyLang(l);
    setLangState(l);
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const go = useCallback((t: Tab, opts?: { date?: ISODate }) => {
    if (opts?.date) setLogDate(opts.date);
    else if (t === 'log') setLogDate(todayLocal());
    setTab(t);
    window.scrollTo({ top: 0 });
  }, []);

  /** and it doesn't start again when she reloads the page */
  const storyBegun = useCallback(() => {
    setStory(undefined);
    if (storyIn(location.search)) history.replaceState(history.state, '', '/?tab=fokus');
  }, []);

  const shown = useCallback(() => {
    setShow(undefined);
    if (showIn(location.search)) history.replaceState(history.state, '', '/?tab=fokus');
  }, []);

  const visit = useCallback((what: string) => {
    setShow(what);
    go('fokus');
  }, [go]);

  const value = useMemo<Ctx>(() => {
    const choice = choiceOf(vault);
    const sees: Sees = meta.role === 'tracker' ? 'all' : choice?.sees ?? 'none';
    const periodItems = sees === 'all' ? vault.list('period').filter((x) => x.data.start) : [];
    const logItems = sees === 'all' ? vault.list('log') : [];
    const periods = periodItems.map((i) => i.data);
    const logs = logItems.map((i) => i.data);
    const stored = vault.get('prefs', prefsId) ?? {};
    const prefs: SharedPrefs = { ...defaultPrefs(), ...(sees === 'all' ? { ...stored, ...ownOf(vault) } : splitPrefs(stored).shared) };
    const settings: CycleSettings = {
      defaultCycle: prefs.defaultCycle || DEFAULT_SETTINGS.defaultCycle,
      defaultPeriod: prefs.defaultPeriod || DEFAULT_SETTINGS.defaultPeriod,
      luteal: prefs.luteal || DEFAULT_SETTINGS.luteal,
    };
    return {
      vault,
      meta,
      theme: THEMES[themeId],
      setTheme,
      lang,
      s: LANGS[lang],
      setLang,
      // a turn in the card game only rings the other phone; it isn't something somebody said
      signals: vault.list('signal').filter((x) => x.data.code !== 'cards').sort((a, b) => b.data.at.localeCompare(a.data.at)),
      rewards: vault.list('reward').sort((a, b) => b.data.round - a.data.round),
      today,
      periods,
      periodItems,
      logs,
      logItems,
      prefs,
      sees,
      choice,
      prefsId,
      savePrefs: async (p) => {
        const { own, shared } = splitPrefs(p);
        if (Object.keys(own).length && meta.role === 'tracker') await writeOwn(vault, own);
        if (Object.keys(shared).length) await vault.put('prefs', { ...splitPrefs(prefs).shared, ...shared } as SharedPrefs, { id: prefsId });
      },
      settings,
      pred: predict(periods, logs, today, settings),
      tab: sees !== 'all' && HERS.has(tab) ? 'today' : tab,
      go,
      story,
      storyBegun,
      show,
      shown,
      visit,
      logDate,
      toast,
      version,
    };
    // version forces recompute when the vault changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vault, meta, prefsId, themeId, lang, today, tab, logDate, story, storyBegun, show, shown, visit, version, setTheme, setLang, go, toast]);

  return (
    <C.Provider value={value}>
      {children}
      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}
    </C.Provider>
  );
}
