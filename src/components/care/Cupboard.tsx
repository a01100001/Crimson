'use client';
import './care.css';
import { useState } from 'react';
import { dateShort, fmt } from '@/i18n';
import { NAV_ICONS } from '@/lib/content';
import { bought, checkOf, count, goneBasics, isBasic, isOn, keep, short, STOCKS, THING_MAX, things, THINGS_MAX, throwOut, toCount, type Stock, type Thing } from '@/lib/cupboard';
import { todayLocal, addDays } from '@/lib/dates';
import { useApp } from '../AppContext';
import { Sheet } from '../fokus/Sheet';
import { Icon } from '../Icon';
import { CARE } from './words';

export function useCupboard() {
  const app = useApp(), { vault, meta, lang, prefs, today, pred, sees, choice } = app;
  const w = CARE[lang], her = meta.role === 'tracker';
  const him = prefs.hisName || 'Ata';
  const list = things(vault);
  const check = checkOf({ today, shares: her ? choice?.sees === 'all' : sees === 'all', pred, pill: prefs.pill });
  const name = (t: Pick<Thing, 'item' | 'name'>) => t.name || (isBasic(t.item) ? w.names[t.item] : t.item);
  /** Hers ring his phone when there's something to buy. His own don't ring anybody. */
  const save = async (said: [Thing, Stock][]) => {
    const news = said.some(([t, x]) => x !== 'ok' && t.state !== x);
    for (const [t, x] of said) await count(vault, t, x, meta.role);
    if (!her || !news) return;
    const id = await vault.put('signal', { code: 'stock', at: new Date().toISOString(), from: 'tracker' });
    if (vault.online) await vault.notifyPartner(id, 'signal').catch(() => undefined);
  };
  /** The last thing is in the bag: nothing on his Us page waits for an answer any more. */
  const got = async (t: Thing) => {
    await bought(vault, t, meta.role);
    if (short(things(vault)).length) return;
    for (const x of vault.list('signal')) if (x.data.code === 'stock' && !x.data.seenAt) await vault.put('signal', { ...x.data, seenAt: new Date().toISOString() }, { id: x.id });
  };
  return { ...app, w, her, him, list, check, name, save, got, toBuy: short(list), due: isOn(check, today) ? toCount(list, check) : [], known: her || !!choice };
}

function Stocks({ value, onPick, label }: { value?: Stock; onPick: (x: Stock) => void; label: string }) {
  const { lang } = useApp();
  return (
    <span className="care-stocks" role="group" aria-label={label}>
      {STOCKS.map((x) => <button key={x} type="button" className="chip" aria-pressed={value === x} onClick={() => onPick(x)}>{CARE[lang].stock[x]}</button>)}
    </span>
  );
}

/** On Today, on both phones: count it, buy it, and it's there. Nothing at all on every other day. */
export function CupboardCard() {
  const c = useCupboard(), { w, her, him, today, toast, vault } = c;
  const [said, setSaid] = useState<Record<string, Stock>>({});
  const been = her ? c.list.filter((t) => t.bought && t.by === 'partner' && t.at && todayLocal(new Date(t.at)) >= addDays(today, -1)) : [];
  if (!c.known) return null;
  return (
    <>
      {c.due.length > 0 && (
        <section className="card" aria-label={w.check}>
          <span className="card-title">{w.check}</span>
          <span className="card-body">{fmt(c.check.why === 'soon' ? (her ? w.soon : w.soonHis) : her ? w.month : w.monthHis, { him })}</span>
          {c.due.map((t) => (
            <div key={t.item} className="care-thing">
              <b>{c.name(t)}</b>
              <Stocks label={c.name(t)} value={said[t.item]} onPick={(x) => setSaid({ ...said, [t.item]: x })} />
            </div>
          ))}
          <button type="button" className="btn" disabled={c.due.some((t) => !said[t.item])} onClick={async () => {
            const all = c.due.map((t): [Thing, Stock] => [t, said[t.item]]);
            await c.save(all);
            setSaid({});
            toast(all.every(([, x]) => x === 'ok') ? w.allThere : her && vault.online ? fmt(w.toHim, { him }) : w.toHimLocal);
          }}>
            {w.done}
          </button>
        </section>
      )}
      {c.toBuy.length > 0 && (
        <section className="card" aria-label={her ? fmt(w.listHers, { him }) : w.list}>
          <span className="card-title">{her ? fmt(w.listHers, { him }) : w.list}</span>
          <span className="card-body">{her ? w.listHersSub : w.listHis}</span>
          {c.toBuy.map((t) => <Buy key={t.item} t={t} c={c} />)}
        </section>
      )}
      {been.length > 0 && !c.toBuy.length && (
        <section className="card" aria-label={fmt(w.been, { him })}>
          <span className="card-title">{fmt(w.been, { him })}</span>
          <span className="card-body">{fmt(w.beenSub, { list: been.map(c.name).join(', ') })}</span>
        </section>
      )}
    </>
  );
}
function Buy({ t, c }: { t: Thing; c: ReturnType<typeof useCupboard> }) {
  return (
    <div className="care-buy">
      <span>{fmt(t.state === 'low' ? c.w.low : c.w.out, { thing: c.name(t) })}</span>
      <button type="button" className={`btn btn-small${c.her ? ' btn-ghost' : ''}`} aria-label={fmt(c.w.gotLabel, { thing: c.name(t) })} onClick={async () => { await c.got(t); if (!c.her && c.toBuy.length === 1) c.toast(c.w.bagged); }}>{c.w.got}</button>
    </div>
  );
}

/** Always there, for whoever sees an empty box on an ordinary day. */
export function CupboardRow() {
  const c = useCupboard(), { w } = c;
  const [open, setOpen] = useState(false);
  const line = c.toBuy.length ? fmt(w.row.short, { n: c.toBuy.length }) : c.list.some((t) => !t.state) ? w.row.ask : w.row.ok;
  return (
    <>
      <button type="button" className="list-item care-row" onClick={() => setOpen(true)}>
        <span className="grow"><b>{w.cupboard}</b><span className="small">{line}</span></span>
        <Icon d={NAV_ICONS.next} size={18} />
      </button>
      {open && <CupboardSheet onClose={() => setOpen(false)} />}
    </>
  );
}

function CupboardSheet({ onClose }: { onClose: () => void }) {
  const c = useCupboard(), { w, vault, meta, s } = c;
  const [name, setName] = useState('');
  return (
    <Sheet title={w.cupboard} onClose={onClose}>
      <p className="sub">{fmt(c.her ? w.sheet : w.sheetHis, { him: c.him })}</p>
      {c.list.map((t) => (
        <div key={t.item} className="care-thing">
          <span className="row between">
            <b>{c.name(t)}</b>
            <button type="button" className="icon-btn care-drop" aria-label={fmt(w.drop, { thing: c.name(t) })} onClick={() => void throwOut(vault, t, meta.role)}><Icon d={NAV_ICONS.close} size={16} /></button>
          </span>
          <Stocks label={c.name(t)} value={t.state} onPick={(x) => void (x === 'ok' && (t.state === 'low' || t.state === 'out') ? c.got(t) : c.save([[t, x]]))} />
        </div>
      ))}
      {goneBasics(vault).length > 0 && (
        <div className="wrap">
          {goneBasics(vault).map((b) => <button key={b} type="button" className="chip" onClick={() => void count(vault, { item: b, name: '' }, 'ok', meta.role)}>{fmt(w.bring, { thing: w.names[b] })}</button>)}
        </div>
      )}
      {c.list.length < THINGS_MAX && (
        <form className="stack" onSubmit={async (e) => { e.preventDefault(); if (await keep(vault, name, meta.role)) setName(''); }}>
          <label className="label" htmlFor="care-add">{w.add}</label>
          <div className="row">
            <input id="care-add" className="input" maxLength={THING_MAX} placeholder={w.addHint} value={name} onChange={(e) => setName(e.target.value)} />
            <button type="submit" className="btn btn-small" disabled={!name.trim()}>{s.common.add}</button>
          </div>
        </form>
      )}
      {c.known && c.check.from > c.today && <span className="small">{fmt(w.next, { date: dateShort(s, c.check.from) })}</span>}
    </Sheet>
  );
}
