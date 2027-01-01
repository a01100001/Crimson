'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { choose, fill, fitting, freshFokus, lineId, LINES_LOW, LOW, TALES_LOW, unheard, withExtra, type Fact, type FokusState, type Lines, type Moment, type Said } from '@/fokus/brain';
import { minutesOf } from '@/fokus/life';
import { lineUp, newTale, supply } from '@/fokus/pace';
import type { SeasonNow } from '@/fokus/season';
import { eveningsOf, isEvening } from '@/lib/evenings';
import { isWet } from '@/lib/weather';
import { isStopped } from '@/lib/stopped';
import { parseTales, PUBLIC_NAMES, type Tale } from '@/fokus/stories';
import type { TalkBook } from '@/fokus/talk';
import { packDay } from '@/lib/pill';
import { FOKUS_PREFS } from '@/lib/types';
import type { Vault } from '@/lib/vault';
import { useApp } from '../AppContext';

/** dishes in the family file: suggestions for the menu, not something he says */
const IDEAS = 'menu.ideas';
export interface FokusData { lines: Lines; tales: string; facts: Fact[]; hot: string[]; talk: TalkBook }
/** what he says in a chat joins the rest of his lines */
const withTalk = (lines: Lines, talk: TalkBook): Lines => {
  const out = { ...lines };
  for (const [k, v] of Object.entries(talk.lines)) out[k] = [...(out[k] ?? []), ...v];
  return out;
};
/** Which notification starts which story: the one that it names, or else one that he picks. */
export const pushStories = (f: FokusData): Record<string, string> => ({
  ...Object.fromEntries((f.lines['push.story'] ?? []).map((l) => [l, 'any'])),
  ...Object.fromEntries(f.talk.yarns.filter((y) => y.push).map((y) => [y.push!, y.id])),
});
let loading: Promise<FokusData> | undefined;
/** His words are big, so they load when somebody first needs them. */
export const loadFokus = () =>
  (loading ??= Promise.all([import('@/fokus/data/lines.json'), import('@/fokus/data/tales.json'), import('@/fokus/data/facts.json'), import('@/fokus/data/hot.json'), import('@/fokus/data/talk.json')]).then(([l, t, f, h, k]) => ({
    lines: withTalk(l.default as unknown as Lines, k.default as unknown as TalkBook),
    tales: (t.default as { src: string }).src,
    facts: f.default as Fact[],
    hot: h.default as string[],
    talk: k.default as unknown as TalkBook,
  })));

export function readState(vault: Vault): FokusState {
  return { ...freshFokus(), ...(vault.list('fokusState')[0]?.data ?? {}) };
}

/** Changes his memory of her from outside his screens. Her phone only. */
export async function writeState(vault: Vault, fn: (s: FokusState) => FokusState): Promise<void> {
  const id = await vault.idFor('fokusState', 'state');
  await vault.put('fokusState', fn({ ...freshFokus(), ...(vault.get('fokusState', id) ?? {}) }), { id });
}

/** Everything about him that both his home and his visits need. */
export function useFokus() {
  const app = useApp();
  const { vault, meta, prefs, logs, today, version } = app;
  const [data, setData] = useState<FokusData | null>(null);
  useEffect(() => {
    let on = true;
    void loadFokus().then((d) => on && setData(d));
    return () => {
      on = false;
    };
  }, []);

  const her = meta.role === 'tracker';
  const names = { her: prefs.herName || 'old friend', him: prefs.hisName || 'Ata' };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const state = useMemo(() => readState(vault), [vault, version]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pack = useMemo(() => vault.list('fokusPack')[0]?.data, [vault, version]);
  const lines = useMemo<Lines>(() => {
    if (!data) return {};
    const extra = vault.list('fokusLine').map((x) => x.data);
    for (const [key, v] of Object.entries(pack?.lines ?? {})) if (key !== IDEAS) for (const text of v) extra.push({ key, text, at: '' });
    return withExtra(data.lines, extra);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, pack, vault, version]);
  const tales = useMemo<Tale[]>(() => (data ? lineUp(parseTales(data.tales, pack?.names), parseTales(pack?.tales ?? '', pack?.names)) : []), [data, pack]);

  // What she hears is remembered in one record, written in batches.
  const pending = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const update = useCallback(
    async (fn: (s: FokusState) => FokusState) => {
      if (!her) return;
      const id = await vault.idFor('fokusState', 'state');
      const heard = [...pending.current];
      pending.current.clear();
      const cur = { ...freshFokus(), ...(vault.get('fokusState', id) ?? {}) };
      const seen = new Set(cur.seen);
      heard.forEach((x) => seen.add(x));
      await vault.put('fokusState', fn({ ...cur, seen: [...seen] }), { id });
    },
    [vault, her],
  );
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (pending.current.size) void update((s) => s);
  }, [update]);
  useEffect(() => {
    const hide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      flush();
    };
  }, [flush]);

  const moment = useCallback((): Moment => {
    const now = new Date();
    const log = her ? logs.find((l) => l.date === today) : undefined;
    const pill = prefs.pill?.enabled ? packDay(prefs.pill, today) : undefined;
    return {
      minutes: minutesOf(now),
      weekday: (now.getDay() + 6) % 7,
      moods: log?.moods ?? [],
      symptoms: log?.symptoms ?? [],
      phase: pill ? (pill.kind === 'active' ? 'pillActive' : 'pillBreak') : app.pred.hasData ? app.pred.phase : undefined,
      partner: !her,
    };
  }, [her, logs, today, prefs.pill, app.pred]);

  /** Picks something to say and remembers that she has heard it. */
  const say = useCallback(
    (keys: [string, number][], ok?: (raw: string) => boolean, fit?: (raw: string) => number): (Said & { text: string }) | null => {
      const seen = new Set([...state.seen, ...pending.current]);
      const some = (k: string) => {
        const l = (lines[k] ?? []).filter(ok ?? (() => true));
        return fit ? fitting(l, seen, fit) : l;
      };
      const x = choose(ok || fit ? Object.fromEntries(keys.map(([k]) => [k, some(k)])) : lines, keys, seen);
      if (!x) return null;
      if (her) {
        pending.current.add(x.id);
        clearTimeout(timer.current);
        timer.current = setTimeout(flush, 4000);
      }
      return { ...x, text: fill(x.raw, names.her, names.him) };
    },
    [lines, state.seen, her, flush, names.her, names.him],
  );

  /** short stories from the chat are remembered next to the lines */
  const heard = useCallback((id: string) => state.seen.includes(lineId(`yarn:${id}`)) || pending.current.has(lineId(`yarn:${id}`)), [state.seen]);
  const hear = useCallback((id: string) => {
    if (!her) return;
    pending.current.add(lineId(`yarn:${id}`));
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 4000);
  }, [her, flush]);

  const untold = tales.filter((t) => !state.told[t.id]);
  const left = supply(tales, state, pack?.days).length;
  const low = her && !!logs.find((l) => l.date === today)?.moods?.some((k) => LOW.includes(k));
  const dinner = her && vault.list('fokusGift').some((g) => g.data.dinner?.date === today && (state.gifts ?? []).includes(g.id));
  /** the new one he has for her today, if there is one */
  const hour = new Date().getHours(), off = isStopped(vault);
  /** what the story in chapters goes by; his phone sees her room as it is, and not whether it's a hard day */
  const wet = isWet(), apart = isEvening(eveningsOf(vault), today);
  const season = useMemo<SeasonNow>(() => ({ today, hour, low, off, wet, apart }), [today, hour, low, off, wet, apart]);
  const offer = her ? newTale(tales, state, { ...season, days: pack?.days, dinner, book: !!state.book }) : undefined;

  // Tell Ata once when he is running out of things to say.
  const warned = useRef(false);
  useEffect(() => {
    if (!her || !data || warned.current) return;
    const fresh = unheard(lines, new Set(state.seen));
    const total = Object.values(lines).flat().length;
    const needLines = fresh <= LINES_LOW && state.warned?.lines !== total;
    const needTales = Object.keys(state.told).length > 0 && left <= TALES_LOW && state.warned?.tales !== tales.length;
    if (!needLines && !needTales) return;
    warned.current = true;
    void (async () => {
      await update((s) => ({ ...s, warned: { lines: needLines ? total : s.warned?.lines, tales: needTales ? tales.length : s.warned?.tales } }));
      const id = await vault.put('signal', { code: 'fokusLow', at: new Date().toISOString(), from: 'tracker' });
      if (vault.online) await vault.notifyPartner(id, 'jokes').catch(() => undefined);
    })();
  }, [her, data, lines, state, tales.length, left, update, vault]);

  return { ...app, data, her, names, state, lines, tales, untold, left, offer, season, days: pack?.days, ideas: pack?.lines?.[IDEAS] ?? [], house: pack?.names?.house || PUBLIC_NAMES.house, say, heard, hear, update, moment, fokus: { ...FOKUS_PREFS, ...prefs.fokus }, lineId };
}

/** Lets any screen give him a reason to look up. */
export type Cue = 'log' | 'pill' | 'kiss' | 'reward';
export const cue = (what: Cue) => window.dispatchEvent(new CustomEvent('fokus:cue', { detail: what }));
