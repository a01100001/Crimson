import type { ISODate } from './dates';

export type Role = 'tracker' | 'partner';
export type ThemeId = 'ay' | 'ada' | 'seker';

export type Flow = 'lek' | 'az' | 'orta' | 'yog';
export type Mucus = 'kuru' | 'yapiskan' | 'kremsi' | 'sulu' | 'yumurta';

/** One period. `end` is the last bleeding day (inclusive); missing while ongoing. */
export interface PeriodRecord {
  start: ISODate;
  end?: ISODate;
  /** not a period: her own settings (lib/sharing.ts), in the one record that has no start */
  own?: import('./sharing').OwnPrefs;
}

export interface DailyLog {
  date: ISODate;
  flow?: Flow;
  cramp?: number; // 0..4
  energy?: number; // 0..4
  sleep?: number; // 0..4
  symptoms?: string[];
  moods?: string[];
  mucus?: Mucus;
  note?: string;
  outside?: boolean; // "I'm out today": turns on outfit advice
}

/** Shared settings both partners can read (encrypted like everything else). */
export interface SharedPrefs {
  hitap: string; // how he addresses her, e.g. "sevgilim"
  herName: string;
  hisName: string;
  defaultCycle: number;
  defaultPeriod: number;
  luteal: number;
  partnerButtons: PartnerButton[];
  meterTarget: number;
  pill?: import('./pill').PillConfig;
  fokus?: FokusPrefs;
}

/** How much of Foküs she wants, and what he may show. Hers to change. */
export interface FokusPrefs {
  peek: 'off' | 'calm' | 'chatty';
  /** an occasional hello on the lock screen; the words never mention health */
  hello: boolean;
  /** he says that it is pill time; off = the neutral reminder text */
  pillVoice: boolean;
  /** Ata may see it when she logs "hot" */
  shareHot: boolean;
  /** the optional AI may answer what he has no line for; off until she turns it on */
  ai: boolean;
}
export const FOKUS_PREFS: FokusPrefs = { peek: 'calm', hello: true, pillVoice: true, shareHot: false, ai: false };

export interface PartnerButton {
  code: string;
  label: string; // empty = use the default text for `code`
  icon: IconName;
}

export type IconName = 'bottle' | 'choco' | 'heart' | 'moon' | 'tea' | 'blanket' | 'food' | 'pill' | 'film';

export interface LoveNote {
  text: string;
  when: 'pms' | 'period' | 'any';
}

export interface MoodMessage {
  mood: string; // key from PARTNER_MOODS
  text: string;
}

/**
 * Something one phone sends the other. `code` is a partner button code, or
 * one of: kiss, note (text = her note to him), stock (his shopping list has grown), sos, claim (rewardId set), wish
 * (text = what she would like changed in Foküs's house, sent after her yes).
 */
export interface Signal {
  code: string;
  label?: string;
  text?: string;
  rewardId?: string;
  at: string; // ISO timestamp
  from: Role;
  seenAt?: string;
  /** a wish that he has made come true */
  doneAt?: string;
}

/** A filled silhouette turns into a voucher he owes her. */
export interface Reward {
  round: number;
  earnedAt: string;
  category?: string; // she picks this
  rewardId?: string; // then the item comes at random
  seen?: string[]; // items already rolled for this reward
  rerolls: number; // re-rolls used (max 3)
  text?: string; // not from the catalogue: what he had put in the chest
  keptAt?: string;
  claimedAt?: string;
  paidAt?: string;
}

/** A reveal picture for the silhouette meter, uploaded by him. Encrypted like everything else. */
export interface Art {
  dataUrl: string; // small JPEG, resized on the phone
  addedAt: string;
}

/** One pill check-in (one per day). */
export interface Dose {
  date: ISODate;
  status: 'taken' | 'late' | 'missed';
  at?: string; // ISO time of the tap
  note?: string;
}

/**
 * One entry in the pill log. Never edited or deleted: a correction is a new
 * event, so the newest event of a day is its state and older ones are the trail.
 */
export interface DoseEvent {
  date: ISODate;
  status: 'taken' | 'late' | 'missed' | 'cleared';
  takenAt?: string; // ISO time the pill was actually taken (may differ from loggedAt when back-filled)
  loggedAt: string; // ISO time this entry was made
  source: 'tap' | 'edit' | 'backfill';
  note?: string;
}

/** One change to a dinner's menu, from either phone. The dish itself is the record's text; empty means taken off. */
export interface DishEntry { dinner: string; from: Role; replaces?: string }

/** One of them on one evening's page in the guest book; the sentence is the record's text. */
export interface PageEntry { dinner: string; from: Role; photos?: string[] }

/** The castle game: how far each of them has come, and what he has put in its last chest. */
export type CastleEntry = { what: 'progress'; of: Role; progress: import('@/game/castle').Progress } | { what: 'prize' };

/** An invitation to their own restaurant: he picks the evening, both write the menu, and they cook it themselves. */
export interface Dinner {
  date: ISODate;
  time: string;
  /** what he put on it before the envelope left; later changes are records of their own */
  menu: string[];
  /** the day on which the envelope turns up at Foküs's */
  arrives: ISODate;
}

export type RecordKind = 'period' | 'log' | 'prefs' | 'note' | 'moodmsg' | 'signal' | 'reward' | 'art' | 'doseEvent' | 'jokeState' | 'jokeAck' | 'fokusState' | 'fokusLine' | 'fokusGift' | 'fokusPack' | 'fokusImage' | 'fokusSong';

export interface RecordMap {
  period: PeriodRecord;
  log: DailyLog;
  prefs: SharedPrefs;
  note: LoveNote;
  moodmsg: MoodMessage;
  signal: Signal;
  reward: Reward;
  art: Art;
  doseEvent: DoseEvent;
  jokeState: import('./jokes').JokeState;
  /** written only by him: which round's heads-up he has seen */
  jokeAck: { round: number; lowRound?: number };
  /** what she has heard, been told and fed him */
  fokusState: import('@/fokus/brain').FokusState;
  /** a line Ata wrote for him */
  fokusLine: { key: string; text: string; at: string };
  /** a note from Ata that Foküs finds and hands over */
  fokusGift: { text: string; at: string; dinner?: Dinner; dish?: DishEntry; page?: PageEntry; iou?: { dinner: string; owes: Role; what: import('./book').Currency; n: number; paidAt?: string }; castle?: CastleEntry; cards?: import('./cards').CardsEntry; letter?: import('./letters').LetterEntry; evening?: import('./evenings').EveningEntry; /** what is in the bathroom cupboard, one thing at a time */ cupboard?: import('./cupboard').CupboardEntry; /** one line of the comfort guide */ comfort?: import('./comfort').ComfortEntry; /** the story in chapters: he has stopped it for now */ stopped?: boolean; /** his answer to "shall this be one of his trips outside?" */ trip?: import('./trips').TripEntry };
  /** names, family stories and lines that must never be in the public code */
  fokusPack: { names?: Record<string, string>; lines?: Record<string, string[]>; tales?: string; days?: import('@/fokus/pace').Days; cards?: import('@/games/cards/cards').CardWords; /** places she can walk to, and what she looks like there (fokus/walk) */ maps?: string; walker?: string; /** what the letter with the seal says, on her first day out there: his own words */ letter?: string; at: string };
  /** their own pictures for the hot button */
  fokusImage: { dataUrl: string; at: string; from: Role; film?: import('./films').FilmInfo; part?: string; /** which films she has found */ watched?: import('./filmWeek').Watched; /** the back of a blanket; no = which one */ knit?: import('./stitch').PictureFile & { no: number } };
  /** A record on his shelf: what it is; the sound is a file of its own. Before there was a shelf it was one song, in pieces. */
  fokusSong: { song: string; name: string; type: string; part: number; of: number; data: string; vinyl?: import('./vinyl').Vinyl };
}

/** Kinds that came after the first database setup. A server that has not been
 * updated yet refuses them, and that must never hold back a pill entry. */
export const LATER_KINDS: ReadonlySet<RecordKind> = new Set<RecordKind>(['fokusState', 'fokusLine', 'fokusGift', 'fokusPack', 'fokusImage', 'fokusSong']);
