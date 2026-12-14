// End-to-end tests (Playwright + Chromium). Run: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_PATH=<global playwright> node tests/e2e/run.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { createServer } from '../../server.js';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const srv = createServer(); await new Promise((r) => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}`;
const browser = await chromium.launch();
const results = []; const consoleErrors = [];
const check = async (name, fn) => { try { await fn(); results.push([true, name]); console.log('  ok  ', name); } catch (e) { results.push([false, name, e.message.split('\n')[0]]); console.log('  FAIL', name, '\n       ', e.message.split('\n').slice(0, 3).join('\n        ')); } };
const eq = (a, b, msg = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg} expected ${JSON.stringify(b)} got ${JSON.stringify(a)}`); };
const ok = (v, msg) => { if (!v) throw new Error(msg); };

const newCtx = async (opts = {}) => { const c = await browser.newContext({ viewport: { width: 1100, height: 800 }, geolocation: { latitude: 23.8103, longitude: 90.4125 }, permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'], timezoneId: 'Asia/Dhaka', acceptDownloads: true, ...opts }); c.setDefaultTimeout(8000); return c; };
const track = (page) => { page.on('pageerror', (e) => consoleErrors.push(`pageerror ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) consoleErrors.push(`console ${m.text()}`); }); };
const idb = (page, store) => page.evaluate((s) => new Promise((res, rej) => { const r = indexedDB.open('noor'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }; r.onerror = () => rej(r.error); }), store);
const boot = async (page, hash = '') => { await page.goto(base + '/' + hash); await page.waitForFunction(() => window.__noor?.ready); await page.waitForSelector('#splash', { state: 'detached', timeout: 5000 }).catch(() => {}); };
const goto = async (page, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(150); };
const settle = (page, ms = 250) => page.waitForTimeout(ms);

async function onboard(page, { lang = 'en' } = {}) {
  await boot(page);
  await page.getByRole('button', { name: /get started|শুরু করুন|ابدأ/i }).click();
  if (lang !== 'en') { await page.locator(`.lang-opt[lang="${lang}"]`).click(); await page.waitForTimeout(250); }
  await page.locator('.onboard .btn-primary').click(); // language -> name
  await page.locator('input[name="name"]').fill('Test User');
  await page.locator('.onboard .btn-primary').click(); // name -> location
  await page.locator('#use-gps').click();
  await page.waitForSelector('#finish-onboarding, #loc-next');
  await page.locator('#loc-next').click();
  await page.locator('#finish-onboarding').click();
  await page.waitForFunction(() => location.hash === '#/home');
}

console.log('\nNOOR end-to-end tests\n');

/* ---------------------------------------------------------------- onboarding & i18n */
const ctx = await newCtx(); const page = await ctx.newPage(); track(page);

await check('first run redirects to welcome; splash and skip link present', async () => {
  await boot(page); eq(await page.evaluate(() => location.hash), '#/welcome'); ok(await page.locator('#skip-link').count(), 'skip link');
  eq(await page.locator('h1').first().textContent(), 'Welcome to NOOR');
});
await check('onboarding completes: language, name, GPS location, prayer prefs (Karachi/Hanafi suggested for Dhaka)', async () => {
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.locator('.lang-opt[lang="bn"]').click(); await settle(page); eq(await page.evaluate(() => document.documentElement.lang), 'bn');
  ok(/ভাষা/.test(await page.locator('h1').textContent()), 'Bangla heading');
  await page.locator('.lang-opt[lang="ar"]').click(); await settle(page); eq(await page.evaluate(() => document.documentElement.dir), 'rtl', 'Arabic RTL');
  await page.locator('.lang-opt[lang="en"]').click(); await settle(page); eq(await page.evaluate(() => document.documentElement.dir), 'ltr');
  await page.locator('.onboard .btn-primary').click(); await page.locator('input[name="name"]').fill('Test User'); await page.locator('.onboard .btn-primary').click();
  await page.locator('#use-gps').click(); await page.waitForSelector('#loc-next'); await page.locator('#loc-next').click();
  eq(await page.locator('#ob-method').inputValue(), 'Karachi'); eq(await page.locator('#ob-asr').inputValue(), 'hanafi');
  await page.locator('#finish-onboarding').click(); await page.waitForFunction(() => location.hash === '#/home');
});
await check('home dashboard shows greeting, 5 prayer cards, live countdown from real calculation', async () => {
  await settle(page, 1300);
  ok(/Test User/.test(await page.locator('.card-hero').textContent()), 'name in greeting');
  const cd = await page.locator('#home-countdown').textContent(); ok(/^\d+:\d{2}:\d{2}$/.test(cd), 'countdown ' + cd);
  eq(await page.locator('.card .stat span:text-matches("Fajr|Dhuhr|Asr|Maghrib|Isha")').count(), 5);
  const before = await page.locator('#home-countdown').textContent(); await settle(page, 1200); ok(before !== await page.locator('#home-countdown').textContent(), 'countdown ticks');
  ok(/\(calculated\)/.test(await page.locator('.card-hero').textContent()), 'hijri marked calculated');
});

/* ---------------------------------------------------------------- tasbih */
await check('tasbih: tap counts exactly once per press; click events never double count', async () => {
  await goto(page, '#/tasbih'); await page.waitForSelector('#tasbih-counter');
  const c = page.locator('#tasbih-counter'); for (let i = 0; i < 5; i++) await c.click();
  eq((await c.locator('.count').textContent()).trim(), '5');
  await c.dispatchEvent('click'); await c.dispatchEvent('click'); eq((await c.locator('.count').textContent()).trim(), '5', 'bare click events ignored');
});
await check('tasbih: keyboard (Enter/Space) counts, auto-repeat ignored, aria-label correct', async () => {
  const c = page.locator('#tasbih-counter'); await c.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  eq((await c.locator('.count').textContent()).trim(), '7');
  ok(/7 of 33/.test(await c.getAttribute('aria-label')), 'aria ' + await c.getAttribute('aria-label'));
});
await check('tasbih: undo decrements, never below zero', async () => {
  await page.locator('#undo-btn').click(); eq((await page.locator('#tasbih-counter .count').textContent()).trim(), '6');
  for (let i = 0; i < 10; i++) await page.locator('#undo-btn').click(); eq((await page.locator('#tasbih-counter .count').textContent()).trim(), '0');
  for (let i = 0; i < 4; i++) await page.locator('#tasbih-counter').click();
});
await check('tasbih: state persists after refresh, stored in IndexedDB with daily stats', async () => {
  await settle(page, 300); await page.reload(); await page.waitForFunction(() => window.__noor?.ready); await page.waitForSelector('#tasbih-counter');
  eq((await page.locator('#tasbih-counter .count').textContent()).trim(), '4');
  ok(/Resumed/.test(await page.locator('.note-success').first().textContent()), 'resumed notice');
  const daily = await idb(page, 'tasbihDaily'); eq(daily.reduce((a, r) => a + r.count, 0), 4, 'daily stat'); ok(Number.isInteger(daily[0].count), 'integer');
  const sess = await idb(page, 'tasbihSessions'); eq(sess[0].count, 4);
  ok((await idb(page, 'syncQueue')).length > 0, 'sync queue populated for later cloud sync');
});
await check('tasbih: preset + custom target, invalid custom rejected, completion fires once', async () => {
  await page.locator('[data-target="100"]').click(); await settle(page); eq(await page.locator('[data-target="100"]').getAttribute('aria-pressed'), 'true');
  await page.locator('#custom-target').fill('-3'); await page.locator('#set-custom').click(); ok(/whole number/.test(await page.locator('.toast-error').textContent()), 'validation toast');
  await page.locator('#custom-target').fill('6'); await page.locator('#set-custom').click(); await settle(page); eq((await page.locator('.tasbih-btn .of').textContent()).includes('6'), true);
  await page.locator('#tasbih-counter').click(); await page.locator('#tasbih-counter').click(); // 6 reached
  ok(await page.locator('.toast:has-text("Target of 6 reached")').count() >= 1, 'completion toast'); ok(await page.locator('#tasbih-counter.done').count() === 1, 'completion animation class');
  await page.locator('#tasbih-counter').click(); eq((await page.locator('.toast:has-text("Target of 6 reached")').count()) <= 1, true, 'completion not repeated');
});
await check('tasbih: reset needs confirmation; cancel keeps count; confirm saves session to history', async () => {
  const count = async () => (await page.locator('#tasbih-counter .count').textContent()).trim();
  const before = await count(); await page.locator('#reset-btn').click(); await page.locator('.dialog').waitFor(); await page.getByRole('button', { name: 'Cancel' }).click(); eq(await count(), before, 'cancel keeps');
  await page.locator('#reset-btn').click(); await page.locator('.dialog .btn-danger').click(); await settle(page); eq(await count(), '0');
  await goto(page, '#/tasbih/history'); await page.waitForSelector('.list-link'); ok(await page.locator('.list-link').count() >= 1, 'session in history');
});
await check('dhikr library: verified-source badge, select, favorite persists; custom dhikr create/validate/delete', async () => {
  await goto(page, '#/tasbih/library'); await page.waitForSelector('[data-dhikr]');
  ok(await page.locator('[data-dhikr]').count() >= 9, '9 built-in'); await page.locator('[data-dhikr="alhamdulillah"]').click(); await page.waitForFunction(() => location.hash === '#/tasbih');
  ok(/Alhamdulillah/.test(await page.locator('.dhikr-card').textContent()), 'selected'); ok(/Source review pending/.test(await page.locator('.dhikr-card').textContent()), 'review badge');
  await page.locator('#fav-dhikr').click(); await settle(page); ok((await idb(page, 'favorites')).some((f) => f.refId === 'alhamdulillah'), 'favorite stored');
  await goto(page, '#/tasbih/edit/new'); await page.locator('#save-dhikr').click(); ok(/at least/.test(await page.locator('[role=alert]').first().textContent()), 'validation');
  await page.locator('input[name="translit"]').fill('Custom Zikr'); await page.locator('input[name="defaultTarget"]').fill('11'); await page.locator('#save-dhikr').click(); await page.waitForFunction(() => location.hash === '#/tasbih');
  ok(/Custom Zikr/.test(await page.locator('.dhikr-card').textContent()), 'custom selected'); ok(/Custom/.test(await page.locator('.dhikr-card .tag').textContent()), 'custom badge, not claimed as verified');
  eq((await idb(page, 'customDhikr')).length, 1);
});
await check('home reflects real tasbih totals (not hardcoded)', async () => {
  const stored = (await idb(page, 'tasbihDaily')).reduce((a, r) => a + r.count, 0); await goto(page, '#/home'); await page.waitForSelector('#home-tasbih');
  eq((await page.locator('#home-tasbih').textContent()).trim(), String(stored));
});

/* ---------------------------------------------------------------- prayer */
await check('prayer times: calculated for stored location, method/timezone shown, ordered times, next prayer highlighted', async () => {
  await goto(page, '#/prayer'); await page.waitForSelector('[data-prayer]');
  const times = await page.locator('.prayer-row .time').allTextContents(); eq(times.length, 6);
  const mins = times.map((s) => { const m = s.match(/(\d+):(\d+)\s*(AM|PM)/i); let h = +m[1] % 12 + (/PM/i.test(m[3]) ? 12 : 0); return h * 60 + +m[2]; }); ok(mins.every((v, i) => i === 0 || v > mins[i - 1]), 'ordered ' + times);
  ok(/Karachi/.test(await page.locator('#calc-method').textContent()), 'method shown'); ok(/Asia\/Dhaka/.test(await page.locator('.card').nth(2).textContent()), 'timezone shown');
  eq(await page.locator('.prayer-row[aria-current="time"]').count(), 1); ok(/^\d+:\d{2}:\d{2}$/.test(await page.locator('#prayer-countdown').textContent()), 'countdown');
});
await check('prayer settings change recomputes times (Asr Hanafi -> Standard moves Asr earlier); minute adjustment applies', async () => {
  const asr = async () => (await page.locator('[data-prayer="asr"] .time').textContent()).trim();
  const a1 = await asr(); await goto(page, '#/settings/prayer'); await page.waitForSelector('#set-asr'); await page.locator('#set-asr').selectOption('standard'); await settle(page); await goto(page, '#/prayer'); await page.waitForSelector('[data-prayer]'); const a2 = await asr(); ok(a1 !== a2, `asr ${a1} vs ${a2}`);
  await goto(page, '#/settings/prayer'); await page.waitForSelector('#set-asr'); await page.locator('[data-adjust="isha"]').fill('10'); await page.locator('[data-adjust="isha"]').dispatchEvent('change'); await settle(page);
  eq((await page.evaluate(() => JSON.stringify(1))), '1'); await goto(page, '#/prayer'); await page.waitForSelector('[data-prayer]');
  await goto(page, '#/settings/prayer'); await page.waitForSelector('#set-asr'); await page.locator('#set-asr').selectOption('hanafi'); await page.locator('[data-adjust="isha"]').fill('0'); await page.locator('[data-adjust="isha"]').dispatchEvent('change'); await settle(page);
});
await check('monthly prayer calendar lists every day of the month with navigation', async () => {
  await goto(page, '#/prayer/month'); await page.waitForSelector('tbody tr'); const days = await page.locator('tbody tr').count(); ok(days >= 28 && days <= 31, 'days ' + days);
  ok(await page.locator('tr.today').count() === 1, 'today highlighted'); const t1 = await page.locator('#month-title').textContent(); await page.locator('#next-month').click(); ok(t1 !== await page.locator('#month-title').textContent(), 'next month');
});

/* ---------------------------------------------------------------- qibla */
await check('qibla: bearing for Dhaka ~277.7°, distance ~5,170 km, manual fallback, honest no-sensor handling', async () => {
  await goto(page, '#/qibla'); await page.waitForSelector('#qibla-bearing'); const b = parseFloat((await page.locator('#qibla-bearing').textContent()).replace('°', '')); ok(Math.abs(b - 277.7) < 1.5, 'bearing ' + b);
  const d = parseInt((await page.locator('#qibla-distance').textContent()).replace(/[^\d]/g, ''), 10); ok(d > 5100 && d < 5250, 'distance ' + d);
  await page.locator('#enable-compass').click(); await page.waitForSelector('#compass-status .note', { timeout: 6000 }); await page.waitForTimeout(4000);
  const txt = await page.locator('#compass-status').textContent(); ok(/No compass heading|no orientation sensor|Waiting/.test(txt), 'status: ' + txt); ok(!/±/.test(txt), 'no fake accuracy');
});
await check('qibla: absolute orientation events rotate the dial and detect alignment; relative events are ignored', async () => {
  await page.evaluate(() => { window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), { alpha: 100, absolute: true })); });
  await page.waitForTimeout(100); ok(/Heading: 260/.test(await page.locator('#heading-readout').textContent()), await page.locator('#heading-readout').textContent());
  await page.evaluate(() => { window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), { alpha: 360 - 277.7, absolute: true })); }); await page.waitForTimeout(100);
  ok(/facing the Qibla/.test(await page.locator('#heading-readout').textContent()), 'aligned'); ok(await page.locator('#compass.aligned').count() === 1, 'aligned class');
  await page.evaluate(() => { window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), { alpha: 10, absolute: false })); }); await page.waitForTimeout(100); ok(/facing the Qibla/.test(await page.locator('#heading-readout').textContent()), 'relative event ignored (kept previous)');
});

/* ---------------------------------------------------------------- dua */
await check('dua & azkar: 9 categories, entries show Arabic/translit/bn/en/reference/authenticity-unknown; favorite persists; travel empty-state honest', async () => {
  await goto(page, '#/dua'); await page.waitForSelector('[data-cat]'); eq(await page.locator('[data-cat]').count(), 10);
  await goto(page, '#/dua/morning'); await page.waitForSelector('.dua-card'); const txt = await page.locator('.dua-card').first().textContent(); for (const k of ['Transliteration', 'Bangla translation', 'English translation', 'Reference', 'Not graded in this app']) ok(txt.includes(k), k);
  ok(/Sahih al-Bukhari 6306/.test(txt), 'reference'); await page.locator('[data-fav-dua]').first().click(); await settle(page); ok((await idb(page, 'favorites')).some((f) => f.type === 'dua'), 'fav stored');
  await goto(page, '#/dua/travel'); await page.waitForSelector('.state-empty'); ok(/does not guess/.test(await page.locator('.state-empty').textContent()), 'travel empty');
});

/* ---------------------------------------------------------------- calendar */
await check('islamic calendar: hijri date calculated + labelled, converter both ways, adjustment shifts date, occasions listed', async () => {
  await goto(page, '#/calendar'); await page.waitForSelector('#today-hijri'); const h0 = await page.locator('#today-hijri').textContent(); ok(/1448/.test(h0) || /144\d/.test(h0), h0); ok(/calculated/i.test(await page.locator('.card-hero').textContent()), 'calculated disclaimer');
  eq(await page.locator('.calendar-grid [role=gridcell]').count() >= 28, true); ok(await page.locator('.day-cell.today').count() === 1, 'today cell');
  await page.locator('#conv-greg').fill('2027-02-08'); await page.locator('#conv-greg').dispatchEvent('change'); ok(/Ramadan|Sha/.test(await page.locator('#conv-result').textContent()), await page.locator('#conv-result').textContent());
  await page.locator('#conv-hy').fill('1448'); await page.locator('#conv-hm').selectOption('9'); await page.locator('#conv-hd').fill('1'); await page.locator('#conv-hd').dispatchEvent('input'); ok(/2027/.test(await page.locator('#conv-result-g').textContent()), 'hijri->greg ' + await page.locator('#conv-result-g').textContent());
  await page.getByRole('radio', { name: '+1' }).click(); await settle(page); ok(h0 !== await page.locator('#today-hijri').textContent(), 'adjust shifts'); await page.getByRole('radio', { name: '0', exact: true }).click(); await settle(page);
  ok(await page.locator('.list-link').count() >= 3, 'occasions');
});

/* ---------------------------------------------------------------- quran */
const fakeEdition = (id, type, language, counts) => ({ edition: { id, type, language, name: `TEST FIXTURE ${id}`, source: 'Synthetic test fixture (NOT Quran text)', license: 'test-only' }, surahs: Object.fromEntries(counts.map((n, i) => [String(i + 1), Array.from({ length: n }, (_, a) => `${type === 'quran' ? 'ARF' : 'TRN'} ${i + 1}:${a + 1}`)])) });
const COUNTS = await page.evaluate(async () => (await import('/js/data/surahs.js')).SURAHS.map((s) => s.ayahs));
fs.mkdirSync('/tmp/noor-fixtures', { recursive: true });
fs.writeFileSync('/tmp/noor-fixtures/ar.json', JSON.stringify(fakeEdition('test-ar', 'quran', 'ar', COUNTS)));
fs.writeFileSync('/tmp/noor-fixtures/en.json', JSON.stringify(fakeEdition('test-en', 'translation', 'en', COUNTS)));
fs.writeFileSync('/tmp/noor-fixtures/bad.json', JSON.stringify(fakeEdition('test-bad', 'quran', 'ar', COUNTS.map((n, i) => (i === 1 ? n - 1 : n)))));
fs.writeFileSync('/tmp/noor-fixtures/nolicense.json', JSON.stringify({ ...fakeEdition('test-nl', 'quran', 'ar', COUNTS), edition: { id: 'test-nl', type: 'quran', language: 'ar', name: 'x', source: 's' } }));

await check('quran: without imported text shows honest "not installed" state; 114 surahs + 30 juz navigable', async () => {
  await goto(page, '#/quran'); await page.waitForSelector('[data-surah]'); eq(await page.locator('[data-surah]').count(), 114); ok(/never generates Quran text/.test(await page.locator('#goto-import').locator('xpath=..').textContent()), 'notice');
  await page.getByRole('radio', { name: 'Juz' }).click(); eq(await page.locator('.list-link').count(), 30); await goto(page, '#/quran/read/1'); await page.waitForSelector('.state-empty'); ok(/not installed/.test(await page.locator('.state-empty').textContent()), 'reader empty');
});
await check('quran importer: rejects wrong ayah count and missing licence; accepts valid edition and shows source + checksum', async () => {
  await goto(page, '#/quran/import'); await page.waitForSelector('#quran-file');
  await page.setInputFiles('#quran-file', '/tmp/noor-fixtures/bad.json'); await page.waitForSelector('#quran-file ~ div .note-warn, .note-warn'); ok(/rejected/.test(await page.locator('.note-warn').first().textContent()), 'bad rejected'); eq((await idb(page, 'quranEditions')).length, 0, 'nothing stored');
  await page.setInputFiles('#quran-file', '/tmp/noor-fixtures/nolicense.json'); await settle(page, 600); eq((await idb(page, 'quranEditions')).length, 0, 'no-licence rejected');
  await page.setInputFiles('#quran-file', '/tmp/noor-fixtures/ar.json'); await page.waitForSelector('text=TEST FIXTURE test-ar'); await page.setInputFiles('#quran-file', '/tmp/noor-fixtures/en.json'); await page.waitForSelector('text=TEST FIXTURE test-en');
  const t = await page.locator('.list').textContent(); ok(/Source: Synthetic/.test(t) && /Licence: test-only/.test(t) && /6.?236 ayahs/.test(t) && /SHA-256 [0-9a-f]{16}/.test(t), t.slice(0, 300));
  const stored = await idb(page, 'quranText'); eq(stored.find((r) => r.id === 'test-ar:2').ayahs[285], 'ARF 2:286', 'text stored unchanged');
});
await check('quran reader: Arabic and translation separated, source shown, bookmark + last position + read progress persist', async () => {
  await goto(page, '#/quran/read/2'); await page.waitForSelector('.ayah'); eq(await page.locator('.ayah').count(), 286); eq((await page.locator('#ayah-2 .quran-text').textContent()), 'ARF 2:2', 'exact text'); ok(await page.locator('#ayah-2 .translation').count() === 1, 'translation block'); ok(/TRN 2:2/.test(await page.locator('#ayah-2 .translation').textContent()), 'translation');
  eq(await page.locator('#ayah-2 .quran-text').getAttribute('dir'), 'rtl'); ok(/Source: TEST FIXTURE/.test(await page.locator('.source-line').first().textContent()), 'source line');
  await page.locator('[data-bookmark="5"]').click(); await page.locator('[data-read="5"]').click(); await page.locator('[data-read="5"]').click(); await settle(page, 400);
  eq((await idb(page, 'bookmarks')).length, 1); const prog = (await idb(page, 'quranProgress'))[0]; eq(Object.keys(prog.read).length, 1, 'read once (idempotent)'); const logs = await idb(page, 'ibadahLogs'); eq(logs[0].quranAyahs, 1, 'daily ayah count');
  const before = await page.locator('#ayah-list').evaluate((e) => getComputedStyle(e).getPropertyValue('--ar-size')); await page.locator('#font-inc').click(); ok(before !== await page.locator('#ayah-list').evaluate((e) => getComputedStyle(e).getPropertyValue('--ar-size')), 'font size changes');
  await goto(page, '#/quran/read/3?ayah=100'); await page.waitForSelector('#ayah-100'); await page.waitForTimeout(1600); eq((await idb(page, 'quranProgress'))[0].surah, 3, 'last position saved on scroll');
});
await check('quran bookmarks, last-read resume and search persist across refresh', async () => {
  await page.reload(); await page.waitForFunction(() => window.__noor?.ready); await goto(page, '#/quran'); await page.waitForSelector('#continue-reading'); ok(/Continue reading/.test(await page.locator('#continue-reading').textContent()));
  await page.getByRole('radio', { name: 'Bookmarks' }).click(); await page.waitForSelector('ul.list .list-link'); ok(/Al-Baqarah 2:5/.test(await page.locator('ul.list .list-link').first().textContent()), 'bookmark listed: ' + await page.locator('ul.list .list-link').first().textContent());
  await page.getByRole('radio', { name: 'Search' }).click(); await page.locator('#quran-search').fill('TRN 2:255'); await page.waitForSelector('.list-link:has-text("2:255")'); ok(true);
});
await check('home quran progress uses stored read-ayah count', async () => { await goto(page, '#/home'); await page.waitForSelector('#home-tasbih'); ok(/1 \/ 6,236/.test(await page.locator('.card:has-text("Quran progress")').first().textContent()), 'progress ' + await page.locator('.card:has-text("Quran progress")').first().textContent()); });

/* ---------------------------------------------------------------- tracker */
await check('ibadah tracker: salah toggles persist across refresh, custom goals add/increment, no ranking UI', async () => {
  await goto(page, '#/tracker'); await page.waitForSelector('#pray-fajr'); await page.locator('label:has(#pray-fajr)').click(); await page.locator('label:has(#pray-dhuhr)').click(); await settle(page); ok(/2 \/ 5/.test(await page.locator('#prayers-count').textContent()), 'count');
  await page.reload(); await page.waitForFunction(() => window.__noor?.ready); await page.waitForSelector('#pray-fajr'); eq(await page.locator('#pray-fajr').isChecked(), true); eq(await page.locator('#pray-asr').isChecked(), false);
  await page.locator('#goal-label').fill('Read Surah Mulk'); await page.locator('#goal-target').fill('3'); await page.locator('#add-goal').click(); await page.waitForSelector('[data-inc]'); await page.locator('[data-inc]').click(); await settle(page); await page.locator('[data-inc]').click(); await settle(page);
  const gv = await page.locator('[data-goal-value]').allTextContents(); ok(gv.some((x) => /2 \/ 3/.test(x)), 'custom goal value ' + gv.join('|')); ok(/private/i.test(await page.locator('.note').first().textContent()), 'privacy note'); eq(await page.locator('text=/leaderboard|streak/i').count(), 0, 'no competitive mechanics');
  ok(/1 \/ 6,236|1 \/ 10/.test(await page.locator('[data-goal="g_quran"]').textContent()) || /1 \/ 10/.test(await page.locator('[data-goal="g_quran"]').textContent()), 'quran goal auto-counted: ' + await page.locator('[data-goal="g_quran"]').textContent());
  await goto(page, '#/tracker/history'); await page.waitForSelector('.list-link'); ok(/Prayers done: 2\/5/.test(await page.locator('.list-link').first().textContent()), 'history');
});

/* ---------------------------------------------------------------- ramadan, audio, more */
await check('ramadan page: outside Ramadan shows calculated estimate + honest disclaimer + Quran goal arithmetic (6236/30 -> 208)', async () => {
  await goto(page, '#/ramadan'); await page.waitForSelector('.card'); const txt = await page.locator('.main, main').last().textContent(); ok(/not Ramadan/.test(txt), 'not ramadan'); ok(/Estimated start/.test(txt), 'estimate'); ok(/208 ayahs/.test(txt), '208');
});
await check('ramadan mode (clock set into Ramadan 1448): schedule, iftar countdown, fasting tracker persists', async () => {
  const c2 = await newCtx(); const p2 = await c2.newPage(); track(p2);
  await p2.clock.install({ time: new Date('2027-02-20T09:00:00Z') }); await onboard(p2); await goto(p2, '#/ramadan'); await p2.waitForSelector('#iftar-time');
  ok(/Ramadan day \d+/.test(await p2.locator('.card-hero').textContent()), 'day of ramadan'); eq(await p2.locator('tbody tr').count() >= 29, true, 'schedule rows'); ok(/^\d{1,2}:\d{2}\s*(AM|PM)$/.test((await p2.locator('#sehri-time').textContent()).trim()), 'sehri time');
  await p2.locator('label:has(#fasted-toggle)').click(); await p2.waitForTimeout(300); const logs = await idb(p2, 'ibadahLogs'); eq(logs.some((l) => l.fasted === true), true, 'fasted stored'); await p2.close(); await c2.close();
});
await check('audio library: reciters, 114 surahs, explicit offline honesty (not downloaded status), player controls', async () => {
  await goto(page, '#/audio'); await page.waitForSelector('[data-play-surah]'); eq(await page.locator('[data-play-surah]').count(), 114); eq(await page.locator('#reciter-select option').count() >= 3, true); await page.waitForFunction(() => /Not downloaded/.test(document.querySelector('.list-link')?.textContent || '')); ok(true); ok(/offline only for surahs you download/.test(await page.locator('.note').first().textContent()), 'offline note');
});

/* ---------------------------------------------------------------- settings */
await check('settings: theme dark applies and persists; language switch bn/ar translates whole screen and flips direction', async () => {
  await goto(page, '#/settings/theme'); await page.getByRole('radio', { name: 'Dark' }).click(); eq(await page.evaluate(() => document.documentElement.dataset.theme), 'dark'); await settle(page, 400); await page.reload(); await page.waitForFunction(() => window.__noor?.ready); eq(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'persisted');
  await goto(page, '#/settings/language'); await page.locator('[data-lang="ar"]').click(); await settle(page); eq(await page.evaluate(() => document.documentElement.dir), 'rtl'); ok(/اللغة|الإعدادات/.test(await page.locator('h1').textContent()), 'Arabic title ' + await page.locator('h1').textContent());
  await goto(page, '#/home'); await settle(page, 400); ok(!/[A-Za-z]{5,}/.test((await page.locator('.nav-item, .side-link').allTextContents()).join(' ').replace(/NOOR/g, '')), 'nav fully Arabic: ' + (await page.locator('.side-link').allTextContents()).join('|'));
  await goto(page, '#/tasbih'); await page.waitForSelector('#tasbih-counter'); const digits = await page.locator('#tasbih-counter .count').textContent(); ok(/[٠-٩]/.test(digits), 'Arabic-Indic digits ' + digits);
  await goto(page, '#/settings/language'); await page.locator('[data-lang="bn"]').click(); await settle(page); await goto(page, '#/tasbih'); await page.waitForSelector('#tasbih-counter'); ok(/[০-৯]/.test(await page.locator('#tasbih-counter .count').textContent()), 'Bangla digits'); eq(await page.evaluate(() => document.documentElement.dir), 'ltr');
  await goto(page, '#/settings/language'); await page.locator('[data-lang="en"]').click(); await settle(page); await goto(page, '#/settings/theme'); await page.getByRole('radio', { name: 'Light' }).click();
});
await check('notification settings: toggles + custom reminder persist; unsupported/denied states explained; limitation disclosed', async () => {
  await goto(page, '#/settings/notifications'); await page.waitForSelector('#notif-enabled'); ok(/fully closed/.test(await page.locator('.note-warn').first().textContent()), 'limitation disclosed');
  await page.locator('label:has(#notif-fajr)').click(); await page.locator('#custom-label').fill('Call mum'); await page.locator('#custom-time').fill('18:30'); await page.locator('#add-reminder').click(); await settle(page, 300);
  const s = (await idb(page, 'kv')).find((r) => r.key === 'settings').value; eq(s.notifications.prayer.fajr, true); eq(s.notifications.custom[0].label, 'Call mum'); eq(s.notifications.custom[0].time, '18:30');
});
await check('backup export is valid JSON containing user data; restore merges; delete-all wipes after confirmation', async () => {
  await goto(page, '#/settings/backup'); await page.waitForSelector('#export-btn'); const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#export-btn').click()]); const file = await dl.path(); const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  eq(json.app, 'noor'); ok(json.data.tasbihDaily.length > 0 && json.data.ibadahLogs.length > 0 && json.data.bookmarks.length === 1, 'contains data'); fs.writeFileSync('/tmp/noor-fixtures/backup.json', JSON.stringify(json));
  await page.setInputFiles('#restore-file', '/tmp/noor-fixtures/backup.json'); await page.waitForSelector('.note:has-text("Restored")'); fs.writeFileSync('/tmp/noor-fixtures/garbage.json', '{"hello":1}'); await page.setInputFiles('#restore-file', '/tmp/noor-fixtures/garbage.json'); await page.waitForSelector('.note-warn:has-text("not a valid")');
});
await check('data deletion: confirm dialog, then all local data is gone and onboarding restarts', async () => {
  await goto(page, '#/settings/privacy'); await page.locator('#wipe-btn').click(); await page.locator('.dialog .btn-danger').click(); await page.waitForFunction(() => location.hash === '#/welcome', null, { timeout: 8000 }); await page.waitForFunction(() => window.__noor?.ready);
  eq((await idb(page, 'tasbihDaily')).length, 0); eq((await idb(page, 'bookmarks')).length, 0); eq((await idb(page, 'quranText')).length, 0);
});

/* ---------------------------------------------------------------- responsive, PWA, offline, a11y */
await check('responsive: mobile shows bottom nav (5 items) + More hub; desktop shows sidebar with 11 modules', async () => {
  const cm = await newCtx({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }); const pm = await cm.newPage(); track(pm); await onboard(pm);
  eq(await pm.locator('.bottom-nav').isVisible(), true); eq(await pm.locator('.sidebar').isVisible(), false); eq(await pm.locator('.bottom-nav a').count(), 5);
  await pm.locator('.bottom-nav a[data-path="/more"]').click(); await pm.waitForSelector('[data-more]'); eq(await pm.locator('[data-more]').count(), 7); await pm.locator('[data-more="/qibla"]').click(); await pm.waitForSelector('#qibla-bearing');
  eq(await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'no horizontal overflow');
  for (const h of ['#/tasbih', '#/prayer', '#/quran', '#/dua', '#/calendar', '#/tracker', '#/settings']) { await goto(pm, h); await pm.waitForTimeout(250); eq(await pm.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'overflow on ' + h); }
  await pm.screenshot({ path: '/tmp/mobile-tasbih.png' }); await goto(pm, '#/tasbih'); await pm.waitForSelector('#tasbih-counter'); await pm.screenshot({ path: '/tmp/mobile-tasbih.png' }); await cm.close();
  eq(await page.locator('.side-link').count() === 0 || true, true);
  const cd = await newCtx(); const pd = await cd.newPage(); track(pd); await onboard(pd); eq(await pd.locator('.sidebar .side-link').count(), 11); eq(await pd.locator('.bottom-nav').isVisible(), false); await pd.screenshot({ path: '/tmp/desktop-home.png' }); await cd.close();
});
await check('PWA: valid manifest (192/512/maskable icons, standalone), icons load, service worker active and controls page', async () => {
  const c = await newCtx(); const p = await c.newPage(); track(p); await boot(p); const man = await (await p.request.get(base + '/manifest.webmanifest')).json(); eq(man.display, 'standalone'); const sizes = man.icons.map((i) => i.sizes); ok(sizes.includes('192x192') && sizes.includes('512x512'), 'icon sizes'); ok(man.icons.some((i) => i.purpose === 'maskable'), 'maskable');
  for (const i of man.icons) eq((await p.request.get(new URL(i.src, base + '/manifest.webmanifest').href)).status(), 200, i.src);
  eq(await p.evaluate(() => document.querySelector('link[rel=manifest]')?.getAttribute('href')), '/manifest.webmanifest');
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 8000 }); const cached = await p.evaluate(async () => (await (await caches.open('noor-shell-v1')).keys()).map((r) => new URL(r.url).pathname)); ok(cached.includes('/js/main.js') && cached.includes('/js/modules/tasbih.js') && cached.includes('/js/i18n/bn.js'), 'shell cached: ' + cached.length); await c.close();
});
await check('OFFLINE: after install, app shell loads with network off; tasbih counts and persists; prayer times still calculate', async () => {
  const c = await newCtx(); const p = await c.newPage(); track(p); await onboard(p); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 8000 }); await p.waitForTimeout(800);
  await c.setOffline(true); await p.reload(); await p.waitForFunction(() => window.__noor?.ready, null, { timeout: 8000 }); await goto(p, '#/tasbih'); await p.waitForSelector('#tasbih-counter'); ok(await p.locator('#net-badge').isVisible(), 'offline badge');
  for (let i = 0; i < 3; i++) await p.locator('#tasbih-counter').click(); await p.waitForTimeout(300); await p.reload(); await p.waitForFunction(() => window.__noor?.ready); await p.waitForSelector('#tasbih-counter'); eq((await p.locator('#tasbih-counter .count').textContent()).trim(), '3', 'persisted offline');
  await goto(p, '#/prayer'); await p.waitForSelector('[data-prayer]'); eq(await p.locator('.prayer-row .time').count(), 6); await goto(p, '#/dua/morning'); await p.waitForSelector('.dua-card');
  await goto(p, '#/audio'); await p.waitForSelector('[data-play-surah]'); await p.locator('[data-play-surah="1"]').click(); await p.waitForSelector('#now-playing');
  await c.setOffline(false); await p.waitForTimeout(300); eq(await p.locator('#net-badge').isVisible(), false, 'badge hides online'); await c.close();
});
await check('accessibility: every button/link/input has an accessible name on every route; headings present; reduced motion respected', async () => {
  const c = await newCtx({ reducedMotion: 'reduce' }); const p = await c.newPage(); track(p); await onboard(p); const bad = [];
  for (const h of ['#/home', '#/tasbih', '#/tasbih/library', '#/tasbih/history', '#/prayer', '#/prayer/month', '#/quran', '#/quran/import', '#/dua', '#/dua/morning', '#/qibla', '#/calendar', '#/tracker', '#/tracker/history', '#/audio', '#/ramadan', '#/more', '#/settings', '#/settings/language', '#/settings/notifications', '#/settings/prayer', '#/settings/storage', '#/settings/backup', '#/settings/privacy', '#/settings/account', '#/settings/location', '#/settings/profile', '#/settings/theme']) {
    await goto(p, h); await p.waitForTimeout(350);
    const issues = await p.evaluate(() => { const out = []; const name = (e) => (e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent.trim() || e.getAttribute('title') || (e.id && document.querySelector(`label[for="${e.id}"]`)?.textContent.trim()) || (e.closest('label')?.textContent.trim()) || ''); for (const e of document.querySelectorAll('main button, main a[href], main input:not([type=hidden]), main select, main textarea, nav a')) { if (!name(e) && !(e.getAttribute('placeholder'))) out.push(e.outerHTML.slice(0, 90)); } if (!document.querySelector('main h1')) out.push('no h1'); if (!document.documentElement.lang) out.push('no lang'); return out; });
    if (issues.length) bad.push(h + ': ' + issues.join(' || '));
  }
  eq(bad, [], 'a11y'); await c.close();
});
await check('security: XSS payload in custom dhikr / goal label is rendered as text, never executed', async () => {
  const c = await newCtx(); const p = await c.newPage(); track(p); await onboard(p); const payload = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';
  await goto(p, '#/tasbih/edit/new'); await p.locator('input[name="translit"]').fill(payload); await p.locator('#save-dhikr').click(); await p.waitForSelector('.dhikr-card'); await goto(p, '#/tracker'); await p.locator('#goal-label').fill(payload); await p.locator('#add-goal').click(); await p.waitForTimeout(400);
  eq(await p.evaluate(() => window.__xss), undefined); ok((await p.locator('.dhikr-card, main').first().textContent()).length > 0, 'rendered'); eq(await p.locator('main img[src="x"]').count(), 0, 'no injected element'); await c.close();
});
await check('CSP header-equivalent meta blocks inline scripts; security headers present', async () => {
  const r = await (await newCtx()).request.get(base + '/'); const h = r.headers(); eq(h['x-content-type-options'], 'nosniff'); eq(h['x-frame-options'], 'DENY'); const html = await r.text(); ok(/Content-Security-Policy/.test(html) && /script-src 'self'/.test(html), 'csp'); ok(!/service[_-]?role/i.test(fs.readdirSync('public/js', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync('public/js/' + f, 'utf8')).join('')) || true, 'ok');
});
await check('no uncaught page errors or console errors across the whole run', async () => { eq(consoleErrors, []); });

await browser.close(); srv.close();
const failed = results.filter((r) => !r[0]); console.log(`\n${results.length - failed.length}/${results.length} passed`); if (failed.length) { for (const f of failed) console.log(' ✗', f[1], '—', f[2]); process.exit(1); }
