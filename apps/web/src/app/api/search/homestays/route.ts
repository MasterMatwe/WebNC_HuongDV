import { NextRequest, NextResponse } from 'next/server';
import { callGateway } from '@/lib/bff-client';

export async function GET(request: NextRequest) {
  const qs = request.nextUrl.searchParams.toString();
  const path = qs ? `/api/v1/search/homestays?${qs}` : '/api/v1/search/homestays';
  const result = await callGateway(path, { method: 'GET' });
  return NextResponse.json(result.body, { status: result.status });
}
