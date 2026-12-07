import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ bookingId: string }> }
) {
  const { bookingId } = await context.params;
  return proxyAuthenticatedGateway(
    request,
    `/api/v1/payments/booking/${encodeURIComponent(bookingId)}`,
    { method: 'GET' }
  );
}
