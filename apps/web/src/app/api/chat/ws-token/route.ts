import { NextRequest, NextResponse } from 'next/server';
import { ApiSuccessResponse, AuthSuccessPayload } from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';
import {
  ACCESS_TOKEN_COOKIE,
  attachAuthCookies,
  REFRESH_TOKEN_COOKIE,
} from '@/lib/cookies';

export async function GET(request: NextRequest) {
  let accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  let refreshedTokens: AuthSuccessPayload['tokens'] | null = null;

  if (!accessToken && refreshToken) {
    const refreshed = await callGateway<ApiSuccessResponse<AuthSuccessPayload>>(
      '/api/v1/auth/refresh',
      { method: 'POST', body: { refreshToken } }
    );
    if (refreshed.ok) {
      accessToken = refreshed.body.data.tokens.accessToken;
      refreshedTokens = refreshed.body.data.tokens;
    }
  }

  if (!accessToken) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Chưa đăng nhập' },
      },
      { status: 401 }
    );
  }

  const realtimeUrl =
    process.env.NEXT_PUBLIC_REALTIME_URL ||
    process.env.COMMUNICATION_SERVICE_URL ||
    'http://localhost:4006';

  const response = NextResponse.json({
    success: true,
    data: {
      token: accessToken,
      realtimeUrl,
    },
  });

  if (refreshedTokens) {
    attachAuthCookies(response, refreshedTokens);
  }

  return response;
}
