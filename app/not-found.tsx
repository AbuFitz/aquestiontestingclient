import Link from 'next/link';
import '@/app/site.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export default function NotFound() {
  return (
    <>
      <div className="preview-bar" role="note">OneSimpleSite concept preview · sample data</div>
      <SiteHeader />
      <main id="main" className="container lost">
        <p className="eyebrow">404</p>
        <h1 className="display h-xl">We couldn’t find that page.</h1>
        <p className="lede">It may have moved, or the link may be wrong.</p>
        <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}><Link href="/" className="btn btn-primary">Home</Link><Link href="/book" className="btn btn-ghost">Book a cut</Link></p>
      </main>
      <SiteFooter />
    </>
  );
}
