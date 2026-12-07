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
import { Throttle } from '@nestjs/throttler';
import { ProxyService } from './proxy.service';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../common/jwt-auth.guard';

@Controller('api/v1/payments')
@UseGuards(JwtAuthGuard)
export class PaymentGatewayController {
  constructor(
    @Inject(ProxyService) private readonly proxyService: ProxyService
  ) {}

  @Post('intent')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async createIntent(
    @Body() body: unknown,
    @Req() req: AuthenticatedRequest
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'payment',
      path: '/payments/intent',
      method: 'POST',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }

  @Post(':id/sandbox-confirm')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  async confirmSandbox(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AuthenticatedRequest
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'payment',
      path: `/payments/${encodeURIComponent(id)}/sandbox-confirm`,
      method: 'POST',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }

  @Post(':id/collect-cash')
  async collectCash(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'payment',
      path: `/payments/${encodeURIComponent(id)}/collect-cash`,
      method: 'POST',
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }

  @Post('booking/:bookingId/refund')
  async refundBooking(
    @Param('bookingId') bookingId: string,
    @Body() body: unknown,
    @Req() req: AuthenticatedRequest
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'payment',
      path: `/payments/booking/${encodeURIComponent(bookingId)}/refund`,
      method: 'POST',
      body,
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }

  @Get('booking/:bookingId')
  async getByBooking(
    @Param('bookingId') bookingId: string,
    @Req() req: AuthenticatedRequest
  ) {
    const res = await this.proxyService.forward({
      serviceKey: 'payment',
      path: `/payments/booking/${encodeURIComponent(bookingId)}`,
      method: 'GET',
      headers: {
        'x-user-id': req.user?.sub,
        'x-user-role': req.user?.role,
      },
    });
    return res.data;
  }

  @Get('mine')
  async listMyPayments(@Req() req: AuthenticatedRequest) {
    const guestId = req.user?.sub || '';
    const res = await this.proxyService.forward({
      serviceKey: 'payment',
      path: `/payments/guest/${encodeURIComponent(guestId)}`,
      method: 'GET',
    });
    return res.data;
  }

  @Get('host')
  async listHostPayments(@Req() req: AuthenticatedRequest) {
    const hostId = req.user?.sub || '';
    const res = await this.proxyService.forward({
      serviceKey: 'payment',
      path: `/payments/host/${encodeURIComponent(hostId)}`,
      method: 'GET',
    });
    return res.data;
  }
}
