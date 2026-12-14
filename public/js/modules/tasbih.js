// Module 02: Advanced Digital Tasbih (primary feature). Screen 08.
import { h, clear, vibrate, announce, toast } from '../core/dom.js';
import { t, fmtNum, getLang } from '../core/i18n.js';
import { getState, saveSettings } from '../core/store.js';
import { tasbih, customDhikr, favorites } from '../core/services.js';
import { DHIKR, dhikrById } from '../data/dhikr.js';
import { PRESET_TARGETS, progress, lapInfo, dayKey, totalsByMonth } from '../domain/tasbih.js';
import { btn, iconBtn, pageHeader, card, confirmDialog, ring, toggle, reducedMotion } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export async function resolveDhikr(id) {
  return dhikrById(id) || (await customDhikr.list()).find((d) => d.id === id) || null;
}

let audioCtx;
function tick() {
  if (!getState().sound) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = 660; g.gain.value = 0.05; o.connect(g); g.connect(audioCtx.destination);
    o.start(); g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.08); o.stop(audioCtx.currentTime + 0.09);
  } catch { /* audio blocked */ }
}

export default async function view() {
  const root = h('div', { dataset: { title: t('nav_tasbih') } });
  const st = () => tasbih.state;
  const d = await resolveDhikr(st().dhikrId) || DHIKR[0];
  let dhikr = d;
  const SIZE = 300, STROKE = 10;

  const countEl = h('div', { class: 'count', 'aria-hidden': 'true' }, fmtNum(st().count));
  const ofEl = h('div', { class: 'of', 'aria-hidden': 'true' });
  const ringSvg = ring(progress(st()), { size: SIZE, stroke: STROKE });
  const ringSvgEl = ringSvg.querySelector('svg'); ringSvgEl.classList.add('ring');
  const live = h('div', { class: 'sr-only', 'aria-live': 'polite', id: 'tasbih-live' });

  const counter = h('button', { type: 'button', class: 'tasbih-btn', id: 'tasbih-counter', 'aria-describedby': 'tasbih-live' },
    h('div', { style: { position: 'absolute', inset: 0 } }, ringSvgEl), h('div', { class: 'face' }, countEl, ofEl));

  function labels() {
    const s = st(); const lap = lapInfo(s);
    countEl.textContent = fmtNum(s.count);
    ofEl.textContent = `${t('target')}: ${fmtNum(s.target)}${lap.laps > 0 ? ` · ${t('lap')} ${fmtNum(lap.laps + 1)}` : ''}`;
    counter.setAttribute('aria-label', t('counter_label', { count: fmtNum(s.count), target: fmtNum(s.target), dhikr: dhikr.translit || dhikr.name || '' }));
    ringSvgEl.querySelector('.ring-bar')?.setAttribute('stroke-dashoffset', String(2 * Math.PI * ((SIZE - STROKE) / 2) * (1 - progress(s))));
  }

  // Pointer-based tap with idempotent event ids: pointerdown is the only counting path for pointer/touch;
  // keyboard uses keydown (no auto-repeat). A synthesized click after pointerdown is ignored.
  let lastPointerAt = 0, evSeq = 0;
  const doTap = (eventId) => {
    const r = tasbih.tap(eventId);
    if (!r.changed) return;
    if (getState().haptics) vibrate(r.justCompleted ? [40, 40, 80] : 10);
    tick(); labels();
    if (r.justCompleted) { counter.classList.remove('done'); void counter.offsetWidth; if (!reducedMotion()) counter.classList.add('done'); live.textContent = t('target_reached', { target: fmtNum(st().target) }); toast(t('target_reached', { target: fmtNum(st().target) })); }
    else if (st().count % 10 === 0) live.textContent = fmtNum(st().count);
  };
  counter.addEventListener('pointerdown', (e) => { if (e.button > 0) return; lastPointerAt = e.timeStamp; e.preventDefault(); doTap(`p${e.pointerId}-${e.timeStamp}`); });
  counter.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); doTap(`k${++evSeq}-${e.timeStamp}`); } });
  counter.addEventListener('click', (e) => { e.preventDefault(); }); // never counts: prevents double-fire after pointerdown/keyboard

  const unsub = tasbih.on(() => labels());

  /* dhikr text card */
  const dhikrCard = h('section', { class: 'card dhikr-card', 'aria-live': 'off' });
  const paintDhikr = async () => {
    dhikr = await resolveDhikr(st().dhikrId) || DHIKR[0];
    const fav = await favorites.has('dhikr', dhikr.id);
    clear(dhikrCard).append(
      h('div', { class: 'row row-between' }, h('span', { class: 'tag' }, dhikr.custom ? t('custom_badge') : t('review_pending')),
        h('div', { class: 'row' }, iconBtn('star', fav ? t('unfavorite') : t('favorite'), async (e) => { const b = e.currentTarget; const on = await favorites.toggle('dhikr', dhikr.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }, { class: `icon-btn ${fav ? 'on' : ''}`, 'aria-pressed': String(fav), id: 'fav-dhikr' }),
          h('a', { class: 'icon-btn', href: '#/tasbih/library', 'aria-label': t('library') }, icon('list')))),
      h('p', { class: 'dhikr-ar arabic', lang: 'ar', dir: 'rtl' }, dhikr.ar),
      h('p', {}, h('b', {}, dhikr.translit || '')),
      dhikr.bnPron ? h('p', { class: 'muted', lang: 'bn' }, dhikr.bnPron) : null,
      h('p', { lang: 'en' }, dhikr.en || ''), dhikr.bn ? h('p', { lang: 'bn' }, dhikr.bn) : null,
      dhikr.ref ? h('p', { class: 'source-line' }, `${t('reference')}: ${dhikr.ref}`) : null);
  };

  /* targets */
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': t('target') });
  const custom = h('input', { type: 'number', min: 1, max: 1000000, step: 1, inputmode: 'numeric', placeholder: t('custom_target'), 'aria-label': t('custom_target'), id: 'custom-target', style: { maxWidth: '140px' } });
  const paintChips = () => {
    clear(chips).append(...PRESET_TARGETS.map((n) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(st().target === n), 'data-target': n, onClick: async () => { await tasbih.setTarget(n); paintChips(); labels(); } }, fmtNum(n))),
      custom, btn(t('set'), async () => { const n = Math.trunc(Number(custom.value)); if (!Number.isFinite(n) || n < 1) return toast(t('invalid_number'), 'error'); await tasbih.setTarget(n); custom.value = ''; paintChips(); labels(); }, { variant: 'secondary', id: 'set-custom' }));
  };

  /* actions */
  const actions = h('div', { class: 'row wrap', style: { justifyContent: 'center' } },
    btn(t('undo'), () => { tasbih.undo(); labels(); }, { variant: 'secondary', ic: 'undo', id: 'undo-btn' }),
    btn(t('reset'), async () => { if (st().count === 0) return; const ok = await confirmDialog({ title: t('reset_confirm'), text: t('reset_confirm_text', { count: fmtNum(st().count) }), confirmLabel: t('reset'), danger: true }); if (ok) { await tasbih.reset(); labels(); paintStats(); } }, { variant: 'secondary', ic: 'reset', id: 'reset-btn' }));

  const prefs = card({}, toggle(t('haptics'), getState().haptics, (v) => saveSettings({ haptics: v })), toggle(t('sound'), getState().sound, (v) => saveSettings({ sound: v })));

  const stats = h('div', { class: 'grid grid-3' });
  async function paintStats() {
    const rows = await tasbih.daily(); const today = dayKey(Date.now(), getState().location?.timeZone);
    const t0 = rows.filter((r) => r.date === today).reduce((a, r) => a + r.count, 0);
    const month = totalsByMonth(rows)[today.slice(0, 7)] || 0; const all = rows.reduce((a, r) => a + r.count, 0);
    clear(stats).append(...[[t('today'), t0], [t('this_month'), month], [t('total'), all]].map(([l, v]) => h('div', { class: 'card stat', style: { margin: 0 } }, h('b', { 'data-stat': l }, fmtNum(v)), h('span', {}, l))));
  }
  const unsub2 = tasbih.on((_, ev) => { if (ev !== 'select') setTimeout(paintStats, 50); });

  root.append(...[pageHeader(t('nav_tasbih'), { actions: [h('a', { class: 'icon-btn', href: '#/tasbih/history', 'aria-label': t('history') }, icon('history'))] }),
    tasbih.resumed && st().count > 0 ? h('div', { class: 'note note-success' }, icon('check', { size: 18 }), h('span', {}, t('session_resumed', { count: fmtNum(st().count) }))) : null,
    dhikrCard, h('div', { class: 'tasbih-stage' }, counter), live, actions, h('div', { style: { height: '16px' } }), chips, h('div', { style: { height: '16px' } }), stats, prefs,
    h('p', { class: 'muted small' }, t('tasbih_privacy'))].filter(Boolean));
  tasbih.resumed = false;
  await paintDhikr(); paintChips(); labels(); paintStats();
  const unsub3 = tasbih.on((_, ev) => { if (ev === 'select') { paintDhikr(); labels(); paintChips(); } });
  root._cleanup = () => { unsub(); unsub2(); unsub3(); };
  return root;
}
