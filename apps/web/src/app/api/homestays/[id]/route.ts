import { NextRequest, NextResponse } from 'next/server';
import { callGateway, proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await callGateway(
    `/api/v1/homestays/${encodeURIComponent(id)}`,
    { method: 'GET' }
  );
  return NextResponse.json(result.body, { status: result.status });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyAuthenticatedGateway(
    request,
    `/api/v1/homestays/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
}
