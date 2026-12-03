'use client';
import { useRouter } from 'next/navigation';
import { signOutAction } from '@/lib/actions/booking';

export function SignOut({ to = '/' }: { to?: string }) {
  const router = useRouter();
  return <button type="button" className="btn btn-sm btn-ghost" onClick={async () => { await signOutAction(); router.push(to); router.refresh(); }}>Sign out</button>;
}
