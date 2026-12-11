// App-wide settings store (persisted in IndexedDB kv) + tiny pub/sub.
import { getDb } from './db.js';

export const DEFAULTS = {
  onboarded: false,
  name: '',
  language: 'en',
  theme: 'system', // light | dark | system
  location: null, // {name, country, latitude, longitude, timeZone, source}
  prayer: { method: 'MWL', asr: 'standard', hour12: true, adjustments: {} },
  hijriAdjust: 0,
  arabicFontSize: 28,
  quranEdition: { arabic: null, translations: [] },
  reciter: 'ar.alafasy',
  haptics: true,
  sound: false,
  notifications: {
    enabled: false,
    prayer: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false },
    leadMinutes: 0,
    quran: { on: false, time: '20:00' },
    morningAzkar: { on: false, time: '06:00' },
    eveningAzkar: { on: false, time: '17:30' },
    custom: [], // {id,label,time}
  },
  privacy: { cloudSync: false },
};

let state = structuredClone(DEFAULTS);
const subs = new Set();

export const getState = () => state;
export const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };

function merge(base, extra) {
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const k of Object.keys(extra || {})) {
    const v = extra[k];
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? merge(base[k], v) : v;
  }
  return out;
}

export async function loadSettings() {
  const db = await getDb();
  const row = await db.get('kv', 'settings');
  state = row ? merge(structuredClone(DEFAULTS), row.value) : structuredClone(DEFAULTS);
  return state;
}

let saveChain = Promise.resolve();
export function saveSettings(patch) {
  state = merge(state, patch);
  const snapshot = structuredClone(state);
  subs.forEach((f) => { try { f(state); } catch (e) { console.error(e); } });
  saveChain = saveChain.then(async () => {
    const db = await getDb();
    await db.put('kv', { key: 'settings', value: snapshot, updatedAt: Date.now() });
  }).catch((e) => console.error('[noor] settings save failed', e));
  return saveChain;
}
export const flushSettings = () => saveChain;

export function resetSettingsForTests() { state = structuredClone(DEFAULTS); }
