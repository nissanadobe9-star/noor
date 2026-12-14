// Quran source manager: import verified editions, show source/licence/checksum, choose editions, remove.
import { h, clear, toast } from '../core/dom.js';
import { t, fmtNum } from '../core/i18n.js';
import { getState, saveSettings } from '../core/store.js';
import { quranStore } from '../core/services.js';
import { importFromText, fetchFromAlQuranCloud } from '../providers/quran.js';
import { pageHeader, card, btn, infoNote, loadingState, toggle, segmented, confirmDialog, asyncInto, select, field } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export default async function view() {
  const root = h('div', { dataset: { title: t('import_title') } }, pageHeader(t('import_title'), { back: '/quran' }));
  const msg = h('div', { 'aria-live': 'polite' }); const list = h('div');
  const show = (n) => clear(msg).append(...(n ? [n] : []));

  async function store(parsed) {
    await quranStore.saveEdition(parsed.edition, parsed.surahs);
    const q = getState().quranEdition;
    if (parsed.edition.type === 'quran' && !q.arabic) await saveSettings({ quranEdition: { ...q, arabic: parsed.edition.id } });
    if (parsed.edition.type === 'translation' && !q.translations.includes(parsed.edition.id)) await saveSettings({ quranEdition: { ...getState().quranEdition, translations: [...q.translations, parsed.edition.id] } });
    toast(t('import_ok', { name: parsed.edition.name })); await paintList();
  }
  const fail = (e) => show(infoNote(`${t('import_fail')} ${(e.codes || [e.message]).slice(0, 6).join(', ')}`, 'warn'));

  const file = h('input', { type: 'file', accept: 'application/json,.json', id: 'quran-file', 'aria-label': t('import_file'), onChange: async (e) => {
    const f = e.target.files?.[0]; if (!f) return; show(loadingState(t('importing')));
    try { await store(await importFromText(await f.text())); show(infoNote(t('import_ok', { name: f.name }), 'info')); } catch (err) { fail(err); } e.target.value = '';
  } });

  const net = h('div', { class: 'row wrap' }, ...[['quran-uthmani', 'Arabic (Uthmani)'], ['en.sahih', 'English (Saheeh Intl.)'], ['bn.bengali', 'Bangla (Muhiuddin Khan)']].map(([id, label]) => btn(`${t('import_fetch')}: ${label}`, async () => {
    if (!navigator.onLine) return show(infoNote(t('offline_banner'), 'warn')); show(loadingState(t('importing')));
    try { await store(await fetchFromAlQuranCloud(id)); show(null); } catch (err) { fail(err); }
  }, { variant: 'secondary', 'data-fetch': id })));

  async function paintList() {
    await asyncInto(list, async () => quranStore.editions(), (eds) => {
      if (!eds.length) return h('p', { class: 'muted' }, t('no_editions'));
      const s = getState().quranEdition;
      return h('ul', { class: 'list' }, ...eds.map((e) => h('li', { style: { padding: '12px 0' } }, h('div', { class: 'row row-between wrap' }, h('b', {}, e.name), h('span', { class: 'tag' }, `${e.type} · ${e.language}`)),
        h('div', { class: 'source-line' }, `${t('source_info')}: ${e.source}`), h('div', { class: 'source-line' }, `${t('licence')}: ${e.license}`), h('div', { class: 'source-line' }, `${fmtNum(e.totalAyahs)} ${t('ayahs_count')} · SHA-256 ${e.checksum?.slice(0, 16)}…`),
        h('div', { class: 'row wrap', style: { marginTop: '8px' } },
          e.type === 'translation' ? toggle(t('show_in_reader'), s.translations.includes(e.id), (v) => { const cur = getState().quranEdition; saveSettings({ quranEdition: { ...cur, translations: v ? [...new Set([...cur.translations, e.id])] : cur.translations.filter((x) => x !== e.id) } }); }) : null,
          btn(t('delete'), async () => { if (await confirmDialog({ title: t('delete_confirm'), danger: true, confirmLabel: t('delete') })) { await quranStore.removeEdition(e.id); const cur = getState().quranEdition; await saveSettings({ quranEdition: { arabic: cur.arabic === e.id ? null : cur.arabic, translations: cur.translations.filter((x) => x !== e.id) } }); paintList(); } }, { variant: 'ghost', ic: 'trash' })))));
    });
  }
  root.append(card({}, h('h2', {}, t('import_title')), h('p', {}, t('import_text')), infoNote(t('import_integrity_note')), field(t('import_file'), file), msg),
    card({}, h('h2', {}, t('import_network')), h('p', { class: 'muted small' }, t('import_network_note')), net), card({}, h('h2', {}, t('installed_editions')), list));
  await paintList(); return root;
}
