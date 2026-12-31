'use client';
// Server side of pill reminders: reminder rows (time, offsets, pill-free days)
// and "checked in today" marks. Nothing here says what the reminder is for.
import { todayLocal, type ISODate } from './dates';
import { skipDates, type PillConfig } from './pill';
import { sb } from './supabase';

export async function syncPillReminders(userId: string, cfg: PillConfig, label: string): Promise<void> {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul';
  const skips = skipDates(cfg, todayLocal());
  const base = { user_id: userId, label, local_time: cfg.time, tz, offset_days: 0, skip_dates: skips };
  const rows = [
    { ...base, kind: 'pill', offset_minutes: 0, enabled: cfg.enabled && cfg.remind !== false },
    { ...base, kind: 'pill_nudge', offset_minutes: Math.max(15, Math.min(720, cfg.nudgeAfter ?? 60)), enabled: cfg.enabled && (cfg.nudgeAfter ?? 60) > 0 },
    { ...base, kind: 'pill_partner', offset_minutes: Math.max(15, Math.min(720, cfg.partnerAfter ?? 180)), enabled: cfg.enabled && !!cfg.partnerAlert },
  ];
  // Keep reminding until she checks in: rides on the follow-up row.
  const every = Math.max(0, Math.min(240, cfg.repeatEvery ?? 30));
  const max = Math.max(0, Math.min(8, cfg.repeatMax ?? 4));
  const withRepeat = rows.map((r) => (r.kind === 'pill_nudge' ? { ...r, repeat_minutes: every >= 15 ? every : 0, repeat_max: every >= 15 ? max : 0 } : r));
  let { error } = await sb().from('reminders').upsert(withRepeat, { onConflict: 'user_id,kind', defaultToNull: false });
  // A server without the repeat columns yet still gets the reminders themselves.
  if (error) ({ error } = await sb().from('reminders').upsert(rows, { onConflict: 'user_id,kind', defaultToNull: false }));
  if (error) throw new Error(error.message);
  localStorage.setItem('dongu.pillSync', todayLocal());
}

export function pillSyncedToday(): boolean {
  try {
    return localStorage.getItem('dongu.pillSync') === todayLocal();
  } catch {
    return false;
  }
}

const OWED = 'dongu.checkOwed';

/** Today's "checked in" mark that couldn't reach the server (no internet, server
 * asleep). Without it the server would still send the follow-up reminder, or
 * tell him that she hasn't taken it, though the pill is in her log. */
export function oweCheck(date: ISODate, on: boolean): void {
  try {
    localStorage.setItem(OWED, JSON.stringify({ date, on }));
  } catch {
    /* nothing more to do */
  }
}

/** Sends the owed mark once the server can be reached. Only today's matters. */
export async function settleCheck(): Promise<void> {
  let owed: { date: ISODate; on: boolean } | undefined;
  try {
    owed = JSON.parse(localStorage.getItem(OWED) ?? 'null') ?? undefined;
  } catch {
    owed = undefined;
  }
  if (!owed) return;
  if (owed.date !== todayLocal()) return void localStorage.removeItem(OWED);
  await markChecked(owed.date, owed.on);
  if (localStorage.getItem(OWED) === JSON.stringify(owed)) localStorage.removeItem(OWED);
}

export async function markChecked(date: ISODate, on: boolean): Promise<void> {
  if (on) {
    const { error } = await sb().from('pill_checks').upsert({ local_date: date }, { onConflict: 'user_id,local_date', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  } else {
    await sb().from('pill_checks').delete().eq('local_date', date);
  }
}
