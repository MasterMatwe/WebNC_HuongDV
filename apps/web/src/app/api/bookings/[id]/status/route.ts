import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();
  return proxyAuthenticatedGateway(
    request,
    `/api/v1/bookings/${encodeURIComponent(id)}/status`,
    { method: 'PATCH', body }
  );
}
