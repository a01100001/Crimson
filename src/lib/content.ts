import type { Flow, Mucus, PartnerButton, SharedPrefs, IconName } from './types';

// Keys only; every label lives in src/i18n.
export const FLOWS: { key: Flow; size: number }[] = [
  { key: 'lek', size: 12 },
  { key: 'az', size: 16 },
  { key: 'orta', size: 20 },
  { key: 'yog', size: 24 },
];
export const SYMPTOMS = ['kramp', 'sis', 'bas', 'gogus', 'akne', 'uyku', 'yorgun', 'istah', 'bel', 'mide'] as const;
export const MOODS = ['sakin', 'hassas', 'sinirli', 'kaygi', 'odak', 'aglamakli', 'enerjik', 'mutlu', 'cuddly', 'romantic', 'hot', 'silly', 'proud', 'nostalgic', 'bored', 'lonely', 'jealous', 'overwhelmed', 'hangry', 'overit'] as const;
export const MUCUS: Mucus[] = ['kuru', 'yapiskan', 'kremsi', 'sulu', 'yumurta'];
export const PARTNER_MOODS = ['sinir', 'aglama', 'yorgun', 'agri', 'iyi'] as const;

/** Silhouette meter: what each gesture is worth and when he "owes" her. */
export const POINTS = { kiss: 1, note: 3 } as const;
export const DEFAULT_METER_TARGET = 30;

export const ICONS: Record<IconName, string> = {
  bottle: 'M8 7h8a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z M10 7V4h4v3 M8 12h8 M8 15.5h8',
  choco: 'M6 3h12v18H6z M6 9h12 M6 15h12 M12 3v18',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  tea: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16 M9 3c0 1.5 1 1.5 1 3 M12.5 3c0 1.5 1 1.5 1 3',
  blanket: 'M4 6h16v9a3 3 0 0 1-3 3H4z M4 11h16 M8 18v3',
  food: 'M4 13h16a8 8 0 0 1-16 0z M12 4v5 M8 6v3 M16 6v3',
  pill: 'M9.5 4.5a5 5 0 0 1 7 7l-5 5a5 5 0 0 1-7-7z M7 9.5l7 7',
  film: 'M4 5h16v14H4z M8 5v14 M16 5v14 M4 9h4 M4 15h4 M16 9h4 M16 15h4',
};

export const NAV_ICONS = {
  today: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z',
  calendar: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M4 10h16 M8 3v4 M16 3v4',
  log: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M12 9v6 M9 12h6',
  us: ICONS.heart,
  fokus: 'M4.5 3.5l3.2 5.2a9 9 0 0 1 8.6 0l3.2-5.2.8 8.8c0 4.6-4.2 8.2-8.3 8.2s-8.3-3.6-8.3-8.2z M9 13h.01 M15 13h.01 M11 16.5h2',
  door: 'M6 21V5a1.500 1.500 0 0 1 1.500-1.500h9a1.500 1.500 0 0 1 1.500 1.500v16 M3.500 21h17 M14.500 12.500h.01',
  games: 'M4.5 7.5l8-2.6a1 1 0 0 1 1.3.6l4 12a1 1 0 0 1-.7 1.3l-8 2.6a1 1 0 0 1-1.200-.6l-4-12a1 1 0 0 1 .6-1.300z M15.500 5.500l3.500.800a1 1 0 0 1 .8 1.200l-1.800 8 M9.300 10.500c1.500-1.500 3.600.3 2.300 2.600-2.500.2-3.800-1.400-2.300-2.600z',
  settings: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6A7 7 0 0 0 19 12z',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12 M18 6L6 18',
  plus: 'M12 5v14 M5 12h14',
  trash: 'M5 7h14 M10 7V4h4v3 M7 7l1 13h8l1-13',
};

export const DEFAULT_BUTTONS: PartnerButton[] = [
  { code: 'su', label: '', icon: 'bottle' },
  { code: 'cik', label: '', icon: 'choco' },
  { code: 'sar', label: '', icon: 'heart' },
  { code: 'yal', label: '', icon: 'moon' },
];

export function defaultPrefs(): SharedPrefs {
  return {
    hitap: 'habibti',
    herName: 'Rima',
    hisName: 'Ata',
    defaultCycle: 28,
    defaultPeriod: 5,
    luteal: 14,
    partnerButtons: DEFAULT_BUTTONS,
    meterTarget: DEFAULT_METER_TARGET,
  };
}

/** Stable pick for a given day, so the same line stays all day. */
export function pickForDay<T>(items: readonly T[], day: string, salt = ''): T | undefined {
  if (!items.length) return undefined;
  let h = 0;
  for (const ch of day + salt) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return items[h % items.length];
}

// The one name people see. Storage keys, cache names and the calendar feed's ids
// still start with "dongu": renaming those would sign both phones out, lose what
// is only on the phone and double the events in the calendar.
export const APP_NAME = 'Crimson';
export const DISGUISES = {
  none: { name: APP_NAME, short: APP_NAME, icon: 'paw' },
  notes: { name: 'Notes', short: 'Notes', icon: 'notes' },
  weather: { name: 'Weather', short: 'Weather', icon: 'weather' },
} as const;
export type DisguiseId = keyof typeof DISGUISES;
export function isDisguise(x: unknown): x is DisguiseId {
  return x === 'none' || x === 'notes' || x === 'weather';
}
