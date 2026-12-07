import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const requestId =
      typeof req.headers['x-request-id'] === 'string'
        ? req.headers['x-request-id']
        : undefined;

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();

      // Pass through already-standardized downstream ApiErrorResponse payloads
      if (
        typeof body === 'object' &&
        body !== null &&
        (body as Record<string, unknown>).success === false &&
        'error' in body
      ) {
        response.status(status).json(body);
        return;
      }

      let code = HttpStatus[status] || 'HTTP_ERROR';
      let message = 'Yêu cầu không hợp lệ';
      let details: Record<string, string[]> | undefined;

      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const obj = body as Record<string, unknown>;
        if (typeof obj.code === 'string') code = obj.code;
        if (typeof obj.message === 'string') message = obj.message;
        else if (Array.isArray(obj.message)) message = obj.message.join(', ');
        if (obj.details && typeof obj.details === 'object') {
          details = obj.details as Record<string, string[]>;
        }
      }

      response.status(status).json({
        success: false,
        error: { code, message, ...(details ? { details } : {}) },
        meta: {
          ...(requestId ? { requestId } : {}),
          timestamp: new Date().toISOString(),
        },
      });
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Đã có lỗi xảy ra trên hệ thống, vui lòng thử lại sau',
      },
      meta: {
        ...(requestId ? { requestId } : {}),
        timestamp: new Date().toISOString(),
      },
    });
  }
}
