import {
  Injectable,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { getServiceBaseUrl } from '../config/service-registry';

export interface ForwardRequestOptions {
  serviceKey: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | undefined>;
  headers?: Record<string, string | undefined>;
  timeoutMs?: number;
}

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);

  async forward<T = unknown>(options: ForwardRequestOptions): Promise<{
    status: number;
    data: T;
  }> {
    const baseUrl = getServiceBaseUrl(options.serviceKey);
    const url = new URL(options.path, baseUrl);

    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value !== undefined && value !== '') {
          url.searchParams.set(key, value);
        }
      }
    }

    const requestId = options.headers?.['x-request-id'] || randomUUID();
    const forwardHeaders: Record<string, string> = {
      'content-type': 'application/json',
      'x-request-id': requestId,
    };

    if (options.headers) {
      for (const [k, v] of Object.entries(options.headers)) {
        if (v !== undefined) {
          forwardHeaders[k] = v;
        }
      }
    }

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? 8000
    );

    try {
      const response = await fetch(url.toString(), {
        method: options.method,
        headers: forwardHeaders,
        body:
          options.body !== undefined && options.method !== 'GET'
            ? JSON.stringify(options.body)
            : undefined,
        signal: controller.signal,
      });

      const text = await response.text();
      let parsed: unknown = null;
      try {
        parsed = text ? JSON.parse(text) : null;
      } catch {
        parsed = { raw: text };
      }

      if (!response.ok) {
        throw new HttpException(
          parsed || {
            success: false,
            error: {
              code: 'DOWNSTREAM_ERROR',
              message: 'Yêu cầu tới dịch vụ xử lý không thành công',
            },
          },
          response.status
        );
      }

      return {
        status: response.status,
        data: parsed as T,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const causeMsg =
        error instanceof Error && 'cause' in error && error.cause
          ? ` (cause: ${String(error.cause)})`
          : '';

      this.logger.error(
        `Failed to reach service "${options.serviceKey}" at ${url.toString()}: ${
          error instanceof Error ? error.message : String(error)
        }${causeMsg}`
      );

      throw new HttpException(
        {
          success: false,
          error: {
            code: 'SERVICE_UNAVAILABLE',
            message: `Dịch vụ ${options.serviceKey}-service tạm thời không phản hồi. Vui lòng thử lại sau.`,
          },
          meta: {
            requestId,
            timestamp: new Date().toISOString(),
          },
        },
        HttpStatus.SERVICE_UNAVAILABLE
      );
    } finally {
      clearTimeout(timeout);
    }
  }
}
