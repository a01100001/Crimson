// Weather from Open-Meteo (free, no key, no account). Only coordinates are
// sent; nothing about her cycle ever leaves the phone for this.

export interface Weather {
  temp: number;
  min: number;
  max: number;
  code: number; // WMO weather code
  wind: number; // max km/h today
  rain: number; // max precipitation probability %
  uv: number;
  fetchedAt: number;
}

export interface City {
  name: string;
  lat: number;
  lon: number;
}

export type Sky = 'sun' | 'cloud' | 'rain' | 'snow' | 'storm' | 'cold';
export type AdviceKey = 'rain' | 'drizzle' | 'wind' | 'cold' | 'chilly' | 'hot' | 'uv' | 'mild' | 'snow';

export function skyOf(w: Weather): Sky {
  const c = w.code;
  if (c >= 95) return 'storm';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || w.rain >= 60) return 'rain';
  if (w.max <= 6) return 'cold';
  if (c <= 1) return 'sun';
  return 'cloud';
}

/** Ordered outfit advice for the day. Pure, so it is unit-tested. */
export function advise(w: Weather): { key: AdviceKey; vars: Record<string, number> }[] {
  const out: { key: AdviceKey; vars: Record<string, number> }[] = [];
  const sky = skyOf(w);
  if (sky === 'snow') out.push({ key: 'snow', vars: {} });
  if (w.rain >= 50 || sky === 'rain' || sky === 'storm') out.push({ key: 'rain', vars: { p: Math.round(w.rain) } });
  else if (w.rain >= 25) out.push({ key: 'drizzle', vars: {} });
  if (w.wind >= 30) out.push({ key: 'wind', vars: { w: Math.round(w.wind) } });
  if (w.max <= 8) out.push({ key: 'cold', vars: { t: Math.round(w.max) } });
  else if (w.max <= 16) out.push({ key: 'chilly', vars: { t: Math.round(w.max) } });
  else if (w.max >= 28) out.push({ key: 'hot', vars: { t: Math.round(w.max) } });
  if (w.uv >= 6) out.push({ key: 'uv', vars: { uv: Math.round(w.uv) } });
  if (!out.length) out.push({ key: 'mild', vars: { t: Math.round(w.max) } });
  return out.slice(0, 3);
}

const CACHE = 'dongu.weather';
const CITY = 'dongu.city';
const TTL = 60 * 60 * 1000;

export function getCity(): City | undefined {
  try {
    const raw = localStorage.getItem(CITY);
    return raw ? (JSON.parse(raw) as City) : undefined;
  } catch {
    return undefined;
  }
}

export function setCity(c: City) {
  localStorage.setItem(CITY, JSON.stringify(c));
  localStorage.removeItem(CACHE);
}

export async function geocode(name: string, lang: string): Promise<City | undefined> {
  const u = new URL('https://geocoding-api.open-meteo.com/v1/search');
  u.searchParams.set('name', name.trim());
  u.searchParams.set('count', '1');
  u.searchParams.set('language', lang);
  const res = await fetch(u, { referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('err.generic');
  const j = (await res.json()) as { results?: { name: string; latitude: number; longitude: number }[] };
  const r = j.results?.[0];
  return r ? { name: r.name, lat: r.latitude, lon: r.longitude } : undefined;
}

export function locate(): Promise<City> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('err.generic'));
    navigator.geolocation.getCurrentPosition(
      // ~1 km precision is plenty for weather and shares less.
      (p) => resolve({ name: '', lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }),
      () => reject(new Error('err.generic')),
      { maximumAge: 3_600_000, timeout: 10_000 },
    );
  });
}

export function parseForecast(j: {
  current?: { temperature_2m?: number; weather_code?: number };
  daily?: {
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: (number | null)[];
    wind_speed_10m_max?: number[];
    uv_index_max?: (number | null)[];
    weather_code?: number[];
  };
}): Weather {
  const d = j.daily ?? {};
  return {
    temp: j.current?.temperature_2m ?? d.temperature_2m_max?.[0] ?? 0,
    min: d.temperature_2m_min?.[0] ?? 0,
    max: d.temperature_2m_max?.[0] ?? 0,
    code: d.weather_code?.[0] ?? j.current?.weather_code ?? 0,
    wind: d.wind_speed_10m_max?.[0] ?? 0,
    rain: d.precipitation_probability_max?.[0] ?? 0,
    uv: d.uv_index_max?.[0] ?? 0,
    fetchedAt: Date.now(),
  };
}

/** Did the last look at the sky, some time today, say rain? Nothing is fetched for this. */
export function isWet(now = new Date()): boolean {
  try {
    const w = JSON.parse(localStorage.getItem(CACHE) ?? 'null') as Weather | null;
    return !!w && new Date(w.fetchedAt).toDateString() === now.toDateString() && ['rain', 'storm'].includes(skyOf(w));
  } catch {
    return false;
  }
}

export async function getWeather(c: City): Promise<Weather> {
  try {
    const raw = localStorage.getItem(CACHE);
    if (raw) {
      const cached = JSON.parse(raw) as Weather & { lat: number; lon: number };
      if (cached.lat === c.lat && cached.lon === c.lon && Date.now() - cached.fetchedAt < TTL) return cached;
    }
  } catch {
    /* ignore */
  }
  const u = new URL('https://api.open-meteo.com/v1/forecast');
  u.searchParams.set('latitude', String(c.lat));
  u.searchParams.set('longitude', String(c.lon));
  u.searchParams.set('current', 'temperature_2m,weather_code');
  u.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,uv_index_max,weather_code');
  u.searchParams.set('timezone', 'auto');
  u.searchParams.set('forecast_days', '1');
  const res = await fetch(u, { referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('err.generic');
  const w = parseForecast(await res.json());
  localStorage.setItem(CACHE, JSON.stringify({ ...w, lat: c.lat, lon: c.lon }));
  return w;
}
