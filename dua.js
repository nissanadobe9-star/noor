// Module 06 / Screens 18 & 19: Dua & Azkar categories and details. Nothing invented: unknown authenticity is shown as unknown.
import { h, clear, toast } from '../core/dom.js';
import { t, getLang } from '../core/i18n.js';
import { favorites, tasbih } from '../core/services.js';
import { navigate } from '../core/router.js';
import { DUA_CATEGORIES, DUAS, duasByCategory } from '../data/duas.js';
import { COLLECTIONS, dhikrById } from '../data/dhikr.js';
import { pageHeader, emptyState, iconBtn, card, btn, infoNote, errorState } from '../ui/components.js';
import { icon } from '../ui/icons.js';

async function share(d) {
  const text = `${d.ar}\n\n${d.translit}\n\n${getLang() === 'bn' ? d.bn : d.en}\n\n${d.ref}\n— NOOR`;
  try { if (navigator.share) await navigator.share({ title: 'NOOR', text }); else { await navigator.clipboard.writeText(text); toast(t('copied')); } } catch (e) { if (e.name !== 'AbortError') { try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch { toast(t('copy_failed'), 'error'); } } }
}

function duaCard(d, favSet, onFav) {
  const fav = favSet.has(d.id);
  return h('article', { class: 'card dua-card', id: `dua-${d.id}` },
    h('div', { class: 'row row-between' }, h('span', { class: 'tag' }, t('review_pending')), h('div', { class: 'row' },
      iconBtn('star', fav ? t('unfavorite') : t('favorite'), async (e) => { const b = e.currentTarget; const on = await favorites.toggle('dua', d.id); b.classList.toggle('on', on); onFav?.(); }, { class: `icon-btn ${fav ? 'on' : ''}`, 'data-fav-dua': d.id }), iconBtn('share', t('share'), () => share(d)))),
    h('p', { class: 'arabic', lang: 'ar', dir: 'rtl' }, d.ar),
    h('dl', {}, h('dt', {}, t('transliteration')), h('dd', {}, d.translit), h('dt', {}, t('bn_pronunciation')), h('dd', { lang: 'bn' }, d.bnPron), h('dt', {}, t('translation_bn')), h('dd', { lang: 'bn' }, d.bn), h('dt', {}, t('translation_en')), h('dd', { lang: 'en' }, d.en),
      h('dt', {}, t('reference')), h('dd', {}, d.ref), h('dt', {}, t('authenticity')), h('dd', {}, d.authenticity || t('authenticity_unknown')),
      d.repetition ? [h('dt', {}, t('repetition')), h('dd', {}, d.repetition)] : null),
    d.tasbihCollection ? btn(t('count_with_tasbih'), async () => { const c = COLLECTIONS.find((x) => x.id === d.tasbihCollection); await tasbih.selectDhikr(c.items[0].dhikrId, c.items[0].target); navigate('/tasbih'); }, { variant: 'secondary', ic: 'tasbih' }) : null);
}

export default async function view({ params }) {
  const favs = new Set((await favorites.all()).filter((f) => f.type === 'dua').map((f) => f.refId));
  if (!params.cat) {
    const root = h('div', { dataset: { title: t('nav_dua') } }, pageHeader(t('nav_dua')), infoNote(t('dua_starter_note')),
      h('div', { class: 'grid grid-2' }, ...DUA_CATEGORIES.map((c) => h('a', { class: 'cat-card', href: `#/dua/${c}`, 'data-cat': c }, h('b', {}, t(`cat_${c}`)), h('span', { class: 'muted small' }, `${duasByCategory(c).length} ${t('entries')}`))),
        h('a', { class: 'cat-card', href: '#/dua/favorites', 'data-cat': 'favorites' }, h('b', {}, t('favorites')), h('span', { class: 'muted small' }, `${favs.size} ${t('entries')}`))));
    return root;
  }
  const cat = params.cat; const list = cat === 'favorites' ? DUAS.filter((d) => favs.has(d.id)) : DUA_CATEGORIES.includes(cat) ? duasByCategory(cat) : null;
  if (!list) return errorState(t('not_found'));
  return h('div', { dataset: { title: t(cat === 'favorites' ? 'favorites' : `cat_${cat}`) } }, pageHeader(t(cat === 'favorites' ? 'favorites' : `cat_${cat}`), { back: '/dua' }),
    list.length ? list.map((d) => duaCard(d, favs)) : emptyState(t('category_empty'), t(cat === 'travel' ? 'category_empty_travel' : 'empty_hint')));
}
