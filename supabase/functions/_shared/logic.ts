// Pure helpers used by the edge functions (and unit-tested in Node).

export type PushKind = 'signal' | 'gift' | 'sos' | 'claim' | 'reminder';
export const PARTNER_PUSH_KINDS: PushKind[] = ['signal', 'gift', 'sos', 'claim'];

/** What travels through the push service. Deliberately contains no health data. */
export interface PushPayload {
  k: PushKind;
  l?: string; // neutral label chosen by the user, e.g. "Küçük bir hatırlatma"
}

export interface ReminderRow {
  id: string;
  user_id: string;
  kind: 'daily' | 'period_soon' | 'pms_soon';
  label: string;
  local_time: string; // HH:MM[:SS]
  tz: string;
  offset_days: number;
  enabled: boolean;
  last_sent_on: string | null;
}

export interface EventRow {
  kind: 'period' | 'pms' | 'fertile';
  starts_on: string;
}

/** Local calendar date and hour for a time zone, e.g. ("2026-12-23", 9). */
export function localParts(now: Date, tz: string): { date: string; hour: number } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  } catch {
    return localParts(now, 'Europe/Istanbul');
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
}

export function addDaysISO(d: string, n: number): string {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, day + n)).toISOString().slice(0, 10);
}

/**
 * Should this reminder fire in the current hourly run?
 * - fires once per local day, in the hour of local_time
 * - period_soon / pms_soon only when a matching event starts offset_days from today
 */
export function isDue(r: ReminderRow, now: Date, events: EventRow[]): { due: boolean; localDate: string } {
  const { date, hour } = localParts(now, r.tz);
  const wantHour = Number(r.local_time.slice(0, 2));
  if (!r.enabled || hour !== wantHour || r.last_sent_on === date) return { due: false, localDate: date };
  if (r.kind === 'daily') return { due: true, localDate: date };
  const target = addDaysISO(date, r.offset_days);
  const kind = r.kind === 'period_soon' ? 'period' : 'pms';
  return { due: events.some((e) => e.kind === kind && e.starts_on === target), localDate: date };
}

/** Tiny in-memory rate limit check: at most `max` signals in the window. */
export function withinRate(timestamps: string[], now: Date, max = 20, windowMs = 3_600_000): boolean {
  const since = now.getTime() - windowMs;
  return timestamps.filter((t) => new Date(t).getTime() >= since).length < max;
}

export function isGoneStatus(status: number | undefined): boolean {
  return status === 404 || status === 410;
}
