import { Controller, Get, Inject, Req, UseGuards } from '@nestjs/common';
import { ProxyService } from './proxy.service';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../common/jwt-auth.guard';
import { AdminGuard } from '../common/admin.guard';

@Controller('api/v1/admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminGatewayController {
  constructor(
    @Inject(ProxyService) private readonly proxyService: ProxyService
  ) {}

  @Get('users')
  async listUsers(@Req() req: AuthenticatedRequest) {
    const res = await this.proxyService.forward({
      serviceKey: 'auth',
      path: '/auth/admin/users',
      method: 'GET',
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }
}
