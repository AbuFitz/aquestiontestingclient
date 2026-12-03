import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';

export const PASSCODE = process.env.PREVIEW_PASSCODE ?? 'rephair-demo';
export const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';
export const FRI = '2026-12-04';
export const PHONE = { width: 390, height: 844 };
export const DESKTOP = { width: 1440, height: 900 };

export async function newVisitor(browser: Browser, viewport = PHONE): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ viewport, isMobile: viewport.width < 700, hasTouch: viewport.width < 700, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto('/gate');
  await page.fill('#passcode', PASSCODE);
  await page.click('button[type=submit]');
  await page.waitForURL('/');
  return { ctx, page };
}

// Sign in as a preview persona (owner / sean / craig / jack / casey / riley): a real session, so RLS applies exactly as in production.
export async function enterAs(page: Page, persona: string) {
  await page.goto('/demo');
  await page.click(`button[value=${persona}]`);
  await page.waitForLoadState('networkidle');
}

// Find the sign-in link Supabase Auth emailed to the sandbox mailbox.
export const mail = { subject: '', html: '' };
export async function magicLink(email: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const list = (await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent('to:' + email)}`)).json()) as { messages?: { ID: string }[] };
    if (list.messages?.length) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${list.messages[0].ID}`)).json()) as { HTML?: string; Text?: string; Subject?: string };
      mail.subject = msg.Subject ?? ''; mail.html = msg.HTML ?? '';
      const m = (msg.HTML || msg.Text || '').match(/https?:\/\/[^"'\s<]+verify[^"'\s<]+/);
      if (m) return m[0].replace(/&amp;/g, '&');
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('no sign-in email arrived in the sandbox mailbox');
}

export async function db<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres' });
  await c.connect();
  try { return (await c.query(sql, params)).rows as T[]; } finally { await c.end(); }
}

export const offeringId = async (barber: string, service: string) =>
  (await db<{ id: string }>(`select o.id from service_offerings o join barbers b on b.id = o.barber_id where b.slug = $1 and o.slug = $2`, [barber, service]))[0].id;

export async function freeStarts(page: Page, offering: string, day = FRI): Promise<string[]> {
  const r = await page.request.get(`/api/availability?offering=${offering}&from=${day}&to=${day}`);
  expect(r.ok()).toBeTruthy();
  return ((await r.json()) as { starts: string[] }).starts;
}

export async function bookViaUi(page: Page, opts: { email: string; slotLabel: string; dayButton?: RegExp }) {
  await page.goto('/book?barber=jack&service=haircut');
  await page.getByRole('button', { name: opts.dayButton ?? /^Friday 4 December/ }).click();
  await page.getByRole('button', { name: opts.slotLabel, exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.fill('#em', opts.email);
  await page.getByRole('button', { name: /sign-in link/ }).click();
  await expect(page.getByText('Check your email for a sign-in link.')).toBeVisible();
  await page.goto(await magicLink(opts.email));
  await expect(page).toHaveURL(/step=confirm/);
}

// Let eager and lazy images finish: scroll the whole page once, wait for every image, return to the top.
export const settle = async (p: import('@playwright/test').Page) => {
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = () => r(null); }))));
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(200);
};
