# REPHAIR Barber Studio — OneSimpleSite acquisition pilot

## Paste into Claude Code

> Use $onesimplesite-web-designer. Build REPHAIR in AbuFitz/aquestiontestingclient. Read README.md and docs/REPHAIR-EXPERIENCE.md in full. Inspect the Graceful Divine Melts V3 hero source and preview harness for the slideshow functionality. Research the real REPHAIR identity and capture references. Render three distinct hero directions on phone and desktop with REPHAIR copy and credible imagery, select one with evidence, then implement and verify the entire experience. Build the interactive hero, every public page, the Supabase booking flow, customer accounts, staff and owner diary, and branded email previews. Carry one appointment across booking, account, email and CRM in your walkthrough. Deliver a gated preview if available, responsive screenshots, test results and a feature-branch commit. Use synthetic demo data and sandbox notifications. Follow the acceptance checks in both files.

The [experience and content pack](docs/REPHAIR-EXPERIENCE.md) is required reading. It extends this brief with the slideshow, full route map, page and email copy, preview policies and screenshot checklist.

## The opportunity

REPHAIR already has a recognisable identity, a published service menu and a working booking channel. Show what OneSimpleSite can improve for a studio that already has customers: a better first impression, a simpler route from an Instagram bio or Google listing to a confirmed appointment, and a diary the team can run from their phones. Design for the owner watching a 90-second walkthrough and the regular trying to book a familiar barber between errands.

This is a speculative concept. Use a gated, noindex preview, with a small “OneSimpleSite concept demo” marker and a separate walkthrough page. Repo is public. Keep third-party image/font binaries, credentials, personal customer information and acquisition pricing notes out of commits. Use studio-approved imagery in previews where permission is available, otherwise use clearly illustrative detail photography with a documented licence. Review the existing wordmark and use it as the design reference, with a text fallback where the actual asset is unavailable. Never redraw it from memory or generate team portraits presented as real. Keep photography credits, permission status and where each asset appears in an inventory.

## Source of truth and conflicts

Research snapshot 3 December 2026. Use independently verified facts and original editorial copy.

| Source | What it supplies | How to use it |
| --- | --- | --- |
| [REPHAIR website](https://www.rephair.co/) | Wordmark, visual identity, directions, public menu and cancellation terms | Inspect rendered desktop/mobile and computed fonts with DevTools, including the lettering inside the image asset. Inspect available originals before choosing a licensed fallback. |
| [Booksy](https://booksy.com/en-gb/179607_rephair_barber_217872_hemel-hempstead) | Current barber roster, per-service duration, reviews and photos | Capture dated service records and retain links. Use published durations for demo fixtures. It displayed 5.0 from 230 reviews at audit time. Use a dated Booksy attribution or a source link. |
| [Google Business Profile](https://share.google/PGpiaZRkEBeaWoZkW) | Candidate source for map pin, opening hours and review proof | Share link couldn't be verified in the initial audit. Check Google Maps by name and HP1 1LF. Verify listing identity and rear entrance before using its hours, phone, rating or photos. |
| [Instagram](https://www.instagram.com/rephair_/) and [Facebook](https://www.facebook.com/RephairHemel/) | Candidate portfolio, identity and studio imagery | Initial fetch unavailable. Open manually if accessible, date-check posts and log selected assets with permission status. |
| [Jack's LinkedIn post](https://www.linkedin.com/posts/jack-gunner-6146852a3_its-been-a-while-since-ive-posted-on-here-activity-7525845391167275008-T21o) and [TikTok](https://www.tiktok.com/@jackgunn3r) | Possible founder context and footage | Initial fetch unavailable. Check manually if accessible. Use the supplied co-founder detail as a lead to verify before publishing a bio. |

- Current location is Marlowes 77, rear entrance, Hemel Hempstead, HP1 1LF. Their site also calls the address 77 The Dells. Use the shared building name and postcode as the main demo label. Follow the driveway past the main entrance to the stairs at the rear. Mention nearby Water Gardens, Asda, Iceland and NCP car parks and the site's restriction on parking outside. Verify the entrance photo, navigation pin and step-free access with the studio. Older indexed results and Jack's Setmore page point to Anytime Fitness, HP1 1BT. Treat that material as historical.
- Current site accepts walk-ins subject to availability. Booksy has shown appointment-only. Use “Book ahead to secure a time” and confirm the walk-in rule.
- Public policy states 50% for cancellation within two hours and 100% for a no-show. The demo must show these as simulated amounts with no charges. Confirm exact cutoff, rescheduling treatment, waiver process and payment arrangements with the owner before launch.
- Sean’s £35 VIP service appears on the website and was absent from the audited Booksy listing. Keep it pending, with no invented duration. Craig's under-19 Booksy entry mentions a £5 beard option. Confirm how to sell it and whether it changes duration. Jack’s “19 & Under” entry describes ages 13–19 and has a separate 12-and-under service.
- Verify staff hours directly. Use explicitly synthetic weekly shifts, breaks and holidays for the walkthrough. Keep real business facts separate from synthetic demo operations. Do not use Booksy customer names, headshots or appointments as seed data. Paraphrase service descriptions in REPHAIR’s voice and link readers to the source for reviews. Add Google ratings only when verified and distinctly attributed.

### Service seed reference

Values are GBP and minutes. Preserve separate barber offerings even where customer-facing categories are shared.

| Barber | Service | £ | Min |
| --- | --- | ---: | ---: |
| Sean Thomas | Full haircut 21+ | 27 | 35 |
| Sean Thomas | Full haircut under 21 | 22 | 30 |
| Sean Thomas | Haircut and beard work | 32 | 45 |
| Sean Thomas | Sides and beard work | 27 | 40 |
| Sean Thomas | Sides only | 22 | 30 |
| Sean Thomas | Shape up | 15 | 20 |
| Craig Lowe | Full haircut | 30 | 40 |
| Craig Lowe | Full haircut and beard | 35 | 40 |
| Craig Lowe | Full haircut under 19 | 25 | 40 |
| Craig Lowe | Haircut under 16 | 20 | 40 |
| Craig Lowe | Beard trim and shape up | 10 | 15 |
| Craig Lowe | Sides only | 25 | 25 |
| Craig Lowe | Sides and beard | 30 | 30 |
| Jack Gunner | Haircut | 30 | 30 |
| Jack Gunner | Haircut + beard | 35 | 40 |
| Jack Gunner | Extended haircut | 35 | 50 |
| Jack Gunner | Extended haircut + beard | 40 | 60 |
| Jack Gunner | Buzzcut | 25 | 30 |
| Jack Gunner | Buzzcut + beard | 30 | 40 |
| Jack Gunner | Fade/taper | 25 | 20 |
| Jack Gunner | Fade/taper + beard | 30 | 30 |
| Jack Gunner | Haircut ages 12 and under | 20 | 30 |
| Jack Gunner | Haircut ages 13–19 | 25 | 30 |
| Jack Gunner | Shape up | 10 | 15 |

## Design and copy direction

Start with a short brand audit showing the current mark at real sizes, observed website fonts, colours, image composition and what you will carry through. Record the actual computed families and asset availability. If they cannot be established, test a display face chosen against the real wordmark with a readable body face (the build settled on Outfit and Figtree, see docs/research/README.md) on real service names and mobile booking labels. Choose after visual comparison. Give the site an editorial barber-studio feel: hard crops, strong contrast, large type where it helps and a tight functional booking interface. Pull the accent from the verified brand asset. Avoid barber-pole clichés, piles of cards, decorative labels, fake badges and generic lifestyle copy.

- **Home.** Wordmark, Services, Studio, My bookings, and one primary “Book a cut”. Opening copy option: “REPHAIR Barber Studio” and “Cuts and beard work in Hemel Hempstead.” Use a strong studio or haircut image with space for type. Follow with three barber selection paths, a short menu preview, a compact source-linked review area, and the rear-entrance directions. For service links, preselect the relevant category or barber in booking.
- **Services.** A readable menu by barber with prices and durations aligned. Include concise help for choosing standard vs extended cuts or a sides-only refresh. Surface the exact price and duration once an offering is selected.
- **Studio.** Team, work gallery, access/parking directions and a map link. Keep portrait sizing and crops consistent, retain image focal points on phones and use useful alt text. Surface directions again on confirmation and in the reminder.
- **Booking.** Support barber-first, service-first and “Any available barber” entry points. Pick an offering, choose a day/time, verify email and confirm. Any barber search should expose the chosen person, duration and price before acceptance. Same-day navigation, earliest-available fallback, a short policy notice, mobile sticky action and a readable booking summary. Preserve the draft through sign-in and handle a slot taken during sign-in without losing other choices. Avoid asking for an account before showing availability.
- **Customer account.** Prompt for verified email with Supabase Auth. Show next appointment, entrance instructions, calendar export, reschedule, cancel, history and rebook. Profile has name and contact essentials. Adult account holders can book age-banded services for dependants without collecting a child's DOB. Keep customer-screen notes separate from staff-only records.
- **Staff and owner CRM.** Open on today's agenda. Desktop day/week diary with barber columns and a side detail panel. Mobile opens to a single-column agenda with barber and date filters. Create a phone or walk-in appointment, block a break, mark completed/no-show, cancel/reschedule and review recent appointments on a customer record. Owner manages staff, effective hours, time off, service price/duration, booking policy, and transactional templates. Show counts for booked/completed/no-show and scheduled appointment value with scope and period. Staff see their own diary and the customer details needed for their appointments. Owner can see all lanes. Avoid vanity cards and placeholder settings.
- **Email.** Branded confirmation, reminder, rescheduled and cancelled templates. Include service, barber, local date/time, entrance directions, manage-booking and optional calendar download. Provide plain text, responsive HTML and CRM preview. Demo displays in a sandbox outbox with captured rendered content. Use a durable production adapter and verified sending domain after approval.

## Implementation contract

Use Next.js, TypeScript and Supabase Auth + Postgres. Provide versioned migrations, generated types, a seed command, an env template and setup instructions. Read the [Supabase RLS docs](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Postgres range constraints](https://www.postgresql.org/docs/current/rangetypes.html#RANGETYPES-CONSTRAINT) before implementing. Build one studio, with clear studio membership and barber ownership. Avoid unrelated platform modules.

1. Model studio, profiles, memberships, barbers, service offerings, weekly working periods, exceptions, diary entries, appointments, policy versions, audit events and email outbox. Use minor units for currency, UTC timestamptz for instants and Europe/London for booking boundaries. Store snapshots of price, duration, buffers and policy on each appointment.
2. Generate slots from barber eligibility, availability, exceptions, buffers, lead time and booking horizon. Check studio closures, breaks, partial-day leave and daylight-saving time. Commit-time checks must match slot generation. Use a transaction and a per-barber lock for booking and schedule mutations. Use a Postgres exclusion constraint on barber and half-open occupied ranges for active diary entries, including blocks. Return a friendly conflict when a race is lost. Add idempotency for retries. Keep original bookings intact when rescheduling fails. Staff time-off changes must surface existing conflicts before saving.
3. Enforce server-side authorization and RLS for customer, barber and owner. Derive membership from the verified session. Expose limited anonymous availability without underlying diary/customer rows. Put sensitive mutations behind narrowly granted database functions or server handlers, validate all inputs and keep service credentials on the server. Verify access with separate seeded users.
4. Record confirmation, completed, cancelled and no-show states, actor and timestamp. Evaluate cancellation against the original start time and stored policy. Use exactly two hours as no fee in the demo, and explicitly label this as an assumption. Bring late reschedules to staff review in the demo. Log any staff overrides and reasons. Record simulated fee and waiver separately from appointment status. Keep payment fields, saved payment methods, deposit collection and billing integrations out of the demo. Confirm production requirements for payment authorization, fee disputes and self-employed barber settlement before committing to a cutover.
5. Enqueue template messages in the same transaction as the booking update. Deduplicate, retry and invalidate stale reminders when the booking moves. Bind any demo notification to the sandbox outbox. Use real verified-email sign-in locally, with sandbox mail capture. For a shared demo, create an isolated sandbox per walkthrough with server-granted test personas or individually issued preview logins. Show “View as customer”, “View as barber” and “View as owner” only in that environment. Role choice cannot grant production access. Preview gate routes and APIs, add noindex and keep previews out of sitemaps. Use synthetic contacts and a server-side demo gate on mutations and outbound delivery.
6. Provide skeleton, empty, error and success states. Give keyboard users focus continuity and accessible slot controls. Use server-rendered public pages, responsive images and minimal booking-route JS. Add production-ready local business metadata behind a launch flag with verified address/hours. Avoid rendering review structured data from third-party scores.

## Build order and acceptance

1. Audit sources, inventory assets and design the public homepage, phone booking screen and desktop/mobile diary. Commit screenshots/viewports at 390, 768 and 1440 px, plus a 320 px overflow check. Capture the wordmark treatment and menu/price layout. Use short annotations on decisions and provenance.
2. Build schema, auth, availability, booking and fixture data. Seed dates relative to the demo clock. Include a booked lunch-period lane, a next-day cancellation example and a full Saturday so empty-state and next-available interactions are easy to demonstrate.
3. Complete account, CRM and outbox before calling the demo ready. Verify on a real local or preview Supabase database. If Supabase credentials are unavailable, use local Supabase and disclose any remaining hosted preview gap.
4. Run normal lint, typecheck and build. Verify actual flows: Jack's £30/30-minute demo booking shows in My bookings and Jack's diary. Move it, confirm the original slot returns and a new reminder replaces the old one. Attempt concurrent booking and booking over a block. Check March and October daylight-saving boundaries using actual UK clock-change Sundays. Mark a late cancellation and no-show and confirm correct simulated amounts. Demonstrate staff/owner scopes, two separate customers and anonymous availability. Confirm role scoping after refresh. Check key screens with keyboard navigation and phone viewport screenshots, including the sent email preview.
5. Record a short walkthrough starting at the public website: choose a barber → reserve a time → see the branded confirmation → manage the visit as customer → switch to owner and see the same booking → block a barber's break and show the slot disappear. Finish on the settings panel with staff-adjustable services/policy and the email preview. Include the URLs, fixtures/reset method, commands, checks and caveats in the handoff.

## Acquisition and production discovery

Show the direct booking experience first, then the operational controls. Use the published [Booksy UK rate card](https://biz.booksy.com/en-gb/pricing) as the comparison baseline. A base account plus two additional user seats would be £50/month before VAT on that rate card. Their actual bill, seat count, Boost use and dependence on marketplace referrals are unknown. Compare like-for-like ongoing hosting, email/support and payment costs before quoting savings. Productise a fixed-scope package for website, three barbers, direct booking and email, with optional migration and payments priced separately after discovery. Keep the draft price out of portfolio/demo screens.

If the studio wants to pilot, confirm who controls the domain and Google listing, current pricing/hours, photo permissions, calendar and data export options, card/deposit rules, staff access and Booksy marketplace value. Agree one system of record per barber or an explicit stock-of-slots split during transition so both diaries cannot sell the same time. Reconcile already-booked appointments and show the owner a cutover and rollback walkthrough before changing links. Keep the outreach draft and any live change subject to the user's separate go-ahead.

## Acceptance checks (build of 2026-12-03)

Evidence lives in `docs/showcase/`. Run against the production build with the local Supabase stack and fixed demo clock.

| Check | Result | Evidence |
| --- | --- | --- |
| Database rules (slot predicate, exclusion constraint, fees, RLS, audit, idempotency, DST on 28 Mar and 31 Oct 2027) | 27 of 27 pass | `docs/showcase/test-results-db.txt` |
| Browser flows (33 tests: /links, book, email, My bookings, diary, block break, double-booking, permissions, failure states, hero behaviour, every route at 320/390/768/1440, axe, gate) | 33 of 33 pass | `docs/showcase/e2e-results.json` |
| Production build, typecheck | pass | `npm run build`, `npm run typecheck` |
| Screenshots: flow shots and per-route first-fold and full-page at 390 and 1440, 768 tablet, 320 overflow (0 px overflow across all 69) | done | `docs/showcase/screenshots/`, `docs/showcase/pages/`, `manifest.json` |
| Prospect walkthrough | written | `docs/showcase/WALKTHROUGH.md` |
| Asset and source audit; REPHAIR-origin photography and wordmark used on owner direction, clearance pending | done | `docs/showcase/ASSET-SOURCES.md`, `docs/research/imagery-trace.md`, `assets/inventory.json` |
| Browser storage and third-party requests | measured | `docs/showcase/storage-inventory.md` |
| Launch checklist | open items listed | `docs/showcase/LAUNCH-CHECKLIST.md` |

**Not verified or not done:** no hosted preview URL (nothing deployed; the hosted Supabase projects were not touched); wordmark owner approval; Google pin, Instagram and Facebook not viewable (login/bot walls); exact address line, parking, cut-off wording and Sean's V.I.P duration need the owner; the signed-in auth cookie name was not re-measured; the studio week view is a stacked list, not a time grid; DST is proven in database tests, not through the UI; ESLint reports a few `set-state-in-effect` warnings (no errors). Email is sandbox-only and fees are simulated.
