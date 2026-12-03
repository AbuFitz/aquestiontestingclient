import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { env } from '@/lib/env';
import type { Database } from './database.types';

// The visitor's own session: every query runs under their JWT, so row-level security applies.
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient<Database>(env.supabaseUrl(), env.anonKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* called from a Server Component: the proxy refreshes the session instead */ }
      },
    },
  });
}

// Anonymous, cookie-free client for public reads (menu, availability).
export function supabaseAnon() {
  return createClient<Database>(env.supabaseUrl(), env.anonKey(), { auth: { persistSession: false, autoRefreshToken: false } });
}

// Service role: server only. Used for the email outbox worker, persona minting and the demo clock. Never import from client code.
export function supabaseAdmin() {
  return createClient<Database>(env.supabaseUrl(), env.serviceKey(), { auth: { persistSession: false, autoRefreshToken: false } });
}
