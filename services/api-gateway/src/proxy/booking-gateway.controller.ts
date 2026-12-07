import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ProxyService } from './proxy.service';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../common/jwt-auth.guard';
import { encodeHeaderValue } from '../common/header.util';

@Controller('api/v1/bookings')
export class BookingGatewayController {
  constructor(
    @Inject(ProxyService) private readonly proxyService: ProxyService
  ) {}

  @Get('availability')
  async availability(
    @Query('homestayId') homestayId?: string,
    @Query('checkIn') checkIn?: string,
    @Query('checkOut') checkOut?: string
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'booking',
      path: '/bookings/availability',
      method: 'GET',
      query: { homestayId, checkIn, checkOut },
    });
    return res.data;
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  async create(@Body() body: unknown, @Req() req: AuthenticatedRequest) {
    const rawName =
      (typeof req.headers['x-user-name'] === 'string' &&
        req.headers['x-user-name']) ||
      req.user?.username ||
      'Khách đặt phòng';

    const res = await this.proxyService.forward({
      serviceKey: 'booking',
      path: '/bookings',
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

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  async listMyBookings(@Req() req: AuthenticatedRequest) {
    const guestId = req.user?.sub || '';
    const res = await this.proxyService.forward({
      serviceKey: 'booking',
      path: `/bookings/guest/${encodeURIComponent(guestId)}`,
      method: 'GET',
    });
    return res.data;
  }

  @Get('host')
  @UseGuards(JwtAuthGuard)
  async listHostBookings(@Req() req: AuthenticatedRequest) {
    const hostId = req.user?.sub || '';
    const res = await this.proxyService.forward({
      serviceKey: 'booking',
      path: `/bookings/host/${encodeURIComponent(hostId)}`,
      method: 'GET',
    });
    return res.data;
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getBooking(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'booking',
      path: `/bookings/${encodeURIComponent(id)}`,
      method: 'GET',
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AuthenticatedRequest
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'booking',
      path: `/bookings/${encodeURIComponent(id)}/status`,
      method: 'PATCH',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }
}
