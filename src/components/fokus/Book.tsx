'use client';
import { useMemo, useState } from 'react';
import { fmt } from '@/i18n';
import { BILL_JOKES, billLines, footnotes, nth, yearReport } from '@/fokus/restaurant';
import { minutesOf } from '@/fokus/life';
import { addEvening, addPhoto, PHOTOS_EACH, PHOTOS_MANY, readBook, readIous, removePhoto, signBill, writePage, type Currency, type Evening } from '@/lib/book';
import { diffDays, toUTC, type ISODate } from '@/lib/dates';
import { burst, haptic } from '@/lib/fx';
import { photoForBook } from '@/lib/image';
import { readMenu, removeDinner } from '@/lib/menu';
import type { Role } from '@/lib/types';
import { Photo } from './Photo';
import { Sheet } from './Sheet';
import { useFokus } from './useFokus';

const long = (d: ISODate, lang: string) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-LY' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toUTC(d));
export const useBook = (): Evening[] => {
  const { vault, today, version } = useFokus();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => readBook(vault, today, minutesOf(new Date())), [vault, today, version]);
};

/** After an evening: a quiet reminder that there's a page for it. It goes away when told. */
export function BookPrompt({ onOpen }: { onOpen: (id: string) => void }) {
  const { s, lang, today, meta } = useFokus();
  const book = useBook();
  const [, again] = useState(0);
  const hidden = (id: string) => {
    try {
      return !!localStorage.getItem(`dongu.book.${id}`);
    } catch {
      return false;
    }
  };
  const e = book.find((x) => diffDays(x.dinner.date, today) <= 14 && x.dinner.arrives <= today && !x.pages[meta.role]?.text && !hidden(x.id));
  if (!e) return null;
  return (
    <section className="note-card" aria-label={s.fokus.bookAsk}>
      <span className="note-from">{long(e.dinner.date, lang)}</span>
      <span className="note-text">{s.fokus.bookAsk}</span>
      <div className="row">
        <button type="button" className="btn btn-small" onClick={() => onOpen(e.id)}>{s.fokus.bookWrite}</button>
        <button type="button" className="btn btn-small btn-ghost" onClick={() => {
          try {
            localStorage.setItem(`dongu.book.${e.id}`, '1');
          } catch {
            /* it asks again next time */
          }
          again((n) => n + 1);
        }}>{s.fokus.later}</button>
      </div>
    </section>
  );
}

function PageOf({ e, role }: { e: Evening; role: Role }) {
  const { s, vault, meta, names, toast } = useFokus();
  const mine = role === meta.role;
  const p = e.pages[role];
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [big, setBig] = useState<{ id: string; url: string } | null>(null);
  const name = role === 'tracker' ? names.her : names.him;
  if (!mine && !p?.text && !p?.photos.length) return null;
  const n = p?.photos.length ?? 0;
  return (
    <div className="stack fk-side" style={{ gap: 8 }}>
      {p?.text && !edit && <p className="fk-wrote" dir="auto">“{p.text}” <span className="small">{name}</span></p>}
      {mine && (edit || !p?.text) && (
        <form className="stack" style={{ gap: 8 }} onSubmit={async (ev) => {
          ev.preventDefault();
          if (!draft.trim()) return;
          const el = ev.currentTarget;
          await writePage(vault, e.id, role, draft);
          setEdit(false);
          burst(el, 'hearts', 10);
          haptic('success');
        }}>
          <textarea className="input" dir="auto" rows={2} maxLength={300} aria-label={s.fokus.bookLine} placeholder={s.fokus.bookLinePh} value={draft} onChange={(ev) => setDraft(ev.target.value)} />
          <button type="submit" className="btn btn-small" disabled={!draft.trim()}>{s.common.save}</button>
        </form>
      )}
      {big && (
        <div className="stack" style={{ gap: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={big.url} alt="" className="fk-pic" />
          <div className="wrap">
            <a className="btn btn-small btn-ghost" href={big.url} download={`${e.dinner.date}.jpg`}>{s.fokus.photoSave}</a>
            {mine && <button type="button" className="btn btn-small btn-ghost" onClick={() => { setBig(null); void removePhoto(vault, e.id, role, big.id); }}>{s.fokus.photoRemove}</button>}
            <button type="button" className="btn btn-small btn-ghost" onClick={() => setBig(null)}>{s.common.close}</button>
          </div>
        </div>
      )}
      {(n > 0 || mine) && (
        <div className="wrap">
          {p?.photos.map((id, i) => <Photo key={id} id={id} alt={fmt(s.fokus.photoN, { n: i + 1, name })} onClick={(url) => setBig({ id, url })} />)}
          {mine && p?.text && !edit && <button type="button" className="btn btn-small btn-ghost" onClick={() => { setDraft(p.text); setEdit(true); }}>{s.fokus.bookEdit}</button>}
          {mine && n < PHOTOS_EACH && (
            <label className="btn btn-small btn-ghost" style={{ cursor: 'pointer' }} aria-busy={busy}>
              {busy ? s.fokus.photoBusy : s.fokus.photoAdd}
              <input type="file" accept="image/*" multiple className="sr-only" disabled={busy} onChange={async (ev) => {
                const files = [...(ev.target.files ?? [])].slice(0, PHOTOS_EACH - n);
                ev.target.value = '';
                setBusy(true);
                try {
                  for (const f of files) await addPhoto(vault, e.id, role, await photoForBook(f));
                } catch {
                  toast(s.fokus.photoBad);
                }
                setBusy(false);
              }} />
            </label>
          )}
        </div>
      )}
    </div>
  );
}

/** What it cost. Each of them pays for half, and both halves end up in the list of debts. */
function Bill({ e, n, dishes }: { e: Evening; n: number; dishes: string[] }) {
  const { s, vault, meta, names, house } = useFokus();
  const [open, setOpen] = useState(false);
  const ious = readIous(vault).filter((x) => x.dinner === e.id);
  const mine = ious.find((x) => x.owes === meta.role);
  const other = ious.find((x) => x.owes !== meta.role);
  const ways: { what: Currency; n: number }[] = [{ what: 'kisses', n: 11 + (n % 4) * 3 }, { what: 'massage', n: 15 }, { what: 'breakfast', n: 1 }, { what: 'dishes', n: 1 }];
  const words = (x: { what: Currency; n: number }) => fmt(s.fokus.pay[x.what], { n: x.n });
  const their = meta.role === 'tracker' ? names.him : names.her;
  return (
    <div className="stack" style={{ gap: 8 }}>
      <button type="button" className="btn btn-small btn-ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{s.fokus.bill}</button>
      {open && (
        <div className="fk-bill">
          <b dir="auto">{house}</b>
          <ul lang="en" dir="ltr">{billLines(n, dishes).map(([a, b]) => <li key={a}><span dir="auto">{a}</span><i aria-hidden="true" /><span>{b}</span></li>)}</ul>
          <p className="small" lang="en" dir="ltr">{nth(BILL_JOKES, n, 'joke')}</p>
          {other && <p className="small">{fmt(s.fokus.billOther, { name: their, way: words(other) })}</p>}
          {mine ? (
            <p><b>{fmt(s.fokus.billMine, { way: words(mine) })}</b> <span className="small">{mine.paidAt ? s.us.paid : s.fokus.billNoted}</span></p>
          ) : (
            <>
              <p>{s.fokus.billHow}</p>
              <div className="wrap" role="group" aria-label={s.fokus.billHow}>
                {ways.map((w) => <button key={w.what} type="button" className="btn btn-small" onClick={(ev) => { burst(ev.currentTarget, 'kisses', 10); void signBill(vault, e.id, meta.role, w.what, w.n); }}>{words(w)}</button>)}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Report({ year, evenings }: { year: number; evenings: Evening[] }) {
  const { s, names } = useFokus();
  const [open, setOpen] = useState(false);
  const r = yearReport(year);
  const photos = evenings.flatMap((e) => [...(e.pages.tracker?.photos ?? []), ...(e.pages.partner?.photos ?? [])]);
  // spread over the year, not all from one evening
  const pick = photos.filter((_, i) => i % Math.max(1, Math.ceil(photos.length / 6)) === 0).slice(0, 6);
  return (
    <div className="stack" style={{ gap: 8 }}>
      <button type="button" className="btn btn-ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{fmt(s.fokus.report, { year })}</button>
      {open && (
        <section className="fk-report" aria-label={fmt(s.fokus.report, { year })}>
          <h3>{fmt(s.fokus.reportTitle, { year })}</h3>
          <p className="small">{s.fokus.reportNote}</p>
          {pick.length > 0 && <div className="fk-collage">{pick.map((id, i) => <Photo key={id} id={id} alt={fmt(s.fokus.photoN, { n: i + 1, name: `${names.her}, ${names.him}` })} />)}</div>}
          <dl lang="en" dir="ltr">{r.stats.map((x) => <div key={x.small}><dt>{x.big}</dt><dd>{x.small}</dd></div>)}</dl>
          <figure lang="en" dir="ltr">
            <figcaption>{r.chart.title}</figcaption>
            {r.chart.bars.map(([t, v]) => <div key={t} className="fk-bar"><span>{t}</span><i style={{ width: `${v}%` }} /></div>)}
          </figure>
          <p lang="en" dir="ltr">{r.end}</p>
          <span className="small">Foküs</span>
        </section>
      )}
    </div>
  );
}

export function BookSheet({ onClose, first }: { onClose: () => void; first?: string }) {
  const { s, lang, vault, today, her, house, toast, version } = useFokus();
  const book = useBook();
  const [day, setDay] = useState<ISODate>('');
  const [gone, setGone] = useState<string | null>(null);
  const [show, setShow] = useState(12); // evenings on screen; more on request
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const menus = useMemo(() => new Map(book.map((e) => [e.id, readMenu(vault, e.id).on.map((d) => d.text)])), [book, vault, version]);
  const order = [...book].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  const number = new Map(order.map((e, i) => [e.id, i]));
  const notes = footnotes(book.map((e) => ({ id: e.id, at: e.at, words: [...(menus.get(e.id) ?? []), e.pages.tracker?.text ?? '', e.pages.partner?.text ?? ''].join(' ') })));
  const list = (first ? [...book].sort((a, b) => Number(b.id === first) - Number(a.id === first)) : book).slice(0, show);
  const photos = book.reduce((n, e) => n + (e.pages.tracker?.photos.length ?? 0) + (e.pages.partner?.photos.length ?? 0), 0);
  const years = [...new Set(book.map((e) => Number(e.dinner.date.slice(0, 4))))].filter((y) => y >= 2026 && (y < Number(today.slice(0, 4)) || today.slice(5) >= '12-20'));
  const signed = new Set(readIous(vault).map((x) => x.dinner));
  let year = '';
  return (
    <Sheet title={s.fokus.book} onClose={onClose} tall>
      <p className="sub">{book.length ? fmt(s.fokus.bookSub, { house }) : s.fokus.bookEmpty}</p>
      {years.map((y) => <Report key={y} year={y} evenings={book.filter((e) => e.dinner.date.startsWith(String(y)))} />)}
      {list.map((e) => {
        const y = e.dinner.date.slice(0, 4);
        const head = !first && y !== year;
        year = y;
        const dishes = menus.get(e.id) ?? [];
        const written = !!(e.pages.tracker?.text || e.pages.partner?.text);
        const both = Object.values(e.pages).some((p) => p.text || p.photos.length) || signed.has(e.id);
        return (
          <div key={e.id} className="stack">
            {head && <span className="label">{y}</span>}
            <article className="fk-leaf">
              <h3>{long(e.dinner.date, lang)}</h3>
              {dishes.length > 0 && <p className="small" dir="auto">{dishes.join(' · ')}</p>}
              <PageOf e={e} role={her ? 'tracker' : 'partner'} />
              <PageOf e={e} role={her ? 'partner' : 'tracker'} />
              {written && (
                <p className="fk-foot" lang="en" dir="ltr">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/fokus/faces/brag.webp" alt="" width={36} height={36} />
                  <span>{notes.get(e.id)} <span className="small">Foküs</span></span>
                </p>
              )}
              <Bill e={e} n={number.get(e.id) ?? 0} dishes={dishes} />
              {!both && (gone === e.id ? (
                <div className="wrap">
                  <button type="button" className="btn btn-small" onClick={() => { setGone(null); void removeDinner(vault, e.id); }}>{s.fokus.bookGone}</button>
                  <button type="button" className="btn btn-small btn-ghost" onClick={() => setGone(null)}>{s.common.cancel}</button>
                </div>
              ) : <button type="button" className="fk-quiet small" onClick={() => setGone(e.id)}>{s.fokus.bookRemove}</button>)}
            </article>
          </div>
        );
      })}
      {book.length > show && <button type="button" className="btn btn-ghost" onClick={() => setShow(show + 12)}>{s.fokus.bookMore}</button>}
      <form className="row" onSubmit={async (ev) => {
        ev.preventDefault();
        if (!day || day > today) return;
        await addEvening(vault, day);
        setDay('');
        toast(s.common.saved);
      }}>
        <label className="field grow"><span className="small">{s.fokus.bookAdd}</span><input className="input" type="date" max={today} value={day} onChange={(ev) => setDay(ev.target.value)} /></label>
        <button type="submit" className="btn btn-small" style={{ alignSelf: 'end' }} disabled={!day || day > today}>{s.common.add}</button>
      </form>
      {!her && photos >= PHOTOS_MANY && <p className="small">{fmt(s.fokus.photosMany, { n: photos })}</p>}
    </Sheet>
  );
}
