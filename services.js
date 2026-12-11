// Application-layer services over the data layer. UI modules call these; they never touch IndexedDB directly.
import { getDb, syncOp } from './db.js';
import * as T from '../domain/tasbih.js';
import { getState } from './store.js';

const tz = () => getState().location?.timeZone;
const today = () => T.dayKey(Date.now(), tz());

/* ------------------------------ Tasbih ------------------------------ */
export const tasbih = {
  /** In-memory active session mirrors the persisted one. Writes are serialised. */
  state: null,
  chain: Promise.resolve(),
  listeners: new Set(),
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
  emit(ev) { this.listeners.forEach((f) => f(this.state, ev)); },

  async load() {
    const db = await getDb();
    const row = await db.get('kv', 'tasbih:active');
    if (row?.value) { this.state = row.value; this.resumed = this.state.count > 0; }
    else { this.state = T.createSession({ dhikrId: 'subhanallah', target: 33 }); await this._persist(null); }
    return this.state;
  },

  _persist(dailyDelta, extraOps = []) {
    const snap = structuredClone(this.state);
    const day = today();
    this.chain = this.chain.then(async () => {
      const db = await getDb();
      const ops = [
        { op: 'put', store: 'kv', value: { key: 'tasbih:active', value: snap } },
        { op: 'put', store: 'tasbihSessions', value: { id: snap.sessionId, dhikrId: snap.dhikrId, count: snap.count, target: snap.target, completed: snap.completed, startedAt: snap.startedAt, updatedAt: snap.updatedAt, date: T.dayKey(snap.startedAt, tz()) } },
        ...extraOps,
      ];
      if (dailyDelta) {
        const id = `${day}|${snap.dhikrId}`;
        const prev = (await db.get('tasbihDaily', id)) || { id, date: day, dhikrId: snap.dhikrId, count: 0 };
        const next = { ...prev, count: Math.max(0, prev.count + dailyDelta), updatedAt: Date.now() };
        ops.push({ op: 'put', store: 'tasbihDaily', value: next }, syncOp('tasbih_daily_stats', 'upsert', next));
      }
      ops.push(syncOp('tasbih_sessions', 'upsert', { id: snap.sessionId, dhikrId: snap.dhikrId, count: snap.count, target: snap.target, completed: snap.completed, updatedAt: snap.updatedAt }));
      await db.batch(ops);
    }).catch((e) => console.error('[noor] tasbih persist failed', e));
    return this.chain;
  },

  tap(eventId) {
    const r = T.tap(this.state, { eventId });
    if (!r.changed) return r;
    this.state = r.state;
    this.emit(r.justCompleted ? 'completed' : 'tap');
    this._persist(1);
    return r;
  },
  undo() {
    const r = T.undo(this.state);
    if (!r.changed) return r;
    this.state = r.state;
    this.emit('undo');
    this._persist(-1);
    return r;
  },
  /** Reset: the finished session stays in history (if it counted anything); a fresh one starts. */
  reset() {
    const { dhikrId, target } = this.state;
    this.state = T.createSession({ dhikrId, target });
    this.emit('reset');
    return this._persist(0);
  },
  setTarget(n) { this.state = T.setTarget(this.state, n); this.emit('target'); return this._persist(0); },
  selectDhikr(dhikrId, target) {
    // switching dhikr starts a new session; old one is already persisted
    this.state = T.createSession({ dhikrId, target: target ?? this.state.target });
    this.emit('select');
    return this._persist(0);
  },
  flush() { return this.chain; },

  async history(limit = 100) {
    const db = await getDb();
    const rows = (await db.all('tasbihSessions')).filter((s) => s.count > 0).sort((a, b) => b.updatedAt - a.updatedAt);
    return rows.slice(0, limit);
  },
  async daily() { return (await getDb()).all('tasbihDaily'); },
  async todayTotal() {
    const d = today();
    return (await this.daily()).filter((r) => r.date === d).reduce((a, r) => a + r.count, 0);
  },
};

/* --------------------------- Custom dhikr ---------------------------- */
export const customDhikr = {
  async list() { return (await getDb()).all('customDhikr'); },
  async save(item) {
    const rec = { ...item, id: item.id || T.newId('cd'), custom: true, updatedAt: Date.now() };
    const db = await getDb();
    await db.batch([{ op: 'put', store: 'customDhikr', value: rec }, syncOp('custom_dhikr', 'upsert', rec)]);
    return rec;
  },
  async remove(id) {
    const db = await getDb();
    await db.batch([{ op: 'delete', store: 'customDhikr', key: id }, syncOp('custom_dhikr', 'delete', { id })]);
  },
};

/* ----------------------------- Favorites ----------------------------- */
export const favorites = {
  async all() { return (await getDb()).all('favorites'); },
  async has(type, refId) { return !!(await (await getDb()).get('favorites', `${type}:${refId}`)); },
  async toggle(type, refId) {
    const db = await getDb(); const id = `${type}:${refId}`;
    if (await db.get('favorites', id)) { await db.batch([{ op: 'delete', store: 'favorites', key: id }, syncOp('user_favorites', 'delete', { id })]); return false; }
    const rec = { id, type, refId, createdAt: Date.now() };
    await db.batch([{ op: 'put', store: 'favorites', value: rec }, syncOp('user_favorites', 'upsert', rec)]);
    return true;
  },
};

/* ------------------------------- Quran ------------------------------- */
export const quranStore = {
  async bookmarks() { return (await (await getDb()).all('bookmarks')).sort((a, b) => b.createdAt - a.createdAt); },
  async toggleBookmark(surah, ayah) {
    const db = await getDb(); const id = `${surah}:${ayah}`;
    if (await db.get('bookmarks', id)) { await db.batch([{ op: 'delete', store: 'bookmarks', key: id }, syncOp('quran_bookmarks', 'delete', { id })]); return false; }
    const rec = { id, surah, ayah, createdAt: Date.now() };
    await db.batch([{ op: 'put', store: 'bookmarks', value: rec }, syncOp('quran_bookmarks', 'upsert', rec)]);
    return true;
  },
  async hasBookmark(surah, ayah) { return !!(await (await getDb()).get('bookmarks', `${surah}:${ayah}`)); },
  async progress() { return (await (await getDb()).get('quranProgress', 'last')) || null; },
  async setLast(surah, ayah) {
    const db = await getDb();
    const prev = (await db.get('quranProgress', 'last')) || { id: 'last', read: {} };
    const rec = { ...prev, id: 'last', surah, ayah, updatedAt: Date.now() };
    await db.batch([{ op: 'put', store: 'quranProgress', value: rec }, syncOp('quran_progress', 'upsert', rec)]);
    return rec;
  },
  /** Mark ayah as read (set of "s:a" keys) and bump today's reading count. */
  async markRead(surah, ayah) {
    const db = await getDb();
    const prev = (await db.get('quranProgress', 'last')) || { id: 'last', read: {} };
    const read = { ...(prev.read || {}) };
    const k = `${surah}:${ayah}`;
    const isNew = !read[k];
    read[k] = Date.now();
    const rec = { ...prev, id: 'last', surah, ayah, read, updatedAt: Date.now() };
    const ops = [{ op: 'put', store: 'quranProgress', value: rec }, syncOp('quran_progress', 'upsert', { id: 'last', surah, ayah, updatedAt: rec.updatedAt })];
    if (isNew) ops.push(...(await ibadah.bumpOps('quranAyahs', 1)));
    await db.batch(ops);
    return rec;
  },
  async readCount() { const p = await this.progress(); return p?.read ? Object.keys(p.read).length : 0; },
  async editions() { return (await getDb()).all('quranEditions'); },
  async saveEdition(edition, surahs) {
    const db = await getDb();
    const ops = [{ op: 'put', store: 'quranEditions', value: edition }];
    for (const [num, ayahs] of Object.entries(surahs)) ops.push({ op: 'put', store: 'quranText', value: { id: `${edition.id}:${num}`, edition: edition.id, surah: Number(num), ayahs } });
    await db.batch(ops);
  },
  async surahText(editionId, surah) { return (await (await getDb()).get('quranText', `${editionId}:${surah}`))?.ayahs || null; },
  async removeEdition(id) {
    const db = await getDb();
    const rows = (await db.all('quranText')).filter((r) => r.edition === id);
    await db.batch([{ op: 'delete', store: 'quranEditions', key: id }, ...rows.map((r) => ({ op: 'delete', store: 'quranText', key: r.id }))]);
  },
};

/* ------------------------- Ibadah / Prayer logs ---------------------- */
export const ibadah = {
  /** Daily record: { id:date, date, prayers:{fajr:true..}, quranAyahs, tasbih, fasted, custom:{goalId:n} } */
  async day(date = today()) {
    const db = await getDb();
    return (await db.get('ibadahLogs', date)) || { id: date, date, prayers: {}, quranAyahs: 0, fasted: false, custom: {} };
  },
  async bumpOps(field, delta, date = today()) {
    const rec = await this.day(date);
    rec[field] = Math.max(0, (rec[field] || 0) + delta); rec.updatedAt = Date.now();
    return [{ op: 'put', store: 'ibadahLogs', value: rec }, syncOp('ibadah_logs', 'upsert', rec)];
  },
  async setPrayer(prayer, done, date = today()) {
    const rec = await this.day(date);
    rec.prayers = { ...rec.prayers, [prayer]: !!done }; rec.updatedAt = Date.now();
    const db = await getDb();
    await db.batch([{ op: 'put', store: 'ibadahLogs', value: rec }, syncOp('prayer_logs', 'upsert', { id: `${date}|${prayer}`, date, prayer, done: !!done })]);
    return rec;
  },
  async setFasted(done, date = today()) {
    const rec = await this.day(date); rec.fasted = !!done; rec.updatedAt = Date.now();
    const db = await getDb(); await db.batch([{ op: 'put', store: 'ibadahLogs', value: rec }, syncOp('ibadah_logs', 'upsert', rec)]);
    return rec;
  },
  async setCustom(goalId, n, date = today()) {
    const rec = await this.day(date); rec.custom = { ...rec.custom, [goalId]: Math.max(0, Math.trunc(n)) }; rec.updatedAt = Date.now();
    const db = await getDb(); await db.batch([{ op: 'put', store: 'ibadahLogs', value: rec }, syncOp('ibadah_logs', 'upsert', rec)]);
    return rec;
  },
  async range(fromDate, toDate) {
    const all = await (await getDb()).all('ibadahLogs');
    return all.filter((r) => r.date >= fromDate && r.date <= toDate).sort((a, b) => a.date.localeCompare(b.date));
  },
  async allLogs() { return (await (await getDb()).all('ibadahLogs')).sort((a, b) => b.date.localeCompare(a.date)); },
  async goals() { return (await getDb()).all('ibadahGoals'); },
  async saveGoal(g) {
    const rec = { ...g, id: g.id || T.newId('g'), updatedAt: Date.now() };
    const db = await getDb(); await db.batch([{ op: 'put', store: 'ibadahGoals', value: rec }, syncOp('ibadah_goals', 'upsert', rec)]);
    return rec;
  },
  async removeGoal(id) { const db = await getDb(); await db.batch([{ op: 'delete', store: 'ibadahGoals', key: id }, syncOp('ibadah_goals', 'delete', { id })]); },
};

/* --------------------------- Backup / export ------------------------- */
const EXPORT_STORES = ['kv', 'tasbihSessions', 'tasbihDaily', 'customDhikr', 'favorites', 'bookmarks', 'quranProgress', 'ibadahLogs', 'ibadahGoals', 'prayerLogs'];
export const backup = {
  async export() {
    const db = await getDb(); const data = {};
    for (const s of EXPORT_STORES) data[s] = await db.all(s);
    return { app: 'noor', version: 1, exportedAt: new Date().toISOString(), data };
  },
  /** Validate then restore. Merge strategy: newer updatedAt wins per record. */
  async restore(json) {
    if (!json || json.app !== 'noor' || typeof json.data !== 'object') throw new Error('invalid_backup');
    const db = await getDb(); let n = 0;
    for (const s of EXPORT_STORES) {
      const rows = json.data[s]; if (!Array.isArray(rows)) continue;
      const keyPath = s === 'kv' ? 'key' : 'id';
      const ops = [];
      for (const r of rows) {
        if (!r || r[keyPath] === undefined) continue;
        const cur = await db.get(s, r[keyPath]);
        if (!cur || (r.updatedAt || 0) >= (cur.updatedAt || 0)) { ops.push({ op: 'put', store: s, value: r }); n++; }
      }
      if (ops.length) await db.batch(ops);
    }
    return n;
  },
  async wipe() {
    const db = await getDb();
    const { STORES } = await import('./db.js');
    await db.batch(Object.keys(STORES).map((s) => ({ op: 'clear', store: s })));
  },
};
