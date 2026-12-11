// Module 08 / Screen 22: Daily Ibadah Tracker. Private, optional. No rankings, streak-shaming or public sharing.
import { h, clear, toast } from '../core/dom.js';
import { t, fmtNum } from '../core/i18n.js';
import { getState } from '../core/store.js';
import { ibadah, tasbih } from '../core/services.js';
import { todayKey } from '../core/context.js';
import { OBLIGATORY } from '../domain/prayer.js';
import { toSafeInt, dayKey } from '../domain/tasbih.js';
import { pageHeader, card, toggle, btn, field, iconBtn, infoNote, asyncInto, confirmDialog } from '../ui/components.js';
import { barChart } from './tasbihHistory.js';

const DEFAULT_GOALS = [{ id: 'g_quran', kind: 'quran', label: 'quran', target: 10 }, { id: 'g_tasbih', kind: 'tasbih', label: 'tasbih', target: 100 }];

export async function loadGoals() {
  let goals = await ibadah.goals();
  for (const d of DEFAULT_GOALS) if (!goals.some((g) => g.id === d.id)) { goals.push(await ibadah.saveGoal({ ...d, builtin: true })); }
  return goals;
}
export const lastNDays = (n, tz) => Array.from({ length: n }, (_, i) => dayKey(Date.now() - (n - 1 - i) * 86400000, tz));

export default async function view() {
  const tz = getState().location?.timeZone; const root = h('div', { dataset: { title: t('nav_tracker') } });
  const body = h('div'); const date = todayKey();
  async function paint() {
    await asyncInto(body, async () => ({ log: await ibadah.day(date), goals: await loadGoals(), tasbihToday: await tasbih.todayTotal(), week: await ibadah.range(lastNDays(7, tz)[0], date) }), ({ log, goals, tasbihToday, week }) => {
      const done = OBLIGATORY.filter((p) => log.prayers?.[p]).length;
      const goalRow = (g) => {
        const val = g.kind === 'quran' ? log.quranAyahs || 0 : g.kind === 'tasbih' ? tasbihToday : log.custom?.[g.id] || 0;
        const pct = Math.min(100, (val / Math.max(1, g.target)) * 100);
        return h('div', { class: 'stack', style: { padding: '12px 0', borderBottom: '1px solid var(--line)' }, 'data-goal': g.id },
          h('div', { class: 'row row-between' }, h('b', {}, g.kind === 'custom' ? g.label : t(`goal_${g.kind}`)), h('span', { 'data-goal-value': g.id }, `${fmtNum(val)} / ${fmtNum(g.target)}`)),
          h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': g.target, 'aria-valuenow': val, 'aria-label': g.kind === 'custom' ? g.label : t(`goal_${g.kind}`) }, h('i', { style: { width: pct + '%' } })),
          h('div', { class: 'row wrap' },
            g.kind === 'custom' ? [iconBtn('undo', t('undo'), async () => { await ibadah.setCustom(g.id, Math.max(0, val - 1)); paint(); }), btn('+1', async () => { await ibadah.setCustom(g.id, val + 1); paint(); }, { variant: 'secondary', 'data-inc': g.id })] : h('span', { class: 'small muted' }, t(`goal_${g.kind}_auto`)),
            h('span', { style: { flex: 1 } }), h('input', { type: 'number', min: 1, value: g.target, 'aria-label': `${t('goal_target')}`, style: { width: '96px' }, 'data-goal-target': g.id, onChange: async (e) => { await ibadah.saveGoal({ ...g, target: toSafeInt(e.target.value, { min: 1, fallback: g.target }) }); paint(); } }),
            g.kind === 'custom' ? iconBtn('trash', t('delete'), async () => { if (await confirmDialog({ title: t('delete_confirm'), danger: true, confirmLabel: t('delete') })) { await ibadah.removeGoal(g.id); paint(); } }) : null));
      };
      const label = h('input', { type: 'text', maxlength: 60, id: 'goal-label', 'aria-label': t('goal_name') }); const tgt = h('input', { type: 'number', min: 1, value: 10, id: 'goal-target', 'aria-label': t('goal_target') }); tgt.value = 10;
      const weekChart = barChart(lastNDays(7, tz).map((d) => ({ label: d.slice(5), short: fmtNum(Number(d.slice(8))), value: OBLIGATORY.filter((p) => week.find((w) => w.date === d)?.prayers?.[p]).length })), t('weekly_progress'));
      return [infoNote(t('private_note')),
        card({}, h('div', { class: 'row row-between' }, h('h2', {}, t('salah_tracking')), h('b', { id: 'prayers-count' }, `${fmtNum(done)} / 5`)),
          ...OBLIGATORY.map((p) => toggle(t(p), !!log.prayers?.[p], async (v) => { await ibadah.setPrayer(p, v); const c = document.getElementById('prayers-count'); if (c) c.textContent = `${fmtNum(OBLIGATORY.filter((x) => (x === p ? v : log.prayers?.[x])).length)} / 5`; log.prayers = { ...log.prayers, [p]: v }; }, { id: `pray-${p}` }))),
        card({}, h('h2', {}, t('daily_goals')), ...goals.map(goalRow),
          h('form', { class: 'row wrap', style: { marginTop: '16px' }, onSubmit: async (e) => { e.preventDefault(); if (!label.value.trim()) return; await ibadah.saveGoal({ kind: 'custom', label: label.value.trim().slice(0, 60), target: toSafeInt(tgt.value, { min: 1, fallback: 10 }) }); paint(); } }, label, tgt, h('button', { class: 'btn btn-secondary', type: 'submit', id: 'add-goal' }, t('add_goal')))),
        card({}, h('h2', {}, t('weekly_progress')), h('p', { class: 'muted small' }, t('weekly_prayers_hint')), weekChart, h('a', { href: '#/tracker/history' }, t('history')))];
    });
  }
  root.append(pageHeader(t('nav_tracker'), { actions: [h('a', { class: 'icon-btn', href: '#/tracker/history', 'aria-label': t('history') }, '↺')] }), body);
  await paint(); return root;
}
