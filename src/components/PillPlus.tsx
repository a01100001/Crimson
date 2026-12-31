'use client';
// The pill screens' second half: the big warnings, "what should I do?", the
// pack and leaflet photos and the month in one line. No jokes and no bursts
// anywhere here, and no advice of our own: facts from her log, her leaflet's
// own words, and a pharmacist for the rest.
import { useEffect, useRef, useState } from 'react';
import { dateShort, fmt, monthTitle, type Strings } from '@/i18n';
import { NAV_ICONS } from '@/lib/content';
import type { ISODate } from '@/lib/dates';
import { photoForBook } from '@/lib/image';
import { packStartOf, type PillConfig } from '@/lib/pill';
import {
  alerts,
  comparePack,
  lastMonthToShow,
  mismatches,
  monthSum,
  nowFacts,
  PHOTOS_KEPT,
  startFromRead,
  typeFromRead,
  withPack,
  withPhoto,
  type Alert,
  type PhotoKind,
  type PhotoRead,
  type PillPhoto,
  type Pocket,
} from '@/lib/pillPlus';
import { bytesOf, dataUrlOf, readingPossible, readPhoto, type ReadResult } from '@/lib/pillRead';
import { syncPillReminders } from '@/lib/pillSync';
import { useApp } from './AppContext';
import { Icon } from './Icon';
import { useDoseEvents } from './Pill';

export function hm(iso?: string) {
  if (!iso) return '–';
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function duration(s: Strings, minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h && m ? fmt(s.pillPlus.durHM, { h, m }) : h ? fmt(s.pillPlus.durH, { h }) : fmt(s.pillPlus.durM, { m });
}

const dates = (s: Strings, d: ISODate[]) => d.map((x) => dateShort(s, x)).join(', ');

/** Always the newest pill settings, also after an await. */
function useLatestPill() {
  const { prefs, savePrefs, meta, s } = useApp();
  const ref = useRef(prefs.pill);
  ref.current = prefs.pill;
  return async (change: (c: PillConfig) => PillConfig, resync = false) => {
    const cur = ref.current;
    if (!cur) return;
    const next = change(cur);
    await savePrefs({ pill: next });
    ref.current = next;
    if (resync && meta.mode === 'cloud' && meta.userId) await syncPillReminders(meta.userId, next, s.pill.reminderLabel).catch(() => undefined);
  };
}

// ------------------------------------------------------------ big warnings

function alertText(s: Strings, a: Alert): { head: string; sub?: string; urgent: boolean } {
  const P = s.pillPlus;
  switch (a.kind) {
    case 'yesterdayEmpty':
      return { head: P.aYesterday, sub: fmt(P.aYesterdaySub, { date: dateShort(s, a.date) }), urgent: true };
    case 'packGaps':
      return { head: a.dates.length === 1 ? P.aGap1 : fmt(P.aGaps, { n: a.dates.length }), sub: fmt(P.aGapsSub, { dates: dates(s, a.dates) }), urgent: true };
    case 'noPill':
      return { head: P.aNoPill, sub: fmt(P.aNoPillSub, a), urgent: false };
    case 'placebo':
      return { head: P.aPlacebo, sub: fmt(P.aPlaceboSub, a), urgent: false };
    case 'newPackToday':
      return { head: P.aNewToday, sub: P.aNewTodaySub, urgent: true };
    case 'newPackTomorrow':
      return { head: P.aNewTomorrow, sub: P.aNewTomorrowSub, urgent: false };
    case 'bleedSoon':
      return { head: P.aBleedSoon, sub: a.inDays === 1 ? P.aBleedSoonSub1 : fmt(P.aBleedSoonSub, { n: a.inDays }), urgent: false };
    case 'bleedNow':
      return { head: P.aBleedNow, urgent: false };
  }
}

export function PillAlerts({ cfg, onOpenDay, onPhoto }: { cfg: PillConfig; onOpenDay: (d: ISODate) => void; onPhoto: (k: PhotoKind) => void }) {
  const { s, today } = useApp();
  const list = alerts(cfg, useDoseEvents(), today);
  // The pill-free / placebo line and "period this week" say the same thing on those days.
  const shown = list.filter((a) => !(a.kind === 'bleedNow' && list.some((b) => b.kind === 'noPill')));
  if (!shown.length) return null;
  return (
    <div className="stack pill-alerts" role="status" aria-live="polite">
      {shown.map((a) => {
        const t = alertText(s, a);
        return (
          <section key={a.kind} className={`pill-alert${t.urgent ? ' pill-alert-urgent' : ''}`} data-alert={a.kind}>
            <span className="pill-alert-head">{t.head}</span>
            {t.sub && <span className="pill-alert-sub">{t.sub}</span>}
            {a.kind === 'yesterdayEmpty' && (
              <button type="button" className="btn btn-small pill-alert-btn" onClick={() => onOpenDay(a.date)}>
                {s.pillPlus.fill}
              </button>
            )}
            {a.kind === 'packGaps' && (
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {a.dates.slice(0, 6).map((d) => (
                  <button key={d} type="button" className="btn btn-small pill-alert-btn" style={{ width: 'auto' }} onClick={() => onOpenDay(d)}>
                    {dateShort(s, d)}
                  </button>
                ))}
              </div>
            )}
            {a.kind === 'newPackToday' && (
              <button type="button" className="btn btn-small pill-alert-btn" onClick={() => onPhoto('pack')}>
                {s.pillPlus.photoNew}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------ the month in one line

export function MonthLine({ cfg, month }: { cfg: PillConfig; month?: string }) {
  const { s, today } = useApp();
  const events = useDoseEvents();
  const m = month ?? lastMonthToShow(today);
  if (!m) return null;
  const sum = monthSum(cfg, events, m, today);
  if (!sum.due) return null;
  const [y, mo] = m.split('-').map(Number);
  const name = monthTitle(s, y, mo - 1);
  return (
    <span className="small" data-testid="pill-month" style={{ color: 'inherit', opacity: 0.9 }}>
      {fmt(s.pillPlus.monthLine, { ...sum, month: name })}
    </span>
  );
}

// ------------------------------------------------------------ what should I do?

export function WhatNowSheet({ cfg, onClose, onPhoto, onOpenDay }: { cfg: PillConfig; onClose: () => void; onPhoto: (k: PhotoKind) => void; onOpenDay: (d: ISODate) => void }) {
  const { s, today } = useApp();
  const f = nowFacts(cfg, useDoseEvents(), today);
  const P = s.pillPlus;
  const state =
    f.todayState === 'taken'
      ? fmt(P.stTaken, { time: hm(f.todayAt) })
      : f.todayState === 'late'
        ? fmt(P.stLate, { time: hm(f.todayAt) })
        : f.todayState === 'missed'
          ? P.stMissed
          : f.todayState === 'noPill'
            ? P.stNoPill
            : P.stNone;
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet calm" role="dialog" aria-modal="true" aria-label={P.whatTitle} onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2>{P.whatTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={s.common.close}>
            <Icon d={NAV_ICONS.close} />
          </button>
        </div>
        <span className="what-line" data-testid="what-today">
          {fmt(P.whatToday, { state })} · {fmt(P.whatPill, { n: f.pillNo })}
        </span>
        <span className="what-line">
          {f.lastAt ? fmt(P.whatLast, { date: dateShort(s, f.lastDate!), time: hm(f.lastAt), h: f.hoursSince ?? 0 }) : P.whatNoLast}
        </span>
        {f.empty.length > 0 && (
          <div className="stack" style={{ gap: 6 }}>
            <span className="what-line what-warn">{fmt(P.whatEmpty, { dates: dates(s, f.empty) })}</span>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {f.empty.map((d) => (
                <button key={d} type="button" className="btn btn-small btn-ghost" style={{ width: 'auto' }} onClick={() => onOpenDay(d)}>
                  {dateShort(s, d)}
                </button>
              ))}
            </div>
          </div>
        )}
        {f.missed.length > 0 && <span className="what-line what-warn">{fmt(P.whatMissed, { dates: dates(s, f.missed) })}</span>}
        {!f.empty.length && !f.missed.length && <span className="what-line">{P.whatClean}</span>}
        <section className="card" aria-label={P.whatLeaflet}>
          <span className="card-title">{P.whatLeaflet}</span>
          <span className="card-body" style={{ whiteSpace: 'pre-wrap' }}>{f.leaflet ?? P.whatLeafletNone}</span>
        </section>
        <span className="small">{P.whatAsk}</span>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-small btn-ghost" onClick={() => onPhoto('check')}>
            {P.whatCheck}
          </button>
          {!f.leaflet && (
            <button type="button" className="btn btn-small btn-ghost" onClick={() => onPhoto('leaflet')}>
              {P.photoLeaflet}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------ photos

function whyText(s: Strings, why: Exclude<ReadResult, { ok: true }>['why']) {
  const P = s.pillPlus;
  return why === 'off' ? P.readOff : why === 'offline' ? P.readOffline : why === 'unclear' ? P.readUnclear : P.readFailed;
}

/** One photo: take or open it, read it if she allows that, and show what it says as a proposal. */
export function PhotoSheet({ cfg, kind, photo, onClose, onOpenDay }: { cfg: PillConfig; kind: PhotoKind; photo?: PillPhoto; onClose: () => void; onOpenDay: (d: ISODate) => void }) {
  const { s, vault, today, toast } = useApp();
  const P = s.pillPlus;
  const events = useDoseEvents();
  const savePill = useLatestPill();
  const [ph, setPh] = useState<PillPhoto | undefined>(photo);
  const [img, setImg] = useState<string>();
  const [note, setNote] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [left, setLeft] = useState<Set<number>>(new Set());
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) return;
    void vault.openFile(photo.file).then((b) => b && setImg(dataUrlOf(b)));
  }, [photo, vault]);

  const title = kind === 'pack' ? P.photoPack : kind === 'check' ? P.photoCheck : P.photoLeaflet;

  const read = async (p: PillPhoto, jpeg: string, allowed = cfg.readPhotos) => {
    if (!readingPossible()) return setNote(P.readOff);
    if (allowed === undefined) return setAsk(true);
    if (!allowed) return setNote(P.readNo);
    setBusy(true);
    setNote(P.reading);
    const r = await readPhoto(p.kind, jpeg);
    setBusy(false);
    if (!r.ok) return setNote(whyText(s, r.why));
    const next: PillPhoto = { ...p, read: r.read, readAt: new Date().toISOString() };
    setPh(next);
    setNote(undefined);
    await savePill((c) => withPhoto(c, next));
  };

  const take = async (file: File) => {
    setBusy(true);
    try {
      const jpeg = await photoForBook(file);
      const id = await vault.saveFile(bytesOf(jpeg));
      const p: PillPhoto = { file: id, kind, at: new Date().toISOString(), packStart: packStartOf(cfg, today) };
      const before = cfg.photos ?? [];
      await savePill((c) => withPhoto(c, p));
      // the oldest photo's file goes with its entry
      if (before.length >= PHOTOS_KEPT) for (const old of before.slice(0, before.length - PHOTOS_KEPT + 1)) void vault.dropFile(old.file);
      setPh(p);
      setImg(jpeg);
      setNote(vault.online ? P.saved : P.savedOffline);
      setBusy(false);
      await read(p, jpeg);
    } catch {
      setBusy(false);
      setNote(P.readFailed);
    }
  };

  const consent = async (yes: boolean) => {
    setAsk(false);
    await savePill((c) => ({ ...c, readPhotos: yes }));
    if (ph && img) await read(ph, img, yes);
  };

  const r = ph?.read;
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet calm" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={s.common.close}>
            <Icon d={NAV_ICONS.close} />
          </button>
        </div>
        <span className="sub">{kind === 'pack' ? P.photoPackSub : kind === 'check' ? P.photoCheckSub : P.photoLeafletSub}</span>
        {img && <img className="pill-photo" src={img} alt="" />}
        {!ph && (
          <>
            <input
              ref={input}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              data-testid="pill-photo-input"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void take(f);
              }}
            />
            <button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}>
              {P.take}
            </button>
          </>
        )}
        {note && (
          <span className="what-line" role="status">
            {note}
          </span>
        )}
        {ph && !r && !busy && !ask && readingPossible() && cfg.readPhotos !== false && img && (
          <button type="button" className="btn btn-small" onClick={() => void read(ph, img)}>
            {P.readNow}
          </button>
        )}
        {ask && (
          <div className="stack" role="alertdialog" aria-label={P.askFirst}>
            <span className="card-body" style={{ fontWeight: 700 }}>{P.askFirst}</span>
            <div className="row">
              <button type="button" className="btn btn-small" onClick={() => void consent(true)}>
                {P.askYes}
              </button>
              <button type="button" className="btn btn-small btn-ghost" onClick={() => void consent(false)}>
                {P.askNo}
              </button>
            </div>
          </div>
        )}
        {r && ph && kind === 'pack' && <PackProposal cfg={cfg} read={r} photo={ph} onDone={onClose} />}
        {r && ph && kind === 'leaflet' && (
          <div className="stack">
            {r.missedText ? (
              <>
                <span className="small">{P.leafletRead}</span>
                <section className="card">
                  <span className="card-body" style={{ whiteSpace: 'pre-wrap' }}>{r.missedText}</span>
                </section>
                {r.sure !== 'high' && <span className="what-line what-warn">{P.unsure}</span>}
                {ph.used !== 'yes' && (
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={async () => {
                      await savePill((c) => withPhoto(withPack(c, ph.packStart, c.packs?.find((x) => x.start === ph.packStart)?.type ?? c.type, { leaflet: r.missedText }), { ...ph, used: 'yes' }));
                      toast(P.leafletUsed);
                      onClose();
                    }}
                  >
                    {P.leafletUse}
                  </button>
                )}
              </>
            ) : (
              <span className="what-line">{P.readUnclear}</span>
            )}
          </div>
        )}
        {r && ph && kind === 'check' && <CheckResult cfg={cfg} read={r} pockets={comparePack(cfg, events, r, today)} left={left} onLeave={(n) => setLeft(new Set([...left, n]))} onOpenDay={onOpenDay} />}
      </div>
    </div>
  );
}

function PackProposal({ cfg, read, photo, onDone }: { cfg: PillConfig; read: PhotoRead; photo: PillPhoto; onDone: () => void }) {
  const { s, today, toast } = useApp();
  const P = s.pillPlus;
  const events = useDoseEvents();
  const savePill = useLatestPill();
  const type = typeFromRead(read);
  const takenToday = events.some((e) => e.date === today && (e.status === 'taken' || e.status === 'late'));
  const [start, setStart] = useState<ISODate>(() => startFromRead(read, today, takenToday));
  const empty = read.empty?.length ?? 0;
  const layout =
    read.active === undefined
      ? '–'
      : read.placebo
        ? fmt(P.layoutLine, { a: read.active, p: read.placebo })
        : fmt(P.layoutBreak, { a: read.active, b: read.breakDays ?? 28 - read.active });
  return (
    <div className="stack">
      <span className="what-line">{P.proposal}</span>
      {read.sure !== 'high' && <span className="what-line what-warn">{P.unsure}</span>}
      <div className="pill-read">
        <span className="small">{P.brand}</span>
        <span className="pill-read-v">{read.brand ?? '–'}</span>
        <span className="small">{P.layout}</span>
        <span className="pill-read-v">
          {type ? s.pill.types[type] : layout}
        </span>
        {!type && <span className="what-line what-warn">{P.layoutUnknown}</span>}
        <label className="field">
          <span className="small">{P.firstDay}</span>
          <input className="input" type="date" max={today} value={start} onChange={(e) => setStart(e.target.value || start)} />
          <span className="small">{!empty ? P.firstDayNone : read.firstWeekday !== undefined ? fmt(P.firstDayHow, { n: empty }) : fmt(P.firstDayCount, { n: empty })}</span>
        </label>
        <span className="small">
          {P.packNow}: {dateShort(s, cfg.packStart)} · {s.pill.types[cfg.type]}
        </span>
      </div>
      {photo.used !== 'yes' && (
        <div className="row">
          <button
            type="button"
            className="btn btn-small"
            disabled={!type}
            onClick={async () => {
              await savePill((c) => withPhoto(withPack(c, start, type!, { brand: read.brand }), { ...photo, packStart: start, used: 'yes' }), true);
              toast(P.used);
              onDone();
            }}
          >
            {P.use}
          </button>
          <button
            type="button"
            className="btn btn-small btn-ghost"
            onClick={async () => {
              await savePill((c) => withPhoto(c, { ...photo, used: 'no' }));
              onDone();
            }}
          >
            {P.dontUse}
          </button>
        </div>
      )}
    </div>
  );
}

function pocketText(s: Strings, p: Pocket) {
  const P = s.pillPlus;
  const v = { n: p.n, date: dateShort(s, p.date) };
  return p.is === 'emptyNoEntry' ? fmt(P.pEmptyNoEntry, v) : p.is === 'emptyMissed' ? fmt(P.pEmptyMissed, v) : p.is === 'fullButTaken' ? fmt(P.pFullButTaken, v) : fmt(P.pAheadEmpty, v);
}

function CheckResult({ read, pockets, left, onLeave, onOpenDay }: { cfg: PillConfig; read: PhotoRead; pockets: Pocket[]; left: Set<number>; onLeave: (n: number) => void; onOpenDay: (d: ISODate) => void }) {
  const { s } = useApp();
  const P = s.pillPlus;
  const bad = mismatches(pockets).filter((p) => !left.has(p.n));
  return (
    <div className="stack" data-testid="pill-check">
      {read.sure !== 'high' && <span className="what-line what-warn">{P.unsure}</span>}
      {!bad.length ? (
        <span className="what-line">{P.checkAllOk}</span>
      ) : (
        <>
          <span className="what-line">{P.checkIntro}</span>
          {bad.map((p) => (
            <section key={p.n} className="pill-alert pill-alert-urgent" data-pocket={p.is}>
              <span className="pill-alert-sub" style={{ fontWeight: 700 }}>{pocketText(s, p)}</span>
              <div className="row">
                {p.is !== 'aheadEmpty' && (
                  <button type="button" className="btn btn-small pill-alert-btn" onClick={() => onOpenDay(p.date)}>
                    {P.pOpen}
                  </button>
                )}
                <button type="button" className="btn btn-small btn-ghost" onClick={() => onLeave(p.n)}>
                  {P.pLeave}
                </button>
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}

/** The three photo buttons, under the pack. */
export function PillPhotos({ cfg, onPhoto }: { cfg: PillConfig; onPhoto: (k: PhotoKind, p?: PillPhoto) => void }) {
  const { s, today } = useApp();
  const P = s.pillPlus;
  const start = packStartOf(cfg, today);
  const mine = (cfg.photos ?? []).filter((p) => p.packStart === start);
  const unread = [...mine].reverse().find((p) => !p.read && cfg.readPhotos !== false);
  return (
    <section className="card" aria-label={P.photoTitle}>
      <span className="card-title">{P.photoTitle}</span>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {(['pack', 'check', 'leaflet'] as PhotoKind[]).map((k) => (
          <button key={k} type="button" className="btn btn-small btn-ghost" style={{ width: 'auto' }} onClick={() => onPhoto(k)}>
            {k === 'pack' ? P.photoPack : k === 'check' ? P.photoCheck : P.photoLeaflet}
          </button>
        ))}
      </div>
      {mine.length > 0 && <span className="small" style={{ color: 'inherit', opacity: 0.85 }}>{mine.length === 1 ? P.photo1 : fmt(P.photos, { n: mine.length })}</span>}
      {unread && readingPossible() && (
        <button type="button" className="link-btn" style={{ color: 'inherit' }} onClick={() => onPhoto(unread.kind, unread)}>
          {P.readNow}
        </button>
      )}
    </section>
  );
}

/** Today's pill as taken right now, after one plain question (from a notification's button). */
export function TookAsk({ onYes, onOther, onNo }: { onYes: () => void; onOther: () => void; onNo: () => void }) {
  const { s } = useApp();
  const [now] = useState(() => hm(new Date().toISOString()));
  return (
    <div className="stack" role="alertdialog" aria-label={s.pillPlus.tookAsk}>
      <span className="card-body" style={{ fontWeight: 700, fontSize: 16 }}>{fmt(s.pillPlus.tookAsk, { time: now })}</span>
      <button type="button" className="btn btn-pill" style={{ minHeight: 56 }} onClick={onYes}>
        {s.pillPlus.tookYes}
      </button>
      <div className="row">
        <button type="button" className="btn btn-small btn-ghost" onClick={onOther}>
          {s.pillPlus.tookOther}
        </button>
        <button type="button" className="btn btn-small btn-ghost" onClick={onNo}>
          {s.common.close}
        </button>
      </div>
    </div>
  );
}
