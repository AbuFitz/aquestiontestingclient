import Link from 'next/link';
import './studio.css';
import { Wordmark } from '@/components/Wordmark';
import { StudioNav } from '@/components/studio/StudioNav';
import { SignOut } from '@/components/account/SignOut';
import { getViewer } from '@/lib/viewer';
import { dbAvailable } from '@/lib/clock';
import { OfflineNotice } from '@/components/OfflineNotice';

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  if (!(await dbAvailable())) return <div className="studio theme-paper"><main id="main"><OfflineNotice what="The studio diary" /></main></div>;
  const v = await getViewer();
  const staff = !!v && v.role !== 'customer';
  const owner = v?.role === 'owner';
  const initials = (v?.name ?? v?.email ?? '?').split(/\s+/).map((s) => s[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className={`studio theme-paper${staff ? ' studio-app' : ''}`}>
      <div className="preview-bar" role="note">OneSimpleSite concept preview · sample data · no real customers · <Link href="/terms">Terms</Link></div>
      {staff && (
        <aside className="studio-side">
          <div className="studio-side-top"><Wordmark onLight /><span className="studio-tag">Studio</span></div>
          <StudioNav owner={owner} variant="side" />
          <div className="studio-side-foot">
            <div className="studio-user">
              <span className="avatar" aria-hidden="true">{initials}</span>
              <span><strong>{v!.name ?? v!.email}</strong><small>{owner ? 'Owner' : 'Barber'}</small></span>
            </div>
            <SignOut />
          </div>
        </aside>
      )}
      <header className="studio-bar">
        <div className="studio-bar-in">
          <Wordmark onLight />
          <span className="studio-tag">Studio</span>
          {staff && <div className="studio-who"><span className="avatar" aria-hidden="true">{initials}</span><SignOut /></div>}
        </div>
      </header>
      <main id="main" className="studio-main">{children}</main>
      {staff && <StudioNav owner={owner} variant="tabs" />}
    </div>
  );
}
