'use client';
import { useEffect, useState } from 'react';
import { fmt } from '@/i18n';
import { NAV_ICONS } from '@/lib/content';
import { DISH_MAX, MENU_MAX, readMenu, writeDish } from '@/lib/menu';
import { Icon } from '../Icon';
import { useFokus } from './useFokus';

const KEY = (id: string) => `dongu.menu.${id}`;
const seenCount = (id: string) => {
  try {
    return Number(localStorage.getItem(KEY(id)) ?? 0);
  } catch {
    return 0;
  }
};

/** True when the other one has written on the menu since this phone last showed it. */
export function useMenuNews(id: string): boolean {
  const { vault, her } = useFokus();
  const { changes } = readMenu(vault, id);
  return changes[her ? 'partner' : 'tracker'] > seenCount(id);
}

/** Tap an idea, and it goes on the menu. */
export function MenuIdeas({ onPick, taken }: { onPick: (t: string) => void; taken: string[] }) {
  const { s, ideas } = useFokus();
  const left = [...Object.values(s.fokus.menuIdeas), ...ideas].filter((x) => !taken.includes(x));
  if (!left.length) return null;
  return (
    <div className="wrap" role="group" aria-label={s.fokus.menuIdeasTitle}>
      {left.map((x) => <button key={x} type="button" className="chip" dir="auto" onClick={() => onPick(x)}>+ {x}</button>)}
    </div>
  );
}

/** The menu that they write together. Both phones show the same one. */
export function MenuEditor({ id }: { id: string }) {
  const { s, vault, meta, her, names, version } = useFokus();
  const [edit, setEdit] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [add, setAdd] = useState('');
  const { on, off, changes } = readMenu(vault, id);
  const theirs = changes[her ? 'partner' : 'tracker'];
  useEffect(() => {
    try {
      localStorage.setItem(KEY(id), String(theirs));
    } catch {
      /* the note simply shows again */
    }
  }, [id, theirs, version]);
  const other = her ? names.him : names.her;
  const byOther = (from?: string) => !!from && from !== meta.role;
  const full = on.length >= MENU_MAX;
  const save = async (dish: string, before: string) => {
    setEdit(null);
    const t = draft.trim();
    if (t && t !== before) await writeDish(vault, id, meta.role, t, dish);
  };
  return (
    <div className="fk-dishes">
      <ul>
        {on.map((d) => (
          <li key={d.id}>
            {edit === d.id ? (
              <form className="row" onSubmit={(e) => { e.preventDefault(); void save(d.id, d.text); }}>
                <input className="input grow" dir="auto" autoFocus maxLength={DISH_MAX} aria-label={s.fokus.menuDish} value={draft} onChange={(e) => setDraft(e.target.value)} />
                <button type="submit" className="btn btn-small">{s.common.save}</button>
              </form>
            ) : (
              <>
                <button type="button" className="fk-dish" aria-label={fmt(s.fokus.menuEdit, { dish: d.text })} onClick={() => { setDraft(d.text); setEdit(d.id); }}>
                  <span dir="auto">{d.text}</span>
                  {byOther(d.from) && <span className="small">{fmt(s.fokus.menuBy, { name: other })}</span>}
                </button>
                <button type="button" className="icon-btn" aria-label={fmt(s.fokus.menuOff, { dish: d.text })} onClick={() => void writeDish(vault, id, meta.role, '', d.id)}><Icon d={NAV_ICONS.close} width={2} /></button>
              </>
            )}
          </li>
        ))}
        {off.map((d) => (
          <li key={d.id} className="fk-off">
            <span className="fk-dish"><s dir="auto">{d.text}</s><span className="small">{byOther(d.from) ? fmt(s.fokus.menuGoneBy, { name: other }) : s.fokus.menuGone}</span></span>
            <button type="button" className="btn btn-small btn-ghost" disabled={full} aria-label={fmt(s.fokus.menuBackDish, { dish: d.text })} onClick={() => void writeDish(vault, id, meta.role, d.text, d.id)}>{s.fokus.menuBack}</button>
          </li>
        ))}
      </ul>
      {full ? (
        <p className="small">{s.fokus.menuFull}</p>
      ) : (
        <>
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (!add.trim()) return; void writeDish(vault, id, meta.role, add); setAdd(''); }}>
            <input className="input grow" dir="auto" maxLength={DISH_MAX} placeholder={s.fokus.menuAddPh} aria-label={s.fokus.menuAddPh} value={add} onChange={(e) => setAdd(e.target.value)} />
            <button type="submit" className="btn btn-small" disabled={!add.trim()}>{s.common.add}</button>
          </form>
          <MenuIdeas taken={[...on, ...off].map((d) => d.text)} onPick={(t) => void writeDish(vault, id, meta.role, t)} />
        </>
      )}
    </div>
  );
}
