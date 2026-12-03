import Link from 'next/link';
import { business } from '@/lib/business';

// Shown by booking and sign-in when the database is not reachable (for example a deploy with no Supabase configured yet).
export function OfflineNotice({ what }: { what: string }) {
  return (
    <div className="container" style={{ paddingBlock: 'clamp(40px, 8vw, 96px)', maxWidth: 720 }}>
      <p className="eyebrow">Preview</p>
      <h1 className="display h-xl" style={{ margin: '8px 0 16px' }}>{what} is switched off here</h1>
      <p className="lede">This preview is showing the studio’s content only. {what} needs the live demo database, which is not connected to this copy of the site.</p>
      <p style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Link className="btn btn-primary" href="/services">See prices &amp; barbers</Link>
        <a className="btn btn-ghost" href={business.reputation.url} target="_blank" rel="noopener noreferrer">Book on Booksy<span className="sr-only"> (opens in a new tab)</span></a>
      </p>
    </div>
  );
}
