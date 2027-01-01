// Pure helpers used by the edge functions (and unit-tested in Node).

export type PushKind = 'signal' | 'gift' | 'sos' | 'claim' | 'reminder' | 'jokes' | 'fokus' | 'test';
export const PARTNER_PUSH_KINDS: PushKind[] = ['signal', 'gift', 'sos', 'claim', 'jokes'];

/** What travels through the push service. Deliberately contains no health data. */
export interface PushPayload {
  k: PushKind;
  l?: string; // neutral label chosen by the user, e.g. "Küçük bir hatırlatma"
  /** her own pill reminder: her phone may show that it is pill time, if she wants that */
  p?: 'pill' | 'nudge';
  /** an opaque code that only the two phones can read; to the server it is noise */
  h?: string;
}

/** What goes to the other phone. Anything that doesn't look like a code is left out. */
export function partnerPayload(kind: PushKind, h: unknown): PushPayload {
  return { k: kind, ...(typeof h === 'string' && /^[0-9a-f]{32}$/.test(h) ? { h } : {}) };
}

/** What a reminder carries. The heads-up to the partner stays unmarked. */
export function reminderPayload(kind: ReminderKind, label: string): PushPayload {
  return { k: 'reminder', l: label, ...(kind === 'pill' ? { p: 'pill' as const } : kind === 'pill_nudge' ? { p: 'nudge' as const } : {}) };
}

/** A hello that is more than two hours late is not worth sending. */
export const HELLO_LATE_MS = 2 * 3_600_000;

export type ReminderKind = 'daily' | 'period_soon' | 'pms_soon' | 'pill' | 'pill_nudge' | 'pill_partner';
export interface ReminderRow {
  id: string;
  user_id: string;
  kind: ReminderKind;
  label: string;
  local_time: string; // HH:MM[:SS]
  tz: string;
  offset_days: number;
  offset_minutes?: number;
  skip_dates?: string[];
  enabled: boolean;
  last_sent_on: string | null;
  /** pill_nudge only: send again this often until she checks in (0 or missing = once) */
  repeat_minutes?: number | null;
  /** how many more times at most, after the first */
  repeat_max?: number | null;
  last_sent_at?: string | null;
  /** sent on last_sent_on so far */
  sent_count?: number | null;
}

export interface EventRow {
  kind: 'period' | 'pms' | 'fertile';
  starts_on: string;
}

/** Local calendar date, hour and minute for a time zone. */
export function localParts(now: Date, tz: string): { date: string; hour: number; minute: number } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  } catch {
    return localParts(now, 'Europe/Istanbul');
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')), minute: Number(get('minute')) };
}

export function addDaysISO(d: string, n: number): string {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, day + n)).toISOString().slice(0, 10);
}

/** The run happens every 15 minutes; a reminder can fire within this window after its time. */
export const WINDOW_MIN = 45;

/**
 * Should this reminder fire in the current run?
 * - once per local day, from its time (plus offset_minutes) for up to WINDOW_MIN minutes
 * - never on skip_dates (pill-free days)
 * - period_soon / pms_soon only when a matching event starts offset_days from today
 * - pill reminders stop once she has checked in today
 */
/** The follow-up again, if she still hasn't checked in: every repeat_minutes, repeat_max more times at most. */
export function repeatDue(r: ReminderRow, now: Date, checkedToday: boolean): boolean {
  if (r.kind !== 'pill_nudge' || checkedToday || !r.enabled) return false;
  const every = r.repeat_minutes ?? 0;
  const max = r.repeat_max ?? 0;
  if (every < 15 || max < 1 || !r.last_sent_at) return false;
  if ((r.sent_count ?? 1) > max) return false;
  return now.getTime() - new Date(r.last_sent_at).getTime() >= every * 60_000 - 60_000; // a minute's slack for the 15-minute runs
}

export function isDue(r: ReminderRow, now: Date, events: EventRow[], checkedToday = false): { due: boolean; localDate: string; again?: boolean } {
  const { date, hour, minute } = localParts(now, r.tz);
  const [hh, mm] = r.local_time.split(':').map(Number);
  const target = hh * 60 + (mm || 0) + (r.kind.startsWith('pill') ? r.offset_minutes ?? 0 : 0);
  const cur = hour * 60 + minute;
  const no = { due: false, localDate: date };
  if (!r.enabled || (r.skip_dates ?? []).includes(date)) return no;
  if (r.last_sent_on === date) return { due: repeatDue(r, now, checkedToday), localDate: date, again: true };
  if (cur < target || cur >= target + WINDOW_MIN) return no;
  if (r.kind === 'daily') return { due: true, localDate: date };
  if (r.kind === 'pill' || r.kind === 'pill_nudge' || r.kind === 'pill_partner') return { due: !checkedToday, localDate: date };
  const want = addDaysISO(date, r.offset_days);
  const kind = r.kind === 'period_soon' ? 'period' : 'pms';
  return { due: events.some((e) => e.kind === kind && e.starts_on === want), localDate: date };
}

/** Tiny in-memory rate limit check: at most `max` signals in the window. */
export function withinRate(timestamps: string[], now: Date, max = 20, windowMs = 3_600_000): boolean {
  const since = now.getTime() - windowMs;
  return timestamps.filter((t) => new Date(t).getTime() >= since).length < max;
}

export function isGoneStatus(status: number | undefined): boolean {
  return status === 404 || status === 410;
}

// FOKUS_AI_REASONING (optional: none, low, medium or high) asks a thinking
// model to think less, so its words fit the small answer Foküs allows.
// Ollama's cloud models all think; set it to none there. Unset: nothing sent.
export function reasoningFor(effort: string | undefined): { reasoning_effort?: string } {
  const e = (effort ?? '').trim().toLowerCase();
  return ['none', 'low', 'medium', 'high'].includes(e) ? { reasoning_effort: e } : {};
}
