'use client';
import { useEffect, useState } from 'react';
import { errorText, fmt } from '@/i18n';
import { advise, geocode, getCity, getWeather, locate, setCity, skyOf, type City, type Sky, type Weather } from '@/lib/weather';
import { useApp } from './AppContext';

/** Small animated sky: spinning sun, drifting clouds, falling rain/snow, a flash for storms. */
function SkyArt({ sky }: { sky: Sky }) {
  const cloud = (cls: string, x: number, y: number, k = 1) => (
    <g className={cls} transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M10 30a12 12 0 0 1 4-23a16 16 0 0 1 30 4a10 10 0 0 1 2 19z" fill="var(--surface)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
    </g>
  );
  const drops = (char: 'rain' | 'snow') =>
    [14, 26, 38, 50].map((x, i) =>
      char === 'rain' ? (
        <line key={x} className="sky-drop" style={{ animationDelay: `${i * 0.18}s` }} x1={x} y1="44" x2={x - 3} y2="52" stroke="var(--fertile)" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <circle key={x} className="sky-flake" style={{ animationDelay: `${i * 0.35}s` }} cx={x} cy="46" r="2.6" fill="currentColor" />
      ),
    );
  return (
    <svg className={`sky-art sky-${sky}`} viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
      {(sky === 'sun' || sky === 'cloud') && (
        <g className="sky-sun">
          <circle cx="40" cy="22" r="10" fill="var(--ovul)" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="40" y1="5" x2="40" y2="9" stroke="var(--ovul)" strokeWidth="3" strokeLinecap="round" transform={`rotate(${a} 40 22)`} />
          ))}
        </g>
      )}
      {sky !== 'sun' && cloud('sky-cloud', 4, 12)}
      {sky === 'cloud' && cloud('sky-cloud sky-cloud2', 22, 26, 0.6)}
      {sky === 'rain' && drops('rain')}
      {(sky === 'snow' || sky === 'cold') && drops('snow')}
      {sky === 'storm' && <path className="sky-bolt" d="M32 40l-6 10h6l-4 10l12-14h-7l5-6z" fill="var(--ovul)" />}
    </svg>
  );
}

/** Weather, outfit advice with jokes, and the "hormone forecast" line. */
export type PhaseKey = keyof import('@/i18n').Strings['bulletin']['phase'];

export function WeatherCard({ phase, outside, onToggleOutside }: { /** without one there's only the sky: no forecast of hers */ phase?: PhaseKey; outside?: boolean; onToggleOutside?: () => void }) {
  const { s, lang, meta } = useApp();
  // The usual lines are written to her; his phone has its own set.
  const words = meta.role === 'tracker' ? { bulletin: s.bulletin.phase, advice: s.weather.advice, outsideOn: s.weather.outsideOn } : s.partnerWords;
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
  const place = `${s.weather.title}${city.name ? ` · ${city.name}` : ''}`;
  const tips = advise(w).slice(0, outside ? 3 : 2);
  return (
    <section className="card weather-card" aria-label={s.weather.title}>
      <div className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
        <div className="stack grow" style={{ gap: 4 }}>
          <span className="card-title">{phase ? s.bulletin.title : place}</span>
          <span className="card-body">
            {s.bulletin.sky[sky]} {phase && words.bulletin[phase]}
          </span>
        </div>
        <SkyArt sky={sky} />
      </div>
      {phase && <hr className="sep" />}
      {phase && <span className="card-title">{place}</span>}
      <span className="small" style={{ color: 'inherit', opacity: 0.85 }}>
        {fmt(s.weather.now, { temp: Math.round(w.temp), min: Math.round(w.min), max: Math.round(w.max) })} · {fmt(s.weather.rain, { p: Math.round(w.rain) })} ·{' '}
        {fmt(s.weather.wind, { w: Math.round(w.wind) })}
      </span>
      {outside && <span className="card-body" style={{ fontWeight: 700 }}>{words.outsideOn}</span>}
      <ul className="card-body" style={{ margin: '4px 0 0', paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {tips.map((t) => (
          <li key={t.key}>{fmt(words.advice[t.key], t.vars)}</li>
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
