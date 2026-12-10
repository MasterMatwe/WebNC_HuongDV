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
  Booking,
  HostRevenueSummary,
  PaymentMethod,
  PaymentStatus,
  PaymentTransaction,
  VietQrInstruction,
  WalletInstruction,
} from '@homestay/shared-types';
import {
  ConfirmSandboxPaymentInput,
  CreatePaymentIntentInput,
} from '@homestay/shared-validation';
import {
  IPaymentRepository,
  PAYMENT_REPOSITORY,
} from './repositories/payment.repository.interface';

const CHECKOUT_HOLD_MINUTES = 15;

function formatVndPlain(amount: number): string {
  return `${amount.toLocaleString('en-US')}đ`;
}

function buildVietQrInstruction(
  bookingCode: string,
  amount: number
): VietQrInstruction {
  const bankCode = process.env.VIETQR_BANK_CODE || 'MB';
  const bankName =
    process.env.VIETQR_BANK_NAME || 'Ngân hàng TMCP Quân Đội (MB Bank)';
  const accountNumber = process.env.VIETQR_ACCOUNT_NUMBER || '090123456789';
  const accountName = process.env.VIETQR_ACCOUNT_NAME || 'CONG TY TNHH ANSTAY';
  const transferContent = `ANSTAY ${bookingCode}`;
  const qrImageUrl = `https://img.vietqr.io/image/${encodeURIComponent(bankCode)}-${encodeURIComponent(accountNumber)}-compact2.png?amount=${Math.round(amount)}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(accountName)}`;

  return {
    bankCode,
    bankName,
    accountNumber,
    accountName,
    amount,
    transferContent,
    qrImageUrl,
  };
}

function buildWalletInstruction(
  provider: 'MOMO' | 'VNPAY',
  bookingCode: string,
  amount: number
): WalletInstruction {
  const walletName = provider === 'MOMO' ? 'Ví MoMo' : 'Cổng thanh toán VNPay';
  const partnerOrderId = `${provider}-${bookingCode}-${randomUUID().slice(0, 6).toUpperCase()}`;
  return {
    provider,
    walletName,
    partnerOrderId,
    amount,
    description: `Thanh toán đặt phòng AnStay ${bookingCode}`,
    sandboxNote: `Môi trường Sandbox mô phỏng giao dịch ${walletName} — không trừ tiền thật.`,
  };
}

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);
  private readonly bookingServiceUrl =
    process.env.BOOKING_SERVICE_URL || 'http://localhost:4004';
  private readonly commServiceUrl =
    process.env.COMMUNICATION_SERVICE_URL || 'http://localhost:4006';

  constructor(
    @Inject(PAYMENT_REPOSITORY) private readonly repo: IPaymentRepository
  ) {}

  async createOrUpdateIntent(
    input: CreatePaymentIntentInput,
    actor: { userId: string; role: string }
  ): Promise<PaymentTransaction> {
    const booking = await this.fetchBooking(input.bookingId);

    if (booking.guestId !== actor.userId && actor.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Bạn không có quyền thanh toán cho đơn đặt phòng này'
      );
    }

    if (booking.status === 'CANCELLED') {
      throw new BadRequestException(
        'Đơn đặt phòng đã bị hủy nên không thể thanh toán'
      );
    }

    const existing = await this.repo.findByBookingId(booking.id);
    if (existing && (existing.status === 'PAID' || existing.status === 'REFUNDED')) {
      return existing;
    }

    // Prevent React StrictMode / concurrent double-mount from overwriting
    // an already-chosen method when a default VIETQR intent races in.
    if (
      existing &&
      input.method === 'VIETQR' &&
      existing.status === 'PAY_AT_PROPERTY'
    ) {
      return existing;
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAt = new Date(
      now.getTime() + CHECKOUT_HOLD_MINUTES * 60_000
    ).toISOString();

    const isCash = input.method === 'CASH_ON_ARRIVAL';
    const nextStatus: PaymentStatus = isCash ? 'PAY_AT_PROPERTY' : 'PENDING';

    const payment: PaymentTransaction = {
      id: existing?.id || `pay_${randomUUID().slice(0, 12)}`,
      transactionCode:
        existing?.transactionCode ||
        `PAY-${now.getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`,
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      homestayId: booking.homestayId,
      homestayTitle: booking.homestayTitle,
      guestId: booking.guestId,
      guestName: booking.guestName,
      hostId: booking.hostId,
      amount: booking.pricing.totalPrice,
      currency: 'VND',
      method: input.method,
      status: nextStatus,
      expiresAt: isCash ? undefined : expiresAt,
      failureReason: undefined,
      vietQr:
        input.method === 'VIETQR'
          ? buildVietQrInstruction(booking.bookingCode, booking.pricing.totalPrice)
          : undefined,
      wallet:
        input.method === 'MOMO' || input.method === 'VNPAY'
          ? buildWalletInstruction(
              input.method,
              booking.bookingCode,
              booking.pricing.totalPrice
            )
          : undefined,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const saved = await this.repo.save(payment);

    if (isCash) {
      await this.syncBookingPayment(booking.id, {
        paymentStatus: 'PAY_AT_PROPERTY',
        paymentMethod: 'CASH_ON_ARRIVAL',
        paymentId: saved.id,
        autoConfirm: false,
      });

      await Promise.all([
        this.pushNotification({
          userId: booking.guestId,
          type: 'PAYMENT_SUCCESS',
          title: `Đã chọn thanh toán khi nhận phòng (${booking.bookingCode})`,
          message: `Bạn sẽ thanh toán ${formatVndPlain(saved.amount)} bằng tiền mặt khi nhận phòng tại ${booking.homestayTitle}.`,
          link: '/bookings',
        }),
        this.pushNotification({
          userId: booking.hostId,
          type: 'BOOKING_CREATED',
          title: `Khách chọn thanh toán tiền mặt (${booking.bookingCode})`,
          message: `${booking.guestName} đăng ký thanh toán ${formatVndPlain(saved.amount)} trực tiếp khi check-in tại ${booking.homestayTitle}.`,
          link: '/bookings',
        }),
      ]);
    } else {
      await this.syncBookingPayment(booking.id, {
        paymentStatus: 'PENDING',
        paymentMethod: input.method,
        paymentId: saved.id,
        autoConfirm: false,
      });
    }

    this.logger.log(
      `[PAYMENT INTENT] tx=${saved.transactionCode} booking=${saved.bookingCode} method=${saved.method} status=${saved.status}`
    );

    return saved;
  }

  async confirmSandboxPayment(
    paymentId: string,
    input: ConfirmSandboxPaymentInput,
    actor: { userId: string; role: string }
  ): Promise<PaymentTransaction> {
    const payment = await this.repo.findById(paymentId);
    if (!payment) {
      throw new NotFoundException('Không tìm thấy giao dịch thanh toán này');
    }

    if (payment.guestId !== actor.userId && actor.role !== 'ADMIN') {
      throw new ForbiddenException('Bạn không có quyền xác nhận giao dịch này');
    }

    if (payment.status === 'PAID') {
      return payment;
    }

    if (payment.status === 'REFUNDED') {
      throw new ConflictException('Giao dịch này đã được hoàn tiền trước đó');
    }

    if (payment.status === 'FAILED' && input.outcome === 'SUCCESS') {
      throw new ConflictException(
        'Giao dịch và đơn đặt phòng này đã bị hủy trước đó'
      );
    }

    const nowIso = new Date().toISOString();

    if (
      payment.expiresAt &&
      new Date(payment.expiresAt).getTime() < Date.now() &&
      input.outcome === 'SUCCESS'
    ) {
      const expired: PaymentTransaction = {
        ...payment,
        status: 'EXPIRED',
        failureReason: 'Phiên giữ chỗ thanh toán 15 phút đã hết hạn',
        updatedAt: nowIso,
      };
      await this.repo.save(expired);
      await this.syncBookingPayment(payment.bookingId, {
        paymentStatus: 'EXPIRED',
        paymentMethod: payment.method,
        paymentId: payment.id,
        autoConfirm: false,
      });
      throw new ConflictException(
        'Phiên thanh toán đã hết hạn. Vui lòng tạo lại yêu cầu thanh toán mới.'
      );
    }

    if (input.outcome !== 'SUCCESS') {
      const reason =
        input.failureReason ||
        (input.outcome === 'CANCELLED'
          ? 'Người dùng đã hủy giao dịch thanh toán'
          : 'Giao dịch thanh toán thất bại');

      const failed: PaymentTransaction = {
        ...payment,
        status: 'FAILED',
        failureReason: reason,
        updatedAt: nowIso,
      };

      const saved = await this.repo.save(failed);
      await this.syncBookingPayment(payment.bookingId, {
        paymentStatus: 'FAILED',
        paymentMethod: payment.method,
        paymentId: saved.id,
        autoConfirm: false,
        autoCancel: true,
      });

      await Promise.all([
        this.pushNotification({
          userId: saved.guestId,
          type: 'BOOKING_CANCELLED',
          title: `Đơn ${saved.bookingCode} đã bị hủy`,
          message: `Đơn đặt phòng tại ${saved.homestayTitle} đã tự động hủy do ${reason.toLowerCase()}.`,
          link: '/bookings',
        }),
        this.pushNotification({
          userId: saved.hostId,
          type: 'BOOKING_CANCELLED',
          title: `Đơn ${saved.bookingCode} đã bị hủy`,
          message: `${saved.guestName} đã hủy giao dịch thanh toán cho ${saved.homestayTitle}; lịch phòng đã được mở lại.`,
          link: '/bookings',
        }),
      ]);

      this.logger.log(
        `[EVENT EMITTED] payment.failed_and_booking_cancelled -> tx=${saved.transactionCode} booking=${saved.bookingCode}`
      );

      return saved;
    }

    const paid: PaymentTransaction = {
      ...payment,
      status: 'PAID',
      paidAt: nowIso,
      failureReason: undefined,
      updatedAt: nowIso,
    };

    const saved = await this.repo.save(paid);
    await this.syncBookingPayment(payment.bookingId, {
      paymentStatus: 'PAID',
      paymentMethod: payment.method,
      paymentId: saved.id,
      paidAt: nowIso,
      autoConfirm: true,
    });

    const methodText = this.getMethodLabel(saved.method);
    await Promise.all([
      this.pushNotification({
        userId: saved.guestId,
        type: 'PAYMENT_SUCCESS',
        title: `Thanh toán thành công ${saved.bookingCode}`,
        message: `Đã thanh toán ${formatVndPlain(saved.amount)} qua ${methodText} cho ${saved.homestayTitle}. Đơn đặt phòng đã được xác nhận tự động.`,
        link: '/bookings',
      }),
      this.pushNotification({
        userId: saved.hostId,
        type: 'PAYMENT_SUCCESS',
        title: `Đã nhận thanh toán đơn ${saved.bookingCode}`,
        message: `${saved.guestName} vừa thanh toán ${formatVndPlain(saved.amount)} qua ${methodText} cho ${saved.homestayTitle}.`,
        link: '/bookings',
      }),
    ]);

    this.logger.log(
      `[EVENT EMITTED] payment.completed -> tx=${saved.transactionCode} booking=${saved.bookingCode} amount=${saved.amount}`
    );

    return saved;
  }

  async collectCashPayment(
    paymentId: string,
    actor: { userId: string; role: string }
  ): Promise<PaymentTransaction> {
    const payment = await this.repo.findById(paymentId);
    if (!payment) {
      throw new NotFoundException('Không tìm thấy giao dịch thanh toán này');
    }

    if (payment.hostId !== actor.userId && actor.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Chỉ Chủ Homestay mới có quyền xác nhận đã thu tiền mặt'
      );
    }

    if (payment.status === 'PAID') {
      return payment;
    }

    if (payment.status !== 'PAY_AT_PROPERTY') {
      throw new BadRequestException(
        'Chỉ áp dụng xác nhận thu tiền cho đơn thanh toán khi nhận phòng'
      );
    }

    const nowIso = new Date().toISOString();
    const updated: PaymentTransaction = {
      ...payment,
      status: 'PAID',
      paidAt: nowIso,
      updatedAt: nowIso,
    };

    const saved = await this.repo.save(updated);
    await this.syncBookingPayment(saved.bookingId, {
      paymentStatus: 'PAID',
      paymentMethod: saved.method,
      paymentId: saved.id,
      paidAt: nowIso,
      autoConfirm: true,
    });

    await this.pushNotification({
      userId: saved.guestId,
      type: 'PAYMENT_SUCCESS',
      title: `Chủ nhà đã xác nhận nhận tiền mặt (${saved.bookingCode})`,
      message: `Biên lai thanh toán ${formatVndPlain(saved.amount)} tại ${saved.homestayTitle} đã hoàn tất.`,
      link: '/bookings',
    });

    return saved;
  }

  async refundByBookingId(
    bookingId: string,
    reason?: string,
    actor?: { userId: string; role: string; isInternal?: boolean }
  ): Promise<PaymentTransaction | null> {
    const payment = await this.repo.findByBookingId(bookingId);
    if (!payment) {
      return null;
    }

    if (
      actor &&
      !actor.isInternal &&
      payment.guestId !== actor.userId &&
      payment.hostId !== actor.userId &&
      actor.role !== 'ADMIN'
    ) {
      throw new ForbiddenException('Bạn không có quyền hoàn tiền giao dịch này');
    }

    if (payment.status === 'REFUNDED') {
      return payment;
    }

    if (payment.status !== 'PAID') {
      return payment;
    }

    const nowIso = new Date().toISOString();
    const refundCode = `RF-${new Date().getFullYear()}-${randomUUID().slice(0, 6).toUpperCase()}`;

    const refunded: PaymentTransaction = {
      ...payment,
      status: 'REFUNDED',
      refundedAt: nowIso,
      refundCode,
      refundReason: reason || 'Hoàn tiền tự động do hủy đơn đặt phòng',
      updatedAt: nowIso,
    };

    const saved = await this.repo.save(refunded);
    await this.syncBookingPayment(saved.bookingId, {
      paymentStatus: 'REFUNDED',
      paymentMethod: saved.method,
      paymentId: saved.id,
      autoConfirm: false,
    });

    await Promise.all([
      this.pushNotification({
        userId: saved.guestId,
        type: 'PAYMENT_REFUNDED',
        title: `Đã hoàn tiền đơn ${saved.bookingCode}`,
        message: `Số tiền ${formatVndPlain(saved.amount)} (Mã hoàn: ${refundCode}) đang được hoàn về tài khoản của bạn.`,
        link: '/bookings',
      }),
      this.pushNotification({
        userId: saved.hostId,
        type: 'PAYMENT_REFUNDED',
        title: `Hoàn tiền đơn hủy ${saved.bookingCode}`,
        message: `Hệ thống đã lập phiếu hoàn tiền ${formatVndPlain(saved.amount)} (${refundCode}) cho khách ${saved.guestName}.`,
        link: '/bookings',
      }),
    ]);

    this.logger.log(
      `[EVENT EMITTED] payment.refunded -> tx=${saved.transactionCode} refundCode=${refundCode}`
    );

    return saved;
  }

  async getByBookingId(
    bookingId: string,
    actor: { userId: string; role: string }
  ): Promise<PaymentTransaction | null> {
    const payment = await this.repo.findByBookingId(bookingId);
    if (!payment) return null;

    if (
      payment.guestId !== actor.userId &&
      payment.hostId !== actor.userId &&
      actor.role !== 'ADMIN'
    ) {
      throw new ForbiddenException(
        'Bạn không có quyền xem thông tin thanh toán của đơn này'
      );
    }

    return payment;
  }

  async listByGuest(guestId: string): Promise<PaymentTransaction[]> {
    return this.repo.findByGuestId(guestId);
  }

  async listByHost(
    hostId: string
  ): Promise<{ items: PaymentTransaction[]; summary: HostRevenueSummary }> {
    const items = await this.repo.findByHostId(hostId);
    const summary: HostRevenueSummary = {
      totalPaidRevenue: 0,
      pendingCashRevenue: 0,
      totalRefunded: 0,
      paidCount: 0,
      cashPendingCount: 0,
      refundedCount: 0,
    };

    for (const item of items) {
      if (item.status === 'PAID') {
        summary.totalPaidRevenue += item.amount;
        summary.paidCount += 1;
      } else if (item.status === 'PAY_AT_PROPERTY') {
        summary.pendingCashRevenue += item.amount;
        summary.cashPendingCount += 1;
      } else if (item.status === 'REFUNDED') {
        summary.totalRefunded += item.amount;
        summary.refundedCount += 1;
      }
    }

    return { items, summary };
  }

  async getDiagnostics() {
    return {
      storageDriver: this.repo.getDriverName(),
      totalPayments: await this.repo.count(),
    };
  }

  private getMethodLabel(method: PaymentMethod): string {
    switch (method) {
      case 'VIETQR':
        return 'VietQR / Chuyển khoản';
      case 'MOMO':
        return 'Ví MoMo';
      case 'VNPAY':
        return 'VNPay';
      case 'CASH_ON_ARRIVAL':
        return 'Tiền mặt khi nhận phòng';
    }
  }

  private async fetchBooking(bookingId: string): Promise<Booking> {
    let res: Response;
    try {
      res = await fetch(
        `${this.bookingServiceUrl}/bookings/internal/${encodeURIComponent(bookingId)}`,
        { signal: AbortSignal.timeout(5000) }
      );
    } catch {
      throw new BadRequestException(
        'Không thể kiểm tra đơn đặt phòng từ booking-service'
      );
    }

    if (res.status === 404) {
      throw new NotFoundException('Không tìm thấy đơn đặt phòng này');
    }
    if (!res.ok) {
      throw new BadRequestException('Lỗi khi tải thông tin đơn đặt phòng');
    }

    const json = (await res.json()) as { data?: { booking?: Booking } };
    if (!json?.data?.booking) {
      throw new NotFoundException('Không tìm thấy đơn đặt phòng này');
    }

    return json.data.booking;
  }

  private async syncBookingPayment(
    bookingId: string,
    payload: {
      paymentStatus: PaymentStatus;
      paymentMethod: PaymentMethod;
      paymentId: string;
      paidAt?: string;
      autoConfirm: boolean;
      autoCancel?: boolean;
    }
  ): Promise<void> {
    try {
      await fetch(
        `${this.bookingServiceUrl}/bookings/internal/${encodeURIComponent(bookingId)}/payment`,
        {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(5000),
        }
      );
    } catch {
      this.logger.warn(
        `Could not sync payment status to booking-service for booking ${bookingId}`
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
      this.logger.debug(
        'Communication service unavailable for payment notification'
      );
    }
  }
}
