# Prospect walkthrough (about five minutes)

Everything here runs on sample data with a fixed demo clock (Thursday 3 December 2026, 09:30). Nothing is sent to a real inbox and no payment is taken. Screenshots of every step are in `docs/showcase/screenshots/`.

**Set up:** `npm run db:start`, `npm run db:reset`, `npm run build && npm start`, open `http://localhost:3100`, enter the preview passcode. Reset to the starting state at any time from `/demo` (clock preset **Thu 3 Dec, 09:30**) or with `npm run db:seed`.

## 1. The storefront (30 s)
Open `/`. The hero is a three-slide selector: the rear entrance, Jack's £30 haircut, Sean's £32 cut and beard. Each slide has its own caption and action; thumbnails, arrows and swipe change slide, Pause stops the 6.5 s rotation. Scroll: each barber's own menu with price and length, the team with next free times, the 5.0 from 230 Booksy reviews with its source and date, and the three-step rear-entrance directions.
*Say:* "A customer sees the price, the length and the way in before they decide."

## 2. Book (60 s)
Choose **Haircut with Jack**, pick Friday 4 December at 14:00, give an email address. The preview sends a magic link to the sandbox inbox (Mailpit, `http://127.0.0.1:54324`), the customer taps it and lands on a confirmation: reference, service, barber, time, length, price, rear-entrance directions, calendar file.
*Show:* the branded confirmation email in the studio's **Emails** page, with its plain-text twin.

## 3. My bookings (45 s)
`/account` lists the appointment. Move it to another time: the old slot returns to the pool and a new confirmation replaces the old one. Inside 2 hours the page explains the late-cancellation rule (50% simulated fee) instead of offering a free change.

## 4. The studio diary (60 s)
At `/demo` choose **Jack** (a barber sees only their own diary) or **Owner** (sees everyone). The moved appointment is in Jack's day, with its history. Open it: private note, mark completed, no-show (100% simulated fee) or waive with a reason.

## 5. Block a break, watch the slot disappear (45 s)
In Jack's diary choose **Block time**, 13:00–13:45 on Friday. Open `/book` in another tab: that time is gone. Try to block over a real appointment: refused with the appointment named. Remove the block: the slot returns.

## 6. Owner settings (30 s)
`/studio/settings`: price and duration changes and the cancellation window are saved with a version and an audit entry; a barber who tries gets "forbidden". `/studio/time-off` lists clashing appointments before anything is saved.

## Closing
Direct booking, no marketplace commission, the same diary for three barbers. What it costs to run and what the studio pays today is **not** in the demo: see the acquisition note in `README.md` and the launch checklist.
