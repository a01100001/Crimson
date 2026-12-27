'use client';
// Morning headlines on the phone: asked once a morning, kept for the day, and
// never shown again on a later day. Her switch in Settings turns it all off.
import { lines, type Line, type NewsPayload } from './news';
import { cloudConfigured, sb } from './supabase';

const KEY = 'dongu.news';
const OFF = 'dongu.news.off';
const RETRY = 30 * 60 * 1000;

interface Store {
  day: string;
  lines: Line[];
  tried: number;
  seen: string[]; // links shown on earlier days, newest last
}

export function newsOn(): boolean {
  try {
    return localStorage.getItem(OFF) !== '1';
  } catch {
    return true;
  }
}

export function setNews(on: boolean) {
  try {
    if (on) localStorage.removeItem(OFF);
    else localStorage.setItem(OFF, '1');
  } catch {
    /* private mode */
  }
}

/** Before noon only. */
export function isMorning(d = new Date()): boolean {
  return d.getHours() >= 4 && d.getHours() < 12;
}

function load(): Store | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : undefined;
  } catch {
    return undefined;
  }
}

function save(st: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch {
    /* full or private */
  }
}

export async function morningNews(day: string, now = Date.now()): Promise<Line[]> {
  if (!newsOn() || !cloudConfigured) return [];
  let st = load();
  if (st && st.day !== day) st = { day, lines: [], tried: 0, seen: [...st.seen, ...st.lines.map((l) => l.link)].slice(-80) };
  st ??= { day, lines: [], tried: 0, seen: [] };
  if (st.lines.length || now - st.tried < RETRY) return st.lines;
  st.tried = now;
  save(st);
  try {
    const { data } = await sb().auth.getSession();
    const token = data.session?.access_token;
    if (!token) return [];
    const res = await fetch('/news', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    if (!res.ok) return [];
    st.lines = lines((await res.json()) as NewsPayload, now, st.seen);
    save(st);
    return st.lines;
  } catch {
    return [];
  }
}
