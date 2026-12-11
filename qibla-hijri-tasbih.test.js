import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qiblaBearing, distanceToKaabaKm, relativeQibla, headingFromEvent } from '../../public/js/domain/qibla.js';
import { toHijri, fromHijri, isSupported, hijriMonthLength } from '../../public/js/domain/hijri.js';
import * as T from '../../public/js/domain/tasbih.js';

test('Qibla bearings from known cities (published values ~)', () => {
  assert.ok(Math.abs(qiblaBearing(23.8103, 90.4125) - 277.7) < 1.5, 'Dhaka ~278');
  assert.ok(Math.abs(qiblaBearing(51.5074, -0.1278) - 118.9) < 1.5, 'London ~119');
  assert.ok(Math.abs(qiblaBearing(40.7128, -74.006) - 58.5) < 1.5, 'New York ~58');
  assert.ok(Math.abs(qiblaBearing(-33.8688, 151.2093) - 277) < 2, 'Sydney ~277');
});
test('Distance to Kaaba', () => {
  const d = distanceToKaabaKm(23.8103, 90.4125);
  assert.ok(d > 5100 && d < 5250, String(d));
  assert.ok(distanceToKaabaKm(21.4225, 39.8262) < 0.01);
});
test('relativeQibla and heading handling', () => {
  assert.equal(relativeQibla(90, 90), 0);
  assert.equal(relativeQibla(10, 350), 20);
  assert.equal(relativeQibla(350, 10), -20);
  assert.equal(headingFromEvent({ alpha: 10, absolute: false }), null, 'relative alpha is not a compass');
  assert.equal(headingFromEvent({ webkitCompassHeading: 45 }).heading, 45);
  assert.equal(headingFromEvent({ alpha: 90, absolute: true }).heading, 270);
});

test('Hijri conversion', () => {
  assert.ok(isSupported());
  const h = toHijri(new Date('2026-12-11T12:00:00Z'));
  assert.equal(h.year, 1448);
  const back = fromHijri(h);
  assert.equal(back.toISOString().slice(0, 10), '2026-12-11');
  assert.equal(toHijri(new Date('2026-12-11T12:00:00Z'), { adjust: 1 }).day, h.day + 1 > 30 ? 1 : h.day + 1);
  const len = hijriMonthLength(1448, 9); assert.ok(len === 29 || len === 30);
});

test('Tasbih: tap, completion, undo, reset-like, target', () => {
  let s = T.createSession({ dhikrId: 'subhanallah', target: 3, now: 1 });
  let r = T.tap(s, { eventId: 'e1', now: 2 }); s = r.state; assert.equal(s.count, 1); assert.ok(r.changed);
  r = T.tap(s, { eventId: 'e1', now: 3 }); assert.equal(r.changed, false, 'duplicate event ignored'); assert.equal(r.state.count, 1);
  r = T.tap(s, { eventId: 'e2' }); s = r.state; r = T.tap(s, { eventId: 'e3' });
  assert.equal(r.state.count, 3); assert.ok(r.justCompleted); s = r.state;
  r = T.tap(s, { eventId: 'e4' }); assert.equal(r.state.count, 4); assert.equal(r.justCompleted, false);
  s = r.state; assert.deepEqual(T.lapInfo(s), { laps: 1, inLap: 1 });
  r = T.undo(s); assert.equal(r.state.count, 3);
  r = T.undo({ ...s, count: 0 }); assert.equal(r.changed, false);
  assert.equal(T.setTarget(s, 'abc').target, s.target);
  assert.equal(T.setTarget(s, '10.9').target, 10);
  assert.equal(T.setTarget(s, -5).target, 1);
  assert.ok(Number.isInteger(T.tap(s).state.count));
  assert.equal(T.progress({ count: 50, target: 33 }), 1);
});
test('Tasbih aggregates', () => {
  const rows = [{ date: '2026-12-01', count: 5 }, { date: '2026-12-01', count: 6 }, { date: '2026-11-30', count: 2 }];
  assert.deepEqual(T.totalsByDay(rows), { '2026-12-01': 11, '2026-11-30': 2 });
  assert.deepEqual(T.totalsByMonth(rows), { '2026-12': 11, '2026-11': 2 });
});
