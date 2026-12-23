'use client';
import { addDays } from './dates';
import type { Prediction } from './cycle';
import { sb } from './supabase';

export interface CalShare {
  on: boolean;
  periodTitle: string;
  pmsTitle: string;
  fertile: boolean;
  fertileTitle: string;
}

const KEY = 'dongu.calshare';

export function getCalShare(): CalShare {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as CalShare;
  } catch {
    /* ignore */
  }
  return { on: false, periodTitle: 'Quiet days', pmsTitle: 'Slow week', fertile: false, fertileTitle: 'Note' };
}

export function setCalShare(c: CalShare) {
  localStorage.setItem(KEY, JSON.stringify(c));
}

export interface ShareEvent {
  id: string;
  kind: 'period' | 'pms' | 'fertile';
  title: string;
  starts_on: string;
  ends_on: string;
}

export function buildShareEvents(p: Prediction, c: CalShare, cycles = 4): ShareEvent[] {
  if (!p.nextStart || !p.pms) return [];
  const out: ShareEvent[] = [];
  const step = Math.round(p.avgCycle);
  const pmsLen = p.pmsLead;
  for (let i = 0; i < cycles; i++) {
    const start = addDays(p.nextStart, i * step);
    out.push({ id: `p${i}`, kind: 'period', title: c.periodTitle, starts_on: start, ends_on: addDays(start, p.periodLength - 1) });
    const pmsStart = i === 0 ? p.pms.start : addDays(start, -pmsLen);
    out.push({ id: `s${i}`, kind: 'pms', title: c.pmsTitle, starts_on: pmsStart, ends_on: addDays(start, -1) });
    if (c.fertile && p.fertile) {
      const shift = i * step;
      out.push({ id: `f${i}`, kind: 'fertile', title: c.fertileTitle, starts_on: addDays(p.fertile.start, shift), ends_on: addDays(p.fertile.end, shift) });
    }
  }
  return out;
}

/** Replaces the shared events. Called when predictions change while sharing is on. */
export async function publishEvents(coupleId: string, events: ShareEvent[]): Promise<void> {
  const del = await sb().from('calendar_events').delete().eq('couple_id', coupleId);
  if (del.error) throw new Error(del.error.message);
  if (!events.length) return;
  const { error } = await sb().from('calendar_events').insert(events.map((e) => ({ ...e, couple_id: coupleId })));
  if (error) throw new Error(error.message);
}
