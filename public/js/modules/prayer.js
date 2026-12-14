// Module 03 / Screen 12: Prayer Times (today).
import { h, clear } from '../core/dom.js';
import { t, fmtNum, fmtDate, fmtCountdown } from '../core/i18n.js';
import { getState } from '../core/store.js';
import { hasLocation, loc, timesForDate, next, current, prayerOptions } from '../core/context.js';
import { METHODS, formatClock, PRAYER_ORDER } from '../domain/prayer.js';
import { card, pageHeader, emptyState, infoNote, btn } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export default async function view() {
  const root = h('div', { dataset: { title: t('nav_prayer') } });
  if (!hasLocation()) return h('div', {}, pageHeader(t('nav_prayer')), emptyState(t('no_location_title'), t('no_location_text'), h('a', { class: 'btn btn-primary', href: '#/settings/location' }, t('set_location'))));
  const s = getState(); const tz = loc().timeZone; const locale = s.language === 'en' ? 'en-US' : s.language;
  const list = h('div', { class: 'card', style: { padding: '8px 16px' } });
  const countdown = h('div', { class: 'countdown', id: 'prayer-countdown', role: 'timer' }); const nextLabel = h('p', { class: 'muted', id: 'prayer-next' });
  function paint() {
    const now = new Date(); const times = timesForDate(now); const nx = next(now, true); const cur = current(now);
    nextLabel.textContent = nx ? `${t('next_prayer')}: ${t(nx.name)}` : ''; countdown.textContent = nx ? fmtCountdown(nx.remainingMs) : '--:--:--';
    clear(list).append(...PRAYER_ORDER.map((p) => h('div', { class: `prayer-row ${nx?.name === p ? 'next' : ''}`, 'data-prayer': p, ...(nx?.name === p ? { 'aria-current': 'time' } : {}) },
      icon(p === 'sunrise' ? 'sun' : 'clock', { size: 20 }), h('span', {}, t(p)), cur?.name === p ? h('span', { class: 'badge badge-ok' }, t('now')) : null, h('span', { class: 'time' }, formatClock(times[p], tz, locale, s.prayer.hour12)))));
  }
  const m = METHODS[s.prayer.method];
  root.append(pageHeader(t('nav_prayer'), { actions: [h('a', { class: 'btn btn-secondary', href: '#/prayer/month', id: 'month-link' }, icon('calendar', { size: 18 }), t('month'))] }),
    card({ class: 'card-hero' }, nextLabel, countdown, h('p', { class: 'small muted', style: { margin: '4px 0 0' } }, fmtDate(new Date(), { dateStyle: 'full' }, tz))),
    list,
    card({}, h('h3', {}, t('calc_settings')), h('dl', { class: 'small', style: { margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 16px' } },
      h('dt', { class: 'muted' }, t('location')), h('dd', { style: { margin: 0 } }, `${[loc().name, loc().country].filter(Boolean).join(', ')} (${loc().latitude.toFixed(3)}, ${loc().longitude.toFixed(3)})`),
      h('dt', { class: 'muted' }, t('timezone')), h('dd', { style: { margin: 0 } }, tz),
      h('dt', { class: 'muted' }, t('method')), h('dd', { style: { margin: 0 }, id: 'calc-method' }, m?.name),
      h('dt', { class: 'muted' }, t('asr_method')), h('dd', { style: { margin: 0 } }, t(s.prayer.asr === 'hanafi' ? 'asr_hanafi' : 'asr_standard'))),
      h('p', { class: 'small muted', style: { marginTop: '12px' } }, t('estimated_note')),
      h('div', { class: 'row wrap' }, h('a', { class: 'btn btn-secondary', href: '#/settings/prayer' }, t('change_settings')), h('a', { class: 'btn btn-ghost', href: '#/settings/notifications' }, icon('bell', { size: 16 }), t('prayer_reminders')))));
  paint(); const timer = setInterval(paint, 1000); root._cleanup = () => clearInterval(timer);
  return root;
}
