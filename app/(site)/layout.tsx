import Link from 'next/link';
import '../site.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { MobileBookBar } from '@/components/MobileBookBar';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="preview-bar" role="note">
        OneSimpleSite concept preview · sample data · <Link href="/terms">Terms</Link>
      </div>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <MobileBookBar />
    </>
  );
}
