# Launch checklist (before anything goes live)

Not done unless ticked. Items marked ⚠ were found during research and need the studio's answer.

## Identity and listings
- [ ] ⚠ **Old Anytime Fitness HP1 1BT listing.** An old Anytime Fitness listing at HP1 1BT was noted during research; whether it is still live or points at this building is unchecked. Check Google, Bing Places, Apple Maps and directories; claim, correct or request removal so customers are not sent to the wrong door.
- [ ] ⚠ **Google profile and pin.** The Google share link was bot-checked and could not be viewed. Owner to confirm the profile, the pin position (rear entrance, not the front of the building) and give the Place ID. The Maps shortcut on `/links` and `/visit` stays off until then.
- [ ] ⚠ **Address line.** Booksy says "Marlowes 77"; one reference said "77 The Dells". Confirm the exact line and postcode (HP1 1LF as shown) with the owner.
- [ ] Instagram `@rephair_` and Facebook `RephairHemel` were login-walled. Owner to confirm both are the studio's accounts before the icons stay on `/links`. Jack's personal accounts never go in the studio icon row.
- [ ] Confirm nearest parking and step-free access wording (the site currently says step-free access has not been confirmed).
- [ ] Wordmark: written approval to use it. The demo env sets `WORDMARK_APPROVED=1` on the owner's direction; remove it if approval is not given and the text wordmark shows.
- [ ] TikTok content and photography: written clearance from Jack Gunner and REPHAIR for the cover frames in `public/assets/rephair/` and `public/assets/tiktok/`; consent from any client visible in a frame; read the real captions and replace our alt text; decide whether the repo can stay public with the committed screenshots.

## Content to confirm with the owner
- [ ] Exact cancellation cut-off wording (the demo uses free until exactly 2 hours before, then 50%; no-show 100%) and whether real fees will ever be charged.
- [ ] ⚠ Sean's V.I.P service duration (shown as pending, not bookable).
- [ ] Prices and durations re-checked against the live Booksy listing on launch day.
- [ ] Reviews: Booksy 5.0 from 230 shown with date and source; refresh or remove at launch. No review structured data.
- [ ] Real contact email and phone (the demo's contact address is provisional).
- [ ] Barber portraits, interior and rear-entrance photographs, each with permission. See the shot list in `assets/inventory.json`.
- [ ] Real Privacy, Cookies and Terms text reviewed by the owner and a solicitor. Re-check `docs/showcase/storage-inventory.md` first.

## Technical
- [ ] Domain and DNS: who controls `rephair.co`; proposed bio link `https://www.rephair.co/links` (not live).
- [ ] Hosted Supabase project (separate from `onesimplesite-dev`), migrations applied, RLS re-tested with `npm run test:db` pointed at it, backups on.
- [ ] Remove demo mode, persona entry, clock presets and the preview gate (`DEMO_MODE=0`, no passcode); replace synthetic appointments with real data.
- [ ] Real email domain: SPF, DKIM, DMARC, then switch from sandbox capture to the provider.
- [ ] Production local-business metadata only after address and hours are confirmed.
- [ ] Share preview of `/links` re-checked in the real platforms' debuggers once live.

## Commercial
- [ ] Baseline: current Booksy bill, seats, Boost use and how many bookings come from the marketplace. Baseline local search positions before any change.
- [ ] Agree one system of record per barber during cutover; reconcile existing appointments; rehearse rollback. Do not change the live links without the owner's go-ahead.
- [ ] Booksy attribution/comparison wording checked.
