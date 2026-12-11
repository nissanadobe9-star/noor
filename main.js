// App shell: boot, navigation, routing, PWA install/update, offline indicator.
import { h, clear, $, toast } from './core/dom.js';
import { loadSettings, getState, saveSettings, subscribe, flushSettings } from './core/store.js';
import { setLang, t, detectLang } from './core/i18n.js';
import { route, startRouter, navigate, currentRoute, refresh } from './core/router.js';
import { tasbih } from './core/services.js';
import { startScheduler } from './core/notify.js';
import { startAutoSync, setProvider, flush as syncFlush } from './core/sync.js';
import { icon } from './ui/icons.js';
import { loadingState, errorState } from './ui/components.js';

const NAV = [
  { path: '/home', key: 'nav_home', ic: 'home' }, { path: '/tasbih', key: 'nav_tasbih', ic: 'tasbih' },
  { path: '/prayer', key: 'nav_prayer', ic: 'clock' }, { path: '/quran', key: 'nav_quran', ic: 'book' },
  { path: '/dua', key: 'nav_dua', ic: 'heart' }, { path: '/qibla', key: 'nav_qibla', ic: 'compass' },
  { path: '/calendar', key: 'nav_calendar', ic: 'calendar' }, { path: '/tracker', key: 'nav_tracker', ic: 'tracker' },
  { path: '/audio', key: 'nav_audio', ic: 'audio' }, { path: '/ramadan', key: 'nav_ramadan', ic: 'moon' },
  { path: '/settings', key: 'nav_settings', ic: 'settings' },
];
const MOBILE = [NAV[0], NAV[1], NAV[2], NAV[3], { path: '/more', key: 'nav_more', ic: 'grid' }];

const MODULES = {
  '/welcome': () => import('./modules/onboarding.js'),
  '/home': () => import('./modules/home.js'),
  '/tasbih': () => import('./modules/tasbih.js'),
  '/tasbih/library': () => import('./modules/tasbihLibrary.js'),
  '/tasbih/edit/:id': () => import('./modules/tasbihEditor.js'),
  '/tasbih/history': () => import('./modules/tasbihHistory.js'),
  '/prayer': () => import('./modules/prayer.js'),
  '/prayer/month': () => import('./modules/prayerMonth.js'),
  '/quran': () => import('./modules/quran.js'),
  '/quran/import': () => import('./modules/quranImport.js'),
  '/quran/read/:surah': () => import('./modules/quranReader.js'),
  '/dua': () => import('./modules/dua.js'),
  '/dua/:cat': () => import('./modules/dua.js'),
  '/qibla': () => import('./modules/qibla.js'),
  '/calendar': () => import('./modules/calendar.js'),
  '/tracker': () => import('./modules/tracker.js'),
  '/tracker/history': () => import('./modules/trackerHistory.js'),
  '/audio': () => import('./modules/audio.js'),
  '/ramadan': () => import('./modules/ramadan.js'),
  '/more': () => import('./modules/more.js'),
  '/settings': () => import('./modules/settings.js'),
  '/settings/:section': () => import('./modules/settings.js'),
};
for (const [p, loader] of Object.entries(MODULES)) route(p, loader);

let deferredInstall = null;
export const installState = () => ({ canPrompt: !!deferredInstall, standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, ios: /iphone|ipad|ipod/i.test(navigator.userAgent) });
export async function promptInstall() { if (!deferredInstall) return null; deferredInstall.prompt(); const r = await deferredInstall.userChoice; deferredInstall = null; return r.outcome; }
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });

function applyTheme() {
  const pref = getState().theme;
  const dark = pref === 'dark' || (pref === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#08201B' : '#0B2822');
}

let shell = null, view = null, cleanup = null;
function buildShell() {
  const app = $('#app'); clear(app);
  const side = h('nav', { class: 'sidebar', 'aria-label': t('nav_main') },
    h('div', { class: 'brand' }, h('div', { class: 'brand-mark', 'aria-hidden': 'true' }, 'ن'), h('div', {}, h('b', {}, 'NOOR'), h('small', {}, t('tagline')))),
    ...NAV.map((n) => h('a', { class: 'side-link', href: '#' + n.path, dataset: { path: n.path } }, icon(n.ic), t(n.key))));
  const bottom = h('nav', { class: 'bottom-nav', 'aria-label': t('nav_main') },
    ...MOBILE.map((n) => h('a', { class: 'nav-item', href: '#' + n.path, dataset: { path: n.path } }, icon(n.ic, { size: 22 }), h('span', {}, t(n.key)))));
  const badge = h('span', { id: 'net-badge', class: 'badge badge-warn', hidden: navigator.onLine ? '' : null }, icon('wifioff', { size: 14 }), t('offline_badge'));
  badge.hidden = navigator.onLine;
  view = h('main', { class: 'main', id: 'main', tabindex: '-1' });
  shell = { side, bottom, badge };
  app.append(side, h('div', {}, h('div', { class: 'main', style: { paddingBottom: 0, paddingTop: '8px' } }, h('div', { class: 'topbar' }, badge)), view), bottom);
  $('#skip-link').textContent = t('skip_to_content');
}
function markNav(path) {
  const top = '/' + (path.split('/')[1] || 'home');
  const inMore = !MOBILE.some((n) => n.path === top);
  for (const a of document.querySelectorAll('[data-path]')) {
    const p = a.dataset.path;
    const on = p === top || (p === '/more' && inMore && a.closest('.bottom-nav'));
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

let shellStale = false;
async function render(r) {
  if (!r) return;
  if (shellStale && r.path !== '/welcome') { shellStale = false; buildShell(); }
  const s = getState();
  if (!s.onboarded && r.path !== '/welcome') return navigate('/welcome');
  if (s.onboarded && r.path === '/welcome') return navigate('/home');
  cleanup?.(); cleanup = null;
  document.body.classList.toggle('onboarding', r.path === '/welcome');
  if (!shell || !document.body.contains(view)) buildShell();
  $('.sidebar').style.display = r.path === '/welcome' ? 'none' : '';
  $('.bottom-nav').style.display = r.path === '/welcome' ? 'none' : '';
  markNav(r.path);
  clear(view).append(loadingState());
  try {
    const mod = await r.loader();
    const el = await mod.default({ params: r.params, path: r.path });
    if (currentRoute() !== r) return; // navigated away while loading
    clear(view).append(el);
    cleanup = el._cleanup || null;
    document.title = `${el.dataset?.title ? el.dataset.title + ' · ' : ''}NOOR`;
    view.focus({ preventScroll: true }); window.scrollTo(0, 0);
  } catch (e) {
    console.error('[noor] route failed', r.path, e);
    clear(view).append(errorState(e.message, () => render(r)));
  }
}

async function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    reg.addEventListener('updatefound', () => {
      const nw = reg.installing;
      nw?.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdate(reg); });
    });
  } catch (e) { console.warn('[noor] SW registration failed', e); }
}
function showUpdate(reg) {
  const host = $('#toasts'); if (!host) return;
  const el = h('div', { class: 'toast', role: 'status' }, t('update_available'), ' ', h('button', { class: 'btn btn-ghost', style: { color: 'inherit', textDecoration: 'underline', minHeight: '32px' }, onClick: () => { reg.waiting?.postMessage('SKIP_WAITING'); location.reload(); } }, t('reload')));
  host.append(el);
}

async function boot() {
  await loadSettings();
  const s = getState();
  setLang(s.onboarded ? s.language : (s.language || detectLang()));
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
  let shellLang = getState().language;
  subscribe((st) => { applyTheme(); if (shellLang !== st.language) { shellLang = st.language; setLang(st.language); if (currentRoute()?.path === '/welcome') { shellStale = true; return; } buildShell(); markNav(currentRoute()?.path || '/home'); refresh(); } });
  await tasbih.load();
  addEventListener('online', () => { shell && (shell.badge.hidden = true); toast(t('online_again')); });
  addEventListener('offline', () => { shell && (shell.badge.hidden = false); });
  addEventListener('pagehide', () => { tasbih.flush(); flushSettings(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { tasbih.flush(); flushSettings(); } });
  buildShell();
  setProvider(null); startAutoSync(); startScheduler(); void syncFlush;
  startRouter(render);
  registerSW();
  const splash = $('#splash'); setTimeout(() => { splash.classList.add('hide'); setTimeout(() => splash.remove(), 450); }, 350);
  window.__noor = { ready: true };
}
boot().catch((e) => { console.error(e); document.getElementById('app').textContent = 'NOOR failed to start: ' + e.message; document.getElementById('splash')?.remove(); });
