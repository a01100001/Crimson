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
  const { error } = await sb().from('reminders').upsert(rows, { onConflict: 'user_id,kind', defaultToNull: false });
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

export async function markChecked(date: ISODate, on: boolean): Promise<void> {
  if (on) {
    const { error } = await sb().from('pill_checks').upsert({ local_date: date }, { onConflict: 'user_id,local_date', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  } else {
    await sb().from('pill_checks').delete().eq('local_date', date);
  }
}
