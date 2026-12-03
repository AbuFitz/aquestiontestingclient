# REPHAIR — editorial, content and experience pack

Use with the root README. This pack supplies the route copy, design research assignment, slideshow parity contract and screenshot checklist.

## Mandatory imagery correction

This section overrides earlier allowances for illustrative photography. Remove the numbered haircut sequence (01_Arrival through 12_Proud_Result, including spelling and extension variants) from every rendered REPHAIR surface. Search code, imports, CSS, CMS/seed data, social metadata and showcase captures. The contact sheet does not establish any connection to REPHAIR. Do not substitute another generic barbershop shoot.

Use REPHAIR-origin material with a traceable source and permission for the intended use. Start at the official site and confirm the matching Marlowes 77 Booksy listing. Check the studio's verified social accounts for candidates. Record each candidate's URL, owner, what it depicts, location where relevant and approval status. Public visibility alone is insufficient. Until cleared, build hero, slides and bio page with REPHAIR typography and service information. Use confirmed wordmark assets only where approved, with a text fallback. Keep team entries text-led and omit photo slides/gallery entries that lack cleared imagery. Do not represent generated people, cuts or rooms as real. Prioritise one verified studio photo, two verified cut details and an entrance photo over a large gallery. Inspect each implemented crop on phone and desktop, and regenerate showcase screenshots if they contain rejected imagery.

## Research before design

| Reference | Inspect in the rendered site or repo | Apply to REPHAIR |
| --- | --- | --- |
| [Graceful Divine Melts V3](https://github.com/AbuFitz/gracefuldivinemelts/blob/claude/exciting-cerf-2hsvp2/docs/17-v3-creative-correction.md) | First-screen slideshow and mobile reflow. Read templates/index.json and sections/hero.liquid and trace the JS. Preview URL may be unavailable. Use the repo preview harness if needed. | A hero with a working action attached to the image, the active item in focus and restrained thumbnail navigation. |
| [CUTBOOK](https://www.framer.com/marketplace/templates/cutbook/) | Style archive, multi-angle crops, service navigation | Let visitors find a useful haircut reference and its associated service. |
| [Otis + Sons](https://www.framer.com/marketplace/templates/otis-sons/) | Independent barbershop typography, image sequencing and team hierarchy | Make REPHAIR recognisable and make the next action obvious. |
| [Duckbutt](https://www.framer.com/marketplace/templates/duckbutt/) | How prices, images and barber profiles sit together at phone width | Use editorial spacing without extending the booking journey. |
| [W3C carousel tutorial](https://www.w3.org/WAI/tutorials/carousels/) | Control names, keyboard use, motion and focus | Test actual interaction, including pause and reduced motion. |

Add at least one real independent studio reference and one appointment scheduler reference. For each, capture desktop and phone folds and identify a tangible pattern, the constraint it solves and a pattern to leave behind. Check the real REPHAIR logo proportions, computed fonts, photo crop possibilities, image tone and hover/scroll behaviour. Save the findings under docs/research. Sketch or render three genuinely different hero compositions using the same real copy and photo candidates. Include mobile versions before selecting one. Explore a split booking stage, full-bleed photography with a fixed booking panel, and a typography-led layout with an inset crop. Choose based on legibility, brand character, asset quality and how quickly people can start a booking. Make the research and selection part of implementation, then keep building through verification.

## Hero and slideshow

Use the Graceful V3 hero's interaction model. An editorial heading and main CTA stay stable. Beside them, a wide image stage crossfades between three items with a coordinated caption, real service details and action. Desktop uses a vertical thumbnail selector and an anchored caption panel. Mobile is composed independently with headline, full-width image stage, compact caption and horizontal selector. Keep mobile booking access within easy thumb reach. Use per-slide desktop/mobile focal points.

| Slide | Image direction | Caption | Action |
| --- | --- | --- | --- |
| Studio | Approved interior or rear entrance, with a crop that still reads on phones | REPHAIR Barber Studio · Marlowes 77, Hemel Hempstead | Find the studio → /visit |
| Haircut | Approved haircut close-up or labelled illustrative photo | Haircut with Jack · £30 · 30 min | Book this cut → exact offering |
| Cut and beard | Approved detail of beard work or labelled illustrative photo | Haircut and beard work with Sean · £32 · 45 min | Book this service → exact offering |

Preload the first image, lazy-load later images and reserve stage dimensions. Match the 6.5-second Graceful cadence when enabled. Provide previous/next, thumbnails, explicit pause/play and touch swipe. Pause on hover, focus, manual selection or hidden tab. Manual selection leaves rotation paused until Play. Initial reduced-motion/data-saver state is paused. No autoplay announcements. Manual changes can announce the active item politely. Keep focus stable, hide inactive links from tab order, prevent a horizontal swipe from hijacking vertical scrolling and keep the first slide readable with JS disabled. Each action deep-links to its actual route or offering. No copy or assets from the candle shop.

## Routes and ready-to-use copy

| Route | Content and actions |
| --- | --- |
| / | **REPHAIR Barber Studio**. “Haircuts and beard work in Hemel Hempstead.” Primary **Book a cut**. Order: hero, barber-led service menu, the team, selected work, source-linked reputation, directions, short FAQ, footer. |
| /about | **About the studio**. “REPHAIR is a barber studio at Marlowes 77 in Hemel Hempstead. Sean Thomas, Craig Lowe and Jack Gunner each have their own service menu, so you can choose your barber and see the price and length of your appointment before you book.” Add team-linked portraits when cleared. Use verified interviews or posts for founder history. |
| /services | **Find your cut**. “Choose your barber to see their full menu, prices and appointment lengths.” Use all confirmed rows from README. Categories: haircuts, sides and fades, cut and beard, shape-ups, age-banded cuts. |
| /team/[barber] | **Book with [Name]**. Sean: “Full haircuts, sides and beard work.” Craig: “Haircuts, beard trims and age-banded cuts.” Jack: “Haircuts, longer scissor cuts, fades and beard work.” Show eligible offerings and a booking link. |
| /work | **Cuts from the studio** for approved REPHAIR images. Use **Cut inspiration** when using illustrative imagery. Filter only confirmed tags. Use captions such as “Fade and taper” or “Longer scissor cut” where the image supports them. Provide an accessible viewer, useful alt text and a relevant service link. |
| /visit | **Find the rear entrance**. “Head up the driveway at Marlowes 77, past the main entrance. Continue to the back of the building and take the stairs to the studio.” Show Hemel Hempstead, HP1 1LF, parking options and directions. Use “Get directions” with a verified destination. Do not imply step-free access. |
| /contact | **Contact the studio**. “For an appointment you’ve already made, open My bookings. For studio enquiries, use an official contact channel below.” Use verified official links. Send any preview contact form submission to the demo outbox. |
| /faq | “Can I choose my barber?” Yes, choose a barber or see the first suitable slot. “Where is the entrance?” At the rear of Marlowes 77. “Can I move my appointment?” Open My bookings to check available times and the cutoff. “Do I need to book?” Book ahead to secure a time. |
| /book and /booking/confirmation/[reference] | **Choose a service**, **Choose a time**, **Confirm your booking**. Success shows service, barber, local date/time, price, directions, add to calendar and manage booking. |
| /sign-in and /account | **Sign in to My bookings**. “We’ll send a sign-in link to your email.” Show next visit, history, reschedule/cancel, rebook and profile. |
| /terms and /booking-policy | **Booking terms** and **Cancellations and no-shows**. “Your chosen barber, service, price and appointment time are shown before confirmation. You can manage your visit from My bookings. REPHAIR’s published policy states a 50% charge for cancellations within two hours and 100% for no-shows. This demo simulates those amounts and takes no payment.” Link current source in preview. |
| /privacy and /cookies | Draft preview-specific policies below. Link in footer and at collection points. |
| /accessibility | Explain how to use the booking controls, keyboard navigation and how to report a barrier through a verified contact channel. Describe verified features only. |
| /studio and /demo | Use /studio for operational CRM, and /demo for gated walkthrough and role entry. Show a private booking only to authorised demo roles. |
| 404 and error states | “We couldn’t find that page.” Offer Home and Book a cut. Use a retry state for failed loads and a specific slot-taken state for booking conflicts. |

Footer groups: Book a cut, My bookings, Services, About, Work, Visit, Contact, Booking policy, Terms, Privacy, Cookies, Accessibility. Include verified social links and concise location. Use a single visible preview disclosure. Align all transaction text with the same policy and availability records.

## Draft preview policies

- **Privacy.** “The OneSimpleSite preview uses sample customer and appointment records. If you are issued a preview login, its sign-in information is used to authenticate your access. Booking notifications are captured within the preview. Please use sample details in demo forms. Use the preview invitation contact for questions about your access or information.”
- **Cookies.** “The preview uses storage needed for sign-in and session security. Optional tracking is disabled.” Publish this wording only after checking actual storage and scripts. List actual names, providers, purposes and lifetimes in the cookie inventory.
- **Terms.** “This preview demonstrates the REPHAIR booking experience. A demonstration booking does not reserve a real studio appointment. Use REPHAIR’s official booking channel to arrange a real appointment.”
- Production launch requires verified operator identity and contact details, policy version and fees, cancellation and refund arrangements, controller and processor information, purposes and lawful bases, retention, rights and a real storage audit. Check current [ICO cookie guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/cookies-and-similar-technologies/) when implementing. Keep preview wording scoped to the actual deployed behaviour.

## Transactional copy

| Trigger | Subject | Body |
| --- | --- | --- |
| Confirmed | Your REPHAIR booking is confirmed | “You’re booked for [service] with [barber] on [date] at [time]. Find us at the rear of Marlowes 77, HP1 1LF.” Actions: Manage booking, Get directions, Add to calendar. |
| Reminder | Your REPHAIR appointment is tomorrow | “See you tomorrow at [time] for [service] with [barber]. Use the stairs at the rear of Marlowes 77.” Actions: Manage booking, Get directions. |
| Rescheduled | Your REPHAIR appointment has moved | “Your appointment with [barber] is now [date] at [time].” Include previous time for clarity. Actions: Manage booking, Add updated appointment to calendar. |
| Cancelled | Your REPHAIR appointment was cancelled | “[Service] with [barber] on [date] at [time] has been cancelled.” Show fee only when applicable, with simulation label in demo. Action: Book another appointment. |

Interface messages: “That time has just been taken. Pick another time below.” “No times left that day. Next available: [day].” “Your original appointment is still booked.” “Check your email for a sign-in link.” “No upcoming appointments.”

## Screenshots and showcase

Use Playwright and a deterministic seeded database and clock. Capture clean full-page and first-fold views at 390 × 844 and 1440 × 900, with tablet checks at 768 and an overflow pass at 320. Include all three hero slides, navigation open, dedicated About, pricing menu, gallery, rear entrance, booking selection and confirmation, customer account, CRM desktop week, CRM mobile agenda, booking details, availability exception, policy settings and notification preview. Include reduced motion, no availability and slot conflict proof. Store outputs and a manifest of routes, roles and viewport sizes under docs/showcase, or link approved preview screenshots when imagery rights preclude public commits. Do not use design mockups as evidence of working screens.

Create a concise walkthrough with chapters for storefront, booking, My bookings and studio diary. Capture the same appointment appearing across all three views. Show a barber blocking time and the slot disappearing. The outward-facing showcase should focus on actual working screens and published REPHAIR facts. Repo research files can mention reference designs. Prospect-facing pages should read as a cohesive REPHAIR experience.


## First-party social landing page and local discovery

Build **/links** as a standalone phone-first page in the same app. Proposed live bio URL: **https://www.rephair.co/links**, after approval and deployment on their domain. Use the preview host for the demo. Think of MyTaplo's one-screen clarity, art-directed for REPHAIR. Use their wordmark at natural proportions, a tight photo crop or brand-colour header, paired line icons and crisp spacing. Keep the page compact, with no slideshow, full site navigation, generic gradient or platform branding.

| Order | Label | Destination |
| --- | --- | --- |
| 1 | Book a cut | /book in the demo. Read the approved booking destination from shared configuration for live use. |
| 2 | Prices & barbers | /services |
| 3 | Get directions | /visit#rear-entrance, with the verified map link and entrance details there |
| 4 | My bookings | /account |
| 5 | View full website | / |

Header copy: **REPHAIR Barber Studio** · **Hemel Hempstead**. Under the directions row show **Marlowes 77 · Rear entrance · HP1 1LF**. Provide small social icons for verified studio-owned profiles only, with accessible names. Keep Jack's personal accounts out of the default studio icon row. Include share metadata and a branded preview image. Verify 320–430 px layouts, touch targets and keyboard focus. Capture the bio screen at 390 px and test the full Instagram-style entry → booking, directions and full-site paths. Keep the public demo behind its preview gate.

Use one shared business/contact record for home, /visit, /links, booking emails and live metadata. The official website and Booksy independently match the Hemel Hempstead REPHAIR at Marlowes 77, HP1 1LF. The old Anytime Fitness result is still discoverable under the same official hostname. Record that mismatch in the launch checklist. Verify the Google pin and the supplied studio Instagram and Facebook accounts before enabling those links, and confirm the exact address line with the studio. Use the main site and visit page as search entry points, with unique titles, visible directions, canonical URLs and verified local business metadata after launch approval. With the owner's approval, align Google Business Profile, social bios and booking listings around the confirmed site, location and booking destinations. Establish a baseline by recording branded and unbranded Hemel searches with date and location before making any ranking claims.
