// Module 01 / Screen 07: Home Dashboard. Every number comes from real stored data or real calculation.
import { h, clear } from '../core/dom.js';
import { t, fmtNum, fmtDate, fmtCountdown, fmtHijri } from '../core/i18n.js';
import { getState } from '../core/store.js';
import { tasbih, quranStore, ibadah } from '../core/services.js';
import { hasLocation, timesForDate, next, hijriToday, loc, todayKey } from '../core/context.js';
import { formatClock, OBLIGATORY } from '../domain/prayer.js';
import { TOTAL_AYAHS } from '../data/surahs.js';
import { DUAS } from '../data/duas.js';
import { card, btn, emptyState, ring } from '../ui/components.js';
import { icon } from '../ui/icons.js';
import { installState, promptInstall } from '../main.js';

const greetKey = (hr) => (hr < 5 ? 'greet_night' : hr < 12 ? 'greet_morning' : hr < 17 ? 'greet_afternoon' : hr < 20 ? 'greet_evening' : 'greet_night');

export default async function view() {
  const s = getState(); const root = h('div', { class: 'stack', dataset: { title: t('nav_home') } });
  const now = new Date(); const tz = loc()?.timeZone;
  const hr = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: tz }).format(now));
  const hj = hijriToday(now);

  const countdownEl = h('div', { class: 'countdown', id: 'home-countdown', role: 'timer', 'aria-label': t('time_remaining') });
  const nextName = h('b', { id: 'home-next-name' });
  let timer;
  const tickCountdown = () => {
    const n = next(new Date());
    if (!n) return;
    nextName.textContent = `${t('next_prayer')}: ${t(n.name)} · ${formatClock(n.time, tz, s.language === 'en' ? 'en-US' : s.language, s.prayer.hour12)}`;
    countdownEl.textContent = fmtCountdown(n.remainingMs);
  };

  const hero = card({ class: 'card-hero' },
    h('p', { class: 'muted' }, `${t(greetKey(hr))}${s.name ? `, ${s.name}` : ''} — ${t('salam')}`),
    h('div', { class: 'row wrap muted small' }, icon('pin', { size: 14 }), h('span', {}, loc() ? `${[loc().name, loc().country].filter(Boolean).join(', ') || `${loc().latitude.toFixed(2)}, ${loc().longitude.toFixed(2)}`}` : t('no_location_title'))),
    h('p', { class: 'small', style: { margin: '8px 0' } }, `${fmtDate(now, { dateStyle: 'full' }, tz)} · ${fmtHijri(hj)} ${t('hijri_calculated_short')}`),
    hasLocation() ? h('div', {}, nextName, countdownEl) : h('div', {}, h('p', {}, t('no_location_text')), h('a', { class: 'btn btn-secondary', href: '#/settings/location' }, t('set_location'))));
  root.append(h('h1', { class: 'sr-only' }, t('nav_home')), hero);

  if (hasLocation()) {
    const times = timesForDate(now); const log = await ibadah.day(todayKey(now)); const nx = next(now);
    root.append(card({}, h('div', { class: 'row row-between' }, h('h2', {}, t('nav_prayer')), h('a', { href: '#/prayer' }, t('see_all'))),
      h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))' } },
        ...OBLIGATORY.map((p) => h('div', { class: `card stat ${nx?.name === p ? 'next' : ''}`, style: { margin: 0, textAlign: 'center', borderColor: nx?.name === p ? 'var(--accent)' : undefined } },
          h('span', {}, t(p)), h('b', { style: { fontSize: '1.1rem' } }, formatClock(times[p], tz, s.language === 'en' ? 'en-US' : s.language, s.prayer.hour12)), log.prayers?.[p] ? h('span', { class: 'badge badge-ok' }, '✓') : null)))));
  }

  const [todayTasbih, read, log] = await Promise.all([tasbih.todayTotal(), quranStore.readCount(), ibadah.day(todayKey(now))]);
  const prayed = OBLIGATORY.filter((p) => log.prayers?.[p]).length;
  const last = await quranStore.progress();
  root.append(h('div', { class: 'grid grid-2' },
    card({ style: { margin: 0 } }, h('h3', {}, t('today_tasbih')), h('div', { class: 'stat' }, h('b', { id: 'home-tasbih' }, fmtNum(todayTasbih))), h('a', { href: '#/tasbih' }, t('open_tasbih'))),
    card({ style: { margin: 0 } }, h('h3', {}, t('quran_progress')), h('div', { class: 'stat' }, h('b', {}, `${fmtNum(read)} / ${fmtNum(TOTAL_AYAHS)}`), h('span', {}, t('ayahs_read'))),
      h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': TOTAL_AYAHS, 'aria-valuenow': read, 'aria-label': t('quran_progress') }, h('i', { style: { width: `${(read / TOTAL_AYAHS) * 100}%` } })),
      h('div', { style: { height: '8px' } }), h('a', { href: last ? `#/quran/read/${last.surah}` : '#/quran' }, last ? t('continue_reading') : t('nav_quran'))),
    card({ style: { margin: 0 } }, h('h3', {}, t('worship_overview')), h('div', { class: 'stat' }, h('b', {}, `${fmtNum(prayed)} / 5`), h('span', {}, t('prayers_done'))), h('a', { href: '#/tracker' }, t('nav_tracker')))));

  const dayIdx = Math.floor(now.getTime() / 86400000) % DUAS.length; const dua = DUAS[dayIdx];
  root.append(card({}, h('div', { class: 'row row-between' }, h('h2', {}, t('daily_dua')), h('span', { class: 'tag' }, t('review_pending'))), h('p', { class: 'arabic', lang: 'ar', dir: 'rtl', style: { fontSize: '1.5rem', textAlign: 'center' } }, dua.ar),
    h('p', {}, s.language === 'bn' ? dua.bn : dua.en), h('p', { class: 'source-line' }, `${t('reference')}: ${dua.ref}`), h('a', { href: `#/dua/${dua.categories[0]}` }, t('open_dua'))));

  if (hj.month === 9) root.append(card({ style: { borderColor: 'var(--accent)' } }, h('h2', {}, t('nav_ramadan')), h('p', {}, t('ramadan_day_of', { day: fmtNum(hj.day) })), h('a', { href: '#/ramadan' }, t('open_ramadan'))));

  root.append(card({}, h('h2', {}, t('quick_actions')), h('div', { class: 'chips' },
    ...[['/tasbih', 'tasbih', 'nav_tasbih'], ['/quran', 'book', 'nav_quran'], ['/qibla', 'compass', 'nav_qibla'], ['/dua', 'heart', 'nav_dua'], ['/tracker', 'tracker', 'nav_tracker'], ['/calendar', 'calendar', 'nav_calendar']].map(([p, ic, k]) => h('a', { class: 'chip', href: `#${p}`, style: { display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' } }, icon(ic, { size: 16 }), t(k))))));

  const inst = installState();
  if (!inst.standalone && (inst.canPrompt || inst.ios)) root.append(card({}, h('div', { class: 'row row-between wrap' }, h('span', {}, inst.ios ? t('install_hint_ios') : t('install_app')), inst.canPrompt ? btn(t('install'), () => promptInstall(), { ic: 'download', id: 'install-btn' }) : null)));

  if (hasLocation()) { tickCountdown(); timer = setInterval(tickCountdown, 1000); }
  root._cleanup = () => clearInterval(timer);
  return root;
}
