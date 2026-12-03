import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { supabaseServer } from '@/lib/supabase/server';

export type Viewer = {
  userId: string;
  email: string;
  name: string | null;
  role: 'owner' | 'barber' | 'customer';
  barberId: string | null;
  barberSlug: string | null;
};

// Who is this? Always derived from the verified session and the memberships table, never from anything the client sends.
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const [{ data: m }, { data: p }] = await Promise.all([
    sb.from('memberships').select('role, barber_id').eq('user_id', user.id).maybeSingle(),
    sb.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
  ]);
  let barberSlug: string | null = null;
  if (m?.barber_id) {
    const { data: b } = await sb.from('barbers').select('slug').eq('id', m.barber_id).maybeSingle();
    barberSlug = b?.slug ?? null;
  }
  return {
    userId: user.id, email: user.email ?? '', name: p?.full_name ?? null,
    role: (m?.role as 'owner' | 'barber' | undefined) ?? 'customer',
    barberId: m?.barber_id ?? null, barberSlug,
  };
});

export async function requireViewer(next: string): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return v;
}
export async function requireStaff(next = '/studio'): Promise<Viewer> {
  const v = await requireViewer(next);
  if (v.role === 'customer') redirect('/account');
  return v;
}
export async function requireOwner(next = '/studio/settings'): Promise<Viewer> {
  const v = await requireStaff(next);
  if (v.role !== 'owner') redirect('/studio');
  return v;
}
