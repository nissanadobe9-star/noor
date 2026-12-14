// Module 10 / Screen 24: Ramadan Mode. Sehri = Fajr start, Iftar = Maghrib (calculated). Local schedules may differ.
import { h, clear } from '../core/dom.js';
import { t, fmtNum, fmtDate, fmtCountdown } from '../core/i18n.js';
import { getState } from '../core/store.js';
import { ibadah } from '../core/services.js';
import { hasLocation, loc, timesForDate, timesForYMD, hijriToday, todayKey } from '../core/context.js';
import { toHijri, fromHijri } from '../domain/hijri.js';
import { formatClock, ymdInZone } from '../domain/prayer.js';
import { TOTAL_AYAHS } from '../data/surahs.js';
import { pageHeader, card, toggle, emptyState, infoNote } from '../ui/components.js';

export default async function view() {
  const root = h('div', { dataset: { title: t('nav_ramadan') } }, pageHeader(t('nav_ramadan')));
  const s = getState(); const tz = loc()?.timeZone || 'UTC'; const adj = s.hijriAdjust || 0; const now = new Date();
  const hj = hijriToday(now); const locale = s.language === 'en' ? 'en-US' : s.language;
  const start = fromHijri({ year: hj.month > 9 ? hj.year + 1 : hj.year, month: 9, day: 1 }, { adjust: adj });
  if (hj.month !== 9) {
    const days = start ? Math.ceil((start - now) / 86400000) : null;
    root.append(card({}, h('h2', {}, t('not_ramadan')), start ? h('p', {}, t('next_ramadan_est', { date: fmtDate(start, { dateStyle: 'full' }, 'UTC'), days: fmtNum(days) })) : null, h('p', { class: 'small muted' }, t('ramadan_estimate_note'))),
      card({}, h('h3', {}, t('daily_quran_goal')), h('p', {}, t('quran_goal_calc', { ayahs: fmtNum(Math.ceil(TOTAL_AYAHS / 30)), total: fmtNum(TOTAL_AYAHS) }))), h('a', { class: 'btn btn-secondary', href: '#/dua/morning' }, t('ramadan_azkar')));
    return root;
  }
  if (!hasLocation()) { root.append(emptyState(t('no_location_title'), t('no_location_text'), h('a', { class: 'btn btn-primary', href: '#/settings/location' }, t('set_location')))); return root; }

  const log = await ibadah.day(todayKey(now)); const times = timesForDate(now);
  const sehri = times.fajr, iftar = times.maghrib; const cd = h('div', { class: 'countdown', id: 'iftar-countdown', role: 'timer' }); const cdLabel = h('p', { class: 'muted' });
  const tick = () => { const n = new Date(); const target = n < iftar ? iftar : null; cdLabel.textContent = target ? t('until_iftar') : t('iftar_passed'); cd.textContent = target ? fmtCountdown(iftar - n) : ''; };
  const first = start; const daysIn = Math.max(1, hj.day); const fastedDays = (await ibadah.range('0000-00-00', '9999-99-99')).filter((l) => l.fasted && first && l.date >= first.toISOString().slice(0, 10)).length;
  const fastToggle = toggle(t('fasted_today'), !!log.fasted, async (v) => { await ibadah.setFasted(v); }, { id: 'fasted-toggle' });

  const rows = []; for (let d = 1; d <= 30; d++) { const g = fromHijri({ year: hj.year, month: 9, day: d }, { adjust: adj }); if (!g) continue; const { year, month, day } = ymdInZone(new Date(g.getTime() + 12 * 3600000), 'UTC'); const tt = timesForYMD(year, month, day); rows.push(h('tr', { class: d === hj.day ? 'today' : '' }, h('td', {}, fmtNum(d)), h('td', {}, fmtDate(g, { month: 'short', day: 'numeric' }, 'UTC')), h('td', {}, formatClock(tt.fajr, tz, locale, s.prayer.hour12)), h('td', {}, formatClock(tt.maghrib, tz, locale, s.prayer.hour12)))); }
  root.append(card({ class: 'card-hero' }, h('p', { class: 'muted' }, t('ramadan_day_of', { day: fmtNum(hj.day) })), cdLabel, cd),
    h('div', { class: 'grid grid-2' }, card({ style: { margin: 0 } }, h('div', { class: 'stat' }, h('b', { id: 'sehri-time' }, formatClock(sehri, tz, locale, s.prayer.hour12)), h('span', {}, t('sehri_ends')))), card({ style: { margin: 0 } }, h('div', { class: 'stat' }, h('b', { id: 'iftar-time' }, formatClock(iftar, tz, locale, s.prayer.hour12)), h('span', {}, t('iftar')))),),
    card({}, fastToggle, h('p', { class: 'small muted' }, `${t('fasting_tracker')}: ${fmtNum(fastedDays)} / ${fmtNum(daysIn)}`), h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': daysIn, 'aria-valuenow': fastedDays, 'aria-label': t('ramadan_progress') }, h('i', { style: { width: `${(fastedDays / daysIn) * 100}%` } }))),
    card({}, h('h3', {}, t('daily_quran_goal')), h('p', {}, t('quran_goal_calc', { ayahs: fmtNum(Math.ceil(TOTAL_AYAHS / 30)), total: fmtNum(TOTAL_AYAHS) })), h('p', {}, `${t('ayahs_read')} ${t('today')}: ${fmtNum(log.quranAyahs || 0)}`), h('div', { class: 'row wrap' }, h('a', { class: 'btn btn-secondary', href: '#/quran' }, t('nav_quran')), h('a', { class: 'btn btn-secondary', href: '#/dua/morning' }, t('ramadan_azkar')))),
    card({}, h('h3', {}, t('ramadan_schedule')), infoNote(t('ramadan_schedule_note')), h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, t('date')), h('th', {}, t('sehri_ends')), h('th', {}, t('iftar')))), h('tbody', {}, ...rows)))));
  tick(); const timer = setInterval(tick, 1000); root._cleanup = () => clearInterval(timer); return root;
}
