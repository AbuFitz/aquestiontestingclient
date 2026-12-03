import Link from 'next/link';
import './studio.css';
import { Wordmark } from '@/components/Wordmark';
import { StudioNav } from '@/components/studio/StudioNav';
import { SignOut } from '@/components/account/SignOut';
import { getViewer } from '@/lib/viewer';

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  return (
    <div className="studio theme-paper">
      <div className="preview-bar" role="note">OneSimpleSite concept preview · sample data · no real customers · <Link href="/terms">Terms</Link></div>
      <header className="studio-bar">
        <div className="studio-bar-in">
          <Wordmark onLight />
          <span className="studio-tag">Studio</span>
          {v && v.role !== 'customer' && <StudioNav owner={v.role === 'owner'} />}
          <div className="studio-who">
            {v && <span className="small">{v.name ?? v.email} · {v.role === 'owner' ? 'Owner' : 'Barber'}</span>}
            {v && <SignOut />}
          </div>
        </div>
      </header>
      <main id="main" className="studio-main">{children}</main>
    </div>
  );
}
