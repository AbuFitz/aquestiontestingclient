# Browser storage and third-party requests (measured)

Measured with Playwright against the production build on 2026-12-03: gate passed, then `/`, `/links`, `/services`, `/book` visited as a signed-out visitor.

| Item | Kind | Purpose | Lifetime | Notes |
| --- | --- | --- | --- | --- |
| `rph_gate` | Cookie, HttpOnly, SameSite=Lax, Secure | Preview passcode gate (preview only, not on the live site) | 12 hours | Signed with `jose`; absent when `PREVIEW_PASSCODE` is unset |
| `sb-<project>-auth-token` | Cookie (set by `@supabase/ssr`) | Keeps a customer or staff member signed in | Session refresh | Appears only after sign-in by emailed link. Not seen for signed-out visitors. Name verified by design (library default); not re-measured after sign-in |
| `rph_draft` | `sessionStorage` | Holds the booking choices if a slot is taken, so they are not retyped | Tab session | Cleared on completion; no personal data beyond what the customer typed into that form |
| localStorage | none | | | Empty |
| Third-party requests | none | | | Only the origin host was contacted on `/`. Fonts are self-hosted. No analytics, no map embed, no social widgets |

Consequence for `/cookies`: only strictly necessary cookies are set, so no consent banner is built. If analytics, a map embed or a review widget is added later, this table and `/cookies` must change first. This is a design statement, not legal advice; the real policy text needs the owner's and a solicitor's review.
