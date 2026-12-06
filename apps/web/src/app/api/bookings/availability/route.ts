import { NextRequest, NextResponse } from 'next/server';
import { callGateway } from '@/lib/bff-client';

export async function GET(request: NextRequest) {
  const qs = request.nextUrl.searchParams.toString();
  const result = await callGateway(`/api/v1/bookings/availability?${qs}`, {
    method: 'GET',
  });
  return NextResponse.json(result.body, { status: result.status });
}
