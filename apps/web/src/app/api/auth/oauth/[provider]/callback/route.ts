import { NextRequest, NextResponse } from 'next/server';
import { ApiSuccessResponse, AuthSuccessPayload } from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';
import { attachAuthCookies } from '@/lib/cookies';

// Live OAuth2 provider redirect callback (Google / Facebook redirect here with ?code=...&state=...)
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state') || undefined;
  const oauthError = request.nextUrl.searchParams.get('error');

  if (oauthError || !code) {
    const loginUrl = new URL('/login', request.nextUrl.origin);
    loginUrl.searchParams.set('error', oauthError || 'missing_oauth_code');
    return NextResponse.redirect(loginUrl);
  }

  const result = await callGateway<ApiSuccessResponse<AuthSuccessPayload>>(
    `/api/v1/auth/oauth/${encodeURIComponent(provider)}/callback`,
    {
      method: 'POST',
      body: { code, state },
    }
  );

  if (!result.ok) {
    const loginUrl = new URL('/login', request.nextUrl.origin);
    loginUrl.searchParams.set('error', 'oauth_exchange_failed');
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.redirect(
    new URL('/dashboard', request.nextUrl.origin)
  );
  attachAuthCookies(response, result.body.data.tokens);
  return response;
}

// Interactive Demo OAuth callback (used when Google/Facebook keys aren't configured yet)
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const payload = await request.json();

  const result = await callGateway<ApiSuccessResponse<AuthSuccessPayload>>(
    `/api/v1/auth/oauth/${encodeURIComponent(provider)}/callback`,
    {
      method: 'POST',
      body: payload,
    }
  );

  if (!result.ok) {
    return NextResponse.json(result.body, { status: result.status });
  }

  const { user, tokens } = result.body.data;
  const response = NextResponse.json(
    { success: true, data: { user } },
    { status: 200 }
  );
  attachAuthCookies(response, tokens);
  return response;
}
