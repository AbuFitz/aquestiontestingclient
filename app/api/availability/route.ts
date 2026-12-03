import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { supabaseAnon } from '@/lib/supabase/server';

// Free start times only. Anonymous read: never exposes who is booked or why a time is unavailable.
const q = z.object({
  offering: z.string().uuid().optional(),
  family: z.enum(['haircut', 'haircut_beard', 'sides_only', 'sides_beard', 'shape_up']).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).refine((v) => !!v.offering !== !!v.family, 'offering or family');

export async function GET(req: NextRequest) {
  const parsed = q.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: 'invalid_input' }, { status: 400 });
  const { offering, family, from, to } = parsed.data;
  const sb = supabaseAnon();
  const { data, error } = offering
    ? await sb.rpc('available_slots', { p_offering: offering, p_from: from, p_to: to })
    : await sb.rpc('available_slots_any', { p_family: family!, p_from: from, p_to: to });
  if (error) return NextResponse.json({ error: 'unavailable' }, { status: 502 });
  const starts = [...new Set((data ?? []).map((r) => r.starts_at))].sort();
  return NextResponse.json({ starts }, { headers: { 'Cache-Control': 'no-store' } });
}
