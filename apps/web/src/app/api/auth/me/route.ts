import { NextRequest, NextResponse } from 'next/server';
import {
  ApiSuccessResponse,
  AuthSuccessPayload,
  UserPublicProfile,
} from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';
import {
  ACCESS_TOKEN_COOKIE,
  attachAuthCookies,
  clearAuthCookies,
  REFRESH_TOKEN_COOKIE,
} from '@/lib/cookies';

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (accessToken) {
    const meResult = await callGateway<
      ApiSuccessResponse<{ user: UserPublicProfile }>
    >('/api/v1/auth/me', {
      method: 'GET',
      accessToken,
    });

    if (meResult.ok) {
      return NextResponse.json(meResult.body, { status: 200 });
    }
  }

  // Silent token refresh when access token is missing or expired
  if (refreshToken) {
    const refreshResult = await callGateway<
      ApiSuccessResponse<AuthSuccessPayload>
    >('/api/v1/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });

    if (refreshResult.ok) {
      const { user, tokens } = refreshResult.body.data;
      const response = NextResponse.json(
        { success: true, data: { user } },
        { status: 200 }
      );
      attachAuthCookies(response, tokens);
      return response;
    }

    const cleared = NextResponse.json(
      {
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Phiên đăng nhập đã hết hạn' },
      },
      { status: 401 }
    );
    clearAuthCookies(cleared);
    return cleared;
  }

  return NextResponse.json(
    {
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Chưa đăng nhập' },
    },
    { status: 401 }
  );
}
