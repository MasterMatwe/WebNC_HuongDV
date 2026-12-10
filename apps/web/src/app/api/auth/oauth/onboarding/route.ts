import { NextRequest, NextResponse } from 'next/server';
import {
  ApiSuccessResponse,
  AuthSuccessPayload,
  OAuthPendingProfile,
} from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';
import {
  attachAuthCookies,
  OAUTH_NEXT_COOKIE,
  OAUTH_PENDING_COOKIE,
  sanitizeRelativePath,
} from '@/lib/cookies';

export async function GET(request: NextRequest) {
  const onboardingToken = request.cookies.get(OAUTH_PENDING_COOKIE)?.value;
  if (!onboardingToken) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'ONBOARDING_EXPIRED',
          message: 'Phiên chọn vai trò đã hết hạn, vui lòng đăng nhập lại.',
        },
      },
      { status: 401 }
    );
  }

  const result = await callGateway<
    ApiSuccessResponse<{ profile: OAuthPendingProfile }>
  >('/api/v1/auth/oauth/onboarding/inspect', {
    method: 'POST',
    body: { onboardingToken },
  });

  if (!result.ok) {
    const response = NextResponse.json(result.body, { status: result.status });
    response.cookies.delete(OAUTH_PENDING_COOKIE);
    return response;
  }

  return NextResponse.json(
    { success: true, data: { profile: result.body.data.profile } },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  const onboardingToken = request.cookies.get(OAUTH_PENDING_COOKIE)?.value;
  if (!onboardingToken) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'ONBOARDING_EXPIRED',
          message: 'Phiên chọn vai trò đã hết hạn, vui lòng đăng nhập lại.',
        },
      },
      { status: 401 }
    );
  }

  let body: { role?: unknown } = {};
  try {
    body = (await request.json()) as { role?: unknown };
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INVALID_BODY',
          message: 'Dữ liệu gửi lên không hợp lệ.',
        },
      },
      { status: 400 }
    );
  }

  const result = await callGateway<ApiSuccessResponse<AuthSuccessPayload>>(
    '/api/v1/auth/oauth/onboarding/complete',
    {
      method: 'POST',
      body: {
        onboardingToken,
        role: body.role,
      },
    }
  );

  if (!result.ok) {
    const response = NextResponse.json(result.body, { status: result.status });
    if (result.status === 401) {
      response.cookies.delete(OAUTH_PENDING_COOKIE);
    }
    return response;
  }

  const { user, tokens } = result.body.data;
  const redirectTo = sanitizeRelativePath(
    request.cookies.get(OAUTH_NEXT_COOKIE)?.value
  );
  const response = NextResponse.json(
    { success: true, data: { user, redirectTo } },
    { status: 200 }
  );
  attachAuthCookies(response, tokens);
  response.cookies.delete(OAUTH_PENDING_COOKIE);
  response.cookies.delete(OAUTH_NEXT_COOKIE);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true }, { status: 200 });
  response.cookies.delete(OAUTH_PENDING_COOKIE);
  response.cookies.delete(OAUTH_NEXT_COOKIE);
  return response;
}
