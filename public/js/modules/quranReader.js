// Screens 15 & 17: Quran Reader (+ per-ayah audio). Arabic is rendered exactly as stored: never transformed.
import { h, clear, toast } from '../core/dom.js';
import { t, fmtNum } from '../core/i18n.js';
import { getState, saveSettings } from '../core/store.js';
import { quranStore } from '../core/services.js';
import { SURAHS, juzOf } from '../data/surahs.js';
import { ayahUrl, isCached } from '../providers/audio.js';
import { player } from './audio.js';
import { pageHeader, iconBtn, emptyState, infoNote, card, btn, errorState } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export default async function view({ params }) {
  const num = Number(params.surah);
  if (!Number.isInteger(num) || num < 1 || num > 114) return errorState(t('not_found'));
  const meta = SURAHS[num - 1]; const s = getState();
  const eds = await quranStore.editions(); const arEd = eds.find((e) => e.id === s.quranEdition.arabic) || eds.find((e) => e.type === 'quran');
  const trEds = eds.filter((e) => e.type === 'translation' && (s.quranEdition.translations.includes(e.id)));
  const target = Number(new URLSearchParams(location.hash.split('?')[1] || '').get('ayah')) || 0;

  const header = pageHeader(`${fmtNum(num)}. ${meta.en}`, { back: '/quran', subtitle: `${meta.ar} · ${fmtNum(meta.ayahs)} ${t('ayahs_count')} · ${t('juz')} ${fmtNum(juzOf(num, 1))}`,
    actions: [num > 1 ? h('a', { class: 'icon-btn', href: `#/quran/read/${num - 1}`, 'aria-label': t('previous') }, icon('left')) : null, num < 114 ? h('a', { class: 'icon-btn', href: `#/quran/read/${num + 1}`, 'aria-label': t('next') }, icon('right')) : null] });
  const root = h('div', { dataset: { title: meta.en } }, header);
  if (!arEd) { root.append(emptyState(t('no_text_title'), t('no_text_text'), h('a', { class: 'btn btn-primary', href: '#/quran/import' }, t('import_title')))); return root; }

  const arText = await quranStore.surahText(arEd.id, num);
  if (!arText) { root.append(emptyState(t('surah_not_available'), t('import_incomplete'), h('a', { class: 'btn btn-primary', href: '#/quran/import' }, t('import_title')))); return root; }
  const trTexts = await Promise.all(trEds.map(async (e) => ({ ed: e, ayahs: await quranStore.surahText(e.id, num) })));
  const bms = new Set((await quranStore.bookmarks()).filter((b) => b.surah === num).map((b) => b.ayah));
  let size = s.arabicFontSize; let repeat = 'none';

  const list = h('div', { id: 'ayah-list' });
  const setSize = (n) => { size = Math.min(56, Math.max(18, n)); list.style.setProperty('--ar-size', size + 'px'); saveSettings({ arabicFontSize: size }); };
  const toolbar = h('div', { class: 'card row wrap row-between' },
    h('div', { class: 'row' }, iconBtn('undo', t('font_smaller'), () => setSize(size - 2), { id: 'font-dec' }), h('span', { 'aria-live': 'polite' }, `${t('font_size')}`), iconBtn('plus', t('font_larger'), () => setSize(size + 2), { id: 'font-inc' })),
    h('div', { class: 'row wrap' }, btn(t('play_surah'), () => { player.repeat = repeat; player.load(Array.from({ length: meta.ayahs }, (_, i) => ({ surah: num, ayah: i + 1, url: ayahUrl(s.reciter, num, i + 1) }))); }, { variant: 'secondary', ic: 'play', id: 'play-surah' }),
      iconBtn('repeat', t('repeat_ayah'), (e) => { repeat = repeat === 'none' ? 'ayah' : 'none'; player.repeat = repeat; e.currentTarget.classList.toggle('on', repeat === 'ayah'); toast(t(repeat === 'ayah' ? 'repeat_on' : 'repeat_off')); }, { id: 'repeat-btn' })));

  const srcInfo = h('p', { class: 'source-line' }, `${t('source_info')}: ${arEd.name} — ${arEd.source}; ${t('licence')}: ${arEd.license}${trEds.length ? ' | ' + trEds.map((e) => `${e.name} — ${e.source}; ${t('licence')}: ${e.license}`).join(' | ') : ''}`);

  const showBismillahNote = num !== 1 && num !== 9;
  void showBismillahNote;
  arText.forEach((txt, i) => {
    const a = i + 1;
    const bm = iconBtn('bookmark', bms.has(a) ? t('remove_bookmark') : t('add_bookmark'), async (e) => { const b = e.currentTarget; const on = await quranStore.toggleBookmark(num, a); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }, { class: `icon-btn ${bms.has(a) ? 'on' : ''}`, 'aria-pressed': String(bms.has(a)), 'data-bookmark': a });
    const el = h('article', { class: 'ayah', id: `ayah-${a}`, 'data-ayah': a, tabindex: -1 },
      h('div', { class: 'ayah-head' }, h('span', { class: 'ayah-num', 'aria-label': `${t('ayah')} ${a}` }, fmtNum(a)), h('span', { style: { flex: 1 } }), bm,
        iconBtn('play', t('play'), () => { player.repeat = repeat; player.load([{ surah: num, ayah: a, url: ayahUrl(s.reciter, num, a) }]); }),
        iconBtn('check', t('mark_read'), async (e) => { const b = e.currentTarget; await quranStore.markRead(num, a); b.classList.add('on'); toast(t('marked_read')); }, { 'data-read': a })),
      h('p', { class: 'quran-text', lang: 'ar', dir: 'rtl', style: { fontSize: 'var(--ar-size, 28px)', margin: 0 } }, txt),
      ...trTexts.map(({ ed, ayahs }) => ayahs ? h('div', { class: 'translation', lang: ed.language, dir: ed.direction || 'ltr' }, h('small', {}, ed.name), h('div', {}, ayahs[i] ?? '')) : null));
    list.append(el);
  });
  setSize(size);
  root.append(toolbar, srcInfo, list);

  // Persist the last-read position as ayahs scroll into view (debounced). Real position, not decoration.
  let saveT; const io = new IntersectionObserver((entries) => { for (const en of entries) if (en.isIntersecting) { clearTimeout(saveT); const a = Number(en.target.dataset.ayah); saveT = setTimeout(() => quranStore.setLast(num, a), 800); } }, { rootMargin: '-40% 0px -50% 0px' });
  list.querySelectorAll('.ayah').forEach((el) => io.observe(el));
  if (target) setTimeout(() => document.getElementById(`ayah-${target}`)?.scrollIntoView({ block: 'center' }), 50); else quranStore.setLast(num, 1);
  root._cleanup = () => { io.disconnect(); clearTimeout(saveT); };
  return root;
}
