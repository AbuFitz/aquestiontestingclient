import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/account/SignInForm';
import { getViewer } from '@/lib/viewer';
import { env } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sign in to My bookings' };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = '/account', error } = await searchParams;
  const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/account';
  if (await getViewer()) redirect(safe);
  return (
    <div className="theme-paper">
      <div className="container" style={{ paddingBlock: 'clamp(40px, 6vw, 96px)', maxWidth: 640, marginInline: 'auto' }}>
        <h1 className="display h-xl">Sign in to My bookings</h1>
        <p className="lede" style={{ margin: '14px 0 28px' }}>We’ll send a sign-in link to your email.</p>
        {error === 'link' && <div className="notice notice-bad" role="alert" style={{ marginBottom: 20 }}><strong>That sign-in link has expired or was already used.</strong> Request a new one below.</div>}
        <SignInForm next={safe} demoMailbox={env.demoMode() && env.mailpitUrl() ? env.mailpitUrl() : null} />
      </div>
    </div>
  );
}
