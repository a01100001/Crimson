'use client';
import { useState } from 'react';
import { fmt } from '@/i18n';
import { addDays, toUTC, type ISODate } from '@/lib/dates';
import { burst, haptic } from '@/lib/fx';
import type { Dinner } from '@/lib/types';
import { MENU_MAX, readMenu } from '@/lib/menu';
import { MenuEditor, MenuIdeas, useMenuNews } from './Menu';
import { Sheet } from './Sheet';
import { useFokus } from './useFokus';

const long = (d: ISODate, lang: string) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-LY' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(toUTC(d));

export interface Invited { id: string; text: string; dinner: Dinner }

/** What she sees at his place: a sealed envelope, or the evening that's coming. */
export function InviteCard({ inv, opened, onAccept, onSheet }: { inv: Invited; opened: boolean; onAccept: () => void; onSheet?: (open: boolean) => void }) {
  const { s, lang, house, names, vault } = useFokus();
  const news = useMenuNews(inv.id);
  const [open, setOpenOnly] = useState(false);
  const setOpen = (v: boolean) => {
    setOpenOnly(v);
    onSheet?.(v);
  };
  const [seal, setSeal] = useState(opened);
  const d = inv.dinner;
  const dishes = readMenu(vault, inv.id).on;
  return (
    <>
      {opened ? (
        <button type="button" className="card fk-table" onClick={() => setOpen(true)}>
          <span className="card-title">{fmt(s.fokus.dinnerSoon, { date: long(d.date, lang), time: d.time })}</span>
          <span className="small" dir="auto">{house}</span>
          <span className="small">{news ? fmt(s.fokus.menuNews, { name: names.him }) : s.fokus.menuOpen}</span>
        </button>
      ) : (
        <button type="button" className="fk-envelope" onClick={() => setOpen(true)}>
          <span className="fk-flap" aria-hidden="true" />
          <span className="fk-seal" aria-hidden="true"><i /></span>
          <span className="fk-env-text"><b>{s.fokus.dinner}</b><span>{s.fokus.dinnerSub}</span></span>
        </button>
      )}
      {open && (
        <Sheet title={s.fokus.dinnerTitle} onClose={() => setOpen(false)}>
          {!seal ? (
            <div className="fk-envelope fk-big">
              <span className="fk-flap" aria-hidden="true" />
              <button type="button" className="fk-seal" aria-label={s.fokus.dinnerOpen} onClick={(e) => { haptic('success'); burst(e.currentTarget, 'hearts', 16); setSeal(true); }}><i /></button>
              <span className="fk-env-text"><b>{s.fokus.dinnerOpen}</b></span>
            </div>
          ) : (
            <div className="fk-menu" dir="auto">
              <span className="fk-house">{house}</span>
              <p>{fmt(s.fokus.dinnerLine, { house })}</p>
              <p className="fk-when">{long(d.date, lang)} · {d.time}</p>
              {opened ? (
                <>
                  <span className="small">{s.fokus.dinnerMenu}</span>
                  <MenuEditor id={inv.id} />
                  <p className="small">{fmt(s.fokus.menuShared, { name: names.him })}</p>
                </>
              ) : dishes.length > 0 && (
                <>
                  <span className="small">{s.fokus.dinnerMenu}</span>
                  <ul>{dishes.map((m) => <li key={m.id} dir="auto">{m.text}</li>)}</ul>
                </>
              )}
              {inv.text && <p dir="auto">“{inv.text}” <span className="small">{fmt(s.fokus.giftFrom, names)}</span></p>}
              <p className="small">{s.fokus.dinnerRule}</p>
              <p className="fk-waiter">{s.fokus.dinnerWaiter} <span aria-hidden="true">(Foküs, head waiter)</span></p>
              {!opened && <button type="button" className="btn" onClick={(e) => { burst(e.currentTarget, 'hearts', 12); onAccept(); }}>{s.fokus.dinnerYes}</button>}
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}

/** His side of it: the evening, the menu, and when the envelope turns up. */
export function InviteForm() {
  const { s, vault, today, toast } = useFokus();
  const [date, setDate] = useState<ISODate>('');
  const [time, setTime] = useState('20:00');
  const [menu, setMenu] = useState('');
  const [text, setText] = useState('');
  const [when, setWhen] = useState<keyof typeof s.fokus.dinnerWhen>('before');
  const ok = !!date && date >= today && !!time;
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ok) return;
        const arrives = when === 'now' ? today : when === 'same' ? date : addDays(date, -1) < today ? today : addDays(date, -1);
        const dishes = menu.split('\n').map((x) => x.trim().slice(0, 80)).filter(Boolean).slice(0, MENU_MAX);
        await vault.put('fokusGift', { text: text.trim().slice(0, 300), at: new Date().toISOString(), dinner: { date, time, menu: dishes, arrives } });
        setDate('');
        setMenu('');
        setText('');
        toast(s.common.saved);
      }}
    >
      <span className="label">{s.fokus.dinnerAdd}</span>
      <span className="small">{s.fokus.dinnerAddSub}</span>
      <div className="row" style={{ gap: 10 }}>
        <label className="field grow"><span className="small">{s.fokus.dinnerDate}</span><input className="input" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="field"><span className="small">{s.fokus.dinnerTime}</span><input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
      </div>
      <label className="field">
        <span className="small">{s.fokus.dinnerArrives}</span>
        <select className="input" value={when} onChange={(e) => setWhen(e.target.value as typeof when)}>
          {(Object.keys(s.fokus.dinnerWhen) as (typeof when)[]).map((k) => <option key={k} value={k}>{s.fokus.dinnerWhen[k]}</option>)}
        </select>
      </label>
      <label className="field"><span className="small">{s.fokus.dinnerMenu}</span><textarea className="input" dir="auto" placeholder={s.fokus.dinnerMenuPh} value={menu} onChange={(e) => setMenu(e.target.value)} /></label>
      <MenuIdeas taken={menu.split('\n').map((x) => x.trim())} onPick={(t) => setMenu((m) => (m.trim() ? `${m.replace(/\s+$/, '')}\n${t}` : t))} />
      <label className="field"><span className="small">{s.fokus.dinnerNote}</span><input className="input" dir="auto" maxLength={300} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button type="submit" className="btn btn-ghost" disabled={!ok}>{s.common.add}</button>
    </form>
  );
}
