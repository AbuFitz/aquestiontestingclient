import 'server-only';
import { supabaseAnon } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/database.types';

export type Barber = Pick<Database['public']['Tables']['barbers']['Row'], 'id' | 'slug' | 'name' | 'bio_line' | 'sort_order'>;
export type Offering = Database['public']['Tables']['service_offerings']['Row'];
export type MenuBarber = Barber & { offerings: Offering[] };

export const CATEGORY_LABEL: Record<string, string> = {
  haircuts: 'Haircuts', sides_fades: 'Sides and fades', cut_beard: 'Cut and beard', shape_ups: 'Shape-ups', age_banded: 'Age-banded cuts',
};
export const CATEGORY_ORDER = ['haircuts', 'sides_fades', 'cut_beard', 'shape_ups', 'age_banded'];

// Public read via the anonymous role: exactly what a visitor is allowed to see.
export async function getMenu(): Promise<MenuBarber[]> {
  const sb = supabaseAnon();
  const [{ data: barbers, error: e1 }, { data: offerings, error: e2 }] = await Promise.all([
    sb.from('barbers').select('id, slug, name, bio_line, sort_order').eq('active', true).order('sort_order'),
    sb.from('service_offerings').select('*').in('status', ['active', 'pending']).order('sort_order'),
  ]);
  if (e1 || e2) throw new Error(`Menu failed to load: ${(e1 ?? e2)!.message}`);
  return (barbers ?? []).map((b) => ({ ...b, offerings: (offerings ?? []).filter((o) => o.barber_id === b.id) }));
}

export const bookHref = (barber: string, service?: string) =>
  `/book?barber=${barber}${service ? `&service=${service}` : ''}`;

// The service each barber is best known for, used for "next free time" in the hero and team section.
const HEADLINE: Record<string, string> = { sean: 'full-haircut-21-plus', craig: 'full-haircut', jack: 'haircut' };

export async function nextFreeByBarber(menu: MenuBarber[]): Promise<Record<string, string | null>> {
  const sb = supabaseAnon();
  const out: Record<string, string | null> = {};
  await Promise.all(menu.map(async (b) => {
    const o = b.offerings.find((x) => x.slug === HEADLINE[b.slug]) ?? b.offerings.find((x) => x.status === 'active');
    if (!o) { out[b.slug] = null; return; }
    const { data } = await sb.rpc('next_slot', { p_offering: o.id });
    out[b.slug] = (data as string | null) ?? null;
  }));
  return out;
}
