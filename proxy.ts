import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { GATE_COOKIE, gateEnabled, verifyGateToken } from '@/lib/gate';

// 1) Preview gate for every page and API route. 2) Keep the Supabase session fresh (refreshed tokens are written back to cookies).
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (gateEnabled() && pathname !== '/gate' && pathname !== '/robots.txt') {
    const ok = await verifyGateToken(req.cookies.get(GATE_COOKIE)?.value);
    if (!ok) {
      if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'preview_gate' }, { status: 401 });
      const url = req.nextUrl.clone();
      url.pathname = '/gate';
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }

  let res = NextResponse.next({ request: req });
  // Without Supabase configured (a fresh Vercel project, say) the session refresh is skipped instead of throwing a bare
  // "Internal Server Error" for every route; pages then show their own "That didn't load" state.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return res;
  try {
    const supabase = createServerClient(url, anon, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    });
    await supabase.auth.getUser();
  } catch (e) {
    console.error('proxy: Supabase session refresh failed', e instanceof Error ? e.message : e);
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|woff2|txt|xml)$).*)'],
};
