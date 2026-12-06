import { NextRequest, NextResponse } from 'next/server';
import { callGateway, proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function GET() {
  const result = await callGateway('/api/v1/homestays', { method: 'GET' });
  return NextResponse.json(result.body, { status: result.status });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const userName = request.headers.get('x-user-name') || undefined;
  return proxyAuthenticatedGateway(request, '/api/v1/homestays', {
    method: 'POST',
    body,
    headers: userName ? { 'x-user-name': userName } : undefined,
  });
}
