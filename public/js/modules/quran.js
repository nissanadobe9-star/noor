// Module 04 / Screens 14 & 16: Quran Surah list, Juz navigation, Bookmarks, Search.
import { h, clear } from '../core/dom.js';
import { t, fmtNum, getLang } from '../core/i18n.js';
import { getState } from '../core/store.js';
import { quranStore } from '../core/services.js';
import { SURAHS, JUZ_STARTS } from '../data/surahs.js';
import { searchText } from '../providers/quran.js';
import { pageHeader, segmented, emptyState, infoNote, asyncInto, card, btn, loadingState } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export default async function view() {
  const root = h('div', { dataset: { title: t('nav_quran') } });
  const eds = await quranStore.editions(); const hasText = eds.some((e) => e.type === 'quran');
  let tab = 'surah'; const body = h('div');
  const last = await quranStore.progress();

  const surahList = () => h('ul', { class: 'list card' }, ...SURAHS.map((s) => h('li', {}, h('a', { class: 'list-link', href: `#/quran/read/${s.number}`, 'data-surah': s.number },
    h('span', { class: 'ayah-num' }, fmtNum(s.number)), h('div', { class: 'grow' }, h('b', {}, s.en), h('div', { class: 'muted small' }, `${fmtNum(s.ayahs)} ${t('ayahs_count')}`)), h('span', { class: 'arabic', lang: 'ar', style: { fontSize: '1.3rem' } }, s.ar)))));
  const juzList = () => h('ul', { class: 'list card' }, ...JUZ_STARTS.map(([s, a], i) => h('li', {}, h('a', { class: 'list-link', href: `#/quran/read/${s}?ayah=${a}` }, h('span', { class: 'ayah-num' }, fmtNum(i + 1)), h('div', { class: 'grow' }, h('b', {}, `${t('juz')} ${fmtNum(i + 1)}`), h('div', { class: 'muted small' }, `${SURAHS[s - 1].en} ${fmtNum(s)}:${fmtNum(a)}`))))));
  async function bookmarkList() {
    const bm = await quranStore.bookmarks();
    if (!bm.length) return emptyState(t('no_bookmarks'), t('no_bookmarks_text'));
    return h('ul', { class: 'list card' }, ...bm.map((b) => h('li', {}, h('a', { class: 'list-link', href: `#/quran/read/${b.surah}?ayah=${b.ayah}` }, icon('bookmark', { size: 18 }), h('div', { class: 'grow' }, h('b', {}, `${SURAHS[b.surah - 1].en} ${fmtNum(b.surah)}:${fmtNum(b.ayah)}`), h('div', { class: 'muted small arabic', lang: 'ar' }, SURAHS[b.surah - 1].ar))))));
  }
  function searchView() {
    const q = h('input', { type: 'search', placeholder: t('search_placeholder'), 'aria-label': t('search'), id: 'quran-search' }); const out = h('div'); let timer;
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(async () => {
      if (!eds.length) return clear(out).append(emptyState(t('no_text_title'), t('no_text_text')));
      clear(out).append(loadingState(t('searching')));
      const ids = [getState().quranEdition.arabic, ...getState().quranEdition.translations].filter(Boolean); const res = await searchText((e, s) => quranStore.surahText(e, s), ids.length ? ids : eds.map((e) => e.id), q.value);
      clear(out).append(res.length ? h('ul', { class: 'list card' }, ...res.map((r) => h('li', {}, h('a', { class: 'list-link', href: `#/quran/read/${r.surah}?ayah=${r.ayah}` }, h('div', { class: 'grow' }, h('b', {}, `${SURAHS[r.surah - 1].en} ${fmtNum(r.surah)}:${fmtNum(r.ayah)}`), h('div', { class: 'small' }, r.text)))))) : emptyState(t('no_results'), ''));
    }, 300); });
    return h('div', {}, q, h('div', { style: { height: '12px' } }), out);
  }
  async function paint() {
    clear(body);
    if (tab === 'surah') body.append(surahList()); else if (tab === 'juz') body.append(juzList()); else if (tab === 'search') body.append(searchView());
    else await asyncInto(body, bookmarkList, (n) => n);
  }

  root.append(...[pageHeader(t('nav_quran'), { actions: [h('a', { class: 'icon-btn', href: '#/quran/import', 'aria-label': t('import_title'), id: 'quran-import-link' }, icon('download'))] }),
    !hasText ? card({ class: 'note-warn', style: { background: 'var(--warn-bg)' } }, h('b', {}, t('no_text_title')), h('p', {}, t('no_text_text')), h('a', { class: 'btn btn-primary', href: '#/quran/import', id: 'goto-import' }, t('import_title'))) : null,
    last ? h('a', { class: 'card list-link', href: `#/quran/read/${last.surah}?ayah=${last.ayah}`, id: 'continue-reading' }, icon('book'), h('div', { class: 'grow' }, h('b', {}, t('continue_reading')), h('div', { class: 'muted small' }, `${SURAHS[last.surah - 1].en} ${fmtNum(last.surah)}:${fmtNum(last.ayah)}`)), icon('right', { size: 18 })) : null,
    segmented([{ value: 'surah', label: t('surah_list') }, { value: 'juz', label: t('juz') }, { value: 'bookmarks', label: t('bookmarks') }, { value: 'search', label: t('search') }], tab, (v) => { tab = v; paint(); }, { label: t('nav_quran') }),
    h('div', { style: { height: '16px' } }), body].filter(Boolean));
  await paint(); return root;
}
