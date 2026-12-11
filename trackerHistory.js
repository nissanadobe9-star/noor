// Screen 23: Ibadah History (personal, private). Monthly progress + day list. No ranking/competition.
import { h } from '../core/dom.js';
import { t, fmtNum, fmtDate } from '../core/i18n.js';
import { ibadah } from '../core/services.js';
import { OBLIGATORY } from '../domain/prayer.js';
import { pageHeader, card, emptyState, asyncInto } from '../ui/components.js';
import { barChart } from './tasbihHistory.js';

export default async function view() {
  const root = h('div', { dataset: { title: t('history') } }, pageHeader(t('history'), { back: '/tracker' })); const body = h('div'); root.append(body);
  await asyncInto(body, () => ibadah.allLogs(), (logs) => {
    if (!logs.length) return emptyState(t('no_history'), t('no_history_text'));
    const byMonth = {}; for (const l of logs) { const m = l.date.slice(0, 7); byMonth[m] ??= { days: 0, prayers: 0, ayahs: 0, fasts: 0 }; const n = OBLIGATORY.filter((p) => l.prayers?.[p]).length; byMonth[m].days++; byMonth[m].prayers += n; byMonth[m].ayahs += l.quranAyahs || 0; byMonth[m].fasts += l.fasted ? 1 : 0; }
    const months = Object.keys(byMonth).sort().slice(-6);
    return [card({}, h('h2', {}, t('monthly_progress')), barChart(months.map((m) => ({ label: m, short: m.slice(2), value: byMonth[m].prayers })), t('prayers_logged'))),
      card({}, h('ul', { class: 'list' }, ...logs.slice(0, 60).map((l) => h('li', {}, h('div', { class: 'list-link' }, h('div', { class: 'grow' }, h('b', {}, fmtDate(new Date(l.date + 'T12:00:00Z'), { dateStyle: 'medium' }, 'UTC')), h('div', { class: 'muted small' }, `${t('prayers_done')}: ${fmtNum(OBLIGATORY.filter((p) => l.prayers?.[p]).length)}/5 · ${t('ayahs_read')}: ${fmtNum(l.quranAyahs || 0)}${l.fasted ? ' · ' + t('fasted') : ''}`)))))))];
  });
  return root;
}
