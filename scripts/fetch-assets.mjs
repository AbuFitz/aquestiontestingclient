#!/usr/bin/env node
// Downloads the REPHAIR wordmark into public/assets (gitignored). No stock or unrelated photography is fetched.
// Provenance lives in assets/inventory.json. Safe to re-run; tolerates failure (the site has fallbacks).
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const inv = JSON.parse(await readFile(path.join(root, 'assets/inventory.json'), 'utf8'));
const UA = 'OneSimpleSiteDemo/1.0 (concept demo asset fetch)';
const exists = (p) => access(p).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 5) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow' });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (res.status === 429 || res.status >= 500) { await sleep(6000 * (i + 1)); continue; }
      throw new Error('HTTP ' + res.status);
    } catch (e) { if (i === tries - 1) throw e; await sleep(3000 * (i + 1)); }
  }
}

let failed = 0;
const jobs = [];
for (const b of inv.brand) jobs.push({ file: b.file, url: b.download, id: b.id });
for (const j of jobs) {
  const out = path.join(root, j.file);
  if (await exists(out)) { console.log('have', j.id); continue; }
  try {
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, await get(j.url));
    console.log('fetched', j.id);
    await sleep(1500);
  } catch (e) { failed++; console.warn('FAILED', j.id, e.message); }
}
if (failed) console.warn(`${failed} asset(s) unavailable; fallbacks will render.`);

// Trim the wordmark's transparent padding so it sits at its natural proportions (no redraw).
try {
  const sharp = (await import('sharp')).default;
  const src = path.join(root, 'public/assets/brand/wordmark-original.png');
  const dst = path.join(root, 'public/assets/brand/wordmark.png');
  if (await exists(src)) {
    const buf = await sharp(src).trim({ threshold: 6 }).png().toBuffer();
    await writeFile(dst, buf);
    const m = await sharp(buf).metadata();
    console.log('wordmark trimmed', m.width + 'x' + m.height);
  }
} catch (e) { console.warn('wordmark trim skipped:', e.message); }

