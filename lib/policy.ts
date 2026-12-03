import 'server-only';
import { supabaseAnon } from '@/lib/supabase/server';

export type Policy = { cutoff: number; late: number; noShow: number; note: string | null };
export async function getPolicy(): Promise<Policy> {
  const { data } = await supabaseAnon().from('policy_versions').select('cutoff_minutes, late_cancel_fee_pct, no_show_fee_pct, source_note').order('effective_from', { ascending: false }).limit(1).single();
  return { cutoff: data?.cutoff_minutes ?? 120, late: data?.late_cancel_fee_pct ?? 50, noShow: data?.no_show_fee_pct ?? 100, note: data?.source_note ?? null };
}
