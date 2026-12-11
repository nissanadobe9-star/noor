// Hijri calendar utilities based on the Umm al-Qura *calculated* calendar from the
// platform's ICU (Intl). These are ESTIMATED dates; local moon-sighting announcements
// may differ by +/- 1-2 days. Users can apply a local adjustment (days).

const FMT = new Map();
function fmt(timeZone, locale = 'en') {
  const k = timeZone + locale;
  if (!FMT.has(k)) FMT.set(k, new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura-nu-latn`, { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }));
  return FMT.get(k);
}

export function isSupported() {
  try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura').resolvedOptions().calendar === 'islamic-umalqura'; } catch { return false; }
}

/** Gregorian Date -> {year, month, day} Hijri (calculated), with day adjustment. */
export function toHijri(date, { adjust = 0, timeZone = 'UTC' } = {}) {
  const d = new Date(date.getTime() + adjust * 86400000);
  const p = fmt(timeZone).formatToParts(d).reduce((a, x) => { a[x.type] = x.value; return a; }, {});
  return { year: parseInt(p.year, 10), month: parseInt(p.month, 10), day: parseInt(p.day, 10) };
}

/** Hijri -> Gregorian (UTC noon Date) by search; returns null if the date does not exist in the supported range. */
export function fromHijri({ year, month, day }, { adjust = 0 } = {}) {
  // Approximate: Hijri epoch 622-07-16, mean year 354.367 days.
  const approx = Date.UTC(622, 6, 16) + ((year - 1) * 354.36707 + (month - 1) * 29.530588 + (day - 1)) * 86400000;
  for (let off = -40; off <= 40; off++) {
    const g = new Date(Math.round(approx / 86400000) * 86400000 + off * 86400000 + 12 * 3600000);
    const h = toHijri(g, { timeZone: 'UTC' });
    if (h.year === year && h.month === month && h.day === day) return new Date(g.getTime() - adjust * 86400000);
  }
  return null;
}

export const HIJRI_MONTHS = ['Muharram', 'Safar', "Rabi' al-awwal", "Rabi' al-thani", 'Jumada al-awwal', 'Jumada al-thani', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah'];

/** Number of days in a Hijri month (calculated). */
export function hijriMonthLength(year, month) {
  const start = fromHijri({ year, month, day: 1 });
  const next = month === 12 ? fromHijri({ year: year + 1, month: 1, day: 1 }) : fromHijri({ year, month: month + 1, day: 1 });
  if (!start || !next) return 30;
  return Math.round((next - start) / 86400000);
}

export function isRamadan(date, opts) { return toHijri(date, opts).month === 9; }
