import { NextRequest } from 'next/server';
import { proxyAuthenticatedGateway } from '@/lib/bff-client';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  return proxyAuthenticatedGateway(
    request,
    `/api/v1/payments/${encodeURIComponent(id)}/sandbox-confirm`,
    { method: 'POST', body }
  );
}
