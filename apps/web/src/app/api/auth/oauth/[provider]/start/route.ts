import { NextRequest, NextResponse } from 'next/server';
import { ApiSuccessResponse, OAuthStartResponse } from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const origin = request.nextUrl.origin;

  const result = await callGateway<ApiSuccessResponse<OAuthStartResponse>>(
    `/api/v1/auth/oauth/${encodeURIComponent(provider)}/start?baseWebUrl=${encodeURIComponent(origin)}`,
    { method: 'GET' }
  );

  if (!result.ok) {
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('error', 'oauth_start_failed');
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(result.body.data.authorizationUrl);
}
