// Server-side environment access with explicit failure, so a missing value is a clear error and not a silent undefined.
export function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}
export const env = {
  supabaseUrl: () => required('NEXT_PUBLIC_SUPABASE_URL'),
  anonKey: () => required('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  serviceKey: () => required('SUPABASE_SERVICE_ROLE_KEY'),
  hasServiceKey: () => !!process.env.SUPABASE_SERVICE_ROLE_KEY,
  siteUrl: () => process.env.SITE_URL ?? 'http://localhost:3100',
  demoMode: () => process.env.DEMO_MODE === '1',
  passcode: () => process.env.PREVIEW_PASSCODE ?? '',
  gateSecret: () => process.env.DEMO_GATE_SECRET ?? '',
  mailpitUrl: () => process.env.MAILPIT_URL ?? '',
  wordmarkApproved: () => process.env.WORDMARK_APPROVED === '1',
};
