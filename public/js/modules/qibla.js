// Module 05 / Screen 20: Qibla Compass. Honest sensor handling: never shows a heading unless the device provides a real one.
import { h, clear, vibrate } from '../core/dom.js';
import { t, fmtNum } from '../core/i18n.js';
import { loc, hasLocation } from '../core/context.js';
import { qiblaBearing, distanceToKaabaKm, relativeQibla, headingFromEvent, KAABA } from '../domain/qibla.js';
import { pageHeader, emptyState, card, btn, infoNote } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export default async function view() {
  if (!hasLocation()) return h('div', {}, pageHeader(t('nav_qibla')), emptyState(t('no_location_title'), t('no_location_text'), h('a', { class: 'btn btn-primary', href: '#/settings/location' }, t('set_location'))));
  const { latitude, longitude } = loc();
  const bearing = qiblaBearing(latitude, longitude); const km = distanceToKaabaKm(latitude, longitude);
  const NS = true;
  const svg = h('svg', { viewBox: '-110 -110 220 220', role: 'img', 'aria-label': t('compass_label', { bearing: Math.round(bearing) }), __svg: NS },
    h('g', { class: 'dial', id: 'dial', __svg: NS },
      h('circle', { r: 100, fill: 'var(--surface)', stroke: 'var(--line)', 'stroke-width': 2, __svg: NS }),
      ...Array.from({ length: 72 }, (_, i) => h('line', { x1: 0, y1: -100, x2: 0, y2: i % 18 === 0 ? -86 : i % 6 === 0 ? -92 : -96, stroke: 'var(--muted)', 'stroke-width': i % 18 === 0 ? 2 : 1, transform: `rotate(${i * 5})`, __svg: NS })),
      ...[['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([l, a]) => h('text', { x: 0, y: -68, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: l === 'N' ? 'var(--danger)' : 'var(--text)', transform: `rotate(${a}) `, __svg: NS }, l)),
      h('g', { transform: `rotate(${bearing})`, __svg: NS }, h('path', { class: 'qibla-needle', d: 'M0 -90 L9 -52 L0 -60 L-9 -52 Z', fill: 'var(--accent)', stroke: 'var(--accent)', __svg: NS }), h('line', { x1: 0, y1: -58, x2: 0, y2: 0, stroke: 'var(--accent)', 'stroke-width': 3, 'stroke-dasharray': '4 4', __svg: NS }))),
    h('path', { d: 'M0 -108 L6 -96 L-6 -96 Z', fill: 'var(--text)', __svg: NS }), h('circle', { r: 5, fill: 'var(--text)', __svg: NS }));
  const wrap = h('div', { class: 'compass', id: 'compass' }, svg);
  const status = h('div', { 'aria-live': 'polite', id: 'compass-status' }); const readout = h('p', { class: 'countdown', id: 'heading-readout', style: { textAlign: 'center', fontSize: '1.4rem' } });
  let handler = null, evName = null, gotHeading = false, wasAligned = false, watchdog;
  const dial = () => svg.querySelector('#dial');

  const onOrientation = (e) => {
    const r = headingFromEvent(e);
    if (!r) return;
    gotHeading = true; clearTimeout(watchdog);
    dial().style.transform = `rotate(${-r.heading}deg)`;
    const rel = relativeQibla(bearing, r.heading); const aligned = Math.abs(rel) <= 5;
    wrap.classList.toggle('aligned', aligned);
    readout.textContent = aligned ? t('facing_qibla') : `${t('heading')}: ${fmtNum(Math.round(r.heading))}° · ${rel > 0 ? t('turn_right') : t('turn_left')} ${fmtNum(Math.abs(Math.round(rel)))}°`;
    if (aligned && !wasAligned) vibrate(30); wasAligned = aligned;
    const acc = e.webkitCompassAccuracy; clear(status).append(acc != null && acc >= 0 ? infoNote(t('sensor_accuracy', { deg: Math.round(acc) })) : infoNote(t('no_accuracy_reported')));
  };

  async function enable() {
    clear(status);
    if (typeof DeviceOrientationEvent === 'undefined') return status.append(infoNote(t('unsupported_sensor'), 'warn'));
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') { const p = await DeviceOrientationEvent.requestPermission(); if (p !== 'granted') return status.append(infoNote(t('sensor_denied'), 'warn')); }
    } catch (e) { return status.append(infoNote(t('sensor_denied'), 'warn')); }
    evName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    handler = onOrientation; window.addEventListener(evName, handler);
    status.append(infoNote(t('compass_waiting')));
    watchdog = setTimeout(() => { if (!gotHeading) { clear(status).append(infoNote(t('no_heading'), 'warn')); } }, 3500);
  }

  const root = h('div', { dataset: { title: t('nav_qibla') } }, pageHeader(t('nav_qibla')),
    card({ style: { textAlign: 'center' } }, h('div', { class: 'row', style: { justifyContent: 'center', gap: '32px' } },
      h('div', { class: 'stat' }, h('b', { id: 'qibla-bearing' }, `${fmtNum(bearing, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}°`), h('span', {}, t('bearing_from_north'))),
      h('div', { class: 'stat' }, h('b', { id: 'qibla-distance' }, `${fmtNum(Math.round(km))} km`), h('span', {}, t('distance_to_kaaba')))),
      wrap, readout, btn(t('enable_compass'), enable, { ic: 'compass', id: 'enable-compass' }), h('div', { style: { height: '12px' } }), status),
    card({}, h('h3', {}, t('manual_fallback')), h('p', {}, t('manual_fallback_text', { bearing: fmtNum(Math.round(bearing)) })), h('p', { class: 'small muted' }, `${t('kaaba_coords')}: ${KAABA.latitude}°N, ${KAABA.longitude}°E`)),
    card({}, h('h3', {}, t('calibrate')), h('p', {}, t('calibrate_text')), h('p', { class: 'small muted' }, t('compass_accuracy_note'))));
  root._cleanup = () => { if (handler) window.removeEventListener(evName, handler); clearTimeout(watchdog); };
  return root;
}
