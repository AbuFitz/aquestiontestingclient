'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import personas from '@/lib/demo/personas.json';
import { env } from '@/lib/env';
import { supabaseAdmin, supabaseServer } from '@/lib/supabase/server';
import { processOutbox } from '@/lib/email/outbox';
import { CLOCK_PRESETS } from '@/lib/demo/clock-presets';

// Demo-only: gated, and a hard no-op unless DEMO_MODE=1. Role choice here never grants production access.
// Published on purpose: the preview is an open demo of synthetic accounts on a reserved .test domain.
const DEMO_PASSWORD = 'rephair-demo-login';
async function allowed() { return env.demoMode(); }

export async function enterAs(formData: FormData) {
  if (!(await allowed())) redirect('/');
  const key = String(formData.get('persona') ?? '');
  const p = personas.personas.find((x) => x.key === key);
  if (!p) redirect('/demo');
  const sb = await supabaseServer();
  await sb.auth.signOut();
  if (env.hasServiceKey()) {
    const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: 'magiclink', email: p.email });
    if (error || !data.properties?.hashed_token) redirect('/demo?error=1');
    const { error: e2 } = await sb.auth.verifyOtp({ token_hash: data.properties.hashed_token, type: 'magiclink' });
    if (e2) redirect('/demo?error=1');
  } else {
    // Open demo without the service-role key: the six synthetic personas share a published demo password.
    const { error } = await sb.auth.signInWithPassword({ email: p.email, password: DEMO_PASSWORD });
    if (error) redirect('/demo?error=1');
  }
  redirect(p.lands);
}

export async function setClock(formData: FormData) {
  if (!(await allowed())) redirect('/');
  if (!env.hasServiceKey()) redirect('/demo?error=nokey');
  const key = String(formData.get('clock') ?? '');
  const preset = CLOCK_PRESETS.find((c) => c.key === key);
  await supabaseAdmin().from('demo_clock').update({ fixed_now: preset ? preset.iso : null }).eq('id', true);
  await processOutbox();
  revalidatePath('/', 'layout');
  redirect('/demo?clock=1');
}
