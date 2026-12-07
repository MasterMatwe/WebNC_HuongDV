import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  confirmSandboxPaymentSchema,
  createPaymentIntentSchema,
  refundPaymentSchema,
} from '@homestay/shared-validation';
import { PaymentService } from './payment.service';

@Controller('payments')
export class PaymentController {
  constructor(
    @Inject(PaymentService) private readonly paymentService: PaymentService
  ) {}

  @Post('intent')
  async createIntent(
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập để thanh toán');
    }

    const parsed = createPaymentIntentSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Thông tin khởi tạo thanh toán chưa hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const payment = await this.paymentService.createOrUpdateIntent(
      parsed.data,
      { userId, role }
    );

    return {
      success: true,
      data: { payment },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post(':id/sandbox-confirm')
  async confirmSandbox(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const parsed = confirmSandboxPaymentSchema.safeParse(body || {});
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu xác nhận thanh toán không hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const payment = await this.paymentService.confirmSandboxPayment(
      id,
      parsed.data,
      { userId, role }
    );

    return {
      success: true,
      data: { payment },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post(':id/collect-cash')
  async collectCash(
    @Param('id') id: string,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const payment = await this.paymentService.collectCashPayment(id, {
      userId,
      role,
    });

    return {
      success: true,
      data: { payment },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('booking/:bookingId/refund')
  async refundForBooking(
    @Param('bookingId') bookingId: string,
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const parsed = refundPaymentSchema.safeParse(body || {});
    const payment = await this.paymentService.refundByBookingId(
      bookingId,
      parsed.success ? parsed.data.reason : undefined,
      { userId, role }
    );

    return {
      success: true,
      data: { payment },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post('internal/booking/:bookingId/refund')
  async internalRefundForBooking(
    @Param('bookingId') bookingId: string,
    @Body() body: unknown
  ) {
    const parsed = refundPaymentSchema.safeParse(body || {});
    const payment = await this.paymentService.refundByBookingId(
      bookingId,
      parsed.success ? parsed.data.reason : undefined,
      { userId: 'system', role: 'ADMIN', isInternal: true }
    );

    return {
      success: true,
      data: { payment },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('booking/:bookingId')
  async getByBooking(
    @Param('bookingId') bookingId: string,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const payment = await this.paymentService.getByBookingId(bookingId, {
      userId,
      role,
    });

    return {
      success: true,
      data: { payment },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('guest/:guestId')
  async listByGuest(@Param('guestId') guestId: string) {
    const items = await this.paymentService.listByGuest(guestId);
    return {
      success: true,
      data: { items, total: items.length },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('host/:hostId')
  async listByHost(@Param('hostId') hostId: string) {
    const { items, summary } = await this.paymentService.listByHost(hostId);
    return {
      success: true,
      data: { items, total: items.length, summary },
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
