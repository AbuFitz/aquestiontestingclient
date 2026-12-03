import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { supabaseAnon } from '@/lib/supabase/server';

// "Any available barber": who would be assigned for this start, with their price and duration, before the customer accepts.
const q = z.object({
  family: z.enum(['haircut', 'haircut_beard', 'sides_only', 'sides_beard', 'shape_up']),
  start: z.string().datetime({ offset: true }),
});

export async function GET(req: NextRequest) {
  const parsed = q.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  const sb = supabaseAnon();
  const { data: id } = await sb.rpc('pick_any_offering', { p_family: parsed.data.family, p_start: parsed.data.start });
  if (!id) return NextResponse.json({ error: 'slot_taken' }, { status: 409 });
  const { data: o } = await sb.from('service_offerings').select('id, slug, name, price_minor, duration_min, barber_id').eq('id', id as string).single();
  const { data: b } = await sb.from('barbers').select('slug, name').eq('id', o!.barber_id).single();
  return NextResponse.json({ offeringId: o!.id, serviceSlug: o!.slug, service: o!.name, price: o!.price_minor, minutes: o!.duration_min, barberSlug: b!.slug, barber: b!.name },
    { headers: { 'Cache-Control': 'no-store' } });
}
