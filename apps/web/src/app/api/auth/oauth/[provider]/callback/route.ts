import { NextRequest, NextResponse } from 'next/server';
import { ApiSuccessResponse, OAuthCallbackResult } from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';
import {
  attachAuthCookies,
  attachOAuthTempCookie,
  OAUTH_NEXT_COOKIE,
  OAUTH_PENDING_COOKIE,
  sanitizeRelativePath,
} from '@/lib/cookies';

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

  const result = await callGateway<ApiSuccessResponse<OAuthCallbackResult>>(
    `/api/v1/auth/oauth/${encodeURIComponent(provider)}/callback`,
    {
      method: 'POST',
      body: { code, state },
    }
  );

  if (!result.ok) {
    const loginUrl = new URL('/login', request.nextUrl.origin);
    const errorCode =
      result.status === 403
        ? 'oauth_admin_blocked'
        : result.status === 409
          ? 'oauth_email_conflict'
          : 'oauth_exchange_failed';
    loginUrl.searchParams.set('error', errorCode);
    const errorRes = NextResponse.redirect(loginUrl);
    errorRes.cookies.delete(OAUTH_NEXT_COOKIE);
    errorRes.cookies.delete(OAUTH_PENDING_COOKIE);
    return errorRes;
  }

  const callbackData = result.body.data;
  if (callbackData.requiresRoleSelection) {
    const response = NextResponse.redirect(
      new URL('/oauth/choose-role', request.nextUrl.origin)
    );
    attachOAuthTempCookie(
      response,
      OAUTH_PENDING_COOKIE,
      callbackData.onboardingToken
    );
    return response;
  }

  const redirectTo = sanitizeRelativePath(
    request.cookies.get(OAUTH_NEXT_COOKIE)?.value
  );
  const response = NextResponse.redirect(
    new URL(redirectTo, request.nextUrl.origin)
  );
  attachAuthCookies(response, callbackData.tokens);
  response.cookies.delete(OAUTH_NEXT_COOKIE);
  response.cookies.delete(OAUTH_PENDING_COOKIE);
  return response;
}

// Interactive Demo OAuth callback (used when Google/Facebook keys aren't configured yet)
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const payload = await request.json();

  const result = await callGateway<ApiSuccessResponse<OAuthCallbackResult>>(
    `/api/v1/auth/oauth/${encodeURIComponent(provider)}/callback`,
    {
      method: 'POST',
      body: payload,
    }
  );

  if (!result.ok) {
    return NextResponse.json(result.body, { status: result.status });
  }

  const callbackData = result.body.data;
  if (callbackData.requiresRoleSelection) {
    const response = NextResponse.json(
      {
        success: true,
        data: {
          requiresRoleSelection: true,
          redirectTo: '/oauth/choose-role',
        },
      },
      { status: 200 }
    );
    attachOAuthTempCookie(
      response,
      OAUTH_PENDING_COOKIE,
      callbackData.onboardingToken
    );
    return response;
  }

  const { user, tokens } = callbackData;
  const redirectTo = sanitizeRelativePath(
    request.cookies.get(OAUTH_NEXT_COOKIE)?.value
  );
  const response = NextResponse.json(
    { success: true, data: { user, redirectTo } },
    { status: 200 }
  );
  attachAuthCookies(response, tokens);
  response.cookies.delete(OAUTH_NEXT_COOKIE);
  response.cookies.delete(OAUTH_PENDING_COOKIE);
  return response;
}
