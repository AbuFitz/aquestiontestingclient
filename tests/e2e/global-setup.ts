import { execFileSync } from 'node:child_process';

export default function setup() {
  execFileSync('node', ['--env-file=.env.local', 'scripts/seed.mjs'], { stdio: 'inherit' });
}
