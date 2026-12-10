import { NextResponse } from 'next/server';
import { AuthTokens } from '@homestay/shared-types';

export const ACCESS_TOKEN_COOKIE = 'hs_access_token';
export const REFRESH_TOKEN_COOKIE = 'hs_refresh_token';
export const OAUTH_NEXT_COOKIE = 'hs_oauth_next';
export const OAUTH_PENDING_COOKIE = 'hs_oauth_pending';

const isProduction = process.env.NODE_ENV === 'production';

export function sanitizeRelativePath(
  raw: string | null | undefined,
  fallback = '/dashboard'
): string {
  if (raw && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  return fallback;
}

export function attachOAuthTempCookie(
  response: NextResponse,
  name: string,
  value: string,
  maxAgeSeconds = 60 * 10
): void {
  response.cookies.set(name, value, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

export function attachAuthCookies(response: NextResponse, tokens: AuthTokens): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: tokens.expiresInSeconds,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  });
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
