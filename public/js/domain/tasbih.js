// Tasbih counter domain: pure, integer-safe state transitions. No DOM, no storage.
// State: { sessionId, dhikrId, count, target, completed, startedAt, updatedAt, lastEventId }

export const PRESET_TARGETS = [33, 99, 100, 1000];
export const MAX_TARGET = 1000000;

export function newId(prefix = 's') {
  const r = (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`);
  return `${prefix}_${r}`;
}

export function toSafeInt(v, { min = 0, max = MAX_TARGET, fallback = 0 } = {}) {
  const n = typeof v === 'string' ? Number(v.trim()) : v;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

export function createSession({ dhikrId, target = 33, now = Date.now() }) {
  return {
    sessionId: newId('ts'), dhikrId, count: 0,
    target: toSafeInt(target, { min: 1, fallback: 33 }),
    completed: false, startedAt: now, updatedAt: now, lastEventId: null,
  };
}

/**
 * Increment by one. `eventId` makes the operation idempotent: the same event id never counts twice
 * (protects against pointer+click double delivery and replayed sync ops).
 * Returns {state, changed, justCompleted}.
 */
export function tap(state, { eventId = null, now = Date.now() } = {}) {
  if (eventId != null && state.lastEventId === eventId) return { state, changed: false, justCompleted: false };
  const count = toSafeInt(state.count + 1, { max: Number.MAX_SAFE_INTEGER });
  const justCompleted = !state.completed && count >= state.target;
  return {
    state: { ...state, count, completed: state.completed || justCompleted, updatedAt: now, lastEventId: eventId ?? state.lastEventId },
    changed: true, justCompleted,
  };
}

/** Undo the previous count. Never goes below zero. Un-completes if count falls under target. */
export function undo(state, { now = Date.now() } = {}) {
  if (state.count <= 0) return { state, changed: false };
  const count = state.count - 1;
  return { state: { ...state, count, completed: count >= state.target, updatedAt: now, lastEventId: null }, changed: true };
}

export function setTarget(state, target, { now = Date.now() } = {}) {
  const t = toSafeInt(target, { min: 1, fallback: state.target });
  return { ...state, target: t, completed: state.count >= t, updatedAt: now };
}

export function progress(state) {
  return Math.min(1, state.target > 0 ? state.count / state.target : 0);
}

/** Round number within current lap, e.g. count 70 / target 33 -> lap 3, inLap 4. */
export function lapInfo(state) {
  const laps = Math.floor(state.count / state.target);
  return { laps, inLap: state.count % state.target };
}

/** Local calendar day key YYYY-MM-DD for a timestamp in the device (or given) zone. */
export function dayKey(ts = Date.now(), timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
}
export const monthKey = (ts, tz) => dayKey(ts, tz).slice(0, 7);

/** Aggregate daily rows [{date, dhikrId, count}] into totals per day. */
export function totalsByDay(rows) {
  const out = {};
  for (const r of rows) out[r.date] = (out[r.date] || 0) + r.count;
  return out;
}
export function totalsByMonth(rows) {
  const out = {};
  for (const r of rows) { const k = r.date.slice(0, 7); out[k] = (out[k] || 0) + r.count; }
  return out;
}
