// Module 09 / Screens 17 & 25: Islamic Audio Library (Quran recitation). Streaming + explicit offline downloads.
import { h, clear, toast } from '../core/dom.js';
import { t, fmtNum } from '../core/i18n.js';
import { getState, saveSettings } from '../core/store.js';
import { SURAHS } from '../data/surahs.js';
import { RECITERS, QuranPlayer, surahPlaylist, cachedCount, downloadSurah, removeSurah } from '../providers/audio.js';
import { pageHeader, card, btn, iconBtn, select, field, infoNote, segmented } from '../ui/components.js';
import { icon } from '../ui/icons.js';

export const player = new QuranPlayer(); // singleton so audio continues while navigating (PWA background playback where supported)

export default async function view() {
  const root = h('div', { dataset: { title: t('nav_audio') } }, pageHeader(t('nav_audio')));
  const s = getState(); let reciter = s.reciter; let repeat = player.repeat;
  const now = h('div', { class: 'card', 'aria-live': 'polite', id: 'now-playing' }); const prog = h('input', { type: 'range', min: 0, max: 100, value: 0, 'aria-label': t('playback_progress'), id: 'audio-progress', style: { width: '100%' } });
  const msg = h('div', { 'aria-live': 'polite' });
  const paintNow = () => { const c = player.current; clear(now).append(h('div', { class: 'row row-between' }, h('div', {}, h('b', {}, c ? `${SURAHS[c.surah - 1].en} · ${t('ayah')} ${fmtNum(c.ayah)}` : t('nothing_playing')), h('div', { class: 'muted small' }, RECITERS.find((r) => r.id === reciter)?.name)),
    h('div', { class: 'row' }, iconBtn('left', t('previous'), () => player.prev()), iconBtn(player.playing ? 'pause' : 'play', player.playing ? t('pause') : t('play'), () => player.toggle(), { id: 'audio-toggle' }), iconBtn('right', t('next'), () => player.next()))), prog); };
  const onProg = () => { const a = player.audio; if (a.duration) prog.value = String((a.currentTime / a.duration) * 100); };
  prog.addEventListener('input', () => { const a = player.audio; if (a.duration) a.currentTime = (Number(prog.value) / 100) * a.duration; });
  const evs = ['state', 'track']; evs.forEach((e) => player.addEventListener(e, paintNow)); player.addEventListener('progress', onProg);
  const onFail = (e) => { clear(msg).append(infoNote(navigator.onLine ? t('audio_unavailable') : t('audio_offline_unavailable'), 'warn')); };
  player.addEventListener('fail', onFail);

  const list = h('ul', { class: 'list card' });
  async function paintList() {
    clear(list);
    for (const sr of SURAHS) {
      const li = h('li', {}); const status = h('span', { class: 'muted small' });
      const row = h('div', { class: 'list-link' }, h('span', { class: 'ayah-num' }, fmtNum(sr.number)), h('div', { class: 'grow' }, h('b', {}, sr.en), status),
        iconBtn('play', `${t('play')} ${sr.en}`, () => { player.repeat = repeat; player.load(surahPlaylist(reciter, sr.number)); }, { 'data-play-surah': sr.number }),
        iconBtn('download', `${t('download_audio')} ${sr.en}`, async (e) => { const b = e.currentTarget; b.disabled = true; try { await downloadSurah(reciter, sr.number, (d, n) => { status.textContent = ` ${fmtNum(d)}/${fmtNum(n)}`; }); toast(t('downloaded')); } catch (err) { clear(msg).append(infoNote(`${t('download_failed')}: ${err.message}`, 'warn')); } b.disabled = false; refreshStatus(); }),
        iconBtn('trash', `${t('delete')} ${sr.en}`, async () => { await removeSurah(reciter, sr.number); refreshStatus(); }));
      const refreshStatus = async () => { const { cached, total } = await cachedCount(reciter, sr.number); status.textContent = cached === 0 ? ` · ${t('not_cached')}` : cached === total ? ` · ${t('downloaded')}` : ` · ${fmtNum(cached)}/${fmtNum(total)} ${t('downloaded')}`; };
      li.append(row); list.append(li); refreshStatus();
    }
  }
  root.append(infoNote(t('audio_note')), msg, now,
    card({}, field(t('reciter'), select(RECITERS.map((r) => ({ value: r.id, label: r.name })), reciter, (v) => { reciter = v; saveSettings({ reciter: v }); paintList(); }, { id: 'reciter-select' })),
      h('div', { class: 'row wrap' }, h('span', {}, t('repeat')), segmented([{ value: 'none', label: t('repeat_off') }, { value: 'ayah', label: t('repeat_ayah') }, { value: 'surah', label: t('repeat_surah') }], repeat, (v) => { repeat = v; player.repeat = v; }, { label: t('repeat') }))), list);
  paintNow(); paintList();
  root._cleanup = () => { evs.forEach((e) => player.removeEventListener(e, paintNow)); player.removeEventListener('progress', onProg); player.removeEventListener('fail', onFail); };
  return root;
}
