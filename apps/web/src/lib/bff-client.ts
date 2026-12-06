import { NextRequest, NextResponse } from 'next/server';
import { ApiSuccessResponse, AuthSuccessPayload } from '@homestay/shared-types';
import {
  ACCESS_TOKEN_COOKIE,
  attachAuthCookies,
  REFRESH_TOKEN_COOKIE,
} from './cookies';

const API_GATEWAY_URL =
  process.env.API_GATEWAY_URL || 'http://localhost:4000';

export interface GatewayFetchResult<T = unknown> {
  ok: boolean;
  status: number;
  body: T;
}

export async function callGateway<T = unknown>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    accessToken?: string;
    headers?: Record<string, string | undefined>;
  } = {}
): Promise<GatewayFetchResult<T>> {
  const url = `${API_GATEWAY_URL}${path}`;
  const headers: Record<string, string> = {
    'content-type': 'application/json',
  };

  if (options.accessToken) {
    headers.authorization = `Bearer ${options.accessToken}`;
  }

  if (options.headers) {
    for (const [k, v] of Object.entries(options.headers)) {
      if (v !== undefined) headers[k] = v;
    }
  }

  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
    });

    const text = await response.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = { raw: text };
    }

    return {
      ok: response.ok,
      status: response.status,
      body: parsed as T,
    };
  } catch {
    return {
      ok: false,
      status: 503,
      body: {
        success: false,
        error: {
          code: 'GATEWAY_UNAVAILABLE',
          message:
            'Không thể kết nối tới API Gateway. Vui lòng đảm bảo các microservice đang chạy.',
        },
      } as T,
    };
  }
}

export async function proxyAuthenticatedGateway(
  request: NextRequest,
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    headers?: Record<string, string | undefined>;
  } = {}
): Promise<NextResponse> {
  let accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  let refreshedTokens: AuthSuccessPayload['tokens'] | null = null;

  if (!accessToken && refreshToken) {
    const refreshed = await callGateway<ApiSuccessResponse<AuthSuccessPayload>>(
      '/api/v1/auth/refresh',
      { method: 'POST', body: { refreshToken } }
    );
    if (refreshed.ok) {
      accessToken = refreshed.body.data.tokens.accessToken;
      refreshedTokens = refreshed.body.data.tokens;
    }
  }

  if (!accessToken) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Vui lòng đăng nhập để tiếp tục' },
      },
      { status: 401 }
    );
  }

  let result = await callGateway(path, {
    ...options,
    accessToken,
  });

  if (result.status === 401 && refreshToken && !refreshedTokens) {
    const refreshed = await callGateway<ApiSuccessResponse<AuthSuccessPayload>>(
      '/api/v1/auth/refresh',
      { method: 'POST', body: { refreshToken } }
    );
    if (refreshed.ok) {
      refreshedTokens = refreshed.body.data.tokens;
      result = await callGateway(path, {
        ...options,
        accessToken: refreshedTokens.accessToken,
      });
    }
  }

  const response = NextResponse.json(result.body, { status: result.status });
  if (refreshedTokens) {
    attachAuthCookies(response, refreshedTokens);
  }
  return response;
}
