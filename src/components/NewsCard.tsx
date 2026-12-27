'use client';
import { useEffect, useState } from 'react';
import { SOURCE_NAME, type Line } from '@/lib/news';
import { isMorning, morningNews } from '@/lib/newsClient';
import { useApp } from './AppContext';

/** Two quiet lines before noon. Nothing at all when there is nothing new. */
export function NewsCard({ day }: { day: string }) {
  const { s } = useApp();
  const [items, setItems] = useState<Line[]>([]);
  useEffect(() => {
    if (!isMorning()) return;
    let live = true;
    void morningNews(day).then((l) => live && setItems(l));
    return () => {
      live = false;
    };
  }, [day]);
  if (!items.length || !isMorning()) return null;
  return (
    <section className="card news-card" aria-label={s.news.title}>
      <span className="label">{s.news.title}</span>
      {items.map((l) => (
        <a key={l.link} className="news-line" href={l.link} target="_blank" rel="noopener noreferrer">
          <span className="news-src">{SOURCE_NAME[l.src]}</span>
          <span className="news-title" lang="en" dir="ltr">
            {l.title}
          </span>
        </a>
      ))}
    </section>
  );
}
