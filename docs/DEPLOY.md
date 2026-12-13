# Deploying the REPHAIR demo to Vercel

## Why Vercel showed "Internal Server Error"

`proxy.ts` ran on every request and built a Supabase client from `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
A new Vercel project has none of the variables from `.env.local` (which is git-ignored), so the client threw and **every route**
returned a bare 500. The proxy now skips the session refresh when those variables are missing, so the site loads and shows its
own "That didn't load" state instead. That stops the crash; it does **not** make the data appear. The pages need a reachable database.

## What works with no database

Home, Prices, team pages, About, Visit, Work and `/links` load from a bundled snapshot of the public menu (`lib/menu-snapshot.json`).
Booking, sign-in, My bookings and the studio show a plain "switched off here" notice. Next-free times show as unavailable.
Booking needs a database because Vercel keeps nothing between requests: a booking made on one phone has to be stored somewhere
for the studio diary on another device to see it.

## What a working preview needs (for booking and the portals)

1. **A hosted Supabase project with the migrations applied and the demo seed loaded.** `127.0.0.1:54321` (local Docker) is not
   reachable from Vercel. Create a *separate, throw-away* project for the demo and run `npx supabase link` then `npx supabase db push`,
   then the seed (`npm run db:seed` with `DATABASE_URL` pointing at that project). Do not point the demo at a project holding real data.
2. **Environment variables** (Project Settings, Environment Variables, for Production and Preview). `NEXT_PUBLIC_*` values are baked in
   at build time, so redeploy after changing them.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | the hosted project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | its anon (publishable) key |
| `SUPABASE_SERVICE_ROLE_KEY` | its service-role key. Server only; never `NEXT_PUBLIC_` |
| `SITE_URL` | the deployed origin, e.g. `https://your-project.vercel.app` |
| `DEMO_MODE` | `1` (enables `/demo` persona entry and the fixed demo clock). Keep the preview gated |
| `PREVIEW_PASSCODE` | the passcode visitors type at `/gate` |
| `DEMO_GATE_SECRET` | 32+ random characters; signs the gate cookie |
| `WORDMARK_APPROVED` | `1` once the owner has approved the logo |

   Email is sandbox-only: there is no Mailpit on Vercel, so leave `MAILPIT_URL` unset; sign-in links come from the hosted project's auth emails.
3. **Media.** The REPHAIR photos, TikTok frames and wordmark are git-ignored (the repo is public), so a Git-based deploy has none of them
   and images will 404. Either keep the repo private and commit them, or upload them to the project (`public/assets/{rephair,tiktok,brand}/`)
   via `vercel deploy` from a local checkout that has them. Written clearance from REPHAIR and Jack Gunner comes first.
4. In Supabase Auth settings add the deployed origin to the redirect URLs.

## Checking

`vercel logs` or the project's Runtime Logs show the real error. A 500 on `/gate` means the build or a variable is wrong;
"That didn't load" on `/` means the site is up but the database is unreachable or unseeded.


## Media on the deployed site (decision recorded 13 Dec 2026)
The studio's own photography, the supplied REPHAIR wordmark and Jack Gunner's TikTok cover frames are now committed under `public/assets/{rephair,tiktok,brand}` so the Vercel deployment can show them. The repository is public.
- This was done on the instruction of the person commissioning the demo ("all their content as a business").
- **Clearance from REPHAIR and from Jack Gunner is still not recorded.** Before this goes beyond a private prospect demo, get written permission or remove these folders.
- `WORDMARK_APPROVED=1` is set on the Vercel project to show the supplied wordmark.
- `SUPABASE_SERVICE_ROLE_KEY` is still required for the demo persona sign-in, the contact form inbox and the email outbox. Without it booking now still works (the outbox step is skipped), but persona sign-in shows a clear message.
