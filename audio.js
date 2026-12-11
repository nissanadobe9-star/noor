// Quran audio provider adapter. Audio files are streamed from a CDN and are NOT bundled.
// Default CDN pattern (islamic.network, used by AlQuran.cloud): per-ayah mp3 indexed by global ayah number:
//   https://cdn.islamic.network/quran/audio/{bitrate}/{reciterId}/{globalAyah}.mp3
// This URL pattern is from the public AlQuran.cloud docs and was NOT verified live in this build environment.
// Licensing of recitations belongs to the reciter / CDN: verify before public launch.
// Offline: audio is available offline ONLY for ayahs explicitly downloaded into Cache Storage ('noor-audio-v1').
import { SURAHS, globalAyahNumber } from '../data/surahs.js';

export const RECITERS = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', bitrate: 128 },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', bitrate: 128 },
  { id: 'ar.minshawi', name: 'Mohamed Siddiq El-Minshawi', bitrate: 128 },
];
export const AUDIO_CACHE = 'noor-audio-v1';

export const ayahUrl = (reciterId, surah, ayah) => {
  const r = RECITERS.find((x) => x.id === reciterId) || RECITERS[0];
  return `https://cdn.islamic.network/quran/audio/${r.bitrate}/${r.id}/${globalAyahNumber(surah, ayah)}.mp3`;
};
export const surahPlaylist = (reciterId, surah) => Array.from({ length: SURAHS[surah - 1].ayahs }, (_, i) => ({ surah, ayah: i + 1, url: ayahUrl(reciterId, surah, i + 1) }));

export async function isCached(url) {
  if (typeof caches === 'undefined') return false;
  try { return !!(await (await caches.open(AUDIO_CACHE)).match(url)); } catch { return false; }
}
export async function cachedCount(reciterId, surah) {
  const list = surahPlaylist(reciterId, surah); let n = 0;
  for (const it of list) if (await isCached(it.url)) n++;
  return { cached: n, total: list.length };
}
/** Download a surah's ayah audio into Cache Storage. onProgress(done,total). Returns number cached. */
export async function downloadSurah(reciterId, surah, onProgress = () => {}, signal) {
  const list = surahPlaylist(reciterId, surah);
  const cache = await caches.open(AUDIO_CACHE); let done = 0;
  for (const it of list) {
    if (!(await cache.match(it.url))) {
      const res = await fetch(it.url, { signal, mode: 'cors' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await cache.put(it.url, res);
    }
    onProgress(++done, list.length);
  }
  return done;
}
export async function removeSurah(reciterId, surah) {
  const cache = await caches.open(AUDIO_CACHE);
  for (const it of surahPlaylist(reciterId, surah)) await cache.delete(it.url);
}

/** Playlist player with repeat modes. repeat: 'none' | 'ayah' | 'surah'. */
export class QuranPlayer extends EventTarget {
  constructor() { super(); this.audio = new Audio(); this.audio.preload = 'auto'; this.list = []; this.i = 0; this.repeat = 'none'; this.playing = false;
    this.audio.addEventListener('ended', () => this._ended());
    this.audio.addEventListener('timeupdate', () => this.dispatchEvent(new Event('progress')));
    this.audio.addEventListener('error', () => { this.playing = false; this.dispatchEvent(new CustomEvent('fail', { detail: { url: this.audio.src } })); });
    this.audio.addEventListener('play', () => { this.playing = true; this.dispatchEvent(new Event('state')); });
    this.audio.addEventListener('pause', () => { this.playing = false; this.dispatchEvent(new Event('state')); });
  }
  get current() { return this.list[this.i] || null; }
  load(list, start = 0) { this.list = list; this.i = start; return this.play(); }
  async play() { if (!this.current) return; if (this.audio.src !== this.current.url) this.audio.src = this.current.url; this._media(); try { await this.audio.play(); } catch (e) { this.dispatchEvent(new CustomEvent('fail', { detail: { error: e.message } })); } this.dispatchEvent(new Event('track')); }
  pause() { this.audio.pause(); }
  toggle() { return this.playing ? this.pause() : this.play(); }
  next() { if (this.i < this.list.length - 1) { this.i++; return this.play(); } this.pause(); }
  prev() { if (this.i > 0) { this.i--; return this.play(); } }
  _ended() {
    if (this.repeat === 'ayah') { this.audio.currentTime = 0; return this.audio.play(); }
    if (this.i < this.list.length - 1) return this.next();
    if (this.repeat === 'surah') { this.i = 0; return this.play(); }
    this.playing = false; this.dispatchEvent(new Event('state'));
  }
  _media() {
    if (!('mediaSession' in navigator) || !this.current) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: `${SURAHS[this.current.surah - 1].en} ${this.current.ayah}`, artist: 'NOOR' });
      navigator.mediaSession.setActionHandler('play', () => this.play()); navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => this.next()); navigator.mediaSession.setActionHandler('previoustrack', () => this.prev());
    } catch { /* optional */ }
  }
}
