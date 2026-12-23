'use client';
import { useState } from 'react';
import { THEME_ORDER, THEMES } from '@/lib/themes';
import type { ThemeId } from '@/lib/types';
import { NAV_ICONS } from '@/lib/content';
import { Icon } from './Icon';
import { fmt, type Strings } from '@/i18n';

export function ThemeCards({ value, onPick, s }: { value: ThemeId; onPick: (id: ThemeId) => void; s: Strings }) {
  return (
    <div className="stack" role="group" aria-label={s.nav.theme}>
      {THEME_ORDER.map((id) => {
        const t = THEMES[id];
        return (
          <button
            key={id}
            type="button"
            className="theme-card"
            aria-pressed={value === id}
            onClick={() => onPick(id)}
            style={{ background: t.screen, color: t.text, fontFamily: t.body }}
          >
            <span className="row" aria-hidden="true">
              {[t.period, t.fertile, t.ovul, t.pms].map((c) => (
                <span key={c} className="dot" style={{ background: c, width: 18, height: 18 }} />
              ))}
            </span>
            <span style={{ fontFamily: t.head, fontSize: 18, fontWeight: 600 }}>{s.themes[id].name}</span>
            <span style={{ fontSize: 13, lineHeight: 1.45, color: t.muted }}>{s.themes[id].desc}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The visible theme button on every screen: tap, pick one of the three. */
export function ThemeButton({ value, onPick, s }: { value: ThemeId; onPick: (id: ThemeId) => void; s: Strings }) {
  const [open, setOpen] = useState(false);
  const t = THEMES[value];
  return (
    <>
      <button type="button" className="theme-btn" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={fmt(s.nav.themeLabel, { name: s.themes[value].name })}>
        <span className="row" style={{ gap: 3 }} aria-hidden="true">
          <span className="dot" style={{ background: t.period }} />
          <span className="dot" style={{ background: t.fertile }} />
          <span className="dot" style={{ background: t.pms }} />
        </span>
        {s.nav.theme}
      </button>
      {open && (
        <div className="backdrop" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={s.themes.pick} onClick={(e) => e.stopPropagation()}>
            <div className="row between">
              <h2>{s.themes.pick}</h2>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={s.common.close}>
                <Icon d={NAV_ICONS.close} />
              </button>
            </div>
            <ThemeCards
              s={s}
              value={value}
              onPick={(id) => {
                onPick(id);
                setOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
