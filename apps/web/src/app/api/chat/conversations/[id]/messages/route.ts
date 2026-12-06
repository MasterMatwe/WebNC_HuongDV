import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyAuthenticatedGateway(
    request,
    `/api/v1/chat/conversations/${encodeURIComponent(id)}/messages`,
    { method: 'GET' }
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();
  const userName = request.headers.get('x-user-name') || undefined;
  return proxyAuthenticatedGateway(
    request,
    `/api/v1/chat/conversations/${encodeURIComponent(id)}/messages`,
    {
      method: 'POST',
      body,
      headers: userName ? { 'x-user-name': userName } : undefined,
    }
  );
}
