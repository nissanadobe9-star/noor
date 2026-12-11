# NOOR — Your Daily Islamic Companion

Offline-first PWA: Digital Tasbih, prayer times, Quran reader, Qibla, Dua & Azkar, Islamic calendar, Ibadah tracker, audio, Ramadan mode, reminders and settings. English, Bangla (বাংলা) and Arabic (RTL).

**Read `docs/QA_REPORT.md` first** — it states exactly what is and is not done.

## Run
```bash
node server.js            # http://localhost:3000  (no dependencies, Node 20+)
npm test                  # 17 unit tests (node:test)
npm run test:e2e          # 38 Playwright tests; needs playwright + Chromium installed
```
E2E env: `PLAYWRIGHT_PATH=<path to playwright module> PLAYWRIGHT_BROWSERS_PATH=<browsers dir>`.

## Deploy (Vercel, static)
`vercel.json` runs `node scripts/build-manifest.mjs` (writes `public/js-manifest.json` used by the service worker to precache) and serves `public/`. Any static host works if it serves over HTTPS and runs the build script. The app needs HTTPS for service worker, geolocation and compass.

## Layout
- `public/js/domain/` pure logic (prayer engine, Qibla, Hijri, tasbih reducer) — unit-tested
- `public/js/core/` IndexedDB wrapper + sync queue, settings store, i18n, router, notifications
- `public/js/modules/` one file per screen group; `public/js/providers/` network adapters (geocode, Quran source, audio, Supabase)
- `public/js/data/` Dhikr, Dua, occasions, city list, Quran *structure* (no Quran text)
- `supabase/migrations/0001_init.sql` cloud schema with RLS (untested against a live project)

## Quran text
No Quran text or translation is bundled. In **Quran → Sources**, import a JSON file in NOOR format
`{"edition":{"id","type":"quran|translation","language","name","source","license"},"surahs":{"1":[ayahs…],…}}`.
The importer verifies the 114-surah / 6,236-ayah structure, requires source + licence, stores the text unchanged and shows a SHA-256 checksum. Use editions from a source you trust (e.g. Tanzil, Quran.com / Quran Foundation API) and comply with their licence. Verify text against a mushaf before publishing.

## Cloud sync (optional, not enabled)
Set a Supabase URL and anon key in the provider (`providers/supabase.js`), apply the migration, and sign in. Never put a service-role key in client code.
