// Screen 13: Monthly Prayer Calendar (table of calculated times).
import { h, clear } from '../core/dom.js';
import { t, fmtNum, fmtDate } from '../core/i18n.js';
import { getState } from '../core/store.js';
import { hasLocation, loc, timesForYMD, todayKey } from '../core/context.js';
import { formatClock, PRAYER_ORDER, ymdInZone } from '../domain/prayer.js';
import { pageHeader, emptyState, iconBtn, card } from '../ui/components.js';

export default async function view() {
  if (!hasLocation()) return h('div', {}, pageHeader(t('month'), { back: '/prayer' }), emptyState(t('no_location_title'), t('no_location_text'), h('a', { class: 'btn btn-primary', href: '#/settings/location' }, t('set_location'))));
  const s = getState(); const tz = loc().timeZone; const locale = s.language === 'en' ? 'en-US' : s.language;
  const nowY = ymdInZone(new Date(), tz); let y = nowY.year, m = nowY.month;
  const wrap = h('div', { class: 'table-wrap card' }); const title = h('h2', { 'aria-live': 'polite', id: 'month-title' });
  function paint() {
    title.textContent = fmtDate(new Date(Date.UTC(y, m - 1, 15)), { month: 'long', year: 'numeric' }, 'UTC');
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate(); const today = todayKey();
    const rows = Array.from({ length: days }, (_, i) => { const d = i + 1; const times = timesForYMD(y, m, d); const key = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return h('tr', { class: key === today ? 'today' : '' }, h('td', {}, fmtNum(d)), ...PRAYER_ORDER.map((p) => h('td', {}, formatClock(times[p], tz, locale, s.prayer.hour12)))); });
    clear(wrap).append(h('table', {}, h('caption', { class: 'sr-only' }, title.textContent), h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, t('date')), ...PRAYER_ORDER.map((p) => h('th', { scope: 'col' }, t(p))))), h('tbody', {}, ...rows)));
  }
  const step = (d) => { m += d; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } paint(); };
  const root = h('div', { dataset: { title: t('month') } }, pageHeader(t('month'), { back: '/prayer' }),
    h('div', { class: 'row row-between' }, iconBtn('left', t('previous'), () => step(-1), { id: 'prev-month' }), title, iconBtn('right', t('next'), () => step(1), { id: 'next-month' })),
    h('p', { class: 'small muted' }, `${t('method')}: ${s.prayer.method} · ${t('timezone')}: ${tz}`), wrap, h('p', { class: 'small muted' }, t('estimated_note')));
  paint(); return root;
}
