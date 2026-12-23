'use client';
import { useEffect, useState } from 'react';
import { errorText, fmt } from '@/i18n';
import { advise, geocode, getCity, getWeather, locate, setCity, skyOf, type City, type Weather } from '@/lib/weather';
import { useApp } from './AppContext';

/** Weather, outfit advice with jokes, and the "hormone forecast" line. */
export type PhaseKey = keyof import('@/i18n').Strings['bulletin']['phase'];

export function WeatherCard({ phase, outside, onToggleOutside }: { phase: PhaseKey; outside?: boolean; onToggleOutside?: () => void }) {
  const { s, lang } = useApp();
  const [city, setCityState] = useState<City | undefined>(undefined);
  const [w, setW] = useState<Weather | undefined>();
  const [err, setErr] = useState<string | undefined>();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setCityState(getCity()), []);
  useEffect(() => {
    if (!city) return;
    let live = true;
    getWeather(city)
      .then((x) => live && setW(x))
      .catch(() => live && setErr(s.weather.error));
    return () => {
      live = false;
    };
  }, [city, s.weather.error]);

  const choose = (c: City) => {
    setCity(c);
    setCityState(c);
    setErr(undefined);
  };

  if (!city) {
    return (
      <section className="card" aria-label={s.weather.title}>
        <span className="card-title">{s.weather.title}</span>
        <span className="card-body">{s.weather.needLocation}</span>
        <div className="stack" style={{ marginTop: 6 }}>
          <button
            type="button"
            className="btn btn-ghost btn-small"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                choose(await locate());
              } catch (e) {
                setErr(errorText(s, e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {s.weather.useLocation}
          </button>
          <form
            className="row"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!q.trim()) return;
              setBusy(true);
              try {
                const c = await geocode(q, lang);
                if (c) choose(c);
                else setErr(s.weather.cityNotFound);
              } catch (e2) {
                setErr(errorText(s, e2));
              } finally {
                setBusy(false);
              }
            }}
          >
            <label className="sr-only" htmlFor="city">
              {s.weather.cityPlaceholder}
            </label>
            <input id="city" className="input" placeholder={s.weather.cityPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} />
            <button type="submit" className="btn btn-small" disabled={busy}>
              {s.weather.setCity}
            </button>
          </form>
          {err && <span className="error">{err}</span>}
        </div>
      </section>
    );
  }

  if (!w) {
    return (
      <section className="card" aria-label={s.weather.title}>
        <span className="card-title">{s.weather.title}</span>
        <span className="card-body">{err ?? s.weather.loading}</span>
      </section>
    );
  }

  const sky = skyOf(w);
  const tips = advise(w).slice(0, outside ? 3 : 2);
  return (
    <section className="card" aria-label={s.weather.title}>
      <span className="card-title">{s.bulletin.title}</span>
      <span className="card-body">
        {s.bulletin.sky[sky]} {s.bulletin.phase[phase]}
      </span>
      <hr className="sep" />
      <span className="card-title">
        {s.weather.title}
        {city.name ? ` · ${city.name}` : ''}
      </span>
      <span className="small" style={{ color: 'inherit', opacity: 0.85 }}>
        {fmt(s.weather.now, { temp: Math.round(w.temp), min: Math.round(w.min), max: Math.round(w.max) })} · {fmt(s.weather.rain, { p: Math.round(w.rain) })} ·{' '}
        {fmt(s.weather.wind, { w: Math.round(w.wind) })}
      </span>
      {outside && <span className="card-body" style={{ fontWeight: 700 }}>{s.weather.outsideOn}</span>}
      <ul className="card-body" style={{ margin: '4px 0 0', paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {tips.map((t) => (
          <li key={t.key}>{fmt(s.weather.advice[t.key], t.vars)}</li>
        ))}
      </ul>
      {onToggleOutside && (
        <label className="toggle" style={{ minHeight: 40 }}>
          <span className="card-body">{s.log.outside}</span>
          <input type="checkbox" checked={!!outside} onChange={onToggleOutside} />
        </label>
      )}
      <span className="small" style={{ color: 'inherit', opacity: 0.7 }}>
        {s.weather.source}
      </span>
    </section>
  );
}
