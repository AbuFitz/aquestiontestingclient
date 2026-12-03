# Engineering decisions

Principle: adopt a mature open-source component where it removes risk or reinvention, build by hand where the domain is the product (the booking rules) or where a library would fight the design. Every adoption below was checked on npm for current version and licence on 2026-12-03.

## Open-source adopted

| Need | Choice (licence) | Why | Evaluated and not used |
| --- | --- | --- | --- |
| Framework | Next.js 16 + React 19 (MIT) | Brief | |
| Auth, API, database | **Supabase local stack run for real**: Postgres 17, GoTrue (Auth), PostgREST, Kong, Mailpit, started with the Supabase CLI (Apache-2.0 / MIT) | The brief requires Supabase Auth + Postgres + RLS. Running the real stack means RLS is exercised through PostgREST with real JWTs, and magic-link emails really arrive in Mailpit | A hand-rolled auth shim and `SET ROLE` helper (would not prove the real thing) |
| App to DB | `@supabase/ssr` + `@supabase/supabase-js` (MIT) with the visitor's JWT | RLS applies to every query; no service key in request paths | `pg` in request handlers (kept only for the seed/test scripts) |
| Slot arithmetic, timezones | **Postgres itself** (`timestamptz`, `tstzrange`, `Europe/London`) for rules; `date-fns` 4 + `@date-fns/tz` (MIT) for display and day grids | One source of truth for DST-correct rules; client never decides availability | Luxon, Temporal polyfill (not needed once rules live in SQL) |
| Double-booking | Postgres `btree_gist` exclusion constraint on `(barber_id, occupied tstzrange)` + per-barber advisory lock | Brief; the database, not the app, is the last line of defence | App-level checks only |
| Email HTML + text | React Email `@react-email/components` + `@react-email/render` (MIT) | Table-based responsive email, plain-text render from the same tree | MJML (second toolchain), hand-written HTML |
| Sandbox mail | Mailpit (bundled in the Supabase CLI stack) via `nodemailer` (MIT-0) in local runs; always captured in the `email_outbox` table | Real SMTP path locally, capture-only in the shared preview | Sending anywhere real |
| Calendar export | `ics` (ISC) | Correct VTIMEZONE/UID/escaping rather than hand-built `.ics` | `ical-generator` (equivalent) |
| Hero slideshow | `embla-carousel-react` + `embla-carousel-fade` (MIT) | Robust touch swipe with axis lock (does not hijack vertical scroll), crossfade plugin, tiny; pause/play logic, announcements and `inert` handling stay ours per the pack | Swiper (heavier), hand-rolled pointer maths |
| Icons | `lucide-react` (ISC) UI line icons; `simple-icons` (CC0) for Instagram/Facebook glyphs | Consistent paired line set; brand glyphs from an open set as in Graceful | Icon fonts |
| Fonts | `@fontsource-variable/archivo`, `@fontsource-variable/instrument-sans` (OFL) | Self-hosted, licences retained | Wix-licensed Helvetica/Avenir (not redistributable) |
| Validation | `zod` (MIT) | Server-side input validation on every action | |
| Accessibility tests | `@axe-core/playwright` (MPL-2.0) | Automated WCAG checks on every key screen in the same browser run | |
| E2E and screenshots | Playwright Test (Apache-2.0) | Deterministic seeded database and clock | |
| Geocoding evidence | postcodes.io and OpenStreetMap Nominatim (open data), read-only during research | Corroborates the map pin independently of Booksy | Google (bot-checked) |
| Social preview image | `next/og` (Satori, MPL-2.0) generated from type | Branded without any uncleared artwork | |

## Built by hand, and why

- **Booking rules** (slot generation, bookability predicate, reschedule/cancel/fee logic): SQL functions. The domain is the product; no scheduling library models "exclusive barber lanes + half-open ranges + Europe/London + snapshot policy" and also satisfies RLS. Cal.com (AGPL), Easy!Appointments and Booked were reviewed as ideas only: all would replace the first-party Supabase flow the brief requires.
- **Diary grid** (day/week with barber columns, mobile agenda): CSS grid. react-big-calendar, Schedule-X and FullCalendar were evaluated: resource columns are either premium or need heavy restyling, they are not mobile-agenda-first, and the data here is small. A 200-line accessible grid keeps the REPHAIR look and keyboard model.
- **Preview gate**: signed cookie with `jose` (MIT) in `proxy.ts`, enforced again inside every mutation.

## Data model (see `supabase/migrations`)

Money in minor units. Instants in `timestamptz` (UTC); booking boundaries computed in `Europe/London`. Every appointment stores snapshots of service name, price, duration, buffer and the policy in force. Diary occupancy is one table (`diary_entries`) for appointments and blocks so one exclusion constraint covers both. Customer-visible rows and staff-only rows are separate tables (`appointment_staff_notes`).

Slot generation and commit-time validation call the **same** predicate (`slot_problem()`), so what you can see is exactly what you can book; the exclusion constraint then settles races.

## Authorisation

RLS on every table. Anonymous users get availability only, through `available_slots*()` (security definer, returns free start times and nothing else). Customers see their own customer record and appointments. Barbers see their own lane and the customers on it. The owner sees all. No client can insert/update/delete appointments or diary rows directly: every mutation is a narrowly granted function that derives identity from `auth.uid()` and the membership table.

## Demo operation

A fixed demo clock (`demo_clock.fixed_now`) makes seeds and screenshots deterministic. The preview is gated (`PREVIEW_PASSCODE`), `noindex`, kept out of sitemaps, and persona entry (`/demo`) is a server action that mints a real Supabase session for a seeded persona, only when `DEMO_MODE=1` and the gate cookie is valid. Emails are captured in `email_outbox`; nothing is delivered externally.
