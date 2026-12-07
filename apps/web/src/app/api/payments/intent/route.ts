import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function POST(request: NextRequest) {
  const body = await request.json();
  return proxyAuthenticatedGateway(request, '/api/v1/payments/intent', {
    method: 'POST',
    body,
  });
}
