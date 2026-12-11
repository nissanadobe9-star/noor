// Screen 11: Tasbih History (daily + monthly statistics, session list).
import { h } from '../core/dom.js';
import { t, fmtNum, fmtDate } from '../core/i18n.js';
import { getState } from '../core/store.js';
import { tasbih, customDhikr } from '../core/services.js';
import { dhikrById } from '../data/dhikr.js';
import { totalsByDay, totalsByMonth, dayKey } from '../domain/tasbih.js';
import { pageHeader, asyncInto, emptyState, card } from '../ui/components.js';

export function barChart(items, label) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return h('div', { class: 'bars', role: 'img', 'aria-label': `${label}: ${items.map((i) => `${i.label} ${fmtNum(i.value)}`).join(', ')}` },
    ...items.map((i) => h('div', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: { height: `${Math.max(2, (i.value / max) * 88)}%` }, title: `${i.label}: ${fmtNum(i.value)}` }), h('span', {}, i.short ?? i.label))));
}

export default async function view() {
  const root = h('div', { dataset: { title: t('history') } }, pageHeader(t('history'), { back: '/tasbih' }));
  const body = h('div'); root.append(body);
  await asyncInto(body, async () => ({ rows: await tasbih.daily(), sessions: await tasbih.history(60), custom: await customDhikr.list() }), ({ rows, sessions, custom }) => {
    if (!rows.length && !sessions.length) return emptyState(t('no_history'), t('no_history_text'));
    const tz = getState().location?.timeZone; const byDay = totalsByDay(rows); const byMonth = totalsByMonth(rows);
    const days = Array.from({ length: 14 }, (_, i) => { const ts = Date.now() - (13 - i) * 86400000; const k = dayKey(ts, tz); return { label: k.slice(5), short: fmtNum(Number(k.slice(8))), value: byDay[k] || 0 }; });
    const months = Object.keys(byMonth).sort().slice(-6).map((k) => ({ label: k, short: k.slice(2), value: byMonth[k] }));
    const name = (id) => (dhikrById(id) || custom.find((c) => c.id === id))?.translit || id;
    return [card({}, h('h2', {}, t('daily_stats')), barChart(days, t('daily_stats'))), card({}, h('h2', {}, t('monthly_stats')), barChart(months, t('monthly_stats'))),
      card({}, h('h2', {}, t('sessions')), h('ul', { class: 'list' }, ...sessions.map((s) => h('li', {}, h('div', { class: 'list-link' }, h('div', { class: 'grow' }, h('b', {}, name(s.dhikrId)), h('div', { class: 'muted small' }, fmtDate(new Date(s.updatedAt), { dateStyle: 'medium', timeStyle: 'short' }))), h('div', {}, `${fmtNum(s.count)} / ${fmtNum(s.target)}`), s.completed ? h('span', { class: 'badge badge-ok' }, t('completed')) : null)))))];
  });
  return root;
}
