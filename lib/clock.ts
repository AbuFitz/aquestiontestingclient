import 'server-only';
import { supabaseAnon } from '@/lib/supabase/server';
import { dateTimeLabel, dayLabel, timeLabel, ymd } from '@/lib/format';

// The studio's "now": the fixed demo clock when set, otherwise real time. One source for every screen.
export async function appNow(): Promise<Date> {
  const { data } = await supabaseAnon().rpc('app_now');
  return data ? new Date(data as string) : new Date();
}

export function whenLabel(iso: string, now: Date) {
  const day = ymd(iso), today = ymd(now);
  const tomorrow = ymd(new Date(now.getTime() + 24 * 3600 * 1000));
  const t = timeLabel(iso);
  if (day === today) return `Today at ${t}`;
  if (day === tomorrow) return `Tomorrow at ${t}`;
  return dateTimeLabel(iso);
}
export { dayLabel };
