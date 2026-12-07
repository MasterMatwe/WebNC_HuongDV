import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/**
 * Global NestJS Interceptor that attaches a correlation ID (x-request-id)
 * to every response and records structured request duration metrics.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const existingId = req.headers['x-request-id'];
    const requestId =
      typeof existingId === 'string' && existingId.trim()
        ? existingId.trim()
        : randomUUID();

    req.headers['x-request-id'] = requestId;
    res.setHeader('x-request-id', requestId);

    const startedAt = Date.now();
    const { method, originalUrl } = req;

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startedAt;
          this.logger.log(
            `${method} ${originalUrl} -> ${res.statusCode} (${durationMs}ms) [reqId=${requestId.slice(0, 8)}]`
          );
        },
        error: (err: { getStatus?: () => number }) => {
          const durationMs = Date.now() - startedAt;
          const status =
            typeof err?.getStatus === 'function' ? err.getStatus() : 500;
          this.logger.warn(
            `${method} ${originalUrl} -> ${status} (${durationMs}ms) [reqId=${requestId.slice(0, 8)}]`
          );
        },
      })
    );
  }
}
