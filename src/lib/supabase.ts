'use client';
import { createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import { beforeReload } from './fresh';
import { PHOTO_ID, type Remote, type Row } from './vault';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const cloudConfigured = !!(URL && ANON);
export const supabaseUrl = URL;

/** Where the phone keeps her sign-in. Never rename it: every phone would be signed out by the next version. */
export const AUTH_KEY = 'dongu.auth';

let client: SupabaseClient | undefined;
export function sb(): SupabaseClient {
  if (!cloudConfigured) throw new Error('err.generic');
  if (!client) {
    const c = createClient(URL, ANON, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: AUTH_KEY },
      realtime: { params: { eventsPerSecond: 5 } },
    });
    client = c;
    // a new version doesn't reload the page while the sign-in is being renewed (see lib/fresh)
    beforeReload(() => c.auth.getSession());
  }
  return client;
}

/** everything that comes after this row, in the order of the pages */
const after = (r: { at: string; id: string }) => `updated_at.gt."${r.at}",and(updated_at.eq."${r.at}",id.gt.${r.id})`;
/** the private box for songs; see supabase/migrations/20261226000000_songs.sql */
const SONGS = 'songs';
const COLS = 'id, kind, iv, ct, deleted, updated_at';

export function supabaseRemote(coupleId: string, userId: string): Remote {
  return {
    async pull(since, without) {
      const out: Row[] = [];
      let at: { at: string; id: string } | null = null;
      for (;;) {
        // Rows that were saved together share a time, so the page break needs the id as well.
        let q = sb().from('records').select(COLS).eq('couple_id', coupleId).not('id', 'like', `${PHOTO_ID}%`).order('updated_at', { ascending: true }).order('id', { ascending: true }).limit(500);
        if (without?.size) q = q.not('kind', 'in', `(${[...without].join()})`);
        if (at) q = q.or(after(at));
        else if (since) q = q.gt('updated_at', since);
        const { data, error } = await q;
        if (error) throw new Error(error.message);
        out.push(...(data as Row[]));
        if (!data || data.length < 500) break;
        const last = data[data.length - 1] as Row;
        at = { at: last.updated_at, id: last.id };
      }
      return out;
    },
    async pullPhotos(from) {
      let q = sb().from('records').select(COLS).eq('couple_id', coupleId).like('id', `${PHOTO_ID}%`).order('updated_at', { ascending: true }).order('id', { ascending: true }).limit(6);
      if (from) q = q.or(after(from));
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return data as Row[];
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
    async check(last) {
      const { data: auth, error: gone } = await sb().auth.getSession();
      if (!auth.session) {
        if (gone && isAuthRetryableFetchError(gone)) throw new Error(gone.message); // no internet, that's all
        return 'out';
      }
      let { data, error, status } = await sb().rpc('couple_info');
      if (status === 401) {
        // The key may only have run out while the phone was asleep: renew it once
        // before saying that she's signed out.
        const again = await sb().auth.refreshSession();
        if (again.error && isAuthRetryableFetchError(again.error)) throw new Error(again.error.message);
        if (!again.data.session) return 'out';
        ({ data, error, status } = await sb().rpc('couple_info'));
        if (status === 401) return 'out';
      }
      if (error) throw new Error(error.message);
      if ((data as CoupleInfo[])[0]?.couple_id !== coupleId) return 'out';
      if (!last) return 'ok';
      const row = await sb().from('records').select('updated_at').eq('couple_id', coupleId).eq('id', last.id).maybeSingle();
      if (row.error) throw new Error(row.error.message);
      return row.data && row.data.updated_at >= last.at ? 'ok' : 'back';
    },
    async index() {
      const out: { id: string; at: string }[] = [];
      for (;;) {
        let q = sb().from('records').select('id, updated_at').eq('couple_id', coupleId).order('id', { ascending: true }).limit(1000);
        if (out.length) q = q.gt('id', out[out.length - 1].id);
        const { data, error } = await q;
        if (error) throw new Error(error.message);
        out.push(...data.map((r) => ({ id: r.id as string, at: r.updated_at as string })));
        if (data.length < 1000) return out;
      }
    },
    subscribe(onRow, onGap) {
      const ch = sb()
        .channel(`records:${coupleId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'records', filter: `couple_id=eq.${coupleId}` }, (p) => {
          const r = p.new as Row & { couple_id?: string };
          // Live messages have a size limit, and a photo that is over it arrives without its contents.
          if (r && r.id && (!r.iv || !r.ct)) onGap?.();
          else if (r && r.id) onRow({ id: r.id, kind: r.kind, iv: r.iv, ct: r.ct, deleted: r.deleted, updated_at: r.updated_at });
        })
        .subscribe();
      return () => {
        void sb().removeChannel(ch);
      };
    },
    async putFile(id, bytes) {
      const { error } = await sb().storage.from(SONGS).upload(`${coupleId}/${id}`, new Blob([bytes], { type: 'application/octet-stream' }), { contentType: 'application/octet-stream', cacheControl: '31536000' });
      // sent before, and the answer got lost: then it's there
      if (error && !/exists|duplicate/i.test(error.message)) throw new Error(error.message);
    },
    async getFile(id) {
      const { data, error } = await sb().storage.from(SONGS).download(`${coupleId}/${id}`);
      if (error) throw new Error(error.message);
      return new Uint8Array(await data.arrayBuffer());
    },
    async dropFile(id) {
      const { error } = await sb().storage.from(SONGS).remove([`${coupleId}/${id}`]);
      if (error) throw new Error(error.message);
    },
    async notifyPartner(signalId, kind = 'signal', h) {
      const { error } = await sb().functions.invoke('send-push', { body: { signalId, kind, h } });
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
