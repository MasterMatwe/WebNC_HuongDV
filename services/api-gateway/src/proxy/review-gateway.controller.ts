import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ProxyService } from './proxy.service';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../common/jwt-auth.guard';
import { encodeHeaderValue } from '../common/header.util';

@Controller('api/v1/reviews')
export class ReviewGatewayController {
  constructor(
    @Inject(ProxyService) private readonly proxyService: ProxyService
  ) {}

  @Get('homestay/:homestayId')
  async listByHomestay(@Param('homestayId') homestayId: string) {
    const res = await this.proxyService.forward({
      serviceKey: 'review',
      path: `/reviews/homestay/${encodeURIComponent(homestayId)}`,
      method: 'GET',
    });
    return res.data;
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() body: unknown, @Req() req: AuthenticatedRequest) {
    const rawName =
      (typeof req.headers['x-user-name'] === 'string' &&
        req.headers['x-user-name']) ||
      req.user?.username ||
      'Khách lưu trú';

    const res = await this.proxyService.forward({
      serviceKey: 'review',
      path: '/reviews',
      method: 'POST',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
        'x-user-name': encodeHeaderValue(rawName),
      },
    });
    return res.data;
  }

  @Post(':id/reply')
  @UseGuards(JwtAuthGuard)
  async reply(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AuthenticatedRequest
  ) {
    const rawName =
      (typeof req.headers['x-user-name'] === 'string' &&
        req.headers['x-user-name']) ||
      req.user?.username ||
      'Chủ Homestay';

    const res = await this.proxyService.forward({
      serviceKey: 'review',
      path: `/reviews/${encodeURIComponent(id)}/reply`,
      method: 'POST',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
        'x-user-name': encodeHeaderValue(rawName),
      },
    });
    return res.data;
  }
}
