'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase/server';
import { assertGate } from './guard';
import { friendly, type ActionResult } from '@/lib/errors';
import { processOutbox } from '@/lib/email/outbox';
import { localInstant } from '@/lib/format';

// Every staff action: gate re-check, then the caller's own session. The database decides who may do what (RLS and the
// functions in migration 0002). Nothing here trusts a role sent from the browser.
const GATE_FAIL = { ok: false as const, ...friendly('preview_gate'), code: 'preview_gate' };
const BAD = { ok: false as const, ...friendly('invalid_input'), code: 'invalid_input' };
const fail = (code: string | undefined) => ({ ok: false as const, ...friendly(code), code: code ?? 'error' });
const refresh = () => { revalidatePath('/studio', 'layout'); };

const id = z.string().uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);

// ---------------------------------------------------------------- appointments
const markSchema = z.object({ id, outcome: z.enum(['completed', 'no_show']), waive: z.boolean().optional(), waiveReason: z.string().max(300).optional() });
export async function markAction(input: z.input<typeof markSchema>): Promise<ActionResult<{ fee: number }>> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = markSchema.safeParse(input); if (!p.success) return BAD;
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('mark_appointment', { p_appointment: p.data.id, p_outcome: p.data.outcome, p_waive_fee: p.data.waive ?? false, p_waive_reason: p.data.waiveReason || undefined });
  if (error) return fail(error.message);
  await processOutbox(); refresh();
  return { ok: true, fee: (data as { fee_simulated_minor?: number }).fee_simulated_minor ?? 0 };
}

const createSchema = z.object({
  offeringId: id, start: z.string().datetime({ offset: true }), name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).optional(), email: z.string().trim().email().max(254).optional().or(z.literal('')),
  source: z.enum(['phone', 'walk_in']), note: z.string().max(500).optional(),
});
export async function createBookingAction(input: z.input<typeof createSchema>): Promise<ActionResult<{ reference: string }>> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = createSchema.safeParse(input);
  if (!p.success) return p.error.issues[0]?.path[0] === 'name' ? fail('name_required') : BAD;
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('staff_create_appointment', {
    p_offering: p.data.offeringId, p_start: p.data.start, p_name: p.data.name, p_phone: p.data.phone || undefined,
    p_email: p.data.email || undefined, p_source: p.data.source, p_note: p.data.note || undefined,
  });
  if (error) return fail(error.message);
  await processOutbox(); refresh();
  return { ok: true, reference: (data as { reference: string }).reference };
}

export async function saveNoteAction(appointmentId: string, note: string): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  if (!id.safeParse(appointmentId).success || note.length > 1000) return BAD;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return fail('not_authenticated');
  const { error } = await sb.from('appointment_staff_notes').upsert({ appointment_id: appointmentId, note, updated_by: user.id, updated_at: new Date().toISOString() });
  if (error) return fail('forbidden');
  refresh();
  return { ok: true };
}

export async function declineLateAction(appointmentId: string, reason: string): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  if (!id.safeParse(appointmentId).success) return BAD;
  const sb = await supabaseServer();
  const { error } = await sb.rpc('decline_late_request', { p_appointment: appointmentId, p_reason: reason.slice(0, 300) || undefined });
  if (error) return fail(error.message);
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- blocks and time off
const blockSchema = z.object({ barberId: id, day, from: time, to: time, reason: z.string().trim().max(120).optional() });
export async function blockAction(input: z.input<typeof blockSchema>): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = blockSchema.safeParse(input); if (!p.success) return BAD;
  const a = localInstant(p.data.day, p.data.from), b = localInstant(p.data.day, p.data.to);
  if (!a || !b || b <= a) return fail('invalid_input');
  const sb = await supabaseServer();
  const { error } = await sb.rpc('create_block', { p_barber: p.data.barberId, p_start: a.toISOString(), p_end: b.toISOString(), p_reason: p.data.reason || undefined });
  if (error) return fail(error.message);
  refresh();
  return { ok: true };
}

export async function removeBlockAction(entryId: string): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  if (!id.safeParse(entryId).success) return BAD;
  const sb = await supabaseServer();
  const { error } = await sb.rpc('remove_block', { p_entry: entryId });
  if (error) return fail(error.message);
  refresh();
  return { ok: true };
}

const offSchema = z.object({
  barberId: id, kind: z.enum(['time_off', 'holiday', 'studio_closure']), fromDay: day, toDay: day,
  fromTime: time.optional(), toTime: time.optional(), reason: z.string().trim().max(120).optional(), acknowledge: z.boolean().optional(),
});
function offRange(v: z.infer<typeof offSchema>) {
  const a = localInstant(v.fromDay, v.fromTime ?? '00:00');
  // whole days: end at the start of the day after toDay
  const next = new Date(`${v.toDay}T12:00:00Z`); next.setUTCDate(next.getUTCDate() + 1);
  const b = v.toTime ? localInstant(v.toDay, v.toTime) : localInstant(next.toISOString().slice(0, 10), '00:00');
  return a && b && b > a ? { a, b } : null;
}
export type Conflict = { reference: string; customer: string; service: string; at: string };
export async function timeOffPreviewAction(input: z.input<typeof offSchema>): Promise<ActionResult<{ conflicts: Conflict[] }>> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = offSchema.safeParse(input); if (!p.success) return BAD;
  const r = offRange(p.data); if (!r) return fail('invalid_input');
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('time_off_conflicts', { p_barber: p.data.barberId, p_from: r.a.toISOString(), p_to: r.b.toISOString() });
  if (error) return fail(error.message);
  return { ok: true, conflicts: (data ?? []).map((c) => ({ reference: c.reference, customer: c.customer_name, service: c.service_name, at: c.starts_at })) };
}
export async function addTimeOffAction(input: z.input<typeof offSchema>): Promise<ActionResult<{ conflicts: number }>> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = offSchema.safeParse(input); if (!p.success) return BAD;
  const r = offRange(p.data); if (!r) return fail('invalid_input');
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc('add_time_off', { p_barber: p.data.barberId, p_from: r.a.toISOString(), p_to: r.b.toISOString(), p_kind: p.data.kind, p_reason: p.data.reason || undefined, p_acknowledge: p.data.acknowledge ?? false });
  if (error) return fail(error.message);
  refresh();
  return { ok: true, conflicts: (data as { conflicts: number }).conflicts };
}
export async function removeTimeOffAction(exceptionId: string): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  if (!id.safeParse(exceptionId).success) return BAD;
  const sb = await supabaseServer();
  const { error } = await sb.rpc('remove_time_off', { p_id: exceptionId });
  if (error) return fail(error.message);
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- owner settings (RLS: non-owner updates match zero rows)
const NOT_OWNER = fail('forbidden');

const svcSchema = z.object({ id, price: z.number().min(0).max(500), duration: z.number().int().min(5).max(240), buffer: z.number().int().min(0).max(60), status: z.enum(['active', 'pending', 'retired']) });
export async function updateServiceAction(input: z.input<typeof svcSchema>): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = svcSchema.safeParse(input); if (!p.success) return BAD;
  const sb = await supabaseServer();
  const { data, error } = await sb.from('service_offerings')
    .update({ price_minor: Math.round(p.data.price * 100), duration_min: p.data.duration, buffer_after_min: p.data.buffer, status: p.data.status })
    .eq('id', p.data.id).select('id');
  if (error) return fail('invalid_input');
  if (!data?.length) return NOT_OWNER;
  revalidatePath('/', 'layout');
  return { ok: true };
}

const hoursSchema = z.array(z.object({ weekday: z.number().int().min(1).max(7), opens: time.nullable(), closes: time.nullable() })).length(7);
export async function updateHoursAction(input: z.input<typeof hoursSchema>): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = hoursSchema.safeParse(input); if (!p.success) return BAD;
  const sb = await supabaseServer();
  for (const h of p.data) {
    if ((h.opens === null) !== (h.closes === null) || (h.opens && h.closes && h.closes <= h.opens)) return fail('invalid_input');
    const { data, error } = await sb.from('studio_hours').update({ opens: h.opens as unknown as string, closes: h.closes as unknown as string }).eq('weekday', h.weekday).select('weekday');
    if (error) return fail('invalid_input');
    if (!data?.length) return NOT_OWNER;
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

const policySchema = z.object({ cutoff: z.number().int().min(0).max(72 * 60), late: z.number().int().min(0).max(100), noShow: z.number().int().min(0).max(100), note: z.string().max(200).optional() });
export async function setPolicyAction(input: z.input<typeof policySchema>): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = policySchema.safeParse(input); if (!p.success) return BAD;
  const sb = await supabaseServer();
  const { error } = await sb.rpc('set_policy', { p_cutoff: p.data.cutoff, p_late_pct: p.data.late, p_no_show_pct: p.data.noShow, p_note: p.data.note || undefined });
  if (error) return fail(error.message);
  revalidatePath('/', 'layout');
  return { ok: true };
}

const tplSchema = z.object({ key: z.string().min(1).max(40), subject: z.string().trim().min(3).max(160), heading: z.string().trim().min(2).max(80), intro: z.string().trim().min(2).max(600) });
export async function saveTemplateAction(input: z.input<typeof tplSchema>): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = tplSchema.safeParse(input); if (!p.success) return BAD;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data, error } = await sb.from('email_templates').update({ subject: p.data.subject, heading: p.data.heading, intro: p.data.intro, updated_by: user?.id ?? null, updated_at: new Date().toISOString() }).eq('key', p.data.key).select('key');
  if (error) return fail('invalid_input');
  if (!data?.length) return NOT_OWNER;
  refresh();
  return { ok: true };
}

const barberSchema = z.object({ id, active: z.boolean(), bio: z.string().trim().max(200) });
export async function updateBarberAction(input: z.input<typeof barberSchema>): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = barberSchema.safeParse(input); if (!p.success) return BAD;
  const sb = await supabaseServer();
  const { data, error } = await sb.from('barbers').update({ active: p.data.active, bio_line: p.data.bio }).eq('id', p.data.id).select('id');
  if (error) return fail('invalid_input');
  if (!data?.length) return NOT_OWNER;
  revalidatePath('/', 'layout');
  return { ok: true };
}

const studioSchema = z.object({ lead: z.number().int().min(0).max(1440), horizon: z.number().int().min(1).max(365), step: z.number().int().refine((n) => [5, 10, 15, 20, 30].includes(n)) });
export async function updateStudioAction(input: z.input<typeof studioSchema>): Promise<ActionResult> {
  if (!(await assertGate())) return GATE_FAIL;
  const p = studioSchema.safeParse(input); if (!p.success) return BAD;
  const sb = await supabaseServer();
  const { data, error } = await sb.from('studio').update({ lead_time_minutes: p.data.lead, booking_horizon_days: p.data.horizon, slot_step_minutes: p.data.step, updated_at: new Date().toISOString() }).eq('id', true).select('id');
  if (error) return fail('invalid_input');
  if (!data?.length) return NOT_OWNER;
  revalidatePath('/', 'layout');
  return { ok: true };
}
