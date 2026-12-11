import { NextResponse, type NextRequest } from 'next/server';
import { PROOF_COOKIE, SESSION_COOKIE } from '@/lib/constants';
import { deviceProofRequired, hashToken, isProofValid, sessionSecretReady } from '@/lib/device';

/*
  The first gate. (The real checks are in getCurrentUser, src/lib/session.ts.)
    1. No session cookie: go to the login page.
    2. A session cookie but no fresh proof: go to /device, where the browser proves it holds its secret key.
       A copied cookie can never pass this, so it ends up at the login page.
*/
export function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.redirect(new URL('/login', request.url));

  if (!deviceProofRequired()) return NextResponse.next();

  // a clear message instead of a broken portal when the secret was forgotten in the settings
  if (!sessionSecretReady()) {
    return new NextResponse(
      'The portal is not configured: SESSION_SECRET is missing or too short.',
      { status: 500 },
    );
  }

  // the pages and endpoints that GIVE the proof must be reachable without it
  const { pathname } = request.nextUrl;
  if (pathname === '/device' || pathname.startsWith('/api/device/')) return NextResponse.next();

  if (isProofValid(request.cookies.get(PROOF_COOKIE)?.value, hashToken(token)))
    return NextResponse.next();

  // Only a page load is sent to /device. A form submit or a prefetch is not redirected:
  // the server refuses a form submit itself, with a message.
  const isPageLoad =
    request.method === 'GET' &&
    !request.headers.get('next-router-prefetch') &&
    request.headers.get('purpose') !== 'prefetch';
  if (!isPageLoad) return NextResponse.next();

  const back = new URL(request.url);
  back.searchParams.delete('_rsc'); // an internal Next.js parameter, not part of the page address
  const url = new URL('/device', request.url);
  url.searchParams.set('next', back.pathname + back.search);
  return NextResponse.redirect(url);
}

export const config = {
  // everything except the login page, the health check and Next.js files
  matcher: ['/((?!login|api/health|_next/static|_next/image|favicon.ico).*)'],
};
