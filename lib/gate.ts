import { SignJWT, jwtVerify } from 'jose';
import { env } from '@/lib/env';

// Preview gate: a signed, HttpOnly, 12-hour cookie. The proxy checks it for every page and API call, and
// mutating server actions re-check it, so a request that skips the proxy still cannot write.
export const GATE_COOKIE = 'rph_gate';
const key = () => new TextEncoder().encode(env.gateSecret());

export const gateEnabled = () => env.passcode().length > 0;

export async function issueGateToken() {
  return new SignJWT({ gate: 1 }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('12h').sign(key());
}
export async function verifyGateToken(token?: string) {
  if (!token) return false;
  try { await jwtVerify(token, key()); return true; } catch { return false; }
}

// Constant-time passcode comparison.
export function passcodeMatches(input: string) {
  const a = new TextEncoder().encode(input), b = new TextEncoder().encode(env.passcode());
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
