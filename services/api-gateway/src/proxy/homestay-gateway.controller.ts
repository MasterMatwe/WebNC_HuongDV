import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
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

@Controller('api/v1/homestays')
export class HomestayGatewayController {
  constructor(
    @Inject(ProxyService) private readonly proxyService: ProxyService
  ) {}

  @Get()
  async list() {
    const res = await this.proxyService.forward({
      serviceKey: 'homestay',
      path: '/homestays',
      method: 'GET',
    });
    return res.data;
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  async listMine(@Req() req: AuthenticatedRequest) {
    const hostId = req.user?.sub || '';
    const res = await this.proxyService.forward({
      serviceKey: 'homestay',
      path: `/homestays/host/${encodeURIComponent(hostId)}`,
      method: 'GET',
    });
    return res.data;
  }

  @Get(':idOrSlug')
  async detail(@Param('idOrSlug') idOrSlug: string) {
    const res = await this.proxyService.forward({
      serviceKey: 'homestay',
      path: `/homestays/${encodeURIComponent(idOrSlug)}`,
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
      'Chủ Homestay';

    const res = await this.proxyService.forward({
      serviceKey: 'homestay',
      path: '/homestays',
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

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AuthenticatedRequest
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'homestay',
      path: `/homestays/${encodeURIComponent(id)}`,
      method: 'PATCH',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const res = await this.proxyService.forward({
      serviceKey: 'homestay',
      path: `/homestays/${encodeURIComponent(id)}`,
      method: 'DELETE',
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }
}
