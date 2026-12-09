import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createBookingSchema,
  updateBookingStatusSchema,
} from '@homestay/shared-validation';
import {
  isPaymentMethod,
  isPaymentStatus,
} from '@homestay/shared-types';
import { BookingService } from './booking.service';

@Controller('bookings')
export class BookingController {
  constructor(
    @Inject(BookingService) private readonly bookingService: BookingService
  ) {}

  @Get('availability')
  async availability(
    @Query('homestayId') homestayId?: string,
    @Query('checkIn') checkIn?: string,
    @Query('checkOut') checkOut?: string
  ) {
    if (!homestayId || !checkIn || !checkOut) {
      throw new BadRequestException(
        'Vui lòng cung cấp đầy đủ homestayId, checkIn và checkOut'
      );
    }

    const data = await this.bookingService.checkAvailability(
      homestayId,
      checkIn,
      checkOut
    );
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('unavailable-homestays')
  async unavailable(
    @Query('checkIn') checkIn?: string,
    @Query('checkOut') checkOut?: string
  ) {
    if (!checkIn || !checkOut) {
      throw new BadRequestException('Thiếu ngày checkIn / checkOut');
    }

    const unavailableHomestayIds =
      await this.bookingService.getUnavailableHomestayIds(checkIn, checkOut);
    return {
      success: true,
      data: { unavailableHomestayIds },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Post()
  async create(
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-name') userName?: string
  ) {
    if (!userId) {
      throw new UnauthorizedException('Vui lòng đăng nhập để đặt phòng');
    }

    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Thông tin đặt phòng chưa hợp lệ',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const booking = await this.bookingService.createBooking(parsed.data, {
      userId,
      userName: decodeURIComponent(userName || 'Khách đặt phòng'),
    });

    return {
      success: true,
      data: { booking },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('guest/:guestId')
  async listByGuest(@Param('guestId') guestId: string) {
    const items = await this.bookingService.listByGuest(guestId);
    return {
      success: true,
      data: { items, total: items.length },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('host/:hostId')
  async listByHost(@Param('hostId') hostId: string) {
    const items = await this.bookingService.listByHost(hostId);
    return {
      success: true,
      data: { items, total: items.length },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('internal/:id/review-eligibility')
  async getReviewEligibility(
    @Param('id') id: string,
    @Query('guestId') guestId?: string,
    @Query('homestayId') homestayId?: string
  ) {
    if (!guestId || !homestayId) {
      throw new BadRequestException('Thiếu thông tin xác minh đánh giá');
    }

    const data = await this.bookingService.getReviewEligibility(
      id,
      guestId,
      homestayId
    );
    return {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get('internal/:id')
  async getInternal(@Param('id') id: string) {
    const booking = await this.bookingService.getById(id);
    return {
      success: true,
      data: { booking },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Patch('internal/:id/payment')
  async syncPayment(
    @Param('id') id: string,
    @Body()
    body: {
      paymentStatus?: unknown;
      paymentMethod?: unknown;
      paymentId?: string;
      paidAt?: string;
      autoConfirm?: boolean;
    }
  ) {
    if (!isPaymentStatus(body?.paymentStatus)) {
      throw new BadRequestException('Trạng thái thanh toán không hợp lệ');
    }

    const booking = await this.bookingService.syncPaymentStatus(id, {
      paymentStatus: body.paymentStatus,
      paymentMethod: isPaymentMethod(body.paymentMethod)
        ? body.paymentMethod
        : undefined,
      paymentId: typeof body.paymentId === 'string' ? body.paymentId : undefined,
      paidAt: typeof body.paidAt === 'string' ? body.paidAt : undefined,
      autoConfirm: Boolean(body.autoConfirm),
    });

    return {
      success: true,
      data: { booking },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Get(':id')
  async getOne(
    @Param('id') id: string,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const booking = await this.bookingService.getById(id, { userId, role });
    return {
      success: true,
      data: { booking },
      meta: { timestamp: new Date().toISOString() },
    };
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-user-id') userId?: string,
    @Headers('x-user-role') role?: string
  ) {
    if (!userId || !role) {
      throw new UnauthorizedException('Vui lòng đăng nhập');
    }

    const parsed = updateBookingStatusSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Trạng thái cập nhật không hợp lệ',
      });
    }

    const booking = await this.bookingService.updateStatus(
      id,
      parsed.data.status,
      { userId, role }
    );

    return {
      success: true,
      data: { booking },
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
