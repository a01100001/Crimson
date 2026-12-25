'use client';
import { NAV_ICONS } from '@/lib/content';
import { dateLong } from '@/i18n';
import { waiting } from '@/lib/cardsTurn';
import { hasNews } from '@/lib/letters';
import { useApp, type Tab } from './AppContext';
import { isOutside } from './fokus/outside';
import { useStir } from './fokus/found';
import { Icon } from './Icon';
import { ThemeButton } from './ThemeSwitcher';

export function TopBar({ title }: { title?: string }) {
  const { theme, setTheme, today, go, tab, s } = useApp();
  return (
    <div className="topbar">
      <span className="date-line">{title ?? dateLong(s, today)}</span>
      <div className="topbar-actions">
        <ThemeButton value={theme.id} onPick={setTheme} s={s} />
        {tab !== 'settings' && (
          <button type="button" className="icon-btn" onClick={() => go('settings')} aria-label={s.nav.settings}>
            <Icon d={NAV_ICONS.settings} width={theme.iconW} />
          </button>
        )}
      </div>
    </div>
  );
}

export function Nav() {
  const { tab, go, theme, meta, s, vault, today, sees } = useApp(), news = tab !== 'letters' && hasNews(vault, meta.role, today);
  const turn = waiting(vault, meta.role), dot = turn === 'mine' || turn === 'moved';
  const stir = useStir(), wants = (t: Tab) => (t === 'games' && stir.some((x) => x === 'cards' || x === 'castle')) || (t === 'us' && stir.some((x) => x === 'kiss' || x === 'letters'));
  const door = isOutside(vault, meta.role); // somebody is out there, and she hasn't met him
  const items: { t: Tab; label: string; d: string }[] = [
    { t: 'today', label: s.nav.today, d: NAV_ICONS.today },
    ...(sees === 'all' ? [{ t: 'calendar' as Tab, label: s.nav.calendar, d: NAV_ICONS.calendar }] : []),
    ...(meta.role === 'tracker' ? [{ t: 'log' as Tab, label: s.nav.log, d: NAV_ICONS.log }] : []),
    { t: 'fokus', label: door ? s.fokus.door : s.fokus.tab, d: door ? NAV_ICONS.door : NAV_ICONS.fokus },
    { t: 'games', label: s.nav.games, d: NAV_ICONS.games },
    { t: 'us', label: s.nav.us, d: NAV_ICONS.us },
  ];
  return (
    <nav className="nav" aria-label={s.nav.today}>
      {items.map((i) => (
        <button key={i.t} type="button" className={tab !== i.t && wants(i.t) ? 'fk-stir' : undefined} aria-current={tab === i.t || (tab === 'letters' && i.t === 'us') ? 'page' : undefined} onClick={() => go(i.t)}>
          <Icon d={i.d} width={theme.iconW} />
          {i.label}
          {i.t === 'games' && dot && <span className="nav-dot"><span className="sr-only">{s.nav.gamesTurn}</span></span>}
          {i.t === 'us' && news && <span className="nav-dot"><span className="sr-only">{s.nav.usNews}</span></span>}
        </button>
      ))}
    </nav>
  );
}
