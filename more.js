// Mobile "More" hub: modules that are not in the bottom bar.
import { h } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { pageHeader } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export default async function view() {
  const items = [['/dua', 'heart', 'nav_dua'], ['/qibla', 'compass', 'nav_qibla'], ['/calendar', 'calendar', 'nav_calendar'], ['/tracker', 'tracker', 'nav_tracker'], ['/audio', 'audio', 'nav_audio'], ['/ramadan', 'moon', 'nav_ramadan'], ['/settings', 'settings', 'nav_settings']];
  return h('div', { dataset: { title: t('nav_more') } }, pageHeader(t('nav_more')), h('ul', { class: 'list card' }, ...items.map(([p, ic, k]) => h('li', {}, h('a', { class: 'list-link', href: `#${p}`, 'data-more': p }, icon(ic), h('span', { class: 'grow' }, t(k)), icon('right', { size: 18 }))))));
}
