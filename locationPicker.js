// Reusable location chooser: device GPS, city search (network provider + offline list), manual coordinates.
import { h, clear } from '../core/dom.js';
import { t, getLang } from '../core/i18n.js';
import { btn, field, loadingState, infoNote } from '../ui/components.js';
import { searchPlaces, getDeviceLocation } from '../providers/geocode.js';
import { CITIES } from '../data/cities.js';

export function locationPicker({ initial, onPick }) {
  const out = h('div', { class: 'stack' });
  const msg = h('div', { 'aria-live': 'polite' });
  const results = h('ul', { class: 'list', 'aria-label': t('search_city') });
  const q = h('input', { type: 'search', placeholder: t('search_city'), autocomplete: 'off', 'aria-label': t('search_city'), name: 'city' });
  let timer, ctrl;

  const showMsg = (n) => clear(msg).append(...(n ? [n] : []));
  const item = (p) => h('li', {}, h('button', { type: 'button', class: 'list-link', style: { width: '100%', background: 'none', border: 0, font: 'inherit', color: 'inherit', textAlign: 'start', cursor: 'pointer' }, onClick: () => onPick({ ...p, source: p.source || 'search' }) },
    h('div', { class: 'grow' }, h('b', {}, p.name), h('div', { class: 'muted small' }, [p.country, p.timeZone].filter(Boolean).join(' · ')))));
  const paintResults = (list) => { clear(results).append(...(list.length ? list.map(item) : [h('li', { class: 'muted', style: { padding: '12px' } }, t('no_results'))])); };
  paintResults(CITIES.slice(0, 6));

  q.addEventListener('input', () => {
    clearTimeout(timer); ctrl?.abort();
    timer = setTimeout(async () => {
      ctrl = new AbortController(); showMsg(loadingState(t('searching')));
      try { const r = await searchPlaces(q.value, { lang: getLang(), signal: ctrl.signal }); showMsg(r.online ? null : infoNote(t('offline_city_list'))); paintResults(r.results); } catch (e) { if (e.name !== 'AbortError') showMsg(infoNote(e.message, 'warn')); }
    }, 300);
  });

  const gps = btn(t('use_my_location'), async () => {
    showMsg(loadingState(t('locating')));
    try { const l = await getDeviceLocation(); showMsg(null); onPick(l); }
    catch (e) { showMsg(infoNote(t(e.code === 'denied' ? 'location_denied' : e.code === 'unsupported' ? 'location_unsupported' : 'location_failed'), 'warn')); }
  }, { ic: 'pin', variant: 'secondary', id: 'use-gps' });

  const lat = h('input', { type: 'number', step: 'any', min: -90, max: 90, name: 'lat', inputmode: 'decimal' });
  const lon = h('input', { type: 'number', step: 'any', min: -180, max: 180, name: 'lon', inputmode: 'decimal' });
  const tzIn = h('input', { type: 'text', name: 'tz', value: Intl.DateTimeFormat().resolvedOptions().timeZone });
  tzIn.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const manual = h('details', {}, h('summary', {}, t('manual_coordinates')),
    h('div', { class: 'stack', style: { marginTop: '12px' } }, field(t('latitude'), lat), field(t('longitude'), lon), field(t('timezone'), tzIn),
      btn(t('use_these'), () => {
        const la = Number(lat.value), lo = Number(lon.value);
        if (lat.value === '' || lon.value === '' || !(Math.abs(la) <= 90) || !(Math.abs(lo) <= 180)) return showMsg(infoNote(t('invalid_coordinates'), 'warn'));
        try { new Intl.DateTimeFormat('en', { timeZone: tzIn.value }); } catch { return showMsg(infoNote(t('invalid_timezone'), 'warn')); }
        onPick({ name: '', country: '', latitude: la, longitude: lo, timeZone: tzIn.value, source: 'manual' });
      }, { variant: 'secondary', id: 'use-manual' })));

  out.append(gps, msg, field(t('or_pick_city'), q), results, manual);
  return out;
}
