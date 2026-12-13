import type { Metadata } from 'next';
import Link from 'next/link';
import { ManageBooking } from '@/components/account/ManageBooking';
import { ProfileForm } from '@/components/account/ProfileForm';
import { SignOut } from '@/components/account/SignOut';
import { business, directions } from '@/lib/business';
import { appNow, dbAvailable } from '@/lib/clock';
import { OfflineNotice } from '@/components/OfflineNotice';
import { dateTimeLabel, duration, money, ymd } from '@/lib/format';
import { supabaseServer } from '@/lib/supabase/server';
import { requireViewer } from '@/lib/viewer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My bookings' };

type Row = {
  id: string; reference: string; service_name: string; price_minor: number; duration_min: number; starts_at: string; status: string;
  offering_id: string | null; fee_simulated_minor: number; fee_waived: boolean; late_review_to: string | null; booked_for: string; dependant_label: string | null;
  policy: { cutoff_minutes: number }; barbers: { name: string; slug: string } | null; service_offerings: { slug: string } | null;
};

export default async function Account({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: t } = await searchParams;
  const tab = t === 'history' || t === 'profile' ? t : 'upcoming';
  if (!(await dbAvailable())) return <div className="theme-paper"><OfflineNotice what="My bookings" /></div>;
  const viewer = await requireViewer('/account');
  const sb = await supabaseServer();
  const now = await appNow();
  const { data: me } = await sb.from('customers').select('id, full_name, phone').eq('user_id', viewer.userId).maybeSingle();
  const { data: prof } = await sb.from('profiles').select('full_name, phone').eq('id', viewer.userId).maybeSingle();
  const { data } = me
    ? await sb.from('appointments').select('id, reference, service_name, price_minor, duration_min, starts_at, status, offering_id, fee_simulated_minor, fee_waived, late_review_to, booked_for, dependant_label, policy, barbers(name, slug), service_offerings(slug)').eq('customer_id', me.id).order('starts_at', { ascending: true })
    : { data: [] };
  const rows = (data ?? []) as unknown as Row[];
  const upcoming = rows.filter((r) => r.status === 'booked' && new Date(r.starts_at) > now);
  const awaiting = rows.filter((r) => r.status === 'booked' && new Date(r.starts_at) <= now);
  const history = rows.filter((r) => !upcoming.includes(r)).reverse();
  const [next, ...later] = upcoming;
  const today = ymd(now);

  const card = (r: Row, big = false) => {
    const late = new Date(r.starts_at).getTime() - now.getTime() < r.policy.cutoff_minutes * 60000;
    return (
      <article key={r.id} className={`appt ${big ? 'appt-big' : ''}`} aria-label={`${r.service_name} with ${r.barbers?.name}, ${dateTimeLabel(r.starts_at)}`}>
        <p className="muted small">Reference {r.reference}</p>
        <h3 className={big ? 'display h-lg' : 'display h-md'}>{dateTimeLabel(r.starts_at)}</h3>
        <p className="appt-line"><strong>{r.service_name}</strong> with {r.barbers?.name} · {duration(r.duration_min)} · {money(r.price_minor)}{r.booked_for === 'dependant' && <> · for {r.dependant_label}</>}</p>
        {r.late_review_to && <div className="notice" role="status"><strong>Request sent.</strong> You asked to move to {dateTimeLabel(r.late_review_to)}. The studio will review it; your current time is still booked.</div>}
        {big && (
          <div className="appt-where">
            <p><strong>Rear entrance, {business.address.line}.</strong> {business.entrance.steps.join(' ')}</p>
            <p className="small muted">{business.entrance.access}</p>
            <p style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
              <a className="link-arrow" href={directions.googleMaps} target="_blank" rel="noopener noreferrer">Get directions<span className="sr-only"> (opens in a new tab)</span></a>
              <a className="link-arrow" href={`/api/calendar/${r.reference}`}>Add to calendar</a>
            </p>
          </div>
        )}
        <ManageBooking id={r.id} offeringId={r.offering_id} today={today} startsAt={r.starts_at} late={late} cutoffHours={r.policy.cutoff_minutes / 60} />
      </article>
    );
  };

  const statusLabel = (r: Row) => r.status === 'completed' ? 'Completed' : r.status === 'cancelled' ? 'Cancelled' : r.status === 'no_show' ? 'No-show' : 'Awaiting the studio’s check-in';

  return (
    <div className="theme-paper">
      <div className="container" style={{ paddingBlock: 'clamp(32px, 5vw, 64px)' }}>
        <div className="acct-head">
          <span className="acct-avatar" aria-hidden="true">{(prof?.full_name ?? me?.full_name ?? viewer.email).trim().charAt(0).toUpperCase()}</span>
          <div className="acct-who"><p className="acct-hi">Hi, {(prof?.full_name ?? me?.full_name ?? 'there').split(' ')[0]}</p><h1 className="display h-xl">My bookings</h1></div>
          <SignOut />
        </div>
        <dl className="acct-stats" aria-label="Your visits">
          <div><dt>Upcoming</dt><dd>{upcoming.length}</dd></div>
          <div><dt>Visits</dt><dd>{rows.filter((r) => r.status === 'completed').length}</dd></div>
          <div><dt>Next</dt><dd>{next ? `${dateTimeLabel(next.starts_at).slice(0, 3)} ${dateTimeLabel(next.starts_at).split(' at ')[1]}` : '–'}</dd></div>
        </dl>
        <nav className="acct-tabs" aria-label="My bookings sections">
          {([['upcoming', 'Upcoming'], ['history', 'History'], ['profile', 'Profile']] as const).map(([k, label]) => (
            <Link key={k} href={k === 'upcoming' ? '/account' : `/account?tab=${k}`} scroll={false} aria-current={tab === k ? 'page' : undefined}>{label}</Link>
          ))}
          <Link href="/book" className="acct-book">Book a cut</Link>
        </nav>

        {viewer.role !== 'customer' && <div className="notice" style={{ marginBottom: 24 }}>You’re signed in as {viewer.role === 'owner' ? 'the owner' : 'a barber'}. <Link href="/studio">Open the studio diary</Link>. This page shows your own customer bookings.</div>}

        {tab === 'upcoming' && <>
        <section aria-labelledby="next-h" className="acct-section">
          <h2 id="next-h" className="display h-md">Next visit</h2>
          {next ? card(next, true) : (
            <div className="empty"><p className="display h-md">No upcoming appointments.</p><Link href="/book" className="btn btn-primary">Book a cut</Link></div>
          )}
        </section>

        {later.length > 0 && <section aria-labelledby="later-h" className="acct-section"><h2 id="later-h" className="display h-md">Also coming up</h2><div className="appt-list">{later.map((r) => card(r))}</div></section>}
        {awaiting.length > 0 && <section aria-labelledby="await-h" className="acct-section"><h2 id="await-h" className="display h-md">Recent</h2><ul className="hist">{awaiting.map((r) => (<li key={r.id}><div><strong>{r.service_name}</strong> with {r.barbers?.name}<br /><span className="muted small">{dateTimeLabel(r.starts_at)} · {statusLabel(r)}</span></div></li>))}</ul></section>}

        </>}

        {tab === 'history' && <section aria-labelledby="hist-h" className="acct-section">
          <h2 id="hist-h" className="display h-md">History</h2>
          {history.filter((r) => !awaiting.includes(r)).length === 0 ? <p className="muted">Past appointments will appear here.</p> : (
            <ul className="hist">
              {history.filter((r) => !awaiting.includes(r)).map((r) => (
                <li key={r.id}>
                  <div><strong>{r.service_name}</strong> with {r.barbers?.name} · {money(r.price_minor)}<br />
                    <span className="muted small">{dateTimeLabel(r.starts_at)} · {statusLabel(r)}
                      {r.fee_simulated_minor > 0 && <> · simulated fee {money(r.fee_simulated_minor)} (nothing charged)</>}{r.fee_waived && ' · fee waived'}</span></div>
                  {r.barbers && r.service_offerings && <Link className="link-arrow small" href={`/book?barber=${r.barbers.slug}&service=${r.service_offerings.slug}`}>Rebook</Link>}
                </li>
              ))}
            </ul>
          )}
        </section>}

        {tab === 'profile' && <section aria-labelledby="prof-h" className="acct-section"><h2 id="prof-h" className="display h-md">Profile</h2>
          <ProfileForm name={prof?.full_name ?? me?.full_name ?? ''} phone={prof?.phone ?? me?.phone ?? ''} email={viewer.email} /></section>}
      </div>
    </div>
  );
}
