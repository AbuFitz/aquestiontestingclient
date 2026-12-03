import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'docs/**', 'scripts/**', 'tests/**', 'supabase/**', 'public/**', 'next-env.d.ts', 'playwright.config.ts'] },
  ...nextVitals,
  ...nextTs,
  {
    // The remaining flagged sites are deliberate: reading prefers-reduced-motion after hydration (so server and client markup match)
    // and resetting local state right before a fetch. Kept visible as warnings rather than silenced.
    rules: { 'react-hooks/set-state-in-effect': 'warn' },
  },
];
export default config;
