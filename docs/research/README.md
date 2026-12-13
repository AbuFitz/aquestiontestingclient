# REPHAIR research record

Snapshot **3 December 2026**. Everything here was observed in a rendered browser (Chromium, iPhone 13 and 1440 px desktop) unless marked otherwise. Third-party captures are kept in `docs/research/captures/` (git-ignored: they contain other people's imagery); the renders and tests this repo produces are in `docs/research/hero-lab`, `docs/research/specimen` and `docs/showcase`.

## 1. Brand audit (rephair.co)

| Item | Observation | Consequence |
| --- | --- | --- |
| Platform | Wix (`generator: Wix.com Website Builder`), one page, no photography at all (the demo now uses frames from co-founder Jack Gunner's TikTok; see ASSET-SOURCES.md) | There is no approved REPHAIR imagery to inherit; photography is the biggest open asset |
| Header | Black bar (`#000`), wordmark image 372×125 CSS px centred, desktop and phone | Black ground, centred-mark recognisability; I keep a black header and the real mark |
| Wordmark | `72449b_569ac4cc…png`, 1734×867 cream-on-transparent PNG. Lowercase geometric "rephair" in which the **p's bowl flows into the h's stem**, light wide-tracked caps "BARBER STUDIO" under the p. Pixel-sampled cream ≈ `#F8F0E8`. Booksy uses the same mark in black as its listing photo | Never redrawn. The demo loads the real file (git-ignored, fetched by `npm run assets:fetch`, trimmed to 1018×294) and falls back to plain text "rephair" if absent |
| Page body | `#A0A09F` grey, white text with a hard offset text-shadow | The shadowed white-on-grey has weak contrast (about 2.7:1); I keep the black/cream/grey palette but do not copy the low-contrast pairing |
| Computed fonts | Headings `helvetica-w01-bold` 68 px caps; body `helvetica-w01-light`/`-roman` 21–25 px; button `avenir-lt-w01_35-light` 15 px 0.75 px tracking; address `Jockey One` 43 px | Helvetica W01 and Avenir LT are Monotype web fonts licensed to the Wix site: **not redistributable**. Jockey One is OFL but only used once |
| Accent | The only coloured values in the CSS are `rgb(185,177,158)` = `#B9B19E` (warm taupe), also the field colour of the tab icon (white serif "R" on `#B9B19E`) | Accent = taupe `#B9B19E`; cream `#F8F0E8` for type on black. No barber-pole red/blue |
| Interactions | Single "BOOK HERE!" button to `rephairstudio.booksy.com`; no hover or scroll behaviour of note | The booking hand-off to a third party is the thing OneSimpleSite replaces |
| Copy | "REPHAIR YOUR IMAGE", "Professional Barber Studio located in the heart of Hemel Hempstead Town Centre", rear entrance directions, parking (Water Gardens, Asda, Iceland, NCP), price list, cancellation policy (50% within 2 h, 100% no-show) | Facts retained; wording rewritten in the content pack's voice |

**Font decision (revised 2026-12-03).** The first round paired heavy condensed Archivo caps with Instrument Sans because rephair.co's headings are Helvetica-style caps. Rendered next to the real mark, that was the wrong match: the wordmark is a monoline, geometric lowercase with round bowls and a single-storey "a", with light, wide-tracked caps beneath. Candidates were set against the mark on real headings, service names and booking labels: Archivo (the old pairing), Outfit 600, Outfit caps, Urbanist 700 and Jost 600. **Outfit (display, weight 600, sentence case, tight tracking) with Figtree (interface and body)** won: Outfit shares the mark's circular bowls and single-storey "a", Figtree stays legible at small sizes in prices and slot buttons, and the tracked caps on buttons and eyebrows echo "BARBER STUDIO". Both are OFL and self-hosted from `@fontsource-variable/*`. Urbanist was close but lighter at weight 700; Jost reads more vintage.

## 2. Sources, conflicts and open facts

| Item | Status | Evidence | Site consequence |
| --- | --- | --- | --- |
| Services, prices, durations (3 barbers) | verified | rephair.co price list and Booksy (230-review listing) agree; README seed table identical | Used as fixtures; each barber keeps their own offerings |
| Sean's V.I.P Service £35 | provisional | On rephair.co, absent on Booksy | Seeded as `pending`, hidden from booking, no invented duration |
| Craig's under-19 "+ £5 with beard" | provisional | Booksy title only | Not sold as an option; listed as a question for the owner |
| Studio hours | verified (Booksy JSON-LD, dated 2026-12-03) | Mon-Tue 10-19, Wed-Fri 10-20, Sat 10-17, Sun closed | Used for public hours; **staff shifts, breaks and holidays are synthetic** |
| Address | conflict | rephair.co: "77 The Dells, HP1 1LF" and "rear of Marlowes 77"; Booksy: "77 Marlowes, back door entrance to the Marlowes 77 building, HP1 1LF" | Display "Marlowes 77, rear entrance, Hemel Hempstead HP1 1LF". Older Anytime Fitness HP1 1BT results treated as historical |
| Map pin | corroborated (building level) | Booksy geo `51.753751, -0.471842` is 7 m from the HP1 1LF unit-postcode centroid (postcodes.io, Ordnance Survey data) and OpenStreetMap places HP1 1LF on Marlowes. The rear-entrance point itself is unverified | Directions links use these coordinates with the label "REPHAIR, rear entrance". The Google Business Profile could not be opened, so no Google profile link or rating |
| Walk-ins | conflict | rephair.co: accepted subject to availability; Booksy: appointments only | Copy says "Book ahead to secure a time"; owner to confirm walk-in rule |
| Deposit / policy | conflict | Booksy: 50% deposit when booking; rephair.co: 50% within 2 h, 100% no-show | README rule governs the demo: simulated amounts, **no payment taken** |
| Payments | provisional | Booksy JSON-LD "paymentAccepted: Cash" | Not claimed anywhere |
| Rating | verified, dated | Booksy 5.0 from 230 reviews on 2026-12-03 | Shown with date and link; no review schema, no quoted customer text |
| Google Business Profile | unverified | Share link redirects to a bot check from this network; the redirect URL does carry a Knowledge Graph id and the query "REPHAIR BARBER STUDIO", so a listing exists | No Google rating/hours/photos used |
| Instagram / Facebook | login-walled | Facebook shows the page name "Rephair, Hemel Hempstead" and 195 followers; Instagram shows nothing. Jack Gunner's TikTok bio reads "Co-Founder @rephair_" | No imagery used. Both links are shown in the preview as corroborated-not-viewed; owner to confirm at launch |
| Jack Gunner LinkedIn post | verified (public text) | Posted about 3 weeks before 2026-12-03: opened Rephair "alongside two good friends and fellow barbers", independent barbershop in the centre of Hemel Hempstead | Jack is a co-founder and the studio opened recently. The post does not name the other two |
| TikTok @jackgunn3r | personal, research only | Bio and follower count loaded; video grid failed | Not linked from the studio icon row |
| Jack's co-founder lead | unverified | no source reachable | No founder bio written |
| Team portraits | not cleared | Booksy shows one headshot (Jack) and placeholders; reviewer avatars also appear on that page; none used | Team entries are text-led until portraits are supplied and approved |

## 3. Graceful Divine Melts V3 hero (traced)

Read `docs/17-v3-creative-correction.md`, `assets/theme.js` (hero stage block, lines ~205-222) and `tools/preview/hero-lab` on branch `claude/exciting-cerf-2hsvp2`. The stage *markup* is not present in the branch tip (the tip's `hero.liquid` is the earlier arch layout and `a600d21` only added the JS hooks), so the behaviour contract below comes from the doc and the JS, and the markup is original.

| Graceful behaviour | Source | REPHAIR |
| --- | --- | --- |
| Stable heading + CTA left, stage right filling the half-screen | doc §1 | Same structure |
| Three crossfading slides with a coordinated info card (name, real price, action) | doc §1, `set(n)` toggles `.is-on` on slides, infos, thumbs and `aria-pressed` | Image, caption, price/duration and action change together |
| Vertical thumbnail selector (desktop); on phone the selector moves and the card slides over the image | doc §1 | Own mobile composition: heading, full-width stage, compact caption, horizontal selector, sticky Book |
| 6.5 s cadence | `setInterval(..., 6500)` | Same 6.5 s |
| Stops on thumbnail click, `focusin`, pointer over the stage; `locked` stays true after manual choice | JS | Plus an explicit Pause/Play button, hidden-tab pause (Graceful only skips ticks), and swipe |
| Disabled with reduced motion and Save-Data | JS (`reduced`, `saveData`) | Same; initial state is paused |
| Bugs they fixed: invisible slides intercepted clicks; next section covered the CTA | doc §10 | Inactive slides are `inert`/`visibility:hidden`; tested |

## 4. Reference studies

| Reference | Captured | Pattern applied | Constraint it solves | Left behind |
| --- | --- | --- | --- | --- |
| **Porters Barbers** (real independent London group, portersbarbers.co.uk) | desktop/phone folds | A single dominant, dark photographic first screen with a solid "BOOK" action in the accent colour that is always in the header; the CTA on the phone is large and left aligned | Visitors arrive to book; the action must be visible without scrolling | Illustrated pole/chair icon circles (the cliché the brief bans), gold-on-brown palette, hero text over a busy photograph (legibility suffers) |
| **Bryant Barbers** (real independent, Maidstone) | text and structure | "Book appointment" repeated in header and body; amenities strip ("Free parking on site") directly under the promise | Practical doubts (parking) answered before scrolling | Cookie wall covering the first screen; booking leaves the site |
| **Cal.com public booking page** (`cal.com/bldry/haircut`, appointment scheduler) | desktop/phone folds | Left panel states service, duration, place; month grid with unavailable days dimmed; slot list as a single vertical column of equal buttons with 12h/24h toggle; weekly and column views | Shows the whole choice (what, how long, when) at a glance | On phone the slots fall below the entire month grid (needs a scroll before any time appears); heavy grey day tiles; timezone control irrelevant to one studio |
| **Booksy listing** (REPHAIR's current channel) | desktop/phone | Services grouped by barber with price and duration on one line; staffer avatars; hours at the side | Source of verified durations | Wordmark used as listing photo, marketplace chrome, "Fresh finds nearby" competitor rail, the booking is not REPHAIR's |
| **Duckbutt** (Framer template, live preview) | phone fold | Full-height portrait crop, one-line promise, "Book a chair" in the header, address and hours in the fold | Phone first screen carries the practical facts | Centred headline over a face; no price on the screen |
| **CUTBOOK** (Framer listing text and thumbnails) | listing page | "Style Archive": cuts shown from several angles, each tied to the service that produces it | Customers book what they can see | WebGL spotlight and metric counters; without our own multi-angle photography the archive would be empty. `/work` is a smaller, honest version: confirmed tags only |
| **Otis + Sons** (Framer) | **not captured** (marketplace URL returned 404 on 2026-12-03) | none claimed | | |
| **W3C carousel tutorial** | read | Real `<button>`s; "Item x of y" in a polite live region **only when the user changes the item**; do not move focus when the item changes; user can stop and resume | Accessible slideshow | Auto-rotation announcements |

## 5. Three hero directions (`docs/research/hero-lab`, re-rendered 2026-12-03)

The first round of this exercise used unrelated stock-style photographs; that was wrong and is documented in `imagery-trace.md`. This round uses **only REPHAIR-origin material**: the real copy ("REPHAIR Barber Studio", "Haircuts and beard work in Hemel Hempstead.", "Book a cut"), the real services and prices, the real rear-entrance directions, and the brand palette (black, cream `#F8F0E8`, taupe `#B9B19E`). Where a photograph would go, the stage shows a **plate**: type and service information on a brand colour field. The lab uses the text brand fallback, not the wordmark. `hero-directions-sheet.png` shows each at 1440x900 and 390x844.

| | Direction | Recognisable | Stage / crop behaviour | Time to start booking | Verdict |
| --- | --- | --- | --- | --- | --- |
| A | **Split booking stage**: type and barber rows left, plate right | Strong | Plate is a static panel, nothing to browse; on phone it falls below the fold | Fastest: barber rows are the entry points | Best first fold, but no stage and the plate carries too little |
| B | **Full-bleed colour field + fixed booking panel** | Strong (taupe is the one real accent) | One flat field: nothing changes, no slideshow | Fast (panel) | Loud but empty; the panel does all the work |
| C | **Type-led headline, inset stage, vertical thumbnails** | Strongest: black/cream/taupe type first | The stage carries three items (rear entrance, Jack's haircut, Sean's cut and beard); plate content reflows to 1:1.05 on phone | One tap on the CTA, the barber row, or the stage action | **Chosen** |

**Decision:** build C (it is the Graceful stage, and each slide has a real action and real data), and take one pattern from A: a one-tap barber row (Sean, Craig, Jack, Any barber) under the CTA. Prototype defect to avoid: in C the caption bar covered the plate's own last line, so the implementation reserves the caption height inside the plate. When cleared photography exists, a slide can carry an image with per-slide desktop and mobile focal points; until then the slide is a plate, never a stand-in photo.

## Social provenance (moved off the public page)
- TikTok covers are from Jack Gunner's own account `@jackgunn3r`, captured 3 Dec 2026 (3,550 followers).
- The `@rephair_` Instagram profile was read from its public page on 7 Dec 2026 (620 followers, 5 clips) and again on 13 Dec 2026 (621 followers, 5 reels). On 13 Dec the five public reel thumbnails (640px, the studio's own work) were saved to `public/assets/instagram/ig-1..5.jpg`; each tile links to the profile because individual reel URLs are not exposed to logged-out visitors. The page sends `noarchive, noimageindex`; clearance from the account owners for keeping these on a public deployment is not recorded (see `docs/DEPLOY.md`). Remove the folder and the `IG_REELS` list in `components/SocialMarquee.tsx` if they decline.
