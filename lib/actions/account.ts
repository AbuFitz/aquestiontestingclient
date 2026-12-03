'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { assertGate } from './guard';
import type { ActionResult } from '@/lib/errors';

const schema = z.object({ name: z.string().trim().min(1, 'Add your name.').max(80), phone: z.string().trim().max(30).optional() });

// Profile: name and contact essentials only. Runs as the signed-in user, so RLS limits it to their own rows.
export async function updateProfile(input: z.input<typeof schema>): Promise<ActionResult> {
  if (!(await assertGate())) return { ok: false, code: 'preview_gate', message: 'This preview session has expired. Reload and enter the access code again.' };
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, code: 'invalid_input', message: p.error.issues[0]?.message ?? 'Check your details.' };
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { ok: false, code: 'not_authenticated', message: 'Sign in to continue.' };
  const [a, b] = await Promise.all([
    sb.from('profiles').update({ full_name: p.data.name, phone: p.data.phone || null }).eq('id', user.id),
    sb.from('customers').update({ full_name: p.data.name, phone: p.data.phone || null }).eq('user_id', user.id),
  ]);
  if (a.error || b.error) return { ok: false, code: 'save_failed', message: 'We couldn’t save that. Nothing was changed.' };
  revalidatePath('/account');
  return { ok: true };
}
