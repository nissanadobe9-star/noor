# NOOR — QA & honesty report (2026-12-12)

## Verified here
- 17 unit tests pass: prayer engine (ordering, Makkah Isha, DST, next-prayer wrap, high latitude), Qibla bearings/distance, Hijri conversion, tasbih reducer (tap, dedupe, undo, target), Quran structure (114/6,236/30 juz), i18n key parity across en/bn/ar.
- 38 real-browser (Chromium) tests pass, covering: onboarding; language switch and Arabic RTL; Bangla/Arabic digits; tasbih tap/keyboard/undo/reset/targets/persistence after reload; dhikr library and custom dhikr; prayer times, settings changes and monthly view; Qibla bearing and compass event handling; dua; Hijri calendar and converter; Quran import validation, reader, bookmarks, progress; tracker; Ramadan mode (clock set into Ramadan); audio library; theme; notification settings; backup export/restore; full data deletion; mobile and desktop layout; PWA manifest and service worker; **offline use after install**; accessible names on 28 routes; XSS payload rendered as text; zero console/page errors.
- Bugs found and fixed during this testing: language switch wiped the current screen; double-tap races on async handlers; missing `id` on form fields; missing `h1` on Home; unlabeled time inputs; `[hidden]` not honoured by CSS.

## NOT as specified — please read
| Spec | Reality |
|---|---|
| Next.js, React, TypeScript, Tailwind, shadcn, Prisma, Dexie, Zod, Recharts, Vitest | **Not used.** Network installs were unavailable and you chose a dependency-free build: vanilla ES modules, own IndexedDB wrapper, `node:test`, Playwright. Not a TypeScript codebase. |
| Supabase backend + sync | Schema (`supabase/migrations/0001_init.sql`) and client adapter are written but **never run against a real Supabase project**. App is local-only until you connect one. |
| Admin dashboard | **Not built.** The `content_items` table and review-status model exist for it. |
| 32 distinct screens | About 28 routes. Some spec screens are sections inside one page. |
| Quran text / translations | **Not bundled** (by design). Import flow tested with synthetic fixtures only, never with real Quran text. |
| Quran / audio network sources | AlQuran.cloud and islamic.network adapters written from documentation; **never called live** (sandbox network blocked). Reciter audio URLs unverified. |
| Content (Dhikr, Dua) | About 9 dhikr and 11 duas, every entry marked **pending scholarly review**; authenticity not graded; Travel category intentionally empty. A qualified reviewer must verify Arabic, translations and references before release. |
| Prayer times | Calculated astronomically (MWL, ISNA, Egypt, Makkah, Karachi). Not validated against official timetables; Dhaka sample was a few minutes off typical published times. Minute adjustments provided. Users should confirm against their local mosque. |
| Hijri date | Umm al-Qura calculation via `Intl`, labelled "calculated"; may differ by a day from local moon sighting (±day adjustment provided). |
| Notifications | Fire only while the app is open or running. No server push, so a fully closed app will not remind. Disclosed in Settings. |
| Compass | Needs an absolute-heading sensor; relative orientation is never treated as a compass. Tested with synthetic events only, **not on a real phone**. |
| Fonts | Not self-hosted (no network); system font stacks. Arabic text uses system Arabic fonts, so appearance varies. |
| Muted text colour | Darkened (#5E6A63) from spec #77827B for contrast. |
| Charts | Simple CSS bars, not Recharts. |
| iOS/Android install, push, Lighthouse | **Not tested.** |
| Authentication | Local guest mode only; sign-in UI present but untested. |

## Security notes
No `innerHTML`; all DOM built with a safe builder. CSP meta tag; security headers in `server.js` and `vercel.json`. No secrets in client code. User data stays in IndexedDB; backup/restore and "delete all data" are in Settings. RLS policies restrict cloud rows to their owner.

## Next steps
Have a scholar review all content; import and verify a licensed Quran edition; try on real iOS and Android devices; apply and test the Supabase migration; build the admin dashboard; migrate to the target stack if still wanted.
