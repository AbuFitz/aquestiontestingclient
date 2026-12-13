import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/server';
import { appNow } from '@/lib/clock';
import { env } from '@/lib/env';
import { renderEmail, type EmailKey, type EmailPayload } from './render';

// Sandbox delivery: render each due message to real HTML and text and store it. Nothing leaves the sandbox.
// Rows are written by the booking functions in the same transaction as the booking change, so a message exists if and only if
// the change committed; this worker only renders and captures. Safe to run repeatedly (rows move queued -> captured once).
export async function processOutbox(limit = 25) {
  // Without the service-role key the sandbox cannot render captured emails. A booking must still succeed, so do nothing.
  if (!env.hasServiceKey()) return 0;
  const sb = supabaseAdmin();
  const now = await appNow();
  const { data: due } = await sb.from('email_outbox').select('*').eq('status', 'queued').lte('send_after', now.toISOString()).order('created_at').limit(limit);
  if (!due?.length) return 0;
  const { data: templates } = await sb.from('email_templates').select('key, subject, heading, intro');
  let captured = 0;
  for (const row of due) {
    const copy = templates?.find((t) => t.key === row.template);
    if (!copy) { await sb.from('email_outbox').update({ status: 'failed', attempts: row.attempts + 1 }).eq('id', row.id); continue; }
    try {
      const r = await renderEmail(row.template as EmailKey, row.payload as unknown as EmailPayload, copy, env.siteUrl());
      // `.eq('status','queued')` makes capture idempotent if two workers race
      const { error } = await sb.from('email_outbox').update({
        status: 'captured', rendered_subject: r.subject, rendered_html: r.html, rendered_text: r.text,
        captured_at: now.toISOString(), attempts: row.attempts + 1,
      }).eq('id', row.id).eq('status', 'queued');
      if (!error) captured++;
    } catch {
      await sb.from('email_outbox').update({ attempts: row.attempts + 1, status: row.attempts + 1 >= 3 ? 'failed' : 'queued' }).eq('id', row.id);
    }
  }
  return captured;
}
