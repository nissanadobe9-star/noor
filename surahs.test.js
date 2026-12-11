import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SURAHS, TOTAL_AYAHS, JUZ_STARTS, juzOf, globalAyahNumber } from '../../public/js/data/surahs.js';
test('Quran structure metadata integrity', () => {
  assert.equal(SURAHS.length, 114);
  assert.equal(TOTAL_AYAHS, 6236);
  assert.equal(JUZ_STARTS.length, 30);
  assert.equal(juzOf(1, 1), 1); assert.equal(juzOf(2, 142), 2); assert.equal(juzOf(114, 6), 30); assert.equal(juzOf(78, 1), 30);
  assert.equal(globalAyahNumber(1, 1), 1); assert.equal(globalAyahNumber(114, 6), 6236);
  assert.equal(SURAHS[17].en, 'Al-Kahf'); assert.equal(SURAHS[35].en, 'Ya-Sin');
});
