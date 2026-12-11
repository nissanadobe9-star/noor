// Screens 01-06: Splash (in index.html), Welcome, Language, Onboarding intro, Location setup, Prayer preferences.
import { h, clear, toast } from '../core/dom.js';
import { t, setLang, LANGUAGES, getLang } from '../core/i18n.js';
import { getState, saveSettings } from '../core/store.js';
import { navigate, refresh } from '../core/router.js';
import { btn, field, select, infoNote, loadingState, emptyState } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { searchPlaces, getDeviceLocation } from '../providers/geocode.js';
import { METHODS, suggestMethod } from '../domain/prayer.js';
import { locationPicker } from './locationPicker.js';

export default async function view() {
  const root = h('div', { class: 'onboard', dataset: { title: t('welcome_title') } });
  let step = 0; const STEPS = 5;
  const draft = { name: getState().name || '', location: getState().location, prayer: { ...getState().prayer } };

  const dots = () => h('div', { class: 'step-dots', 'aria-hidden': 'true' }, ...Array.from({ length: STEPS }, (_, i) => h('i', { class: i === step ? 'on' : '' })));
  const go = (n) => { step = n; paint(); };

  function paint() {
    clear(root).append(dots());
    const body = [stepWelcome, stepLanguage, stepName, stepLocation, stepPrefs][step]();
    root.append(body);
    root.querySelector('h1')?.focus?.();
  }

  const stepWelcome = () => h('div', { class: 'stack', style: { textAlign: 'center' } },
    h('div', { class: 'brand-mark', style: { width: '72px', height: '72px', margin: '0 auto', borderRadius: '24px', background: 'var(--gold)', color: 'var(--deep)', display: 'grid', placeItems: 'center', fontSize: '2rem', fontWeight: 800 }, 'aria-hidden': 'true' }, 'ن'),
    h('h1', { tabindex: -1 }, t('welcome_title')), h('p', { class: 'muted' }, t('tagline')), h('p', {}, t('welcome_text')),
    infoNote(t('guest_note')), btn(t('get_started'), () => go(1), { size: 'lg' }));

  const stepLanguage = () => h('div', { class: 'stack' }, h('h1', { tabindex: -1 }, t('choose_language')),
    h('div', { class: 'lang-grid' }, ...Object.values(LANGUAGES).map((l) => h('button', { type: 'button', class: 'lang-opt', lang: l.code, 'aria-pressed': String(l.code === getLang()), onClick: async () => { setLang(l.code); await saveSettings({ language: l.code }); paint(); } }, l.label))),
    h('div', { class: 'row row-between' }, btn(t('back'), () => go(0), { variant: 'ghost' }), btn(t('next'), () => go(2))));

  const stepName = () => {
    const input = h('input', { type: 'text', value: draft.name, autocomplete: 'name', maxlength: 60, name: 'name' }); input.value = draft.name;
    return h('div', { class: 'stack' }, h('h1', { tabindex: -1 }, t('your_name')), field(t('name_optional'), input),
      h('div', { class: 'row row-between' }, btn(t('back'), () => go(1), { variant: 'ghost' }), btn(t('next'), () => { draft.name = input.value.trim().slice(0, 60); go(3); })));
  };

  const stepLocation = () => {
    const holder = h('div');
    const picker = locationPicker({ initial: draft.location, onPick: (l) => { draft.location = l; const sug = suggestMethod(l.timeZone); draft.prayer = { ...draft.prayer, ...sug }; paint(); } });
    holder.append(picker);
    return h('div', { class: 'stack' }, h('h1', { tabindex: -1 }, t('loc_title')), h('p', { class: 'muted' }, t('loc_text')), holder,
      draft.location ? infoNote(`${t('location_set')}: ${draft.location.name || ''} ${draft.location.country || ''} (${draft.location.latitude.toFixed(2)}, ${draft.location.longitude.toFixed(2)}) · ${draft.location.timeZone}`, 'info') : null,
      h('div', { class: 'row row-between' }, btn(t('back'), () => go(2), { variant: 'ghost' }), btn(draft.location ? t('next') : t('skip'), () => go(4), { id: 'loc-next' })));
  };

  const stepPrefs = () => {
    const m = select(Object.values(METHODS).map((x) => ({ value: x.id, label: x.name })), draft.prayer.method, (v) => { draft.prayer.method = v; });
    const a = select([{ value: 'standard', label: t('asr_standard') }, { value: 'hanafi', label: t('asr_hanafi') }], draft.prayer.asr, (v) => { draft.prayer.asr = v; });
    return h('div', { class: 'stack' }, h('h1', { tabindex: -1 }, t('prefs_title')),
      draft.location ? infoNote(t('suggested_for_tz', { tz: draft.location.timeZone })) : infoNote(t('no_location_text'), 'warn'),
      field(t('calc_method'), m, { id: 'ob-method' }), field(t('asr_method'), a, { id: 'ob-asr' }),
      h('div', { class: 'row row-between' }, btn(t('back'), () => go(3), { variant: 'ghost' }),
        btn(t('finish'), async () => { await saveSettings({ onboarded: true, name: draft.name, location: draft.location, prayer: draft.prayer }); toast(t('setup_done')); navigate('/home'); }, { id: 'finish-onboarding' })));
  };

  paint();
  return root;
}
