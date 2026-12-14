// Local-first data layer: IndexedDB with a tiny promise API, plus an in-memory fallback
// (used in unit tests and when IndexedDB is unavailable, e.g. some private modes).
// Every write can enqueue a sync_queue entry so cloud sync can replay it later.

export const STORES = {
  kv: { keyPath: 'key' },
  tasbihSessions: { keyPath: 'id', indexes: ['updatedAt', 'dhikrId'] },
  tasbihDaily: { keyPath: 'id', indexes: ['date', 'dhikrId'] },
  customDhikr: { keyPath: 'id' },
  favorites: { keyPath: 'id', indexes: ['type'] },
  bookmarks: { keyPath: 'id', indexes: ['createdAt'] },
  quranProgress: { keyPath: 'id' },
  quranText: { keyPath: 'id' },       // id = `${editionId}:${surah}`
  quranEditions: { keyPath: 'id' },
  ibadahLogs: { keyPath: 'id', indexes: ['date'] },      // id = date
  ibadahGoals: { keyPath: 'id' },
  prayerLogs: { keyPath: 'id', indexes: ['date'] },      // id = date|prayer
  syncQueue: { keyPath: 'id', indexes: ['createdAt'] },
};
const DB_NAME = 'noor';
const DB_VERSION = 1;

const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const txDone = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('tx aborted')); });

function openIdb() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, DB_VERSION);
    open.onupgradeneeded = () => {
      const db = open.result;
      for (const [name, cfg] of Object.entries(STORES)) {
        if (!db.objectStoreNames.contains(name)) {
          const os = db.createObjectStore(name, { keyPath: cfg.keyPath });
          for (const ix of cfg.indexes || []) os.createIndex(ix, ix);
        }
      }
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
}

class IdbDb {
  constructor(handle) { this.h = handle; this.kind = 'indexeddb'; }
  async get(store, key) { return reqP(this.h.transaction(store).objectStore(store).get(key)); }
  async all(store) { return reqP(this.h.transaction(store).objectStore(store).getAll()); }
  async byIndex(store, index, range) { return reqP(this.h.transaction(store).objectStore(store).index(index).getAll(range)); }
  async count(store) { return reqP(this.h.transaction(store).objectStore(store).count()); }
  async put(store, value) { return this.batch([{ op: 'put', store, value }]); }
  async delete(store, key) { return this.batch([{ op: 'delete', store, key }]); }
  async clear(store) { return this.batch([{ op: 'clear', store }]); }
  /** Atomic multi-store write. ops: {op:'put'|'delete'|'clear', store, value|key} */
  async batch(ops) {
    const names = [...new Set(ops.map((o) => o.store))];
    const tx = this.h.transaction(names, 'readwrite');
    for (const o of ops) {
      const os = tx.objectStore(o.store);
      if (o.op === 'put') os.put(o.value); else if (o.op === 'delete') os.delete(o.key); else if (o.op === 'clear') os.clear();
    }
    await txDone(tx);
  }
}

class MemoryDb {
  constructor() { this.s = {}; this.kind = 'memory'; for (const n of Object.keys(STORES)) this.s[n] = new Map(); }
  _k(store, v) { return v[STORES[store].keyPath]; }
  async get(store, key) { const v = this.s[store].get(key); return v === undefined ? undefined : structuredClone(v); }
  async all(store) { return [...this.s[store].values()].map((v) => structuredClone(v)); }
  async byIndex(store, index, range) {
    const all = await this.all(store);
    if (range === undefined || range === null) return all;
    return all.filter((v) => (range.__eq !== undefined ? v[index] === range.__eq : true));
  }
  async count(store) { return this.s[store].size; }
  async put(store, value) { return this.batch([{ op: 'put', store, value }]); }
  async delete(store, key) { return this.batch([{ op: 'delete', store, key }]); }
  async clear(store) { return this.batch([{ op: 'clear', store }]); }
  async batch(ops) {
    for (const o of ops) {
      if (o.op === 'put') this.s[o.store].set(this._k(o.store, o.value), structuredClone(o.value));
      else if (o.op === 'delete') this.s[o.store].delete(o.key);
      else if (o.op === 'clear') this.s[o.store].clear();
    }
  }
}

export function createMemoryDb() { return new MemoryDb(); }

let _db = null;
export async function getDb() {
  if (_db) return _db;
  try {
    if (typeof indexedDB === 'undefined') throw new Error('no indexedDB');
    _db = new IdbDb(await openIdb());
  } catch (e) {
    console.warn('[noor] IndexedDB unavailable, using in-memory storage (data will NOT persist):', e.message);
    _db = new MemoryDb();
  }
  return _db;
}
export function setDbForTests(db) { _db = db; }

/** Build a sync-queue op for a record change (consumed by core/sync.js). */
export function syncOp(table, action, record) {
  return { op: 'put', store: 'syncQueue', value: { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, table, action, record, createdAt: Date.now(), attempts: 0 } };
}
