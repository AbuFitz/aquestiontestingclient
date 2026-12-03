import type { Metadata } from 'next';
import { BookFlow, type BookBarber } from '@/components/book/BookFlow';
import { getMenu } from '@/lib/menu';
import { getPolicy } from '@/lib/policy';
import { getViewer } from '@/lib/viewer';
import { appNow, dbAvailable } from '@/lib/clock';
import { OfflineNotice } from '@/components/OfflineNotice';
import { ymd } from '@/lib/format';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Book a cut', description: 'Choose a barber and a time at REPHAIR Barber Studio, Marlowes 77, Hemel Hempstead.' };

type SP = { barber?: string; service?: string; day?: string; slot?: string; step?: string };

export default async function BookPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  if (!(await dbAvailable())) return <div className="theme-paper"><OfflineNotice what="Online booking" /></div>;
  const [menu, policy, viewer, now] = await Promise.all([getMenu(), getPolicy(), getViewer(), appNow()]);
  const barbers: BookBarber[] = menu.map((b) => ({
    slug: b.slug, name: b.name, focus: b.bio_line,
    offerings: b.offerings.filter((o) => o.status === 'active' && o.duration_min != null).map((o) => ({
      id: o.id, slug: o.slug, name: o.name, price: o.price_minor, minutes: o.duration_min!, category: o.category, ageBand: o.age_band, family: o.any_family,
    })),
  }));
  const valid = (s?: string) => (s && /^[a-z0-9-]{1,60}$/.test(s) ? s : null);
  return (
    <div className="theme-paper">
      <div className="container" style={{ paddingBlock: 'clamp(32px, 5vw, 64px) 0' }}>
        <h1 className="display h-xl" style={{ marginBottom: 12 }}>Book a cut</h1>
        <BookFlow
          barbers={barbers} viewer={viewer ? { email: viewer.email } : null} today={ymd(now)}
          policy={{ cutoff: policy.cutoff, late: policy.late, noShow: policy.noShow }}
          demoMailbox={env.demoMode() && env.mailpitUrl() ? env.mailpitUrl() : null}
          initial={{
            barber: valid(sp.barber), service: valid(sp.service),
            day: sp.day && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) ? sp.day : null,
            slot: sp.slot && !Number.isNaN(Date.parse(sp.slot)) ? new Date(sp.slot).toISOString() : null,
            step: sp.step ?? null,
          }}
        />
      </div>
    </div>
  );
}
