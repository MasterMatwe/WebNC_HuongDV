import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function GET(request: NextRequest) {
  return proxyAuthenticatedGateway(request, '/api/v1/chat/conversations', {
    method: 'GET',
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const userName = request.headers.get('x-user-name') || undefined;
  return proxyAuthenticatedGateway(request, '/api/v1/chat/conversations', {
    method: 'POST',
    body,
    headers: userName ? { 'x-user-name': userName } : undefined,
  });
}
