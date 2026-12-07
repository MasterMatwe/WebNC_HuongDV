import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyAuthenticatedGateway(
    request,
    `/api/v1/bookings/${encodeURIComponent(id)}`,
    { method: 'GET' }
  );
}
