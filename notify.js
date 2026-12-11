// Reminder scheduler. HONEST LIMITATION: browsers cannot reliably fire local notifications at an exact
// time while the app is fully closed (Notification Triggers / background timers are not broadly supported;
// true background delivery needs Web Push with a server). This scheduler works while NOOR is open or
// running in the background as an installed PWA, and shows an in-app toast as fallback.
import { getState } from './store.js';
import { t } from './i18n.js';
import { toast } from './dom.js';
import { timesForDate, todayKey } from './context.js';
import { OBLIGATORY } from '../domain/prayer.js';

export const support = () => ({ notifications: typeof Notification !== 'undefined', serviceWorker: 'serviceWorker' in navigator });
export const permission = () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

export async function requestPermission() {
  if (typeof Notification === 'undefined') return 'unsupported';
  try { return await Notification.requestPermission(); } catch { return Notification.permission; }
}

async function show(title, body, tag) {
  try {
    if (permission() === 'granted') {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg?.showNotification) return reg.showNotification(title, { body, tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', lang: getState().language });
      new Notification(title, { body, tag, icon: '/icons/icon-192.png' });
    } else toast(`${title}: ${body}`);
  } catch { toast(`${title}: ${body}`); }
}

const fired = new Set();
const hhmm = (d, tz) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);

/** Compute which reminders are due for `now`. Pure + testable. */
export function dueReminders(now, settings, times, tz) {
  const n = settings.notifications; if (!n.enabled) return [];
  const out = []; const clock = hhmm(now, tz); const day = todayKey(now);
  for (const p of OBLIGATORY) {
    if (!n.prayer[p] || !times?.[p]) continue;
    const when = new Date(times[p].getTime() - (n.leadMinutes || 0) * 60000);
    if (hhmm(when, tz) === clock) out.push({ id: `${day}:prayer:${p}`, kind: 'prayer', prayer: p });
  }
  if (n.quran.on && n.quran.time === clock) out.push({ id: `${day}:quran`, kind: 'quran' });
  if (n.morningAzkar.on && n.morningAzkar.time === clock) out.push({ id: `${day}:morning`, kind: 'morning' });
  if (n.eveningAzkar.on && n.eveningAzkar.time === clock) out.push({ id: `${day}:evening`, kind: 'evening' });
  for (const c of n.custom || []) if (c.time === clock) out.push({ id: `${day}:custom:${c.id}`, kind: 'custom', label: c.label });
  return out;
}

export function startScheduler() {
  setInterval(() => {
    const s = getState(); if (!s.notifications.enabled || !s.location) return;
    const now = new Date();
    for (const r of dueReminders(now, s, timesForDate(now), s.location.timeZone)) {
      if (fired.has(r.id)) continue; fired.add(r.id);
      if (r.kind === 'prayer') show(t('notif_prayer_title', { prayer: t(r.prayer) }), t('notif_prayer_body', { minutes: s.notifications.leadMinutes || 0 }), r.id);
      else if (r.kind === 'quran') show(t('notif_quran_title'), t('notif_quran_body'), r.id);
      else if (r.kind === 'morning') show(t('notif_morning_title'), t('notif_azkar_body'), r.id);
      else if (r.kind === 'evening') show(t('notif_evening_title'), t('notif_azkar_body'), r.id);
      else show(r.label || t('notif_custom_title'), '', r.id);
    }
  }, 20000);
}
export const testNotification = () => show(t('notif_test_title'), t('notif_test_body'), 'test');
