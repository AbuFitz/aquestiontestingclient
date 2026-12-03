import { NextResponse, type NextRequest } from 'next/server';
import { createEvent } from 'ics';
import { supabaseServer } from '@/lib/supabase/server';
import { addressFull, business } from '@/lib/business';

// Calendar download. Runs as the signed-in visitor, so row-level security decides whether the booking is theirs.
export async function GET(_req: NextRequest, ctx: { params: Promise<{ reference: string }> }) {
  const { reference } = await ctx.params;
  if (!/^RPH-[A-Z0-9]{6}$/.test(reference)) return new NextResponse('Not found', { status: 404 });
  const sb = await supabaseServer();
  const { data: a } = await sb.from('appointments').select('id, reference, service_name, starts_at, ends_at, barber_id, status').eq('reference', reference).maybeSingle();
  if (!a || a.status === 'cancelled') return new NextResponse('Not found', { status: 404 });
  const { data: b } = await sb.from('barbers').select('name').eq('id', a.barber_id).maybeSingle();
  const s = new Date(a.starts_at), e = new Date(a.ends_at);
  const arr = (d: Date) => [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()] as [number, number, number, number, number];
  const { value, error } = createEvent({
    uid: `${a.reference}@rephair-preview`, title: `${a.service_name} with ${b?.name ?? 'REPHAIR'}`,
    start: arr(s), startInputType: 'utc', startOutputType: 'utc', end: arr(e), endInputType: 'utc', endOutputType: 'utc',
    location: `${addressFull} (rear entrance)`, description: `${business.entrance.steps.join(' ')} Reference ${a.reference}. Concept preview: not a real appointment.`,
    status: 'CONFIRMED', productId: 'onesimplesite/rephair-preview',
  });
  if (error || !value) return new NextResponse('Could not create calendar file', { status: 500 });
  return new NextResponse(value, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="rephair-${a.reference}.ics"`, 'Cache-Control': 'no-store' } });
}
