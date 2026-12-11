// Module 07 / Screen 21: Islamic Calendar. All Hijri dates are CALCULATED (Umm al-Qura via ICU) + user adjustment.
import { h, clear } from '../core/dom.js';
import { t, fmtNum, fmtDate, fmtHijri, hijriMonthName } from '../core/i18n.js';
import { getState, saveSettings } from '../core/store.js';
import { toHijri, fromHijri, isSupported } from '../domain/hijri.js';
import { OCCASIONS } from '../data/occasions.js';
import { loc, hijriToday } from '../core/context.js';
import { pageHeader, card, iconBtn, field, segmented, infoNote, errorState } from '../ui/components.js';

export default async function view() {
  if (!isSupported()) return h('div', {}, pageHeader(t('nav_calendar')), errorState(t('hijri_unsupported')));
  const tz = loc()?.timeZone || 'UTC'; const adj = () => getState().hijriAdjust || 0;
  const now = new Date(); let vy = Number(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric' }).format(now)); let vm = Number(new Intl.DateTimeFormat('en-CA', { timeZone: tz, month: 'numeric' }).format(now));
  const hj = hijriToday(now);
  const grid = h('div', { class: 'calendar-grid', role: 'grid' }); const title = h('h2', { 'aria-live': 'polite' }); const occList = h('div');
  const occDates = () => { const out = []; for (const y of [hj.year - (hj.month > 9 ? 0 : 0), hj.year + 1]) for (const o of OCCASIONS) { const g = fromHijri({ year: y, month: o.month, day: o.day }, { adjust: adj() }); if (g && g >= new Date(now.getTime() - 86400000)) out.push({ ...o, date: g, year: y }); } return out.sort((a, b) => a.date - b.date).slice(0, 8); };

  function paint() {
    title.textContent = fmtDate(new Date(Date.UTC(vy, vm - 1, 15)), { month: 'long', year: 'numeric' }, 'UTC');
    const first = new Date(Date.UTC(vy, vm - 1, 1)); const days = new Date(Date.UTC(vy, vm, 0)).getUTCDate(); const startDow = first.getUTCDay();
    const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now); const occKeys = new Map();
    for (const o of occDates()) occKeys.set(o.date.toISOString().slice(0, 10), o);
    clear(grid).append(...['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => h('div', { class: 'dow', role: 'columnheader' }, fmtDate(new Date(Date.UTC(2023, 0, 1 + i)), { weekday: 'short' }, 'UTC'))), ...Array.from({ length: startDow }, () => h('div')),
      ...Array.from({ length: days }, (_, i) => { const d = i + 1; const g = new Date(Date.UTC(vy, vm - 1, d, 12)); const key = `${vy}-${String(vm).padStart(2, '0')}-${String(d).padStart(2, '0')}`; const hh = toHijri(g, { adjust: adj(), timeZone: 'UTC' });
        const occ = occKeys.get(key);
        return h('div', { class: `day-cell ${key === todayKey ? 'today' : ''} ${occ ? 'occ' : ''}`, role: 'gridcell', 'aria-label': `${key} · ${fmtHijri(hh)}${occ ? ' · ' + t(occ.key) : ''}`, ...(key === todayKey ? { 'aria-current': 'date' } : {}) }, h('span', {}, fmtNum(d)), h('small', {}, fmtNum(hh.day))); }));
    clear(occList).append(h('ul', { class: 'list' }, ...occDates().map((o) => h('li', {}, h('div', { class: 'list-link' }, h('div', { class: 'grow' }, h('b', {}, t(o.key)), h('div', { class: 'muted small' }, `${fmtNum(o.day)} ${hijriMonthName(o.month)} ${fmtNum(o.year, { useGrouping: false })}`)), h('div', {}, fmtDate(o.date, { dateStyle: 'medium' }, 'UTC')), o.contested ? h('span', { class: 'tag' }, t('observance_differs')) : null)))));
  }
  const step = (d) => { vm += d; if (vm < 1) { vm = 12; vy--; } if (vm > 12) { vm = 1; vy++; } paint(); };

  // converter
  const gIn = h('input', { type: 'date', id: 'conv-greg', value: new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now) }); gIn.value = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now);
  const convOut = h('p', { id: 'conv-result', 'aria-live': 'polite' });
  const toH = () => { if (!gIn.value) return; const g = new Date(gIn.value + 'T12:00:00Z'); convOut.textContent = fmtHijri(toHijri(g, { adjust: adj(), timeZone: 'UTC' })); };
  gIn.addEventListener('change', toH);
  const hy = h('input', { type: 'number', min: 1300, max: 1600, value: hj.year, id: 'conv-hy' }); hy.value = hj.year; const hmo = h('select', { id: 'conv-hm' }, ...Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1 }, hijriMonthName(i + 1)))); hmo.value = hj.month; const hd = h('input', { type: 'number', min: 1, max: 30, value: hj.day, id: 'conv-hd' }); hd.value = hj.day;
  const hOut = h('p', { id: 'conv-result-g', 'aria-live': 'polite' });
  const toG = () => { const g = fromHijri({ year: Number(hy.value), month: Number(hmo.value), day: Number(hd.value) }, { adjust: adj() }); hOut.textContent = g ? fmtDate(g, { dateStyle: 'full' }, 'UTC') : t('invalid_date'); };
  [hy, hmo, hd].forEach((e) => e.addEventListener('input', toG));

  const root = h('div', { dataset: { title: t('nav_calendar') } }, pageHeader(t('nav_calendar')),
    card({ class: 'card-hero' }, h('p', { class: 'muted' }, t('today_is')), h('h2', { id: 'today-hijri' }, fmtHijri(hj)), h('p', {}, fmtDate(now, { dateStyle: 'full' }, tz)), h('p', { class: 'small muted' }, t('hijri_calculated_note'))),
    h('div', { class: 'row row-between' }, iconBtn('left', t('previous'), () => step(-1)), title, iconBtn('right', t('next'), () => step(1))), grid,
    card({}, h('h2', {}, t('occasions')), h('p', { class: 'small muted' }, t('occasions_note')), occList),
    card({}, h('h2', {}, t('convert')), h('div', { class: 'grid grid-2' }, h('div', {}, field(t('gregorian'), gIn), convOut), h('div', {}, h('div', { class: 'grid grid-3' }, field(t('year'), hy), field(t('month'), hmo), field(t('day'), hd)), hOut))),
    card({}, h('h2', {}, t('hijri_adjust')), h('p', { class: 'small muted' }, t('hijri_adjust_text')), segmented([-2, -1, 0, 1, 2].map((v) => ({ value: v, label: v > 0 ? `+${v}` : String(v) })), adj(), async (v) => { await saveSettings({ hijriAdjust: v }); document.getElementById('today-hijri').textContent = fmtHijri(hijriToday(new Date())); paint(); toH(); }, { label: t('hijri_adjust') })));
  paint(); toH(); toG(); return root;
}
