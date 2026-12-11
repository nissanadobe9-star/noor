// Cloud sync engine (offline write queue + retry). Provider-agnostic.
// Without a configured provider the queue simply accumulates locally and status = 'local_only'.
// Provider contract: { id, isConfigured():bool, push(items):Promise<{acked:string[]}>, pull(sinceMs):Promise<records[]> }
import { getDb } from './db.js';

let provider = null;
let status = 'local_only'; // local_only | idle | syncing | offline | error
let lastError = null;
const subs = new Set();
const set = (s, e = null) => { status = s; lastError = e; subs.forEach((f) => f(s, e)); };

export const syncStatus = () => ({ status, lastError });
export const onSyncStatus = (fn) => { subs.add(fn); return () => subs.delete(fn); };
export function setProvider(p) { provider = p; set(p?.isConfigured?.() ? 'idle' : 'local_only'); }

export async function pendingCount() { return (await getDb()).count('syncQueue'); }

/** Collapse queue: keep only the latest op per (table, record id) so replays are idempotent and small. */
export function compact(items) {
  const m = new Map();
  for (const it of [...items].sort((a, b) => a.createdAt - b.createdAt)) m.set(`${it.table}:${it.record?.id ?? JSON.stringify(it.record)}`, it);
  return [...m.values()];
}

export async function flush({ batchSize = 50 } = {}) {
  if (!provider?.isConfigured?.()) return set('local_only');
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return set('offline');
  const db = await getDb();
  set('syncing');
  try {
    const items = compact(await db.all('syncQueue'));
    for (let i = 0; i < items.length; i += batchSize) {
      const slice = items.slice(i, i + batchSize);
      const { acked } = await provider.push(slice);
      const ackSet = new Set(acked);
      // delete every queued op that belongs to an acked (table, record) pair, including superseded ones
      const all = await db.all('syncQueue');
      const dead = all.filter((q) => slice.some((s) => ackSet.has(s.id) && s.table === q.table && (s.record?.id ?? '') === (q.record?.id ?? '') && q.createdAt <= s.createdAt));
      await db.batch(dead.map((q) => ({ op: 'delete', store: 'syncQueue', key: q.id })));
    }
    set('idle');
  } catch (e) {
    set('error', e.message);
    const all = await db.all('syncQueue');
    await db.batch(all.map((q) => ({ op: 'put', store: 'syncQueue', value: { ...q, attempts: (q.attempts || 0) + 1 } })));
  }
}

/** Conflict resolution: last-writer-wins by updatedAt (counters use max for tasbih_daily to avoid losing counts). */
export function resolveConflict(table, local, remote) {
  if (!local) return remote; if (!remote) return local;
  if (table === 'tasbih_daily_stats') return (local.count ?? 0) >= (remote.count ?? 0) ? local : remote;
  return (local.updatedAt || 0) >= (remote.updatedAt || 0) ? local : remote;
}

export function startAutoSync() {
  if (typeof addEventListener === 'undefined') return;
  addEventListener('online', () => flush());
  addEventListener('offline', () => set(provider?.isConfigured?.() ? 'offline' : 'local_only'));
  setInterval(() => { if (navigator.onLine) flush(); }, 60000);
}
