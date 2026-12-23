import type { ThemeId } from './types';

// Visual tokens taken from the three approved directions
// (Moonlight, Sage, Candy). Copy lives in src/i18n. She switches between them with the
// theme button at the top of every screen.

export interface Theme {
  id: ThemeId;
  dark: boolean;
  screen: string;
  surface: string;
  track: string;
  line: string;
  nav: string;
  text: string;
  muted: string;
  period: string;
  fertile: string;
  ovul: string;
  pms: string;
  onAccent: string;
  head: string;
  body: string;
  radius: number;
  chipRadius: number;
  btnRadius: number;
  ringW: number;
  cap: 'round' | 'butt';
  trackDash: string;
  iconW: number;
  chipOn: [string, string, string];
  chipOff: [string, string, string];
  card: string;
  cardText: string;
  noteCard: string;
  noteText: string;
  toastBg: string;
  toastText: string;
  pbg: string[];
  picon: string[];
  pbd: string;
  pbdOn: string;
}

const ay: Theme = {
  id: 'ay',
  dark: true,
  screen: '#1C1A2B', surface: '#272438', track: '#3B3654', line: '#3B3654', nav: '#211F33',
  text: '#F3EEFF', muted: '#B7B0CF', period: '#F2A7B0', fertile: '#8FD5C8', ovul: '#F5D88A', pms: '#B9A7F5', onAccent: '#1C1A2B',
  head: "'Fraunces', Georgia, serif", body: "'Manrope', system-ui, sans-serif",
  radius: 18, chipRadius: 999, btnRadius: 999, ringW: 6, cap: 'round', trackDash: '0.5 9', iconW: 1.5,
  chipOn: ['#F2A7B0', '#1C1A2B', '#F2A7B0'], chipOff: ['#272438', '#F3EEFF', '#3B3654'],
  card: '#2E2A44', cardText: '#F3EEFF', noteCard: '#2E2A44', noteText: '#F3EEFF', toastBg: '#F5D88A', toastText: '#1C1A2B',
  pbg: ['#272438', '#272438', '#272438', '#272438'], picon: ['#F2A7B0', '#F5D88A', '#B9A7F5', '#8FD5C8'], pbd: '1px solid #3B3654', pbdOn: '2px solid #F5D88A',
};

const ada: Theme = {
  id: 'ada',
  dark: false,
  screen: '#F5F2EA', surface: '#FFFFFF', track: '#E3DED1', line: '#DDD8CB', nav: '#FBF9F4',
  text: '#26302A', muted: '#5D675F', period: '#B05A3F', fertile: '#7FA38A', ovul: '#3F6B55', pms: '#C9A24E', onAccent: '#FFFFFF',
  head: "'Outfit', system-ui, sans-serif", body: "'Manrope', system-ui, sans-serif",
  radius: 10, chipRadius: 8, btnRadius: 10, ringW: 14, cap: 'butt', trackDash: 'none', iconW: 1.75,
  chipOn: ['#3F6B55', '#FFFFFF', '#3F6B55'], chipOff: ['#FFFFFF', '#26302A', '#D9D4C5'],
  card: '#FFFFFF', cardText: '#26302A', noteCard: '#E9EFE6', noteText: '#26302A', toastBg: '#26302A', toastText: '#FFFFFF',
  pbg: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'], picon: ['#B05A3F', '#8A6A2E', '#3F6B55', '#5D675F'], pbd: '1px solid #D9D4C5', pbdOn: '2px solid #3F6B55',
};

const seker: Theme = {
  id: 'seker',
  dark: false,
  screen: '#FFF8F1', surface: '#FFFFFF', track: '#FBE3D6', line: '#F3D9CB', nav: '#FFFFFF',
  text: '#3A2A2E', muted: '#6E5A5F', period: '#FF7E6E', fertile: '#6CC7B0', ovul: '#FFC94D', pms: '#B79CF0', onAccent: '#3A2A2E',
  head: "'Fredoka', system-ui, sans-serif", body: "'Nunito', system-ui, sans-serif",
  radius: 26, chipRadius: 999, btnRadius: 999, ringW: 18, cap: 'round', trackDash: 'none', iconW: 2.25,
  chipOn: ['#FF7E6E', '#3A2A2E', '#FF7E6E'], chipOff: ['#FFFFFF', '#3A2A2E', '#F3D9CB'],
  card: '#EEE6FD', cardText: '#3A2A2E', noteCard: '#FFF1C9', noteText: '#3A2A2E', toastBg: '#3A2A2E', toastText: '#FFFFFF',
  pbg: ['#FFE1DC', '#FFF1C9', '#FFE4EC', '#D8F3EA'], picon: ['#C24A3B', '#8A5A00', '#B2456B', '#2E7D68'], pbd: '1px solid transparent', pbdOn: '2px solid #3A2A2E',
};

export const THEMES: Record<ThemeId, Theme> = { ay, ada, seker };
export const THEME_ORDER: ThemeId[] = ['ay', 'ada', 'seker'];

export function cssVars(t: Theme): Record<string, string> {
  return {
    '--screen': t.screen,
    '--surface': t.surface,
    '--track': t.track,
    '--line': t.line,
    '--nav': t.nav,
    '--text': t.text,
    '--muted': t.muted,
    '--period': t.period,
    '--fertile': t.fertile,
    '--ovul': t.ovul,
    '--pms': t.pms,
    '--on-accent': t.onAccent,
    '--head': t.head,
    '--body': t.body,
    '--radius': `${t.radius}px`,
    '--chip-radius': `${t.chipRadius}px`,
    '--btn-radius': `${t.btnRadius}px`,
    '--chip-on-bg': t.chipOn[0],
    '--chip-on-fg': t.chipOn[1],
    '--chip-on-bd': t.chipOn[2],
    '--chip-off-bg': t.chipOff[0],
    '--chip-off-fg': t.chipOff[1],
    '--chip-off-bd': t.chipOff[2],
    '--card': t.card,
    '--card-text': t.cardText,
    '--note-card': t.noteCard,
    '--note-text': t.noteText,
    '--toast-bg': t.toastBg,
    '--toast-text': t.toastText,
    '--pbd': t.pbd,
    '--pbd-on': t.pbdOn,
  };
}

export function isThemeId(x: unknown): x is ThemeId {
  return x === 'ay' || x === 'ada' || x === 'seker';
}

export const THEME_STORAGE_KEY = 'dongu.theme';

/** Inline script that applies the saved theme before first paint (no flash). */
export function themeBootScript(): string {
  const vars = Object.fromEntries(THEME_ORDER.map((id) => [id, cssVars(THEMES[id])]));
  const meta = Object.fromEntries(THEME_ORDER.map((id) => [id, THEMES[id].screen]));
  return `(function(){try{var V=${JSON.stringify(vars)},M=${JSON.stringify(meta)};var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(!V[t])t='ay';var r=document.documentElement;r.dataset.theme=t;var v=V[t];for(var k in v)r.style.setProperty(k,v[k]);var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',M[t]);}catch(e){}})();`;
}
