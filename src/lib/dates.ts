// Date helpers that work on local calendar days ("YYYY-MM-DD") and never
// drift across DST changes: every calculation happens in UTC.

export type ISODate = string; // YYYY-MM-DD

const DAY = 86_400_000;

export function toUTC(d: ISODate): number {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day);
}

export function fromUTC(ms: number): ISODate {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d: ISODate, n: number): ISODate {
  return fromUTC(toUTC(d) + n * DAY);
}

/** b - a in whole days */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b) - toUTC(a)) / DAY);
}

export function todayLocal(now: Date = new Date()): ISODate {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidDate(d: unknown): d is ISODate {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  return fromUTC(toUTC(d)) === d;
}

export function inRange(d: ISODate, start: ISODate, end: ISODate): boolean {
  const t = toUTC(d);
  return t >= toUTC(start) && t <= toUTC(end);
}

export function weekdayMon0(d: ISODate): number {
  // 0 = Monday ... 6 = Sunday
  return (new Date(toUTC(d)).getUTCDay() + 6) % 7;
}


export function monthGrid(year: number, month0: number): (ISODate | null)[] {
  const first = fromUTC(Date.UTC(year, month0, 1));
  const days = new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
  const lead = weekdayMon0(first);
  const cells: (ISODate | null)[] = Array(lead).fill(null);
  for (let i = 0; i < days; i++) cells.push(addDays(first, i));
  while (cells.length % 7) cells.push(null);
  return cells;
}
