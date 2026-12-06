import { NextRequest, NextResponse } from 'next/server';
import { callGateway } from '@/lib/bff-client';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ homestayId: string }> }
) {
  const { homestayId } = await context.params;
  const result = await callGateway(
    `/api/v1/reviews/homestay/${encodeURIComponent(homestayId)}`,
    { method: 'GET' }
  );
  return NextResponse.json(result.body, { status: result.status });
}
