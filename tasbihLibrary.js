// Screen 09: Dhikr Library (built-in, favorites, collections, custom).
import { h, clear, toast } from '../core/dom.js';
import { t, getLang } from '../core/i18n.js';
import { tasbih, customDhikr, favorites } from '../core/services.js';
import { navigate } from '../core/router.js';
import { DHIKR, COLLECTIONS, dhikrById } from '../data/dhikr.js';
import { btn, iconBtn, pageHeader, segmented, emptyState, asyncInto } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export default async function view() {
  const root = h('div', { dataset: { title: t('library') } });
  let tab = 'all';
  const body = h('div');
  const start = async (d, target) => { await tasbih.selectDhikr(d.id, target ?? d.defaultTarget ?? 33); navigate('/tasbih'); };

  async function paint() {
    await asyncInto(body, async () => ({ custom: await customDhikr.list(), favs: await favorites.all() }), ({ custom, favs }) => {
      const favIds = new Set(favs.filter((f) => f.type === 'dhikr').map((f) => f.refId));
      const rowFor = (d) => h('li', {}, h('div', { class: 'list-link' },
        h('button', { type: 'button', class: 'grow', style: { all: 'unset', cursor: 'pointer', display: 'block', flex: 1 }, 'data-dhikr': d.id, onClick: () => start(d) },
          h('div', { class: 'arabic', lang: 'ar', dir: 'rtl', style: { fontSize: '1.4rem', textAlign: 'start' } }, d.ar), h('div', {}, d.translit || ''), h('div', { class: 'muted small' }, d.en || '')),
        iconBtn('star', favIds.has(d.id) ? t('unfavorite') : t('favorite'), async () => { await favorites.toggle('dhikr', d.id); paint(); }, { class: `icon-btn ${favIds.has(d.id) ? 'on' : ''}` }),
        d.custom ? iconBtn('edit', t('edit'), () => navigate(`/tasbih/edit/${d.id}`)) : null));
      if (tab === 'collections') return h('ul', { class: 'list card' }, ...COLLECTIONS.map((c) => h('li', {}, h('div', { class: 'list-link' }, h('div', { class: 'grow' }, h('b', {}, c.name[getLang()] || c.name.en), h('div', { class: 'muted small' }, c.items.map((i) => `${dhikrById(i.dhikrId)?.translit} ×${i.target}`).join(' · ')), c.ref ? h('div', { class: 'source-line' }, c.ref) : null),
        btn(t('start'), () => start(dhikrById(c.items[0].dhikrId), c.items[0].target), { variant: 'secondary' })))));
      const list = tab === 'favorites' ? [...DHIKR, ...custom].filter((d) => favIds.has(d.id)) : tab === 'custom' ? custom : [...DHIKR, ...custom];
      if (!list.length) return emptyState(t(tab === 'custom' ? 'no_custom' : 'no_favorites'), t('empty_hint'), tab === 'custom' ? btn(t('new_dhikr'), () => navigate('/tasbih/edit/new'), { ic: 'plus' }) : null);
      return h('ul', { class: 'list card' }, ...list.map(rowFor));
    });
  }
  root.append(pageHeader(t('library'), { back: '/tasbih', actions: [h('a', { class: 'btn btn-primary', href: '#/tasbih/edit/new', id: 'new-dhikr' }, icon('plus', { size: 18 }), t('new_dhikr'))] }),
    segmented([{ value: 'all', label: t('all') }, { value: 'favorites', label: t('favorites') }, { value: 'collections', label: t('collections') }, { value: 'custom', label: t('custom_badge') }], tab, (v) => { tab = v; paint(); }, { label: t('library') }),
    h('div', { style: { height: '16px' } }), body);
  await paint();
  return root;
}
