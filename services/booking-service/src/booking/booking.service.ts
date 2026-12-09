import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  AvailabilityCheckResponse,
  Booking,
  BookingStatus,
  Homestay,
  PaymentMethod,
  PaymentStatus,
  PriceBreakdown,
} from '@homestay/shared-types';
import { CreateBookingInput } from '@homestay/shared-validation';
import {
  BOOKING_REPOSITORY,
  IBookingRepository,
} from './repositories/booking.repository.interface';
import { BOOKING_LOCK, IBookingLock } from './locks/booking-lock.service';

function formatIsoToDMY(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : isoDate;
}

function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA < endB && startB < endA;
}

function getTodayVietnamIsoDate(): string {
  // Compute current calendar date in UTC+7 (Vietnam timezone)
  const vnTime = new Date(Date.now() + 7 * 3_600_000);
  return vnTime.toISOString().slice(0, 10);
}

function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    throw new BadRequestException(
      'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm'
    );
  }
  const nights = Math.round((end - start) / 86_400_000);
  if (nights > 60) {
    throw new BadRequestException('Thời gian lưu trú tối đa mỗi đơn là 60 đêm');
  }
  return nights;
}

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);
  private readonly homestayServiceUrl =
    process.env.HOMESTAY_SERVICE_URL || 'http://localhost:4002';
  private readonly commServiceUrl =
    process.env.COMMUNICATION_SERVICE_URL || 'http://localhost:4006';
  private readonly paymentServiceUrl =
    process.env.PAYMENT_SERVICE_URL || 'http://localhost:4007';

  constructor(
    @Inject(BOOKING_REPOSITORY) private readonly repo: IBookingRepository,
    @Inject(BOOKING_LOCK) private readonly lock: IBookingLock
  ) {}

  async checkAvailability(
    homestayId: string,
    checkIn: string,
    checkOut: string
  ): Promise<AvailabilityCheckResponse> {
    const nights = calculateNights(checkIn, checkOut);
    const homestay = await this.fetchHomestay(homestayId);
    const activeBookings = await this.repo.findActiveByHomestayId(homestay.id);

    const conflicts = activeBookings.filter((b) =>
      rangesOverlap(checkIn, checkOut, b.checkIn, b.checkOut)
    );

    const pricing = this.calculatePricing(homestay, nights);

    if (conflicts.length > 0) {
      return {
        homestayId: homestay.id,
        checkIn,
        checkOut,
        available: false,
        reason: 'Homestay đã có khách đặt trong khoảng ngày này',
        conflictingRanges: conflicts.map((c) => ({
          checkIn: c.checkIn,
          checkOut: c.checkOut,
        })),
        pricing,
      };
    }

    return {
      homestayId: homestay.id,
      checkIn,
      checkOut,
      available: true,
      pricing,
    };
  }

  async getUnavailableHomestayIds(
    checkIn: string,
    checkOut: string
  ): Promise<string[]> {
    calculateNights(checkIn, checkOut);
    const allActive = await this.repo.findAllActive();
    const unavailable = new Set<string>();

    for (const b of allActive) {
      if (rangesOverlap(checkIn, checkOut, b.checkIn, b.checkOut)) {
        unavailable.add(b.homestayId);
      }
    }

    return Array.from(unavailable);
  }

  async createBooking(
    input: CreateBookingInput,
    guest: { userId: string; userName: string }
  ): Promise<Booking> {
    const nights = calculateNights(input.checkIn, input.checkOut);
    if (input.checkIn < getTodayVietnamIsoDate()) {
      throw new BadRequestException(
        'Ngày nhận phòng không thể ở trong quá khứ'
      );
    }
    const homestay = await this.fetchHomestay(input.homestayId);

    if (input.guests > homestay.maxGuests) {
      throw new BadRequestException(
        `Homestay này chỉ đón tối đa ${homestay.maxGuests} khách`
      );
    }

    return this.lock.withLock(`homestay:${homestay.id}`, async () => {
      const existing = await this.repo.findActiveByHomestayId(homestay.id);
      const hasConflict = existing.some((b) =>
        rangesOverlap(input.checkIn, input.checkOut, b.checkIn, b.checkOut)
      );

      if (hasConflict) {
        throw new ConflictException(
          'Khoảng ngày bạn chọn vừa có người đặt trước. Vui lòng chọn ngày khác.'
        );
      }

      const now = new Date().toISOString();
      const shortCode = randomUUID().slice(0, 6).toUpperCase();
      const booking: Booking = {
        id: `bkg_${randomUUID().slice(0, 12)}`,
        bookingCode: `AS-${new Date().getFullYear()}-${shortCode}`,
        homestayId: homestay.id,
        homestayTitle: homestay.title,
        homestayCity: homestay.city,
        homestayGradient: homestay.coverGradient,
        hostId: homestay.hostId,
        guestId: guest.userId,
        guestName: guest.userName,
        guestPhone: input.guestPhone.trim(),
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        checkInTime: input.checkInTime.trim(),
        guests: input.guests,
        note: input.note?.trim() || undefined,
        status: 'PENDING',
        paymentStatus: 'UNPAID',
        pricing: this.calculatePricing(homestay, nights),
        createdAt: now,
        updatedAt: now,
      };

      const saved = await this.repo.create(booking);
      this.logger.log(
        `[EVENT EMITTED] booking.reservation.created -> code=${saved.bookingCode} homestay=${saved.homestayId} (${saved.checkIn}..${saved.checkOut})`
      );

      await this.pushNotification({
        userId: saved.hostId,
        type: 'BOOKING_CREATED',
        title: `Đơn đặt phòng mới ${saved.bookingCode}`,
        message: `${saved.guestName} (${saved.guestPhone}) vừa đặt ${saved.homestayTitle} (${formatIsoToDMY(saved.checkIn)} lúc ${saved.checkInTime} → ${formatIsoToDMY(saved.checkOut)}, ${saved.guests} khách).`,
        link: '/bookings',
      });

      return saved;
    });
  }

  async listByGuest(guestId: string): Promise<Booking[]> {
    return this.repo.findByGuestId(guestId);
  }

  async listByHost(hostId: string): Promise<Booking[]> {
    return this.repo.findByHostId(hostId);
  }

  async getById(
    bookingId: string,
    actor?: { userId: string; role: string }
  ): Promise<Booking> {
    const booking = await this.repo.findById(bookingId);
    if (!booking) {
      throw new NotFoundException('Không tìm thấy đơn đặt phòng này');
    }

    if (
      actor &&
      booking.guestId !== actor.userId &&
      booking.hostId !== actor.userId &&
      actor.role !== 'ADMIN'
    ) {
      throw new ForbiddenException('Bạn không có quyền xem đơn đặt phòng này');
    }

    return booking;
  }

  async syncPaymentStatus(
    bookingId: string,
    payload: {
      paymentStatus: PaymentStatus;
      paymentMethod?: PaymentMethod;
      paymentId?: string;
      paidAt?: string;
      autoConfirm?: boolean;
    }
  ): Promise<Booking> {
    const booking = await this.repo.findById(bookingId);
    if (!booking) {
      throw new NotFoundException('Không tìm thấy đơn đặt phòng này');
    }

    const nextBookingStatus =
      payload.autoConfirm && booking.status === 'PENDING'
        ? 'CONFIRMED'
        : booking.status;

    const updated = await this.repo.updatePayment(bookingId, {
      paymentStatus: payload.paymentStatus,
      paymentMethod: payload.paymentMethod,
      paymentId: payload.paymentId,
      paidAt: payload.paidAt,
      status: nextBookingStatus,
    });

    if (!updated) {
      throw new NotFoundException('Không thể cập nhật trạng thái thanh toán');
    }

    return updated;
  }

  async updateStatus(
    bookingId: string,
    status: BookingStatus,
    actor: { userId: string; role: string }
  ): Promise<Booking> {
    const booking = await this.repo.findById(bookingId);
    if (!booking) {
      throw new NotFoundException('Không tìm thấy đơn đặt phòng này');
    }

    const isGuestOwner = booking.guestId === actor.userId;
    const isHostOwner = booking.hostId === actor.userId;
    const isAdmin = actor.role === 'ADMIN';

    if (!isGuestOwner && !isHostOwner && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền cập nhật đơn đặt phòng này');
    }

    if (status === 'CONFIRMED' || status === 'COMPLETED') {
      if (!isHostOwner && !isAdmin) {
        throw new ForbiddenException(
          'Chỉ Chủ Homestay mới có quyền xác nhận hoặc hoàn tất đơn đặt phòng'
        );
      }
    }

    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('Đơn đặt phòng này đã bị hủy trước đó');
    }

    if (booking.status === 'COMPLETED') {
      throw new BadRequestException(
        'Đơn đặt phòng đã hoàn tất nên không thể thay đổi trạng thái'
      );
    }

    const updated = await this.repo.updateStatus(bookingId, status);
    if (!updated) {
      throw new NotFoundException('Không thể cập nhật trạng thái đơn đặt phòng');
    }

    this.logger.log(
      `[EVENT EMITTED] booking.status.updated -> code=${updated.bookingCode} status=${updated.status}`
    );

    if (status === 'CONFIRMED') {
      await this.pushNotification({
        userId: updated.guestId,
        type: 'BOOKING_CONFIRMED',
        title: `Đơn ${updated.bookingCode} đã được xác nhận`,
        message: `Chủ homestay đã xác nhận lịch nghỉ tại ${updated.homestayTitle} (${formatIsoToDMY(updated.checkIn)} → ${formatIsoToDMY(updated.checkOut)}).`,
        link: '/bookings',
      });
    } else if (status === 'CANCELLED') {
      const targetUserId =
        actor.userId === updated.guestId ? updated.hostId : updated.guestId;
      await this.pushNotification({
        userId: targetUserId,
        type: 'BOOKING_CANCELLED',
        title: `Đơn đặt phòng ${updated.bookingCode} đã bị hủy`,
        message: `Đơn lưu trú tại ${updated.homestayTitle} (${formatIsoToDMY(updated.checkIn)} → ${formatIsoToDMY(updated.checkOut)}) đã chuyển sang trạng thái đã hủy.`,
        link: '/bookings',
      });

      if (booking.paymentStatus === 'PAID') {
        await this.triggerAutoRefund(
          booking.id,
          `Hoàn tiền tự động khi hủy đơn ${updated.bookingCode}`
        );
        const refreshed = await this.repo.findById(bookingId);
        if (refreshed) return refreshed;
      }
    }

    return updated;
  }

  private async triggerAutoRefund(
    bookingId: string,
    reason: string
  ): Promise<void> {
    try {
      await fetch(
        `${this.paymentServiceUrl}/payments/internal/booking/${encodeURIComponent(bookingId)}/refund`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ reason }),
          signal: AbortSignal.timeout(5000),
        }
      );
    } catch {
      this.logger.warn(
        `Payment service unavailable for auto-refund on booking ${bookingId}`
      );
    }
  }

  private async pushNotification(payload: {
    userId: string;
    type: string;
    title: string;
    message: string;
    link?: string;
  }): Promise<void> {
    try {
      await fetch(`${this.commServiceUrl}/notifications/internal`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      this.logger.debug('Communication service unavailable for booking notification');
    }
  }

  async getDiagnostics() {
    return {
      storageDriver: this.repo.getDriverName(),
      totalBookings: await this.repo.count(),
    };
  }

  private calculatePricing(homestay: Homestay, nights: number): PriceBreakdown {
    const subtotal = nights * homestay.pricePerNight;
    const cleaningFee = homestay.cleaningFee;
    const serviceFee = Math.round(subtotal * 0.08);
    return {
      nights,
      pricePerNight: homestay.pricePerNight,
      subtotal,
      cleaningFee,
      serviceFee,
      totalPrice: subtotal + cleaningFee + serviceFee,
      currency: 'VND',
    };
  }

  private async fetchHomestay(idOrSlug: string): Promise<Homestay> {
    let res: Response;
    try {
      res = await fetch(
        `${this.homestayServiceUrl}/homestays/${encodeURIComponent(idOrSlug)}`,
        { signal: AbortSignal.timeout(5000) }
      );
    } catch {
      throw new BadRequestException(
        'Không thể kiểm tra thông tin homestay từ homestay-service'
      );
    }

    if (res.status === 404) {
      throw new NotFoundException('Không tìm thấy homestay này');
    }
    if (!res.ok) {
      throw new BadRequestException('Lỗi khi tải thông tin homestay');
    }

    const json = (await res.json()) as { data?: { homestay?: Homestay } };
    if (!json?.data?.homestay) {
      throw new NotFoundException('Không tìm thấy homestay này');
    }
    return json.data.homestay;
  }
}
