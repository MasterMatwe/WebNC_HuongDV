import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import type { Request } from 'express';
import { JwtUserPayload } from '@homestay/shared-types';

export interface AuthenticatedRequest extends Request {
  user?: JwtUserPayload;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly accessSecret =
    process.env.JWT_ACCESS_SECRET ||
    'homestay-dev-access-secret-change-in-prod-32chars';

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Vui lòng đăng nhập để tiếp tục');
    }

    const token = authHeader.slice(7).trim();
    try {
      const payload = jwt.verify(token, this.accessSecret) as JwtUserPayload;
      if (payload.type !== 'access') {
        throw new UnauthorizedException('Access token không hợp lệ');
      }
      req.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException(
        'Phiên đăng nhập đã hết hạn hoặc không hợp lệ'
      );
    }
  }
}
