import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/bookings',
  '/checkout',
  '/messages',
  '/host',
  '/admin',
];

function decodeJwtRole(token?: string): string | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '='
    );
    const payload = JSON.parse(atob(padded)) as { role?: string };
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

/**
 * Layer 1 Route Protection (Next.js Edge Middleware).
 * Layer 2 (API Gateway JwtAuthGuard/AdminGuard) and Layer 3 (Downstream Microservices)
 * perform cryptographic JWT verification and ownership checks on every data operation.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!isProtected) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get('hs_access_token')?.value;
  const refreshToken = request.cookies.get('hs_refresh_token')?.value;

  if (!accessToken && !refreshToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = decodeJwtRole(accessToken) || decodeJwtRole(refreshToken);

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (role && role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard?denied=admin', request.url));
    }
  }

  if (pathname === '/host' || pathname.startsWith('/host/')) {
    if (role && role !== 'HOST' && role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard?denied=host', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/bookings/:path*',
    '/checkout/:path*',
    '/messages/:path*',
    '/host/:path*',
    '/admin/:path*',
  ],
};
