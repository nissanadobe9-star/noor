// Shared helpers that combine settings + domain calculations for UI modules.
import { getState } from './store.js';
import { computePrayerTimes, nextPrayer, currentPrayer, ymdInZone, PRAYER_ORDER } from '../domain/prayer.js';
import { toHijri } from '../domain/hijri.js';

export const loc = () => getState().location;
export const hasLocation = () => !!getState().location;

export function prayerOptions() {
  const p = getState().prayer;
  return { method: p.method, asr: p.asr, adjustments: p.adjustments || {} };
}

export function locParams() {
  const l = loc();
  return l ? { latitude: l.latitude, longitude: l.longitude, timeZone: l.timeZone } : null;
}

export function timesForDate(date = new Date()) {
  const l = locParams(); if (!l) return null;
  const { year, month, day } = ymdInZone(date, l.timeZone);
  return computePrayerTimes({ ...l, ...prayerOptions(), year, month, day });
}
export function timesForYMD(year, month, day) {
  const l = locParams(); if (!l) return null;
  return computePrayerTimes({ ...l, ...prayerOptions(), year, month, day });
}
export function next(now = new Date(), includeSunrise = false) {
  const l = locParams(); if (!l) return null;
  return nextPrayer(now, l, { ...prayerOptions(), includeSunrise });
}
export function current(now = new Date()) {
  const l = locParams(); if (!l) return null;
  return currentPrayer(now, l, prayerOptions());
}
export function todayKey(now = new Date()) {
  return ymdInZone(now, loc()?.timeZone || undefined).key;
}
export function hijriToday(now = new Date()) {
  return toHijri(now, { adjust: getState().hijriAdjust || 0, timeZone: loc()?.timeZone || 'UTC' });
}
export { PRAYER_ORDER };
