import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePrayerTimes, formatClock, nextPrayer, tzOffsetHours, suggestMethod } from '../../public/js/domain/prayer.js';

const dhaka = { latitude: 23.8103, longitude: 90.4125, timeZone: 'Asia/Dhaka' };
const hm = (d, tz) => { const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d).split(':').map(Number); return h * 60 + m; };

test('Dhaka 2026-12-11 times are in plausible, ordered ranges', () => {
  const t = computePrayerTimes({ ...dhaka, year: 2026, month: 12, day: 11, method: 'Karachi', asr: 'hanafi' });
  const m = Object.fromEntries(['fajr','sunrise','dhuhr','asr','maghrib','isha'].map(k => [k, hm(t[k], dhaka.timeZone)]));
  console.log(Object.fromEntries(Object.entries(m).map(([k,v]) => [k, `${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}`])));
  assert.ok(m.fajr > 5*60 && m.fajr < 5*60+30, 'fajr');
  assert.ok(m.sunrise > 6*60+15 && m.sunrise < 6*60+40, 'sunrise');
  assert.ok(m.dhuhr > 11*60+50 && m.dhuhr < 12*60+5, 'dhuhr');
  assert.ok(m.asr > 15*60+15 && m.asr < 16*60+15, 'asr hanafi');
  assert.ok(m.maghrib > 17*60 && m.maghrib < 17*60+20, 'maghrib');
  assert.ok(m.isha > 18*60+10 && m.isha < 18*60+45, 'isha');
  assert.ok(m.fajr < m.sunrise && m.sunrise < m.dhuhr && m.dhuhr < m.asr && m.asr < m.maghrib && m.maghrib < m.isha);
});

test('Hanafi Asr is later than standard Asr', () => {
  const a = computePrayerTimes({ ...dhaka, year: 2026, month: 6, day: 1, asr: 'standard' });
  const b = computePrayerTimes({ ...dhaka, year: 2026, month: 6, day: 1, asr: 'hanafi' });
  assert.ok(b.asr > a.asr);
});

test('Makkah method: Isha is 90 minutes after Maghrib', () => {
  const t = computePrayerTimes({ latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh', year: 2026, month: 3, day: 1, method: 'Makkah' });
  assert.equal(Math.round((t.isha - t.maghrib) / 60000), 90);
});

test('timezone offsets incl. DST', () => {
  assert.equal(tzOffsetHours('Asia/Dhaka', 2026, 12, 11), 6);
  assert.equal(tzOffsetHours('Europe/London', 2026, 1, 15), 0);
  assert.equal(tzOffsetHours('Europe/London', 2026, 7, 15), 1);
  assert.equal(tzOffsetHours('Asia/Kolkata', 2026, 7, 15), 5.5);
});

test('next prayer wraps to next day after Isha', () => {
  const now = new Date('2026-12-11T20:00:00Z'); // 02:00 Dhaka Dec 12 -> before Fajr
  const n = nextPrayer(now, { ...dhaka, method: 'Karachi', asr: 'hanafi' });
  assert.equal(n.name, 'fajr');
  assert.ok(n.remainingMs > 0 && n.remainingMs < 6 * 3600000);
});

test('formatClock and suggestions', () => {
  const t = computePrayerTimes({ ...dhaka, year: 2026, month: 12, day: 11 });
  assert.match(formatClock(t.dhuhr, dhaka.timeZone, 'en', false), /^\d{1,2}:\d{2}$/);
  assert.deepEqual(suggestMethod('Asia/Dhaka'), { method: 'Karachi', asr: 'hanafi' });
});

test('high latitude (Oslo, June) does not produce NaN dates', () => {
  const t = computePrayerTimes({ latitude: 59.91, longitude: 10.75, timeZone: 'Europe/Oslo', year: 2026, month: 6, day: 21 });
  for (const k of ['fajr','sunrise','dhuhr','asr','maghrib','isha']) assert.ok(t[k] instanceof Date && !isNaN(t[k]), k);
});
