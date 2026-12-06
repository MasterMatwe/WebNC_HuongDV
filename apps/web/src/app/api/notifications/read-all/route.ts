import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function PATCH(request: NextRequest) {
  return proxyAuthenticatedGateway(request, '/api/v1/notifications/read-all', {
    method: 'PATCH',
  });
}
