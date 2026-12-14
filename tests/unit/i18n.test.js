import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import en from '../../public/js/i18n/en.js';
import bn from '../../public/js/i18n/bn.js';
import ar from '../../public/js/i18n/ar.js';
import { OCCASIONS } from '../../public/js/data/occasions.js';
import { DUA_CATEGORIES } from '../../public/js/data/duas.js';

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const src = walk('public/js').filter((f) => f.endsWith('.js') && !f.includes('/i18n/'));

test('en, bn, ar have identical key sets', () => {
  const k = (o) => Object.keys(o).sort();
  assert.deepEqual(k(bn).filter((x) => !(x in en)), [], 'bn extra');
  assert.deepEqual(k(ar).filter((x) => !(x in en)), [], 'ar extra');
  assert.deepEqual(k(en).filter((x) => !(x in bn)), [], 'bn missing');
  assert.deepEqual(k(en).filter((x) => !(x in ar)), [], 'ar missing');
});
test('no empty translations; placeholders preserved', () => {
  for (const [name, d] of [['bn', bn], ['ar', ar]]) for (const key of Object.keys(en)) {
    assert.ok(d[key] && d[key].trim(), `${name}.${key} empty`);
    const ph = (s) => (s.match(/\{[a-z]+\}/g) || []).sort().join();
    assert.equal(ph(d[key]), ph(en[key]), `${name}.${key} placeholders differ`);
  }
});
test('every t(\'key\') used in source exists in all dictionaries', () => {
  const used = new Set();
  for (const f of src) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\('([a-zA-Z0-9_]+)'/g)) used.add(m[1]);
  const dyn = [...DUA_CATEGORIES.map((c) => `cat_${c}`), 'goal_quran', 'goal_tasbih', 'goal_quran_auto', 'goal_tasbih_auto', ...['profile','language','theme','location','prayer','notifications','storage','backup','privacy','account'].map((s) => `sec_${s}`),
    ...['local_only','idle','syncing','offline','error'].map((s) => `sync_${s}`), ...Array.from({ length: 12 }, (_, i) => `hm_${i + 1}`), 'fajr','sunrise','dhuhr','asr','maghrib','isha', ...OCCASIONS.map((o) => o.key), 'category_empty_travel'];
  const missing = [...used, ...dyn].filter((k) => k !== 'key' && !(k in en));
  assert.deepEqual(missing, []);
});
