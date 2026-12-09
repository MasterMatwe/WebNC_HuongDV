import { NextRequest, NextResponse } from 'next/server';
import { ApiSuccessResponse, AuthSuccessPayload } from '@homestay/shared-types';
import {
  ACCESS_TOKEN_COOKIE,
  attachAuthCookies,
  REFRESH_TOKEN_COOKIE,
} from './cookies';

const API_GATEWAY_URL =
  process.env.API_GATEWAY_URL || 'http://localhost:4000';

// Coalesce concurrent refresh requests sharing the same refreshToken so
// parallel API calls on a page (e.g. Promise.all) never race and revoke each other.
const inFlightRefreshes = new Map<
  string,
  Promise<AuthSuccessPayload['tokens'] | null>
>();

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
    timeoutMs?: number;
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
      signal: AbortSignal.timeout(options.timeoutMs ?? 12_000),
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
            'Không thể kết nối tới máy chủ xử lý. Vui lòng thử lại sau giây lát.',
        },
      } as T,
    };
  }
}

async function refreshTokensCoalesced(
  refreshToken: string
): Promise<AuthSuccessPayload['tokens'] | null> {
  const existing = inFlightRefreshes.get(refreshToken);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    const refreshed = await callGateway<ApiSuccessResponse<AuthSuccessPayload>>(
      '/api/v1/auth/refresh',
      { method: 'POST', body: { refreshToken } }
    );
    if (refreshed.ok && refreshed.body?.data?.tokens) {
      return refreshed.body.data.tokens;
    }
    return null;
  })().finally(() => {
    inFlightRefreshes.delete(refreshToken);
  });

  inFlightRefreshes.set(refreshToken, promise);
  return promise;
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
    refreshedTokens = await refreshTokensCoalesced(refreshToken);
    if (refreshedTokens) {
      accessToken = refreshedTokens.accessToken;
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
    refreshedTokens = await refreshTokensCoalesced(refreshToken);
    if (refreshedTokens) {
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
