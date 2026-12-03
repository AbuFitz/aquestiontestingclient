import 'server-only';
import { cookies } from 'next/headers';
import { GATE_COOKIE, gateEnabled, verifyGateToken } from '@/lib/gate';

// Mutations re-check the preview gate themselves, so a request that skips the proxy still cannot write.
export async function assertGate() {
  if (!gateEnabled()) return true;
  return verifyGateToken((await cookies()).get(GATE_COOKIE)?.value);
}
