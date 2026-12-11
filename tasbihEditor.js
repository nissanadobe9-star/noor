// Screen 10: Custom Dhikr Editor (create / edit / delete). Validated; user text only, never presented as sourced.
import { h, toast } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { customDhikr, tasbih } from '../core/services.js';
import { navigate } from '../core/router.js';
import { toSafeInt } from '../domain/tasbih.js';
import { btn, field, pageHeader, confirmDialog, errorState, infoNote } from '../ui/components.js';

export default async function view({ params }) {
  const isNew = params.id === 'new';
  const existing = isNew ? null : (await customDhikr.list()).find((d) => d.id === params.id);
  if (!isNew && !existing) return errorState(t('not_found'));
  const v = existing || { ar: '', translit: '', bnPron: '', en: '', bn: '', defaultTarget: 33 };
  const mk = (name, val, props = {}) => { const i = h(props.area ? 'textarea' : 'input', { name, type: props.area ? undefined : (props.type || 'text'), maxlength: props.max || 300, ...props.attrs }); i.value = val ?? ''; return i; };
  const ar = mk('ar', v.ar, { attrs: { dir: 'rtl', lang: 'ar', class: 'arabic' } }), tr = mk('translit', v.translit), bp = mk('bnPron', v.bnPron), en = mk('en', v.en, { area: true }), bn = mk('bn', v.bn, { area: true }), tg = mk('defaultTarget', v.defaultTarget, { type: 'number', attrs: { min: 1, max: 1000000, inputmode: 'numeric' } });
  const err = h('div', { role: 'alert', 'aria-live': 'assertive' });
  const save = async () => {
    const errors = [];
    if (!ar.value.trim() && !tr.value.trim()) errors.push(t('dhikr_need_text'));
    const target = toSafeInt(tg.value, { min: 1, fallback: NaN });
    if (!Number.isFinite(target)) errors.push(t('invalid_number'));
    if (errors.length) { err.replaceChildren(infoNote(errors.join(' '), 'warn')); return; }
    const rec = await customDhikr.save({ ...(existing || {}), ar: ar.value.trim(), translit: tr.value.trim(), bnPron: bp.value.trim(), en: en.value.trim(), bn: bn.value.trim(), defaultTarget: target });
    toast(t('saved')); await tasbih.selectDhikr(rec.id, rec.defaultTarget); navigate('/tasbih');
  };
  const root = h('div', { dataset: { title: t('edit_dhikr') } }, pageHeader(isNew ? t('new_dhikr') : t('edit_dhikr'), { back: '/tasbih/library' }),
    h('form', { class: 'card', onSubmit: (e) => { e.preventDefault(); save(); } },
      infoNote(t('custom_dhikr_note')), field(t('dhikr_ar'), ar), field(t('dhikr_translit'), tr), field(t('dhikr_bnpron'), bp), field(t('dhikr_meaning_en'), en), field(t('dhikr_meaning_bn'), bn), field(t('target'), tg), err,
      h('div', { class: 'row row-between' }, !isNew ? btn(t('delete'), async () => { if (await confirmDialog({ title: t('delete_confirm'), danger: true, confirmLabel: t('delete') })) { await customDhikr.remove(existing.id); navigate('/tasbih/library'); } }, { variant: 'danger', ic: 'trash' }) : h('span'), h('button', { type: 'submit', class: 'btn btn-primary', id: 'save-dhikr' }, t('save')))));
  return root;
}
