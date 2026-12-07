import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ bookingId: string }> }
) {
  const { bookingId } = await context.params;
  const body = await request.json().catch(() => ({}));
  return proxyAuthenticatedGateway(
    request,
    `/api/v1/payments/booking/${encodeURIComponent(bookingId)}/refund`,
    { method: 'POST', body }
  );
}
