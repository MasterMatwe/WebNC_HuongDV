import { NextRequest, NextResponse } from 'next/server';
import { callGateway } from '@/lib/bff-client';
import { clearAuthCookies, REFRESH_TOKEN_COOKIE } from '@/lib/cookies';

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (refreshToken) {
    await callGateway('/api/v1/auth/logout', {
      method: 'POST',
      body: { refreshToken },
    });
  }

  const response = NextResponse.json({
    success: true,
    data: { loggedOut: true },
  });
  clearAuthCookies(response);
  return response;
}
