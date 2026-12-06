import { NextResponse } from 'next/server';
import { callGateway } from '@/lib/bff-client';

export async function GET() {
  const result = await callGateway('/api/v1/auth/providers', { method: 'GET' });
  return NextResponse.json(result.body, { status: result.status });
}
