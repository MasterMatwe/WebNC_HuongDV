import { NextRequest, NextResponse } from 'next/server';
import { ApiSuccessResponse, AuthSuccessPayload } from '@homestay/shared-types';
import { callGateway } from '@/lib/bff-client';
import { attachAuthCookies } from '@/lib/cookies';

export async function POST(request: NextRequest) {
  const payload = await request.json();

  const result = await callGateway<ApiSuccessResponse<AuthSuccessPayload>>(
    '/api/v1/auth/register',
    { method: 'POST', body: payload }
  );

  if (!result.ok) {
    return NextResponse.json(result.body, { status: result.status });
  }

  const { user, tokens } = result.body.data;
  const response = NextResponse.json(
    { success: true, data: { user } },
    { status: 201 }
  );
  attachAuthCookies(response, tokens);
  return response;
}
