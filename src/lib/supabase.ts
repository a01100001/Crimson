'use client';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Remote, Row } from './vault';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const cloudConfigured = !!(URL && ANON);
export const supabaseUrl = URL;

let client: SupabaseClient | undefined;
export function sb(): SupabaseClient {
  if (!cloudConfigured) throw new Error('err.generic');
  client ??= createClient(URL, ANON, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'dongu.auth' },
    realtime: { params: { eventsPerSecond: 5 } },
  });
  return client;
}

const COLS = 'id, kind, iv, ct, deleted, updated_at';

export function supabaseRemote(coupleId: string, userId: string): Remote {
  return {
    async pull(since) {
      const out: Row[] = [];
      let cursor = since;
      for (;;) {
        let q = sb().from('records').select(COLS).eq('couple_id', coupleId).order('updated_at', { ascending: true }).limit(500);
        if (cursor) q = q.gt('updated_at', cursor);
        const { data, error } = await q;
        if (error) throw new Error(error.message);
        out.push(...(data as Row[]));
        if (!data || data.length < 500) break;
        cursor = (data[data.length - 1] as Row).updated_at;
      }
      return out;
    },
    async push(rows) {
      if (!rows.length) return [];
      const { data, error } = await sb()
        .from('records')
        .upsert(
          rows.map((r) => ({ couple_id: coupleId, id: r.id, kind: r.kind, iv: r.iv, ct: r.ct, deleted: r.deleted, author: userId })),
          { onConflict: 'couple_id,id' },
        )
        .select(COLS);
      if (error) throw new Error(error.message);
      return data as Row[];
    },
    subscribe(onRow) {
      const ch = sb()
        .channel(`records:${coupleId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'records', filter: `couple_id=eq.${coupleId}` }, (p) => {
          const r = p.new as Row & { couple_id?: string };
          if (r && r.id) onRow({ id: r.id, kind: r.kind, iv: r.iv, ct: r.ct, deleted: r.deleted, updated_at: r.updated_at });
        })
        .subscribe();
      return () => {
        void sb().removeChannel(ch);
      };
    },
    async notifyPartner(signalId, kind = 'signal') {
      const { error } = await sb().functions.invoke('send-push', { body: { signalId, kind } });
      if (error) throw new Error(error.message);
    },
  };
}

export interface CoupleInfo {
  couple_id: string;
  salt: string;
  check_iv: string;
  check_ct: string;
  invite_code: string | null;
  feed_token: string;
  my_role: 'tracker' | 'partner';
  member_count: number;
}

export async function coupleInfo(): Promise<CoupleInfo | null> {
  const { data, error } = await sb().rpc('couple_info');
  if (error) throw new Error(error.message);
  return (data as CoupleInfo[])[0] ?? null;
}
