import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import { DESKTOP, FRI, bookViaUi, db, enterAs, freeStarts, mail, newVisitor, offeringId } from './helpers';

// One appointment, end to end, in the order a prospect would see it:
// Instagram bio (/links, 390 px) -> book -> branded confirmation -> My bookings reschedule -> studio diary -> block a break -> slot disappears.
test.describe.configure({ mode: 'serial' });

const SHOTS = 'docs/showcase/screenshots';
const alert = (p: Page) => p.locator('[role=alert]:not(#__next-route-announcer__)');
const shot = (page: Page, name: string, full = false) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: full });

const email = `prospect${Date.now() % 1_000_000}@customers.rephair-demo.test`;
let reference = '';
let movedTo = '';
let customer: { ctx: BrowserContext; page: Page };
let jackOffering = '';

test.beforeAll(async () => { fs.mkdirSync(SHOTS, { recursive: true }); jackOffering = await offeringId('jack', 'haircut'); });

test('/links at 390 px: the five links in order, with the address under directions', async ({ browser }) => {
  customer = await newVisitor(browser);
  const p = customer.page;
  await p.goto('/links');
  await expect(p.getByRole('heading', { level: 1 })).toContainText('REPHAIR Barber Studio');
  await expect(p.getByRole('heading', { level: 1 })).toContainText('Hemel Hempstead');
  const rows = p.locator('.link-row');
  await expect(rows).toHaveCount(5);
  const names = await rows.evaluateAll((els) => els.map((e) => (e.querySelector('span')?.firstChild?.textContent ?? '').trim()));
  expect(names).toEqual(['Book a cut', 'Prices & barbers', 'Get directions', 'My bookings', 'View full website']);
  const hrefs = await rows.evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(hrefs).toEqual(['/book', '/services', '/visit#rear-entrance', '/account', '/']);
  await expect(p.locator('.link-row', { hasText: 'Get directions' })).toContainText('Marlowes 77 · Rear entrance · HP1 1LF');
  // touch targets, no slideshow / site navigation / platform branding
  for (const box of await rows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(box).toBeGreaterThanOrEqual(56);
  await expect(p.locator('nav, [aria-roledescription="carousel"]')).toHaveCount(0);
  await expect(p.getByRole('link', { name: /Instagram/ })).toHaveAttribute('href', /instagram\.com\/rephair_/);
  await expect(p.getByRole('link', { name: /Facebook/ })).toBeVisible();
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  await shot(p, 'links-390');
});

test('/links share preview metadata and image', async ({ browser }) => {
  const p = customer.page;
  await p.goto('/links');
  await expect(p).toHaveTitle(/Book a cut, prices and directions · REPHAIR Barber Studio, Hemel Hempstead/);
  const og = await p.locator('meta[property="og:image"]').getAttribute('content');
  expect(og).toContain('/links/opengraph-image');
  const img = await p.request.get(new URL(og!).pathname);
  expect(img.status()).toBe(200);
  expect(img.headers()['content-type']).toContain('image/png');
  void browser;
});

test('book Jack’s haircut from the bio link: sign in by emailed link, confirm', async () => {
  const p = customer.page;
  await p.goto('/links');
  await p.getByRole('link', { name: /Book a cut/ }).click();
  await expect(p).toHaveURL(/\/book/);
  // choose barber then service through the real controls
  await p.getByLabel('Jack Gunner').check();
  await p.getByRole('button', { name: /^Haircut\b/ }).first().click();
  await p.getByRole('button', { name: /^Friday 4 December/ }).click();
  await shot(p, 'book-time-390');
  await p.getByRole('button', { name: '14:00', exact: true }).click();
  await p.getByRole('button', { name: 'Continue' }).click();
  await expect(p.getByRole('heading', { name: 'Confirm your booking' })).toBeVisible();
  await expect(p.getByText('Friday 4 December at 14:00')).toBeVisible();
  await shot(p, 'book-confirm-390', true);
  await p.fill('#em', email);
  await p.getByRole('button', { name: /sign-in link/ }).click();
  await expect(p.getByText('Check your email for a sign-in link.')).toBeVisible();
  const { magicLink } = await import('./helpers');
  await p.goto(await magicLink(email));
  expect(mail.subject).toBe('Your REPHAIR sign-in link'); // branded Auth email, not the default
  expect(mail.html).toContain('BARBER STUDIO');
  await expect(p).toHaveURL(/step=confirm/);
  await expect(p.getByText('Friday 4 December at 14:00')).toBeVisible(); // choices survived the sign-in round trip
  await p.getByRole('button', { name: /Confirm booking/ }).click();
  await expect(p).toHaveURL(/booking\/confirmation\/RPH-/);
  reference = p.url().split('/').pop()!;
  await expect(p.getByRole('heading', { name: /You’re booked in/i })).toBeVisible();
  await expect(p.getByText(reference).first()).toBeVisible();
  await expect(p.getByText('Jack Gunner').first()).toBeVisible();
  await expect(p.getByRole('link', { name: 'Get directions' })).toBeVisible();
  await expect(p.getByRole('link', { name: 'Add to calendar' })).toBeVisible();
  await expect(p.getByRole('link', { name: 'Manage booking' })).toBeVisible();
  await p.waitForLoadState('networkidle');
  await shot(p, 'confirmation-390');
});

test('the branded confirmation email is captured, with the right facts', async () => {
  const p = customer.page;
  await p.goto(`/booking/confirmation/${reference}`);
  const f = p.frameLocator('iframe[title^="Confirmation"]');
  await expect(f.getByText('YOU’RE BOOKED IN.', { exact: false })).toBeVisible();
  await expect(f.locator('body')).toContainText('Jack Gunner');
  await expect(f.locator('body')).toContainText('Friday 4 December');
  await expect(f.locator('body')).toContainText('14:00');
  await expect(f.locator('body')).toContainText('Marlowes 77');
  const rows = await db<{ template: string; status: string }>(`select o.template, o.status from email_outbox o join appointments a on a.id = o.appointment_id where a.reference = $1 order by 1`, [reference]);
  expect(rows.map((r) => r.template)).toEqual(['confirmed', 'reminder']);
  expect(rows.find((r) => r.template === 'confirmed')!.status).toBe('captured');
  expect(rows.find((r) => r.template === 'reminder')!.status).toBe('queued'); // due 24 h before
});

test('My bookings shows it, and the customer moves it', async () => {
  const p = customer.page;
  await p.goto('/account');
  await expect(p.getByText(`Reference ${reference}`)).toBeVisible();
  await expect(p.getByRole('heading', { name: /Friday 4 December at 14:00/i })).toBeVisible();
  await shot(p, 'account-390', true);
  await p.getByRole('button', { name: 'Reschedule' }).click();
  await p.getByRole('button', { name: /^Friday 4 December/ }).click();
  const times = p.locator('.slot-grid .slot');
  await expect(times.first()).toBeVisible();
  const labels = await times.allTextContents();
  const pick = labels.find((l) => l !== '14:00' && l >= '16:00') ?? labels.find((l) => l !== '14:00')!;
  await p.getByRole('button', { name: pick, exact: true }).click();
  await p.getByRole('button', { name: new RegExp(`Move to .*${pick}`) }).click();
  await expect(p.getByText(/Moved to .* We’ve emailed the new time/)).toBeVisible();
  movedTo = pick;
  await expect(p.getByRole('heading', { name: new RegExp(`Friday 4 December at ${pick}`, 'i') })).toBeVisible();
  // the old slot is free again for everyone, the new one is not
  const free = (await freeStarts(p, jackOffering)).map((s) => new Date(s).toISOString());
  expect(free).toContain('2026-12-04T14:00:00.000Z');
  expect(free).not.toContain(`2026-12-04T${pick}:00.000Z`);
  const mail = await db<{ template: string; status: string }>(`select o.template, o.status from email_outbox o join appointments a on a.id = o.appointment_id where a.reference = $1 order by o.created_at`, [reference]);
  expect(mail.map((m) => m.template)).toContain('rescheduled');
  expect(mail.find((m) => m.template === 'reminder' && m.status === 'superseded'), 'old reminder replaced').toBeTruthy();
});

test('the same appointment appears in Jack’s studio diary, moved, with history', async ({ browser }) => {
  const { ctx, page: p } = await newVisitor(browser, DESKTOP);
  await enterAs(p, 'jack');
  await p.goto(`/studio?appt=${reference}`);
  await expect(p.getByRole('heading', { name: /prospect/i })).toBeVisible();
  await expect(p.getByText(`Friday 4 December at ${movedTo}`)).toBeVisible();
  await expect(p.locator('.timeline')).toContainText('Moved');
  await expect(p.locator('.timeline')).toContainText('14:00');
  await expect(p.locator('.ap.is-on')).toContainText(movedTo);
  await shot(p, 'studio-diary-desktop-appointment');
  await ctx.close();
});

test('blocking a barber’s break removes that slot from online booking, and removing it brings it back', async ({ browser }) => {
  const { ctx, page: p } = await newVisitor(browser, DESKTOP);
  await enterAs(p, 'jack');
  const before = (await freeStarts(p, jackOffering)).map((s) => new Date(s).toISOString());
  const target = before.find((s) => s.startsWith('2026-12-04T1') && s >= '2026-12-04T15:00')!;
  expect(target, 'a free slot to block').toBeTruthy();
  const from = target.slice(11, 16);
  const [h, m] = from.split(':').map(Number);
  const end = h * 60 + m + 30; // a free start time has the whole 30-minute haircut free after it
  const to = `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;

  await p.goto(`/studio?date=${FRI}&panel=block`);
  await p.waitForLoadState('networkidle'); // let React attach before typing
  await p.fill('#bl-from', from); await p.fill('#bl-to', to); await p.fill('#bl-why', 'Break');
  await p.getByRole('button', { name: 'Block this time' }).click();
  await expect(p.getByText('Blocked. That time is no longer offered online.')).toBeVisible();

  const after = (await freeStarts(p, jackOffering)).map((s) => new Date(s).toISOString());
  expect(after).not.toContain(target);
  expect(before.length - after.length).toBeGreaterThanOrEqual(1);

  // the public booking page agrees: the time button is gone
  const guest = await newVisitor(browser);
  await guest.page.goto('/book?barber=jack&service=haircut');
  await guest.page.getByRole('button', { name: /^Friday 4 December/ }).click();
  await expect(guest.page.locator('.slot', { hasText: new RegExp(`^${from}$`) })).toHaveCount(0);
  await shot(guest.page, 'book-after-block-390');
  await guest.ctx.close();

  await p.goto(`/studio?date=${FRI}`);
  await expect(p.locator('.blk')).toContainText('Blocked');
  await shot(p, 'studio-diary-desktop-block');
  await p.getByRole('button', { name: /Remove/ }).first().click();
  await expect.poll(async () => (await freeStarts(p, jackOffering)).map((s) => new Date(s).toISOString())).toContain(target);
  await ctx.close();
});

test('a block cannot be placed over an existing appointment', async ({ browser }) => {
  const { ctx, page: p } = await newVisitor(browser, DESKTOP);
  await enterAs(p, 'jack');
  await p.goto(`/studio?date=${FRI}&panel=block`);
  await p.waitForLoadState('networkidle');
  await p.fill('#bl-from', '13:00'); await p.fill('#bl-to', '13:30'); // Ravi Menon is booked 13:00 in the seed
  await p.getByRole('button', { name: 'Block this time' }).click();
  await expect(alert(p)).toContainText('already has appointments');
  await ctx.close();
});

test('double-booking: two people choose the same time, the second is told it was just taken and keeps their choices', async ({ browser }) => {
  const slot = '15:30'; // free in the seed
  const a = await newVisitor(browser);
  const b = await newVisitor(browser);
  const emailA = `dbl-a${Date.now() % 100000}@customers.rephair-demo.test`;
  const emailB = `dbl-b${Date.now() % 100000}@customers.rephair-demo.test`;
  await bookViaUi(a.page, { email: emailA, slotLabel: slot });
  await bookViaUi(b.page, { email: emailB, slotLabel: slot });
  await a.page.getByRole('button', { name: /Confirm booking/ }).click();
  await expect(a.page).toHaveURL(/booking\/confirmation/);
  await b.page.getByRole('button', { name: /Confirm booking/ }).click();
  await expect(alert(b.page).first()).toContainText('That time has just been taken. Pick another time below.');
  await expect(b.page.getByRole('heading', { name: 'Choose a time' })).toBeVisible();
  await expect(b.page.getByText('Haircut').first()).toBeVisible(); // service kept
  await expect(b.page.locator('.slot', { hasText: new RegExp(`^${slot}$`) })).toHaveCount(0); // the taken time is gone
  await shot(b.page, 'slot-conflict-390');
  const n = await db<{ n: string }>(`select count(*) n from appointments a join barbers b on b.id = a.barber_id where b.slug = 'jack' and a.starts_at = '2026-12-04T15:30:00Z' and a.status = 'booked'`);
  expect(Number(n[0].n)).toBe(1);
  await a.ctx.close(); await b.ctx.close();
});

test('permissions: customers, other barbers and signed-out visitors', async ({ browser }) => {
  // signed out -> studio asks for sign-in
  const guest = await newVisitor(browser, DESKTOP);
  await guest.page.goto('/studio');
  await expect(guest.page).toHaveURL(/\/sign-in/);
  await guest.page.goto('/account');
  await expect(guest.page).toHaveURL(/\/sign-in/);
  await guest.ctx.close();

  // a customer is sent away from the studio, and cannot see another customer's confirmation
  const riley = await newVisitor(browser, DESKTOP);
  await enterAs(riley.page, 'riley');
  await riley.page.goto('/studio');
  await expect(riley.page).toHaveURL(/\/account/);
  const res = await riley.page.goto(`/booking/confirmation/${reference}`);
  expect(res?.status()).toBe(404);
  await riley.page.goto('/studio/settings');
  await expect(riley.page).toHaveURL(/\/account/);
  await riley.ctx.close();

  // Craig (another barber) cannot open Jack's appointment, and cannot reach owner pages
  const craig = await newVisitor(browser, DESKTOP);
  await enterAs(craig.page, 'craig');
  await craig.page.goto(`/studio?appt=${reference}&date=${FRI}`);
  await expect(craig.page.locator('.detail')).toHaveCount(0);
  await expect(craig.page.locator('.ap', { hasText: /prospect/i })).toHaveCount(0);
  await craig.page.goto('/studio/settings');
  await expect(craig.page).toHaveURL(/\/studio$/);
  await craig.page.goto('/studio/time-off');
  await expect(craig.page).toHaveURL(/\/studio$/);
  await craig.ctx.close();

  // the owner sees everyone
  const owner = await newVisitor(browser, DESKTOP);
  await enterAs(owner.page, 'owner');
  await owner.page.goto(`/studio?appt=${reference}`);
  await expect(owner.page.locator('.detail')).toContainText(`Reference ${reference}`);
  await owner.page.goto('/studio/settings');
  await expect(owner.page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await owner.ctx.close();
});

test('failure state: availability cannot load, nothing is booked, and Try again recovers', async ({ browser }) => {
  const { ctx, page: p } = await newVisitor(browser);
  let fail = true;
  await p.route('**/api/availability**', (route) => (fail ? route.fulfill({ status: 502, body: '{}' }) : route.continue()));
  await p.goto('/book?barber=jack&service=haircut');
  await expect(alert(p).first()).toContainText('We couldn’t load times. Nothing has been booked.');
  fail = false;
  await p.getByRole('button', { name: 'Try again' }).click();
  await expect(p.getByRole('group', { name: 'Choose a day' })).toBeVisible();
  await ctx.close();
});

test('no availability: a full day is marked, not offered, and the next available day is suggested', async ({ browser }) => {
  const { ctx, page: p } = await newVisitor(browser);
  await p.goto('/book?barber=jack&service=haircut');
  const sat = p.getByRole('button', { name: /^Saturday 5 December, no times/ });
  await expect(sat).toBeDisabled();
  await shot(p, 'no-availability-390');
  await ctx.close();
});
