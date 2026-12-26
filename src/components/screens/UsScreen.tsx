'use client';
import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, MAX_REROLLS, REWARDS, rewardById, rollReward } from '@/data/rewards';
import { burst, haptic, reducedMotion } from '@/lib/fx';
import { play } from '@/lib/sound';
import { fmt, timeAgo } from '@/i18n';
import { DEFAULT_BUTTONS, ICONS, NAV_ICONS, PARTNER_MOODS, pickForDay } from '@/lib/content';
import { meter, pointsOf, roundsCrossed } from '@/lib/meter';
import type { IconName, LoveNote, PartnerButton, Signal } from '@/lib/types';
import { readIous, settle } from '@/lib/book';
import { useApp } from '../AppContext';
import { waiting } from '@/lib/cardsTurn';
import { TopBar } from '../Chrome';
import { FilmFrame } from '../film/Film';
import { filmOn, startFilm, warmFilm } from '../film/play';
import { findFilm } from '@/lib/films';
import { cue } from '../fokus/useFokus';
import { Icon } from '../Icon';
import { LettersCard } from '../letters/LettersCard';
import { Silhouette } from '../Silhouette';
import { photoToDataUrl } from '@/lib/image';

function usePhotoFor(round: number): string | undefined {
  const { vault } = useApp();
  const art = vault
    .list('art')
    .filter((a) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a.data.dataUrl))
    .sort((a, b) => a.data.addedAt.localeCompare(b.data.addedAt));
  return art.length ? art[round % art.length].data.dataUrl : undefined;
}

function useSend() {
  const { vault, meta, toast, s } = useApp();
  return async (data: Omit<Signal, 'at' | 'from'>, kind: 'signal' | 'gift' | 'sos' | 'claim' = 'signal', saved?: () => Promise<void>) => {
    const id = await vault.put('signal', { ...data, at: new Date().toISOString(), from: meta.role });
    await saved?.();
    if (!vault.online) {
      toast(s.us.localOnly);
      return id;
    }
    try {
      await vault.notifyPartner(id, kind);
    } catch {
      /* the record still syncs; the push is best-effort */
    }
    return id;
  };
}

// Reward items are in English (the approved catalog); categories are translated.
function rewardText(_lang: 'en' | 'ar', id: string | undefined) {
  return rewardById(id)?.text ?? '';
}

/**
 * Slot-machine reel for a freshly rolled reward: flicks through other items
 * in the category, slows down and lands on the real one. The real text is in
 * the DOM the whole time (for screen readers); the flicker is decoration.
 */
function Reel({ final, category, spinKey }: { final: string; category?: string; spinKey: string }) {
  const [decoy, setDecoy] = useState<string | null>(null);
  const [landed, setLanded] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (reducedMotion()) return;
    const pool = REWARDS.filter((r) => r.category === category && r.text !== final).map((r) => r.text);
    if (!pool.length) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    for (let i = 0; i < 12; i++) {
      at += 45 + i * i * 4; // slows down like a real reel
      timers.push(setTimeout(() => { setDecoy(pool[Math.floor(Math.random() * pool.length)]); haptic('soft'); play('tick'); }, at));
    }
    timers.push(
      setTimeout(() => {
        setDecoy(null);
        setLanded(true);
        haptic('pop');
        play('ding');
        burst(ref.current, 'sparkle', 14);
        timers.push(setTimeout(() => setLanded(false), 700));
      }, at + 140),
    );
    setLanded(false);
    return () => timers.forEach(clearTimeout);
  }, [spinKey, category, final]);
  return (
    <span ref={ref} className={`reel${decoy ? ' reel-spinning' : ''}${landed ? ' reel-landed' : ''}`}>
      {decoy && (
        <span key={decoy} className="note-text reel-item" aria-hidden="true">
          {decoy}
        </span>
      )}
      <span className={decoy ? 'sr-only' : 'note-text'}>{final}</span>
    </span>
  );
}

function buttonLabel(s: ReturnType<typeof useApp>['s'], b: PartnerButton) {
  return b.label || (s.defaultButtons as Record<string, string>)[b.code] || b.code;
}

function signalText(app: ReturnType<typeof useApp>, x: Signal) {
  const { s, lang, prefs } = app;
  if (x.code === 'kiss') return s.us.kinds.kiss;
  if (x.code === 'note') return `${s.us.kinds.note}: “${x.text ?? ''}”`;
  if (x.code === 'wish') return `${s.us.kinds.wish}: “${x.text ?? ''}”`;
  if (x.code === 'stock') return s.us.kinds.stock;
  if (x.code === 'sos') return s.us.kinds.sos;
  if (x.code === 'jokes') return s.us.kinds.jokes;
  if (x.code === 'jokesLow') return s.us.kinds.jokesLow;
  if (x.code === 'fokusLow') return s.us.kinds.fokusLow;
  if (x.code === 'hot') return s.us.kinds.hot;
  if (x.code === 'letter' || x.code === 'capsule') return s.us.kinds[x.code];
  if (x.code === 'claim') return fmt(s.us.kinds.claim, { reward: rewardText(lang, x.rewardId ?? '') || x.text || '' });
  const b = prefs.partnerButtons.find((p) => p.code === x.code);
  return x.label || (b ? buttonLabel(s, b) : x.code);
}

// ---------------------------------------------------------------- her side

function SosButton() {
  const { s, toast } = useApp();
  const send = useSend();
  const [held, setHeld] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const btn = useRef<HTMLButtonElement>(null);
  const start = () => {
    setHeld(true);
    haptic('soft');
    play('thump');
    timer.current = setTimeout(async () => {
      setHeld(false);
      haptic('heartbeat');
      play('thump');
      burst(btn.current, 'hearts', 16);
      await send({ code: 'sos' }, 'sos');
      toast(s.us.sosSent);
    }, 900);
  };
  const cancel = () => {
    clearTimeout(timer.current);
    setHeld(false);
  };
  return (
    <section className="card" aria-label={s.us.sosTitle}>
      <span className="card-title">{s.us.sosTitle}</span>
      <span className="card-body">{s.us.sosHint}</span>
      <button
        ref={btn}
        type="button"
        className={`btn sos-btn${held ? ' sos-held' : ''}`}
        style={{ marginTop: 8, userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'none' }}
        onPointerDown={start}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start();
        }}
        onKeyUp={cancel}
      >
        <span className="sos-heart" aria-hidden="true">♥</span>
        {held ? '…' : s.us.sosHold}
      </button>
    </section>
  );
}

// One at a time: two quick kisses at the threshold must not both create the
// round's reward (the second would overwrite a reward she already rolled).
let rewardChain: Promise<unknown> = Promise.resolve();
function ensureRewards(vault: ReturnType<typeof useApp>['vault'], upTo: number): Promise<boolean> {
  const run = rewardChain.then(async () => {
    let filled = false;
    for (let round = 1; round <= upTo; round++) {
      const id = await vault.idFor('reward', `round:${round}`);
      if (vault.get('reward', id)) continue;
      await vault.put('reward', { round, earnedAt: new Date().toISOString(), rerolls: 0, seen: [] }, { id });
      filled = true;
    }
    return filled;
  });
  rewardChain = run.catch(() => undefined);
  return run;
}

function PaintAta() {
  const app = useApp();
  const { s, theme, signals, prefs, vault, toast } = app;
  const send = useSend();
  const [note, setNote] = useState('');
  const m = meter(
    signals.map((x) => x.data),
    prefs.meterTarget,
  );
  const photo = usePhotoFor(m.round);

  const silRef = useRef<HTMLDivElement>(null);
  const add = async (data: Omit<Signal, 'at' | 'from'>, from?: Element | null) => {
    burst(from, data.code === 'note' ? 'hearts' : 'kisses');
    haptic('tap');
    // Counted from the vault itself (not the last render), so fast taps can't skip a fill.
    const count = () => meter(vault.list('signal').map((x) => x.data), prefs.meterTarget);
    const last = roundsCrossed(count(), pointsOf({ ...data, from: 'tracker', at: '' })).length > 0;
    if (data.code === 'kiss' && !(last && findFilm(vault, 'full'))) void startFilm(vault, 'kiss', 'frame', { rule: 'free' });
    let now = count(), filled = false, film: Promise<boolean> | undefined;
    const id = await send(data, 'signal', async () => {
      now = count();
      filled = await ensureRewards(vault, now.round);
      // what he owes her is already written down when this starts
      if (filled) film = startFilm(vault, 'full', 'stage', { rule: 'earned' });
    });
    if (filled) {
      if (vault.online) void vault.notifyPartner(id, 'gift').catch(() => undefined);
      await film;
      burst(silRef.current, 'confetti', 34);
      haptic('success');
      toast(s.us.fullPick);
      return;
    }
    if (now.pct > 0) burst(silRef.current, 'sparkle', 8);
    if (!vault.online) return;
    toast(data.code === 'note' ? s.us.noteSent : fmt(s.us.kissSent, { pct: now.pct }));
    if (Math.random() < 0.25) cue('kiss');
  };

  // Poke him often enough and somebody else answers.
  const canPoke = !!findFilm(vault, 'him');
  const pokes = useRef({ n: 0, at: 0 });
  const [says, setSays] = useState('');
  useEffect(() => { warmFilm(vault, 'kiss'); }, [vault]);
  useEffect(() => {
    if (!says) return;
    const t = setTimeout(() => setSays(''), 1600);
    return () => clearTimeout(t);
  }, [says]);
  const poke = () => {
    if (filmOn()) return;
    const p = pokes.current, t = Date.now(), el = silRef.current?.querySelector('.film-poke');
    p.n = t - p.at < 2500 ? p.n + 1 : 1;
    p.at = t;
    haptic(p.n > 3 ? 'pop' : 'tap');
    play('pop');
    warmFilm(vault, 'him');
    if (p.n > 4) {
      p.n = 0;
      setSays('');
      void startFilm(vault, 'him', 'stage', { rule: 'ask', origin: el?.getBoundingClientRect() });
      return;
    }
    if (p.n > 1) setSays(s.us.pokes[p.n - 2]);
    const k = p.n * 1.6, side = p.n % 2 ? 1 : -1;
    if (!reducedMotion()) el?.animate?.([{ transform: 'none' }, { transform: `translateX(${side * k * 2}px) rotate(${side * k}deg) scale(0.95)` }, { transform: `translateX(${-side * k}px) rotate(${-side * k * 0.6}deg) scale(1.03)` }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
  };
  const sil = <Silhouette theme={theme} pct={m.pct} round={m.round} photo={photo} label={fmt(s.us.progress, { points: m.progress, target: m.target })} />;

  return (
    <section className="card" aria-label={s.us.kissTitle}>
      <span className="card-title">{s.us.kissTitle}</span>
      <span className="card-body">{s.us.kissSub}</span>
      <div ref={silRef} className="sil-wrap">
        <div className="film-spot">
          {canPoke ? <button type="button" className="film-poke" aria-label={fmt(s.us.poke, { him: prefs.hisName || 'Ata' })} onClick={poke}>{sil}</button> : sil}
          <FilmFrame label={s.us.kinds.kiss} />
          {says && <span key={says} className="film-says" role="status">{says}</span>}
        </div>
      </div>
      <span className="small" style={{ textAlign: 'center', color: 'inherit' }}>
        {fmt(s.us.progress, { points: m.progress, target: m.target })}
      </span>
      <button type="button" className="btn btn-kiss" onClick={(e) => add({ code: 'kiss' }, e.currentTarget)}>
        {s.us.kiss}
      </button>
      <form
        className="stack"
        style={{ marginTop: 6 }}
        onSubmit={async (e) => {
          e.preventDefault();
          const text = note.trim();
          if (!text) return;
          setNote('');
          await add({ code: 'note', text: text.slice(0, 500) }, e.currentTarget.querySelector('button[type=submit]'));
        }}
      >
        <label className="sr-only" htmlFor="note-him">
          {s.us.noteToHim}
        </label>
        <textarea id="note-him" className="input" placeholder={s.us.noteToHimPlaceholder} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        <button type="submit" className="btn btn-ghost" disabled={!note.trim()}>
          {s.us.noteToHim}
        </button>
      </form>
    </section>
  );
}

function Ledger({ asPartner }: { asPartner?: boolean }) {
  const { s, rewards, vault, lang, toast } = useApp();
  const send = useSend();
  const cats = s.us.categories as Record<string, string>;
  const roll = async (id: string, r: (typeof rewards)[number]['data'], category: string, isReroll: boolean) => {
    const item = rollReward(category, r.seen ?? []);
    if (!item) return;
    await vault.put('reward', { ...r, category, rewardId: item.id, seen: [...(r.seen ?? []), item.id], rerolls: r.rerolls + (isReroll ? 1 : 0) }, { id });
  };
  return (
    <section className="stack" aria-label={asPartner ? s.us.pDebts : s.us.rewardsTitle}>
      <span className="label">{asPartner ? s.us.pDebts : s.us.rewardsTitle}</span>
      {rewards.length === 0 && <span className="sub">{s.us.noRewards}</span>}
      {rewards.map(({ id, data: r }) => {
        // 1) she picks a category
        if (!r.rewardId && !r.text) {
          return asPartner ? (
            <div key={id} className="list-item"><span className="grow card-body">{s.us.pending}</span></div>
          ) : (
            <div key={id} className="card">
              <span className="card-body">{s.us.pickCategory}</span>
              <div className="wrap" role="group" style={{ marginTop: 6 }}>
                {CATEGORIES.map((c) => (
                  <button key={c.id} type="button" className="chip" onClick={() => roll(id, r, c.id, false)}>
                    {cats[c.id] ?? c.label_en}
                  </button>
                ))}
              </div>
            </div>
          );
        }
        const text = r.text ?? rewardText(lang, r.rewardId);
        const cat = r.category ? cats[r.category] : '';
        // 2) a random item; up to 3 re-rolls, then she keeps it
        if (!r.keptAt) {
          return asPartner ? (
            <div key={id} className="list-item"><span className="grow card-body">{s.us.pending}</span></div>
          ) : (
            <div key={id} className="card" aria-live="polite">
              <span className="small" style={{ color: 'inherit' }}>{cat}</span>
              <span className="card-body">{s.us.rolled}</span>
              <Reel final={text} category={r.category} spinKey={`${r.rewardId}:${r.rerolls}`} />
              <div className="row" style={{ marginTop: 8 }}>
                <button type="button" className="btn btn-small" onClick={(e) => {
                    const el = e.currentTarget;
                    void vault.put('reward', { ...r, keptAt: new Date().toISOString() }, { id }).then(() => {
                      burst(el, 'confetti');
                      haptic('success');
                      toast(s.us.kept);
                      cue('reward');
                    });
                  }}>
                  {s.us.keep}
                </button>
                {r.rerolls < MAX_REROLLS && (
                  <button type="button" className="btn btn-small btn-ghost" onClick={() => roll(id, r, r.category!, true)}>
                    {fmt(s.us.reroll, { n: MAX_REROLLS - r.rerolls })}
                  </button>
                )}
              </div>
            </div>
          );
        }
        // 3) a kept voucher: she cashes it in, he marks it paid
        return (
          <div key={id} className="list-item">
            <span className="grow">
              <span className="card-body" style={{ display: 'block' }}>{text}</span>
              <span className="small">
                {cat}
                {r.paidAt ? ` · ${s.us.paid}` : r.claimedAt ? ` · ${s.us.claim}` : ''}
              </span>
            </span>
            {!asPartner && !r.claimedAt && !r.paidAt && (
              <button
                type="button"
                className="btn btn-small"
                onClick={async () => {
                  await vault.put('reward', { ...r, claimedAt: new Date().toISOString() }, { id });
                  await send({ code: 'claim', rewardId: r.rewardId, text: r.text }, 'claim');
                  toast(s.us.claimed);
                }}
              >
                {s.us.claim}
              </button>
            )}
            {asPartner && !r.paidAt && (
              <button type="button" className="btn btn-small btn-ghost" onClick={() => vault.put('reward', { ...r, paidAt: new Date().toISOString() }, { id })}>
                {s.us.pMarkPaid}
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}

/** Halves of the restaurant bill. The one who's owed says when it has been paid. */
function BillDebts() {
  const { s, vault, meta, prefs } = useApp();
  const all = readIous(vault);
  if (!all.length) return null;
  const other = meta.role === 'tracker' ? prefs.hisName || 'Ata' : prefs.herName || 'Rima';
  const show = (owes: 'me' | 'them') => {
    const list = all.filter((x) => (x.owes === meta.role) === (owes === 'me'));
    if (!list.length) return null;
    const title = fmt(owes === 'me' ? s.fokus.owesHim : s.fokus.owesHer, { name: other });
    return (
      <section className="stack" aria-label={title}>
        <span className="label">{title}</span>
        {[...list.filter((x) => !x.paidAt), ...list.filter((x) => x.paidAt).slice(0, 5)].map((x) => (
          <div key={x.id} className="list-item">
            <span className="grow"><span className="card-body" style={{ display: 'block' }}>{fmt(s.fokus.pay[x.what], { n: x.n })}</span>{x.paidAt && <span className="small">{s.us.paid}</span>}</span>
            {owes === 'them' && !x.paidAt && <button type="button" className="btn btn-small btn-ghost" onClick={(e) => { burst(e.currentTarget, 'kisses', 10); void settle(vault, x.id); }}>{s.us.pMarkPaid}</button>}
          </div>
        ))}
      </section>
    );
  };
  return <>{show('them')}{show('me')}</>;
}

function HerUs() {
  const app = useApp();
  const { s, theme, prefs, signals, vault, today, toast } = app;
  const send = useSend();
  const [mood, setMood] = useState<string | null>(null);
  const buttons = prefs.partnerButtons.length ? prefs.partnerButtons : DEFAULT_BUTTONS;
  const lastSent = new Map<string, (typeof signals)[number]>();
  for (const x of signals) if (x.data.from === 'tracker' && !lastSent.has(x.data.code)) lastSent.set(x.data.code, x);
  const moodMsgs = vault.list('moodmsg').map((m) => m.data);
  const notes = vault.list('note').map((n) => n.data);
  const note = pickForDay(notes, today, 'us');

  return (
    <>
      <div className="stack" style={{ gap: 4 }}>
        <h2>{s.us.title}</h2>
        <p className="sub">{s.us.sub}</p>
      </div>
      <div className="pgrid">
        {buttons.map((b, i) => {
          const last = lastSent.get(b.code);
          const recent = last && Date.now() - new Date(last.data.at).getTime() < 6 * 3_600_000;
          return (
            <button
              key={b.code}
              type="button"
              className="pbtn"
              aria-pressed={!!recent}
              style={{ background: theme.pbg[i % theme.pbg.length] }}
              onClick={async (e) => {
                burst(e.currentTarget, 'hearts', 10);
                haptic('tap');
                await send({ code: b.code, label: buttonLabel(s, b) });
                if (vault.online) toast(theme.dark ? s.us.sent : s.us.sent);
              }}
            >
              <Icon d={ICONS[b.icon] ?? ICONS.heart} size={30} width={theme.iconW} color={theme.picon[i % theme.picon.length]} />
              <span className="plabel">{buttonLabel(s, b)}</span>
              <span className="pstatus">{recent ? (last?.data.seenAt ? s.us.seen : s.common.saved) : ''}</span>
            </button>
          );
        })}
      </div>

      <SosButton />
      <LettersCard />
      <PaintAta />
      <Ledger />
      <BillDebts />

      <span className="label">{s.us.moodTitle}</span>
      <div className="wrap" role="group" aria-label={s.us.moodTitle}>
        {PARTNER_MOODS.map((k) => (
          <button key={k} type="button" className="chip" aria-pressed={mood === k} onClick={() => setMood(mood === k ? null : k)}>
            {s.partnerMoods[k]}
          </button>
        ))}
      </div>
      {mood && (
        <div className="note-card" role="status">
          <span className="note-from">{s.today.noteFrom}</span>
          <span className="note-text">{moodMsgs.find((m) => m.mood === mood)?.text || s.defaultMoodMessages[mood as keyof typeof s.defaultMoodMessages] || s.us.moodFallback}</span>
        </div>
      )}
      {note && !mood && (
        <div className="note-card">
          <span className="note-from">{s.us.noteTitle}</span>
          <span className="note-text">{note.text}</span>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------- his side

function HisUs() {
  const app = useApp();
  const { s, theme, signals, vault, prefs, savePrefs, toast } = app;
  const fromHer = signals.filter((x) => x.data.from === 'tracker').slice(0, 30);
  const m = meter(
    signals.map((x) => x.data),
    prefs.meterTarget,
  );
  const notes = vault.list('note');
  const moodMsgs = vault.list('moodmsg');
  const photo = usePhotoFor(m.round);
  const art = vault.list('art').sort((a, b) => a.data.addedAt.localeCompare(b.data.addedAt));
  const [draft, setDraft] = useState('');
  const [when, setWhen] = useState<LoveNote['when']>('any');
  const [hitap, setHitap] = useState(prefs.hitap);
  const [buttons, setButtons] = useState<PartnerButton[]>(prefs.partnerButtons);
  const [target, setTarget] = useState(prefs.meterTarget);
  // a signal with something in it is opened first and answered after that
  const [opened, setOpened] = useState<string[]>([]);
  const sealed = (x: (typeof signals)[number]) => x.data.code === 'hot' && !opened.includes(x.id) && !!findFilm(vault, 'her');
  const waiting = fromHer.some((x) => !x.data.seenAt && sealed(x));
  useEffect(() => { if (waiting) warmFilm(vault, 'her'); }, [vault, waiting]);

  return (
    <>
      <div className="stack" style={{ gap: 4 }}>
        <h2>{s.us.pTitle}</h2>
        <p className="sub">{s.us.pSub}</p>
      </div>
      <LettersCard />
      {fromHer.length === 0 && <p className="sub">{s.us.pNone}</p>}
      <div className="stack">
        {fromHer.map((x) => (
          <div key={x.id} className="list-item">
            <span className="grow">
              <span className="card-body" style={{ display: 'block', fontWeight: x.data.seenAt ? 400 : 700 }}>
                {signalText(app, x.data)}
              </span>
              <span className="small">{timeAgo(s, x.data.at)}</span>
            </span>
            {!x.data.seenAt && sealed(x) && (
              <button type="button" className="btn btn-small" onClick={() => { setOpened((o) => [...o, x.id]); void startFilm(vault, 'her', 'stage'); }}>
                {s.us.pOpen}
              </button>
            )}
            {!x.data.seenAt && !sealed(x) && !['kiss', 'note', 'letter', 'capsule'].includes(x.data.code) && (
              <button type="button" className="btn btn-small" onClick={() => vault.put('signal', { ...x.data, seenAt: new Date().toISOString() }, { id: x.id })}>
                {s.us.pMarkSeen}
              </button>
            )}
          </div>
        ))}
      </div>

      <section className="card" aria-label={s.us.pMeter}>
        <span className="card-title">{s.us.pMeter}</span>
        <span className="card-body">{s.us.pMeterSub}</span>
        <div className="sil-wrap">
        <Silhouette theme={theme} pct={m.pct} round={m.round} photo={photo} label={fmt(s.us.progress, { points: m.progress, target: m.target })} />
      </div>
        <span className="small" style={{ textAlign: 'center', color: 'inherit' }}>
          {fmt(s.us.progress, { points: m.progress, target: m.target })}
        </span>
        <hr className="sep" />
        <span className="card-title">{s.us.pPhotos}</span>
        <span className="card-body">{s.us.pPhotosSub}</span>
        <div className="wrap">
          {art.map((a) => (
            <div key={a.id} className="stack" style={{ width: 84, gap: 4 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.data.dataUrl} alt="" width={84} height={112} style={{ objectFit: 'cover', borderRadius: 10 }} />
              <button type="button" className="link-btn small" onClick={() => vault.remove('art', a.id)}>
                {s.common.delete}
              </button>
            </div>
          ))}
        </div>
        <label className="btn btn-ghost btn-small" style={{ cursor: 'pointer' }}>
          {s.us.pAddPhoto}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                const dataUrl = await photoToDataUrl(f);
                await vault.put('art', { dataUrl, addedAt: new Date().toISOString() });
                toast(s.common.saved);
              } catch {
                toast(s.errors['err.generic']);
              }
            }}
          />
        </label>
      </section>
      <Ledger asPartner />
      <BillDebts />

      <section className="stack" aria-label={s.us.pHitap}>
        <span className="label">{s.us.pHitap}</span>
        <form
          className="row"
          onSubmit={async (e) => {
            e.preventDefault();
            await savePrefs({ hitap: hitap.trim().slice(0, 40) });
            toast(s.common.saved);
          }}
        >
          <input className="input" aria-label={s.us.pHitap} value={hitap} onChange={(e) => setHitap(e.target.value)} />
          <button type="submit" className="btn btn-small">
            {s.common.save}
          </button>
        </form>
        <span className="small">{s.us.pHitapHint}</span>
      </section>

      <section className="stack" aria-label={s.us.pNotesTitle}>
        <span className="label">{s.us.pNotesTitle}</span>
        <span className="small">{s.us.pNotesSub}</span>
        {notes.map((n) => (
          <div key={n.id} className="list-item">
            <span className="grow card-body">
              {n.data.text} <span className="small">· {s.us.pWhen[n.data.when]}</span>
            </span>
            <button type="button" className="icon-btn" aria-label={s.common.delete} onClick={() => vault.remove('note', n.id)}>
              <Icon d={NAV_ICONS.trash} width={theme.iconW} />
            </button>
          </div>
        ))}
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            await vault.put('note', { text: draft.trim().slice(0, 500), when });
            setDraft('');
            toast(s.common.saved);
          }}
        >
          <textarea className="input" aria-label={s.us.pNotesTitle} placeholder={s.us.pNotePlaceholder} value={draft} maxLength={500} onChange={(e) => setDraft(e.target.value)} />
          <div className="wrap" role="group">
            {(['any', 'pms', 'period'] as const).map((w) => (
              <button key={w} type="button" className="chip" aria-pressed={when === w} onClick={() => setWhen(w)}>
                {s.us.pWhen[w]}
              </button>
            ))}
          </div>
          <button type="submit" className="btn btn-ghost" disabled={!draft.trim()}>
            {s.common.add}
          </button>
        </form>
      </section>

      <section className="stack" aria-label={s.us.pMoodTitle}>
        <span className="label">{s.us.pMoodTitle}</span>
        <span className="small">{s.us.pMoodSub}</span>
        {PARTNER_MOODS.map((k) => {
          const item = moodMsgs.find((mm) => mm.data.mood === k);
          return (
            <form
              key={k}
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const text = String(new FormData(e.currentTarget).get('t') ?? '').trim();
                await vault.put('moodmsg', { mood: k, text: text.slice(0, 300) }, { naturalKey: k });
                toast(s.common.saved);
              }}
            >
              <label className="small" htmlFor={`mm-${k}`}>
                {s.partnerMoods[k]}
              </label>
              <div className="row">
                <input id={`mm-${k}`} name="t" className="input" defaultValue={item?.data.text ?? ''} placeholder={s.defaultMoodMessages[k]} />
                <button type="submit" className="btn btn-small">
                  {s.common.save}
                </button>
              </div>
            </form>
          );
        })}
      </section>

      <section className="stack" aria-label={s.us.pButtonsTitle}>
        <span className="label">{s.us.pButtonsTitle}</span>
        <span className="small">{s.us.pButtonsSub}</span>
        {buttons.map((b, i) => (
          <div key={b.code} className="row">
            <select
              className="input"
              style={{ width: 96, flex: 'none' }}
              aria-label="icon"
              value={b.icon}
              onChange={(e) => setButtons(buttons.map((x, j) => (j === i ? { ...x, icon: e.target.value as IconName } : x)))}
            >
              {Object.keys(ICONS).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <input
              className="input"
              aria-label={s.us.pButtonLabel}
              value={buttonLabel(s, b)}
              onChange={(e) => setButtons(buttons.map((x, j) => (j === i ? { ...x, label: e.target.value.slice(0, 60) } : x)))}
            />
            <button type="button" className="icon-btn" aria-label={s.common.delete} onClick={() => setButtons(buttons.filter((_, j) => j !== i))}>
              <Icon d={NAV_ICONS.trash} width={theme.iconW} />
            </button>
          </div>
        ))}
        <div className="row">
          {buttons.length < 8 && (
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setButtons([...buttons, { code: `b${Date.now().toString(36)}`, label: '', icon: 'heart' }])}
            >
              {s.us.pAddButton}
            </button>
          )}
          <button
            type="button"
            className="btn btn-small"
            onClick={async () => {
              await savePrefs({ partnerButtons: buttons.filter((b) => buttonLabel(s, b).trim()) });
              toast(s.common.saved);
            }}
          >
            {s.common.save}
          </button>
        </div>
      </section>

      <section className="stack" aria-label={s.us.target}>
        <label className="label" htmlFor="target">
          {s.us.target}
        </label>
        <div className="row">
          <input id="target" type="number" className="input" min={5} max={500} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
          <button
            type="button"
            className="btn btn-small"
            onClick={async () => {
              await savePrefs({ meterTarget: Math.max(5, Math.min(500, Math.round(target) || 30)) });
              toast(s.common.saved);
            }}
          >
            {s.common.save}
          </button>
        </div>
      </section>
    </>
  );
}

export function UsScreen() {
  const { meta, s, vault, go } = useApp();
  // the push for a turn in the card game opens this screen
  const turn = waiting(vault, meta.role);
  return (
    <main className="screen">
      <TopBar title={s.nav.us} />
      {(turn === 'mine' || turn === 'moved') && (
        <div className="card list-item">
          <span className="grow card-body">{s.us.gameTurn}</span>
          <button type="button" className="btn btn-small" onClick={() => go('games')}>{s.nav.games}</button>
        </div>
      )}
      {meta.role === 'tracker' ? <HerUs /> : <HisUs />}
    </main>
  );
}
