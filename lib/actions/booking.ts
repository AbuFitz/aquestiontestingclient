'use server';
import { z } from 'zod';
import { supabaseServer } from '@/lib/supabase/server';
import { assertGate } from './guard';
import { friendly, type ActionResult } from '@/lib/errors';
import { processOutbox } from '@/lib/email/outbox';
import { env } from '@/lib/env';

const bookSchema = z.object({
  offeringId: z.string().uuid(),
  start: z.string().datetime({ offset: true }),
  key: z.string().min(8).max(80),
  bookedFor: z.enum(['self', 'dependant']),
  dependant: z.string().trim().max(40).optional(),
  note: z.string().max(500).optional(),
});

export async function bookAction(input: z.input<typeof bookSchema>): Promise<ActionResult<{ reference: string }>> {
  if (!(await assertGate())) return { ok: false, ...friendly('preview_gate'), code: 'preview_gate' };
  const parsed = bookSchema.safeParse(input);
  if (!parsed.success) return { ok: false, ...friendly('invalid_input'), code: 'invalid_input' };
  const v = parsed.data;
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('book_appointment', {
    p_offering: v.offeringId, p_start: v.start, p_idem: v.key, p_booked_for: v.bookedFor,
    p_dependant: v.dependant || undefined, p_note: v.note || undefined,
  });
  if (error) return { ok: false, ...friendly(error.message), code: error.message };
  await processOutbox();
  return { ok: true, reference: (data as { reference: string }).reference };
}

export async function sendSignInLink(emailRaw: string, next: string): Promise<ActionResult> {
  if (!(await assertGate())) return { ok: false, ...friendly('preview_gate'), code: 'preview_gate' };
  const email = z.string().trim().toLowerCase().email().max(254).safeParse(emailRaw);
  if (!email.success) return { ok: false, code: 'invalid_email', message: 'Enter a valid email address.' };
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/account';
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithOtp({
    email: email.data,
    options: { shouldCreateUser: true, emailRedirectTo: `${env.siteUrl()}/auth/callback?next=${encodeURIComponent(safeNext)}` },
  });
  if (error) return { ok: false, code: 'send_failed', message: 'We couldn’t send the link just now. Wait a minute and try again.' };
  return { ok: true };
}

export async function signOutAction() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
}

const moveSchema = z.object({ id: z.string().uuid(), start: z.string().datetime({ offset: true }), reason: z.string().max(300).optional() });
export async function rescheduleAction(input: z.input<typeof moveSchema>): Promise<ActionResult<{ outcome: 'rescheduled' | 'review_requested' }>> {
  if (!(await assertGate())) return { ok: false, ...friendly('preview_gate'), code: 'preview_gate' };
  const p = moveSchema.safeParse(input);
  if (!p.success) return { ok: false, ...friendly('invalid_input'), code: 'invalid_input' };
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('reschedule_appointment', { p_appointment: p.data.id, p_new_start: p.data.start, p_reason: p.data.reason || undefined });
  if (error) return { ok: false, ...friendly(error.message), code: error.message };
  await processOutbox();
  return { ok: true, outcome: (data as { outcome: 'rescheduled' | 'review_requested' }).outcome };
}

const cancelSchema = z.object({ id: z.string().uuid(), reason: z.string().max(300).optional(), waive: z.boolean().optional(), waiveReason: z.string().max(300).optional() });
export async function cancelAction(input: z.input<typeof cancelSchema>): Promise<ActionResult<{ fee: number }>> {
  if (!(await assertGate())) return { ok: false, ...friendly('preview_gate'), code: 'preview_gate' };
  const p = cancelSchema.safeParse(input);
  if (!p.success) return { ok: false, ...friendly('invalid_input'), code: 'invalid_input' };
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('cancel_appointment', {
    p_appointment: p.data.id, p_reason: p.data.reason || undefined, p_waive_fee: p.data.waive ?? false, p_waive_reason: p.data.waiveReason || undefined,
  });
  if (error) return { ok: false, ...friendly(error.message), code: error.message };
  await processOutbox();
  return { ok: true, fee: (data as { fee_simulated_minor: number }).fee_simulated_minor };
}

export async function cancelPreviewAction(id: string): Promise<ActionResult<{ late: boolean; fee: number; pct: number; cutoff: number }>> {
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('cancel_preview', { p_appointment: id });
  if (error) return { ok: false, ...friendly(error.message), code: error.message };
  const d = data as { late: boolean; fee_simulated_minor: number; fee_pct: number; cutoff_minutes: number };
  return { ok: true, late: d.late, fee: d.fee_simulated_minor, pct: d.fee_pct, cutoff: d.cutoff_minutes };
}
