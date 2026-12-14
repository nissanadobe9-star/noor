// Supabase sync provider (PostgREST over fetch; no SDK dependency).
// STATUS: written against Supabase's documented REST/Auth API; NOT executed in this build (no network,
// no project credentials). Requires the schema in supabase/migrations/0001_init.sql and RLS enabled.
// Only the public ANON key may ever be used in the browser. Never put a service-role key here.
import { getDb } from '../core/db.js';

const TABLES = {
  tasbih_sessions: 'tasbih_sessions', tasbih_daily_stats: 'tasbih_daily_stats', custom_dhikr: 'custom_dhikr',
  user_favorites: 'user_favorites', quran_bookmarks: 'quran_bookmarks', quran_progress: 'quran_progress',
  ibadah_logs: 'ibadah_logs', ibadah_goals: 'ibadah_goals', prayer_logs: 'prayer_logs',
};

export function createSupabaseProvider({ url, anonKey, getSession }) {
  const configured = () => !!(url && anonKey && getSession?.()?.access_token);
  const headers = () => ({ apikey: anonKey, Authorization: `Bearer ${getSession().access_token}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' });
  return {
    id: 'supabase',
    isConfigured: configured,
    async push(items) {
      const acked = [];
      const userId = getSession().user?.id;
      for (const it of items) {
        const table = TABLES[it.table]; if (!table) { acked.push(it.id); continue; }
        if (it.action === 'delete') {
          const r = await fetch(`${url}/rest/v1/${table}?client_id=eq.${encodeURIComponent(it.record.id)}&user_id=eq.${userId}`, { method: 'DELETE', headers: headers() });
          if (!r.ok) throw new Error(`delete ${table}: HTTP ${r.status}`);
        } else {
          const body = { user_id: userId, client_id: it.record.id, payload: it.record, updated_at: new Date(it.record.updatedAt || it.createdAt).toISOString() };
          const r = await fetch(`${url}/rest/v1/${table}?on_conflict=user_id,client_id`, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
          if (!r.ok) throw new Error(`upsert ${table}: HTTP ${r.status}`);
        }
        acked.push(it.id);
      }
      return { acked };
    },
    async pull(sinceMs = 0) {
      const out = [];
      for (const [local, table] of Object.entries(TABLES)) {
        const r = await fetch(`${url}/rest/v1/${table}?updated_at=gt.${new Date(sinceMs).toISOString()}&select=client_id,payload,updated_at`, { headers: headers() });
        if (!r.ok) throw new Error(`pull ${table}: HTTP ${r.status}`);
        for (const row of await r.json()) out.push({ table: local, record: row.payload });
      }
      return out;
    },
  };
}

/** Sign in via Supabase Auth REST (email + password). Returns session {access_token, refresh_token, user}. */
export async function signIn(url, anonKey, email, password) {
  const r = await fetch(`${url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  if (!r.ok) throw new Error('auth_failed');
  return r.json();
}
export async function signUp(url, anonKey, email, password) {
  const r = await fetch(`${url}/auth/v1/signup`, { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  if (!r.ok) throw new Error('signup_failed');
  return r.json();
}
export async function migrateGuestData(provider) {
  // Guest data already sits in the local queue/store; enqueue everything once so the first flush uploads it.
  const db = await getDb();
  const { syncOp } = await import('../core/db.js');
  const ops = [];
  for (const [store, table] of [['tasbihSessions', 'tasbih_sessions'], ['tasbihDaily', 'tasbih_daily_stats'], ['bookmarks', 'quran_bookmarks'], ['favorites', 'user_favorites'], ['ibadahLogs', 'ibadah_logs'], ['ibadahGoals', 'ibadah_goals'], ['customDhikr', 'custom_dhikr']]) {
    for (const rec of await db.all(store)) ops.push(syncOp(table, 'upsert', rec));
  }
  if (ops.length) await db.batch(ops);
  return ops.length;
}
void 0;
