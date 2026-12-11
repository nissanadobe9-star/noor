import { h, clear, announce } from '../core/dom.js';
import { icon } from './icons.js';
import { t } from '../core/i18n.js';

export const card = (props, ...kids) => h('section', { ...props, class: `card ${props?.class || ''}` }, ...kids);

export function btn(label, onClick, { variant = 'primary', ic, size, ...rest } = {}) {
  return h('button', { type: 'button', class: `btn btn-${variant} ${size === 'lg' ? 'btn-lg' : ''}`, onClick, ...rest }, ic ? icon(ic, { size: 18 }) : null, label ? h('span', {}, label) : null);
}
export const iconBtn = (ic, label, onClick, extra = {}) => h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, title: label, onClick, ...extra }, icon(ic, { size: 20 }));

export function pageHeader(title, { back, actions = [], subtitle } = {}) {
  return h('header', { class: 'page-header' },
    back ? h('a', { class: 'icon-btn back-link', href: '#' + back, 'aria-label': t('back') }, icon('left', { size: 20 })) : null,
    h('div', { class: 'page-title' }, h('h1', {}, title), subtitle ? h('p', { class: 'muted' }, subtitle) : null),
    h('div', { class: 'page-actions' }, ...actions));
}

/* The four required screen states ------------------------------------------------ */
export const loadingState = (msg = t('loading')) => h('div', { class: 'state state-loading', role: 'status', 'aria-live': 'polite' }, h('div', { class: 'spinner', 'aria-hidden': 'true' }), h('p', {}, msg));
export const emptyState = (title, text, action) => h('div', { class: 'state state-empty' }, icon('info', { size: 32 }), h('h3', {}, title), text ? h('p', { class: 'muted' }, text) : null, action || null);
export const errorState = (msg, onRetry) => h('div', { class: 'state state-error', role: 'alert' }, icon('alert', { size: 32 }), h('h3', {}, t('error_generic')), h('p', { class: 'muted' }, msg || ''), onRetry ? btn(t('retry'), onRetry, { variant: 'secondary', ic: 'reset' }) : null);
export const successNote = (msg) => h('div', { class: 'note note-success', role: 'status' }, icon('check', { size: 18 }), h('span', {}, msg));
export const infoNote = (msg, kind = 'info') => h('div', { class: `note note-${kind}` }, icon(kind === 'warn' ? 'alert' : 'info', { size: 18 }), h('span', {}, msg));

/** Render an async view into `host`: loading -> content | error(with retry). `render` returns Node|Node[] */
export async function asyncInto(host, load, render) {
  clear(host).append(loadingState());
  try {
    const data = await load();
    const out = render(data);
    clear(host).append(...[].concat(out));
  } catch (e) {
    console.error(e);
    clear(host).append(errorState(e.message, () => asyncInto(host, load, render)));
  }
}

export function toggle(label, checked, onChange, { id, hint } = {}) {
  const input = h('input', { type: 'checkbox', role: 'switch', id, checked: checked || undefined, onChange: (e) => onChange(e.target.checked) });
  if (checked) input.checked = true;
  return h('label', { class: 'toggle-row' }, h('span', { class: 'toggle-text' }, h('span', {}, label), hint ? h('small', { class: 'muted' }, hint) : null), input, h('span', { class: 'switch', 'aria-hidden': 'true' }));
}

export function segmented(options, value, onChange, { label } = {}) {
  const wrap = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': label || undefined });
  for (const o of options) {
    const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(o.value === value), class: o.value === value ? 'on' : '', onClick: () => { onChange(o.value); [...wrap.children].forEach((c) => { const on = c === b; c.classList.toggle('on', on); c.setAttribute('aria-checked', String(on)); }); } }, o.label);
    wrap.append(b);
  }
  return wrap;
}

export function field(label, input, { hint, id } = {}) {
  const fid = id || input.id || `f_${Math.random().toString(36).slice(2, 8)}`;
  input.id = fid;
  return h('div', { class: 'field' }, h('label', { for: fid }, label), input, hint ? h('small', { class: 'muted' }, hint) : null);
}
export const select = (options, value, onChange, props = {}) => {
  const s = h('select', { ...props, onChange: (e) => onChange(e.target.value) }, ...options.map((o) => h('option', { value: o.value }, o.label)));
  s.value = value; return s;
};

/** Promise-based confirm dialog. Resolves true/false. Traps Esc, focuses the safe action. */
export function confirmDialog({ title, text, confirmLabel = t('confirm'), danger = false }) {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const close = (v) => { overlay.remove(); prev?.focus?.(); resolve(v); };
    const cancel = btn(t('cancel'), () => close(false), { variant: 'ghost' });
    const ok = btn(confirmLabel, () => close(true), { variant: danger ? 'danger' : 'primary' });
    const overlay = h('div', { class: 'overlay', onClick: (e) => { if (e.target === overlay) close(false); }, onKeydown: (e) => { if (e.key === 'Escape') close(false); } },
      h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dlg-title' }, h('h2', { id: 'dlg-title' }, title), text ? h('p', {}, text) : null, h('div', { class: 'dialog-actions' }, cancel, ok)));
    document.body.append(overlay);
    cancel.focus(); announce(title);
  });
}

/** Circular progress ring (SVG). value 0..1. */
export function ring(value, { size = 120, stroke = 8, children } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const svg = h('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, class: 'ring', 'aria-hidden': 'true', __svg: true },
    h('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: 'var(--ring-track)', 'stroke-width': stroke, __svg: true }),
    h('circle', { class: 'ring-bar', cx: size / 2, cy: size / 2, r, fill: 'none', stroke: 'var(--accent)', 'stroke-width': stroke, 'stroke-linecap': 'round', 'stroke-dasharray': c, 'stroke-dashoffset': c * (1 - Math.min(1, Math.max(0, value))), transform: `rotate(-90 ${size / 2} ${size / 2})`, __svg: true }));
  return h('div', { class: 'ring-wrap', style: { width: size + 'px', height: size + 'px' } }, svg, children ? h('div', { class: 'ring-center' }, children) : null);
}
export function setRing(wrap, value, size = 120, stroke = 8) {
  const bar = wrap.querySelector('.ring-bar'); if (!bar) return;
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  bar.setAttribute('stroke-dashoffset', String(c * (1 - Math.min(1, Math.max(0, value)))));
}

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
