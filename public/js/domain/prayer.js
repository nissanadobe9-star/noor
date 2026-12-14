// Prayer time calculation engine (domain layer, no DOM).
// Astronomical algorithm: solar declination + equation of time, same family of
// formulas as the open "PrayTimes" method (public domain math). Angles per method
// are published conventions; see docs/CONTENT_SOURCES.md. Times are never hardcoded.

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const sin = (d) => Math.sin(d * D2R);
const cos = (d) => Math.cos(d * D2R);
const tan = (d) => Math.tan(d * D2R);
const asin = (x) => Math.asin(x) * R2D;
const acos = (x) => Math.acos(x) * R2D;
const atan2 = (y, x) => Math.atan2(y, x) * R2D;
const arccot = (x) => Math.atan(1 / x) * R2D;
const fixAngle = (a) => ((a % 360) + 360) % 360;
const fixHour = (h) => ((h % 24) + 24) % 24;

/** Calculation methods. fajr/isha are sun depression angles (degrees). */
export const METHODS = {
  MWL: { id: 'MWL', name: 'Muslim World League', fajr: 18, isha: 17 },
  ISNA: { id: 'ISNA', name: 'Islamic Society of North America', fajr: 15, isha: 15 },
  Egypt: { id: 'Egypt', name: 'Egyptian General Authority of Survey', fajr: 19.5, isha: 17.5 },
  Makkah: { id: 'Makkah', name: 'Umm al-Qura, Makkah', fajr: 18.5, ishaMinutesAfterMaghrib: 90 },
  Karachi: { id: 'Karachi', name: 'University of Islamic Sciences, Karachi', fajr: 18, isha: 18 },
};

export const ASR = { standard: 1, hanafi: 2 };

export function julian(year, month, day) {
  if (month <= 2) { year -= 1; month += 12; }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15);
  return { declination: asin(sin(e) * sin(L)), equation: q / 15 - RA };
}

const equationOfTime = (jd) => sunPosition(jd).equation;
const declination = (jd) => sunPosition(jd).declination;

/** UTC offset (hours) of an IANA time zone on a given calendar date (evaluated at noon). */
export function tzOffsetHours(timeZone, y, m, d) {
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  if (!timeZone) return -probe.getTimezoneOffset() / 60;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(probe).reduce((a, p) => { a[p.type] = p.value; return a; }, {});
  const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round(((asUTC - probe.getTime()) / 3600000) * 4) / 4;
}

/**
 * Compute prayer times for a date and place.
 * @returns {{fajr,sunrise,dhuhr,asr,maghrib,isha: Date|null, settings:object}}
 */
export function computePrayerTimes({
  year, month, day, latitude, longitude, timeZone,
  method = 'MWL', asr = 'standard', elevation = 0, adjustments = {},
}) {
  const m = METHODS[method] || METHODS.MWL;
  const tz = tzOffsetHours(timeZone, year, month, day);
  const jdate = julian(year, month, day) - longitude / (15 * 24);

  const midDay = (t) => fixHour(12 - equationOfTime(jdate + t));
  const sunAngleTime = (angle, t, ccw = false) => {
    const decl = declination(jdate + t);
    const noon = midDay(t);
    const v = (-sin(angle) - sin(decl) * sin(latitude)) / (cos(decl) * cos(latitude));
    if (v < -1 || v > 1) return NaN;
    const T = acos(v) / 15;
    return noon + (ccw ? -T : T);
  };
  const asrTime = (factor, t) => {
    const decl = declination(jdate + t);
    const angle = -arccot(factor + tan(Math.abs(latitude - decl)));
    return sunAngleTime(angle, t);
  };
  const riseSet = 0.833 + 0.0347 * Math.sqrt(Math.max(0, elevation));

  let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
  let r;
  for (let i = 0; i < 2; i++) {
    const p = {}; for (const k in t) p[k] = t[k] / 24;
    r = {
      fajr: sunAngleTime(m.fajr, p.fajr, true),
      sunrise: sunAngleTime(riseSet, p.sunrise, true),
      dhuhr: midDay(p.dhuhr),
      asr: asrTime(ASR[asr] || 1, p.asr),
      sunset: sunAngleTime(riseSet, p.sunset),
      isha: m.isha ? sunAngleTime(m.isha, p.isha) : NaN,
    };
    r.maghrib = r.sunset;
    t = { ...t, fajr: r.fajr, sunrise: r.sunrise, dhuhr: r.dhuhr, asr: r.asr, sunset: r.sunset, maghrib: r.maghrib, isha: r.isha };
    for (const k in t) if (Number.isNaN(t[k])) t[k] = { fajr: 5, sunrise: 6, isha: 18 }[k] ?? 12;
  }

  // shift to local time
  const shift = tz - longitude / 15;
  for (const k of Object.keys(r)) r[k] += shift;
  if (m.ishaMinutesAfterMaghrib) r.isha = r.maghrib + m.ishaMinutesAfterMaghrib / 60;

  // Higher latitudes: night-portion (angle based) fallback when angle never reached.
  const night = fixHour(r.sunrise + 24 - r.sunset);
  const portion = (angle) => angle / 60;
  if (Number.isNaN(r.fajr) || !Number.isFinite(r.fajr)) r.fajr = r.sunrise - portion(m.fajr) * night;
  if (m.isha && (Number.isNaN(r.isha) || !Number.isFinite(r.isha))) r.isha = r.sunset + portion(m.isha) * night;

  const dhuhrSafety = 0; // minutes
  r.dhuhr += dhuhrSafety / 60;

  const out = {};
  for (const k of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    const adj = (adjustments[k] || 0) / 60;
    const h = r[k] + adj;
    out[k] = Number.isFinite(h) ? new Date(Date.UTC(year, month - 1, day) + (h - tz) * 3600000) : null;
  }
  out.settings = { method: m.id, methodName: m.name, asr, timeZone: timeZone || 'device', utcOffset: tz, latitude, longitude };
  return out;
}

export const PRAYER_ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const OBLIGATORY = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** Next upcoming prayer (excluding sunrise unless includeSunrise) from `now`. Looks into tomorrow. */
export function nextPrayer(now, loc, opts = {}) {
  const dayOf = (offset) => {
    const base = new Date(now.getTime() + offset * 86400000);
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: loc.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(base);
    const [y, mo, d] = f.split('-').map(Number);
    return computePrayerTimes({ ...loc, ...opts, year: y, month: mo, day: d });
  };
  for (const off of [-1, 0, 1]) {
    const times = dayOf(off);
    for (const k of PRAYER_ORDER) {
      if (k === 'sunrise' && !opts.includeSunrise) continue;
      if (times[k] && times[k] > now) return { name: k, time: times[k], remainingMs: times[k] - now };
    }
  }
  return null;
}

/** Current prayer window name at `now` (the most recent prayer started). */
export function currentPrayer(now, loc, opts = {}) {
  let best = null;
  for (const off of [-1, 0]) {
    const base = new Date(now.getTime() + off * 86400000);
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: loc.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(base);
    const [y, mo, d] = f.split('-').map(Number);
    const times = computePrayerTimes({ ...loc, ...opts, year: y, month: mo, day: d });
    for (const k of OBLIGATORY) if (times[k] && times[k] <= now && (!best || times[k] > best.time)) best = { name: k, time: times[k] };
  }
  return best;
}

export function formatClock(date, timeZone, locale = 'en', hour12 = true) {
  if (!date) return '--:--';
  return new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric', minute: '2-digit', hour12 }).format(date);
}

/** Calendar-day parts of an instant in a time zone. */
export function ymdInZone(date, timeZone) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  const [year, month, day] = f.split('-').map(Number);
  return { year, month, day, key: f };
}

/** Suggested default method for a time zone (documented convention, user can override). */
export function suggestMethod(timeZone = '') {
  if (/^Asia\/(Dhaka|Karachi|Kolkata|Calcutta)$/.test(timeZone)) return { method: 'Karachi', asr: 'hanafi' };
  if (/^America\//.test(timeZone)) return { method: 'ISNA', asr: 'standard' };
  if (/^Africa\/Cairo$/.test(timeZone)) return { method: 'Egypt', asr: 'standard' };
  if (/^Asia\/(Riyadh|Mecca|Qatar|Kuwait|Bahrain|Dubai)$/.test(timeZone)) return { method: 'Makkah', asr: 'standard' };
  return { method: 'MWL', asr: 'standard' };
}
