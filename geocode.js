// Geocoding provider adapter. The UI only calls searchPlaces(); the source can be swapped.
// Primary: Open-Meteo Geocoding API (no API key, CORS enabled, documented at open-meteo.com/en/docs/geocoding-api).
// Fallback: offline city list (data/cities.js). Results are validated before use.
import { searchCities } from '../data/cities.js';

export async function searchPlaces(query, { lang = 'en', signal } = {}) {
  const q = query.trim();
  const local = searchCities(q).map((c) => ({ ...c, source: 'offline-list' }));
  if (q.length < 2 || typeof navigator !== 'undefined' && navigator.onLine === false) return { results: local, online: false };
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=${lang}&format=json`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const remote = (json.results || []).map(validatePlace).filter(Boolean).map((p) => ({ ...p, source: 'open-meteo' }));
    return { results: remote.length ? remote : local, online: true };
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    return { results: local, online: false, error: e.message };
  }
}

export function validatePlace(r) {
  const latitude = Number(r?.latitude), longitude = Number(r?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  if (!r.timezone) return null;
  return { name: String(r.name || '').slice(0, 80), country: String(r.country || '').slice(0, 80), latitude, longitude, timeZone: String(r.timezone) };
}

/** Device geolocation as a promise with explicit error codes the UI can translate. */
export function getDeviceLocation(timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(Object.assign(new Error('unsupported'), { code: 'unsupported' }));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({
        name: '', country: '', latitude: p.coords.latitude, longitude: p.coords.longitude,
        accuracy: p.coords.accuracy, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, source: 'device',
      }),
      (err) => reject(Object.assign(new Error(err.message), { code: err.code === 1 ? 'denied' : err.code === 2 ? 'unavailable' : 'timeout' })),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 10 * 60 * 1000 },
    );
  });
}
