import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import { newVisitor } from './helpers';

// Deterministic screenshots of the real, running routes (seeded database, fixed demo clock). Writes docs/showcase/manifest.json.
// The wordmark is the text fallback, so nothing here depends on an owner-supplied logo file.
const DIR = 'docs/showcase/pages';
const ROUTES = ['/', '/about', '/services', '/team/jack', '/work', '/visit', '/contact', '/faq', '/book', '/sign-in', '/links', '/terms', '/booking-policy', '/privacy', '/cookies', '/accessibility'];
const FOLD_TOO = new Set(['/', '/about', '/services', '/visit', '/book', '/links']);
const TABLET = new Set(['/', '/about', '/services', '/visit', '/book', '/links']);
const slug = (r: string) => (r === '/' ? 'home' : r.slice(1).replaceAll('/', '-'));

const manifest: { route: string; role: string; viewport: string; kind: string; file: string; overflowPx: number }[] = [];
test.beforeAll(() => { fs.mkdirSync(DIR, { recursive: true }); });
test.afterAll(() => { fs.writeFileSync('docs/showcase/manifest.json', JSON.stringify({ generatedFor: 'seeded database, demo clock Thu 3 Dec 2026 09:30 (Europe/London)', shots: manifest }, null, 2)); });

for (const [w, h] of [[390, 844], [1440, 900], [768, 1024], [320, 640]] as const) {
  test(`routes at ${w}x${h}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const { ctx, page: p } = await newVisitor(browser, { width: w, height: h });
    for (const r of ROUTES) {
      if (w === 768 && !TABLET.has(r)) continue;
      await p.goto(r, { waitUntil: 'networkidle' });
      await p.waitForTimeout(300);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `${r} overflows at ${w}px`).toBeLessThanOrEqual(0);
      const kinds = w === 320 ? ['fold'] : w === 768 ? ['fold'] : FOLD_TOO.has(r) ? ['fold', 'full'] : ['full'];
      for (const k of kinds) {
        const file = `${DIR}/${slug(r)}-${w}-${k}.png`;
        await p.screenshot({ path: file, fullPage: k === 'full' });
        manifest.push({ route: r, role: 'visitor', viewport: `${w}x${h}`, kind: k === 'fold' ? 'first fold' : 'full page', file, overflowPx: over });
      }
    }
    // navigation open (phone and tablet menus)
    if (w <= 768) {
      await p.goto('/', { waitUntil: 'networkidle' });
      await p.getByRole('button', { name: 'Menu' }).click();
      await expect(p.getByRole('dialog')).toBeVisible();
      const file = `${DIR}/navigation-open-${w}.png`;
      await p.screenshot({ path: file });
      manifest.push({ route: '/ (menu open)', role: 'visitor', viewport: `${w}x${h}`, kind: 'first fold', file, overflowPx: 0 });
    }
    await ctx.close();
  });
}
