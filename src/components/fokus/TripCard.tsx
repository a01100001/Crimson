'use client';
// His side: Foküs asks whether something that happened should become a trip
// outside, and he can give him a piece of news of his own. Only his phone shows
// this; her phone only finds the trip in the garden.
import { useState } from 'react';
import { answer, NEWS_MAX, toAsk } from '@/lib/trips';
import { useFokus } from './useFokus';

export function TripCard() {
  const { s, vault, today, toast } = useFokus();
  const w = s.fokus.trip;
  const ask = toAsk(vault, today);
  const [news, setNews] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async (f: () => Promise<unknown>, done: string) => { setBusy(true); try { await f(); toast(done); } finally { setBusy(false); } };
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <span className="card-title">{w.title}</span>
      {ask && (
        <>
          <span className="card-body">{w.ask[ask.kind]}</span>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-small" disabled={busy} onClick={() => void go(() => answer(vault, ask.id, ask.kind, true), w.added)}>{w.add}</button>
            <button type="button" className="btn btn-small btn-ghost" disabled={busy} onClick={() => void go(() => answer(vault, ask.id, ask.kind, false), w.skipped)}>{w.skip}</button>
          </div>
        </>
      )}
      <form
        className="stack"
        style={{ gap: 8 }}
        onSubmit={(e) => {
          e.preventDefault();
          const t = news.trim();
          if (!t) return;
          void go(() => answer(vault, `news-${Date.now()}`, 'news', true, t), w.added).then(() => setNews(''));
        }}
      >
        <label className="field">
          <span className="label">{w.news}</span>
          <input className="input" dir="auto" maxLength={NEWS_MAX} placeholder={w.newsPh} value={news} onChange={(e) => setNews(e.target.value)} />
        </label>
        <span className="small">{w.newsSub}</span>
        <button type="submit" className="btn btn-small" disabled={busy || !news.trim()}>{w.newsGo}</button>
      </form>
    </div>
  );
}
