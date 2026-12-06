import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthenticatedRequest } from './jwt-auth.guard';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.user || req.user.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Chỉ tài khoản Quản trị viên (ADMIN) mới có quyền truy cập khu vực này'
      );
    }
    return true;
  }
}
