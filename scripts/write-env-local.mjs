// Writes .env.local from the running local Supabase stack. Secrets never print.
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const out = execSync('npx supabase status -o env 2>/dev/null', { encoding: 'utf8' });
const m = Object.fromEntries(out.split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
writeFileSync('.env.local', [
  '# Local development values (git-ignored). Regenerate with: npm run env:local',
  `NEXT_PUBLIC_SUPABASE_URL=${m.API_URL}`, `NEXT_PUBLIC_SUPABASE_ANON_KEY=${m.ANON_KEY}`, `SUPABASE_SERVICE_ROLE_KEY=${m.SERVICE_ROLE_KEY}`,
  `DATABASE_URL=${m.DB_URL}`, `MAILPIT_URL=${m.MAILPIT_URL}`, 'SITE_URL=http://localhost:3100', 'DEMO_MODE=1',
  'PREVIEW_PASSCODE=rephair-demo', `DEMO_GATE_SECRET=${randomBytes(32).toString('hex')}`, 'WORDMARK_APPROVED=0', '',
].join('\n'));
console.log('.env.local written');
