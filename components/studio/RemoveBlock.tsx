'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { removeBlockAction } from '@/lib/actions/studio';

export function RemoveBlock({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <span className="rm">
      <button type="button" className="link-btn" disabled={busy} onClick={async () => {
        setBusy(true); setErr(null);
        const r = await removeBlockAction(id);
        setBusy(false);
        if (r.ok) router.refresh(); else setErr(r.message);
      }}>{busy ? 'Removing…' : 'Remove'}<span className="sr-only"> block {label}</span></button>
      {err && <span role="alert" className="field-error"> {err}</span>}
    </span>
  );
}
