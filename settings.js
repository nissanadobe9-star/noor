// Module 12 / Screens 26-32: Notification settings, Profile, App settings, Language, Theme, Privacy, Backup & Restore (+ location, prayer, storage, account).
import { h, clear, toast, download } from '../core/dom.js';
import { t, setLang, LANGUAGES, getLang, fmtNum } from '../core/i18n.js';
import { getState, saveSettings } from '../core/store.js';
import { refresh, navigate } from '../core/router.js';
import { backup } from '../core/services.js';
import { pendingCount, syncStatus } from '../core/sync.js';
import { permission, requestPermission, support, testNotification } from '../core/notify.js';
import { METHODS, suggestMethod, OBLIGATORY } from '../domain/prayer.js';
import { pageHeader, card, field, select, toggle, segmented, btn, infoNote, confirmDialog, errorState } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { locationPicker } from './locationPicker.js';
import { installState, promptInstall } from '../main.js';

const SECTIONS = [['profile', 'user'], ['language', 'globe'], ['theme', 'sun'], ['location', 'pin'], ['prayer', 'clock'], ['notifications', 'bell'], ['storage', 'download'], ['backup', 'history'], ['privacy', 'shield'], ['account', 'user']];

const sections = {
  profile() {
    const s = getState(); const name = h('input', { type: 'text', maxlength: 60, name: 'name', value: s.name }); name.value = s.name;
    return [card({}, field(t('your_name'), name), btn(t('save'), async () => { await saveSettings({ name: name.value.trim().slice(0, 60) }); toast(t('saved')); }, { id: 'save-profile' })), card({}, h('h3', {}, t('guest_mode')), h('p', { class: 'muted' }, t('guest_note')))];
  },
  language() {
    return [card({}, h('div', { class: 'lang-grid' }, ...Object.values(LANGUAGES).map((l) => h('button', { type: 'button', class: 'lang-opt', lang: l.code, 'data-lang': l.code, 'aria-pressed': String(getLang() === l.code), onClick: async () => { setLang(l.code); await saveSettings({ language: l.code }); refresh(); } }, l.label))), h('p', { class: 'muted small', style: { marginTop: '12px' } }, t('language_note')))];
  },
  theme() {
    return [card({}, segmented([{ value: 'light', label: t('theme_light') }, { value: 'dark', label: t('theme_dark') }, { value: 'system', label: t('theme_system') }], getState().theme, (v) => saveSettings({ theme: v }), { label: t('theme') }))];
  },
  location() {
    const l = getState().location; const box = h('div');
    const picker = locationPicker({ initial: l, onPick: async (p) => { const sug = suggestMethod(p.timeZone); await saveSettings({ location: p }); toast(`${t('location_set')}: ${p.name || ''} ${p.timeZone}`); refresh(); } });
    return [l ? infoNote(`${t('location')}: ${[l.name, l.country].filter(Boolean).join(', ')} (${l.latitude.toFixed(3)}, ${l.longitude.toFixed(3)}) · ${l.timeZone} · ${l.source || ''}`) : infoNote(t('no_location_text'), 'warn'), card({}, picker), box];
  },
  prayer() {
    const s = getState(); const p = s.prayer; const adj = p.adjustments || {};
    const rows = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => { const i = h('input', { type: 'number', min: -30, max: 30, step: 1, value: adj[k] || 0, 'aria-label': `${t(k)} ${t('adjust_minutes')}`, style: { width: '96px' }, 'data-adjust': k, onChange: (e) => { const v = Math.max(-30, Math.min(30, Math.trunc(Number(e.target.value) || 0))); e.target.value = v; saveSettings({ prayer: { adjustments: { ...getState().prayer.adjustments, [k]: v } } }); } }); return h('div', { class: 'row row-between' }, h('span', {}, t(k)), i); });
    return [card({}, field(t('calc_method'), select(Object.values(METHODS).map((m) => ({ value: m.id, label: m.name })), p.method, (v) => saveSettings({ prayer: { method: v } }), { id: 'set-method' })),
      field(t('asr_method'), select([{ value: 'standard', label: t('asr_standard') }, { value: 'hanafi', label: t('asr_hanafi') }], p.asr, (v) => saveSettings({ prayer: { asr: v } }), { id: 'set-asr' })),
      toggle(t('time_12h'), p.hour12, (v) => saveSettings({ prayer: { hour12: v } })), h('p', { class: 'small muted' }, t('method_authority_note'))), card({}, h('h3', {}, t('adjust_minutes')), h('p', { class: 'small muted' }, t('adjust_note')), ...rows)];
  },
  notifications() {
    const s = getState(); const n = s.notifications; const perm = permission(); const sup = support();
    const upd = (patch) => saveSettings({ notifications: patch });
    const timeIn = (val, on) => { const i = h('input', { type: 'time', value: val, 'aria-label': t('time'), style: { width: '140px' }, onChange: (e) => on(e.target.value) }); i.value = val; return i; };
    const custom = h('div'); const label = h('input', { type: 'text', maxlength: 60, 'aria-label': t('label'), id: 'custom-label' }); const time = h('input', { type: 'time', value: '09:00', 'aria-label': t('time'), id: 'custom-time' }); time.value = '09:00';
    const paintCustom = () => clear(custom).append(...(getState().notifications.custom || []).map((c) => h('div', { class: 'row row-between' }, h('span', {}, `${c.label} · ${c.time}`), btn(t('delete'), () => { upd({ custom: getState().notifications.custom.filter((x) => x.id !== c.id) }); paintCustom(); }, { variant: 'ghost', ic: 'trash' }))));
    const permNote = !sup.notifications ? infoNote(t('notif_unsupported'), 'warn') : perm === 'denied' ? infoNote(t('notif_denied'), 'warn') : perm === 'granted' ? infoNote(t('notif_granted')) : infoNote(t('notif_default'));
    paintCustom();
    return [infoNote(t('notif_limit_note'), 'warn'), permNote,
      card({}, toggle(t('enable_notifications'), n.enabled, async (v) => { if (v && perm === 'default') { const r = await requestPermission(); if (r === 'denied') toast(t('notif_denied'), 'error'); } upd({ enabled: v }); refresh(); }, { id: 'notif-enabled' }),
        btn(t('test_notification'), testNotification, { variant: 'secondary', ic: 'bell', id: 'notif-test' })),
      card({}, h('h3', {}, t('prayer_reminders')), ...OBLIGATORY.map((p) => toggle(t(p), n.prayer[p], (v) => upd({ prayer: { [p]: v } }), { id: `notif-${p}` })), field(t('lead_minutes'), select([0, 5, 10, 15, 30].map((m) => ({ value: String(m), label: fmtNum(m) })), String(n.leadMinutes || 0), (v) => upd({ leadMinutes: Number(v) })))),
      card({}, h('h3', {}, t('other_reminders')),
        h('div', { class: 'row row-between' }, toggle(t('quran_reminder'), n.quran.on, (v) => upd({ quran: { on: v } })), timeIn(n.quran.time, (v) => upd({ quran: { time: v } }))),
        h('div', { class: 'row row-between' }, toggle(t('morning_azkar'), n.morningAzkar.on, (v) => upd({ morningAzkar: { on: v } })), timeIn(n.morningAzkar.time, (v) => upd({ morningAzkar: { time: v } }))),
        h('div', { class: 'row row-between' }, toggle(t('evening_azkar'), n.eveningAzkar.on, (v) => upd({ eveningAzkar: { on: v } })), timeIn(n.eveningAzkar.time, (v) => upd({ eveningAzkar: { time: v } })))),
      card({}, h('h3', {}, t('custom_reminder')), custom, h('form', { class: 'row wrap', onSubmit: (e) => { e.preventDefault(); if (!label.value.trim()) return; upd({ custom: [...(getState().notifications.custom || []), { id: `c${Date.now().toString(36)}`, label: label.value.trim().slice(0, 60), time: time.value }] }); label.value = ''; paintCustom(); } }, label, time, h('button', { class: 'btn btn-secondary', type: 'submit', id: 'add-reminder' }, t('add'))))];
  },
  storage() {
    const out = h('div', { id: 'storage-info' }, t('loading')); const inst = installState();
    (async () => { let txt = ''; try { const e = await navigator.storage?.estimate?.(); if (e) txt = `${t('storage_used')}: ${(e.usage / 1048576).toFixed(2)} MB / ${(e.quota / 1048576).toFixed(0)} MB`; } catch { /* n/a */ } const q = await pendingCount(); clear(out).append(h('p', {}, txt || t('storage_unknown')), h('p', {}, `${t('sync_pending')}: ${fmtNum(q)}`)); })();
    const cacheBtn = btn(t('clear_audio_cache'), async () => { await caches?.delete('noor-audio-v1'); toast(t('done')); }, { variant: 'secondary' });
    return [card({}, h('h3', {}, t('offline_storage')), out, cacheBtn), card({}, h('h3', {}, t('install_app')), inst.standalone ? h('p', {}, t('installed')) : inst.canPrompt ? btn(t('install'), () => promptInstall(), { ic: 'download' }) : h('p', { class: 'muted' }, inst.ios ? t('install_hint_ios') : t('install_hint_other')))];
  },
  backup() {
    const msg = h('div', { 'aria-live': 'polite' });
    const file = h('input', { type: 'file', accept: 'application/json,.json', id: 'restore-file', 'aria-label': t('restore'), onChange: async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const n = await backup.restore(JSON.parse(await f.text())); clear(msg).append(infoNote(t('restore_ok', { n: fmtNum(n) }))); } catch { clear(msg).append(infoNote(t('restore_fail'), 'warn')); } e.target.value = ''; } });
    return [card({}, h('h3', {}, t('backup')), h('p', { class: 'muted' }, t('backup_text')), btn(t('export_data'), async () => { download(`noor-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await backup.export(), null, 2)); toast(t('backup_ok')); }, { ic: 'download', id: 'export-btn' })), card({}, h('h3', {}, t('restore')), field(t('restore_file'), file), msg)];
  },
  privacy() {
    return [infoNote(t('privacy_text')), card({}, h('h3', {}, t('delete_data')), h('p', { class: 'muted' }, t('delete_data_text')), btn(t('delete_data'), async () => { if (await confirmDialog({ title: t('delete_data_confirm'), text: t('delete_data_confirm_text'), danger: true, confirmLabel: t('delete') })) { await backup.wipe(); localStorage.clear(); await caches?.delete('noor-audio-v1'); location.hash = '#/welcome'; location.reload(); } }, { variant: 'danger', ic: 'trash', id: 'wipe-btn' }))];
  },
  account() {
    const st = syncStatus();
    return [card({}, h('h3', {}, t('account')), h('p', {}, t('guest_mode')), infoNote(t('account_unavailable'), 'warn'), h('p', { class: 'small muted' }, `${t('sync_status')}: ${t(`sync_${st.status}`)}`))];
  },
};

export default async function view({ params }) {
  const sec = params.section;
  if (!sec) {
    return h('div', { dataset: { title: t('nav_settings') } }, pageHeader(t('nav_settings')), h('ul', { class: 'list card' }, ...SECTIONS.map(([k, ic]) => h('li', {}, h('a', { class: 'list-link', href: `#/settings/${k}`, 'data-section': k }, icon(ic), h('span', { class: 'grow' }, t(`sec_${k}`)), icon('right', { size: 18, class: 'icon-flip' }))))), h('p', { class: 'muted small' }, 'NOOR 0.1.0'));
  }
  if (!sections[sec]) return errorState(t('not_found'));
  return h('div', { dataset: { title: t(`sec_${sec}`) } }, pageHeader(t(`sec_${sec}`), { back: '/settings' }), ...[].concat(sections[sec]()));
}
