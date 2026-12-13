'use server';
import { z } from 'zod';
import { env } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase/server';
import { assertGate } from './guard';
import type { ActionResult } from '@/lib/errors';

const schema = z.object({
  name: z.string().trim().min(1, 'Add your name.').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
  message: z.string().trim().min(1, 'Write a short message.').max(1500),
  website: z.string().max(0).optional(), // honeypot: real people never fill this
});

// Preview contact form: the message is stored in the sandbox only (visible to the owner in the studio). Nothing is emailed.
export async function contactAction(input: z.input<typeof schema>): Promise<ActionResult> {
  if (!(await assertGate())) return { ok: false, code: 'preview_gate', message: 'This preview session has expired. Reload the page and enter the access code again.' };
  const p = schema.safeParse(input);
  if (!p.success) return { ok: false, code: 'invalid_input', message: p.error.issues[0]?.message ?? 'Check your details.' };
  if (p.data.website) return { ok: true }; // silently drop bots
  if (!env.hasServiceKey()) return { ok: false, code: 'save_failed', message: 'The preview inbox is not connected yet, so that message was not saved.' };
  const { error } = await supabaseAdmin().from('contact_enquiries').insert({ name: p.data.name, email: p.data.email, message: p.data.message });
  if (error) return { ok: false, code: 'save_failed', message: 'We couldn’t save that. Please try again.' };
  return { ok: true };
}
