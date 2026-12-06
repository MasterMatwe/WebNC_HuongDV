import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function GET(request: NextRequest) {
  return proxyAuthenticatedGateway(request, '/api/v1/homestays/mine', {
    method: 'GET',
  });
}
